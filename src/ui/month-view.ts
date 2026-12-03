import { ItemView, Notice, WorkspaceLeaf } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import { VIEW_TYPE_MONTH, VIEW_TYPE_SERVICE } from "../constants";
import { LOSS_CAT_ID, budgetPool, cardRows, dayItemsMap, entryShares, markedEntries, monthAgg, netOf, lossOf, pendingReimb, serviceRows, serviceSummary, subscriptionBoard, tempRows, tripAccounting, tripRows, yearAgg } from "../selectors";
import type { CardRow, DayItem, SubBoard, SubItem, TempRow } from "../selectors";
import { BudgetTableModal } from "./budget-table";
import { CardModal } from "./card-modal";
import { CardDetailModal } from "./card-detail";
import { CardTitleModal, cardLabel } from "./card-title-modal";
import { MarkDetailModal } from "./mark-detail";
import type { Entry, MarkDef, MonthAgg } from "../types";
import {
	daysInMonth,
	fmtMoney,
	monthGrid,
	monthLabel,
	parseKey,
	pct,
	shiftMonth,
	todayISO,
	weekdayLabel
} from "../utils";
import { clear, el, iconBtn } from "./dom";
import { attachEntryMenu } from "./entry-menu";
import { GoalModal } from "./goal-modal";

import { ServicePickerModal } from "./service-picker";
import { buildPoolBanner } from "./pool-banner";
import { buildToolbar } from "./toolbar";
import { clearDemo, hasDemo } from "../demo";
import { pinnedMarks } from "../marks";

export class MonthView extends ItemView {
	private unsub?: () => void;
	private filterCategoryId: string | null = null;
	/** 从搜索跳过来时，要圈出来的那条记录 */
	private hitId: string | null = null;

	/* 日历里拖着记录换日子 */
	private drag: {
		id: string;
		date: string;
		el: HTMLElement;
		startX: number;
		startY: number;
		/** 光标在胶囊里的相对位置，拖影要跟着这个走，不能跳到左上角 */
		offX: number;
		offY: number;
		active: boolean;
	} | null = null;
	private ghost: HTMLElement | null = null;
	private dropCell: HTMLElement | null = null;
	/** 刚拖完的那一下 click 要吞掉，否则会顺带弹出编辑框 */
	private swallowClick = false;
	/** 右侧「订阅 / 充值 / 回收」看哪一栏。切了会整页重画，所以存在视图上而不是 DOM 上 */
	private recurTab: "sub" | "card" | "temp" = "sub";

	constructor(leaf: WorkspaceLeaf, private plugin: FinanceLedgerPlugin) {
		super(leaf);
	}

	getViewType(): string {
		return VIEW_TYPE_MONTH;
	}

	getDisplayText(): string {
		return "财务账本";
	}

	getIcon(): string {
		return "calendar-days";
	}

	async onOpen(): Promise<void> {
		this.containerEl.addClass("lg-container");
		this.contentEl.addClass("lg-view");
		this.contentEl.tabIndex = -1;
		this.unsub = this.plugin.store.subscribe(() => this.render());
		this.registerDomEvent(this.contentEl, "keydown", (ev: KeyboardEvent) => {
			if ((ev.target as HTMLElement).closest("input, textarea, select")) return;
			if (ev.key === "ArrowLeft") {
				ev.preventDefault();
				this.goto(shiftMonth(this.plugin.ui.month, -1));
			} else if (ev.key === "ArrowRight") {
				ev.preventDefault();
				this.goto(shiftMonth(this.plugin.ui.month, 1));
			} else if (ev.key.toLowerCase() === "n" && !ev.metaKey && !ev.ctrlKey) {
				ev.preventDefault();
				this.plugin.openEntry({ date: this.defaultAddDate(this.plugin.ui.month) });
			} else if (ev.key === "/" && !ev.metaKey && !ev.ctrlKey) {
				ev.preventDefault();
				this.plugin.openSearch();
			}
		});
		this.render();
	}

	async onClose(): Promise<void> {
		this.unsub?.();
	}

	private goto(key: string): void {
		this.plugin.ui.month = key;
		this.filterCategoryId = null;
		this.hitId = null;
		this.render();
	}

	/**
	 * 从搜索结果跳过来：切到对应月份，把那条记录圈出来并滚到视野中间。
	 * 高亮几秒后自动消失，免得每次重绘都闪。
	 */
	focusEntry(entryId: string): void {
		this.hitId = entryId;
		this.filterCategoryId = null;
		this.render();
		const node = this.contentEl.querySelector<HTMLElement>(`[data-entry-id="${entryId}"]`);
		if (!node) return;
		node.scrollIntoView({ block: "center", behavior: "smooth" });
		window.setTimeout(() => {
			node.classList.remove("is-hit");
			if (this.hitId === entryId) this.hitId = null;
		}, 6000);
	}

	private defaultAddDate(key: string): string {
		const now = todayISO().slice(0, 7);
		if (key === now) return todayISO();
		return `${key}-01`;
	}

	render(): void {
		// 没授权就只画提示卡（LICENSE_ENFORCE 关着时这里永远放行）
		const c = this.contentEl;
		clear(c);
		const key = this.plugin.ui.month;
		const { year, month } = parseKey(key);
		const data = this.plugin.store.data;
		const tripOn = this.plugin.moduleOn("trip");
		const agg = monthAgg(data, key, tripOn);

		const budgetBtn = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: "预算" });
		budgetBtn.addEventListener("click", () => new BudgetTableModal(this.app, this.plugin, year, key).open());

		c.appendChild(
			buildToolbar(this.plugin, this.leaf, "month", {
				title: `${year}年${month + 1}月`,
				onPrev: () => this.goto(shiftMonth(key, -1)),
				onNext: () => this.goto(shiftMonth(key, 1)),
				onToday: () => this.goto(todayISO().slice(0, 7)),
				onAdd: () => this.plugin.openEntry({ date: this.defaultAddDate(key) }),
				onSearch: () => this.plugin.openSearch(),
				// 预算模块关掉时，按钮也不留 —— 不然点进去是一张空表
				extra: this.plugin.moduleOn("budget") ? [budgetBtn] : []
			})
		);

		if (hasDemo(this.plugin.store)) c.appendChild(this.buildDemoBar());

		c.appendChild(this.buildTopCards(year));

		const pool = this.plugin.moduleOn("budget")
			? buildPoolBanner(budgetPool(data, year, this.plugin.moduleOn("trip")), data.settings.currency, data.settings.decimal, () =>
					new BudgetTableModal(this.app, this.plugin, year).open()
				)
			: null;
		if (pool) c.appendChild(pool);

		const body = el("div", { cls: "lg-body" });
		body.appendChild(this.buildCalendar(agg, year, month));
		body.appendChild(this.buildSide(agg));
		c.appendChild(body);

	}

	/** 示例数据横幅：明说这是示例，并给一个一键清空的出口 */
	private buildDemoBar(): HTMLElement {
		const bar = el("div", { cls: "lg-demo-bar" });
		bar.appendChild(el("span", { cls: "lg-demo-dot", text: "🧪" }));
		bar.appendChild(
			el("span", {
				cls: "lg-demo-text",
				text: "这些是示例，一条演示一个功能 —— 分次、明细、订阅、储值卡、比价、预算、出差、项目都在里面，左边每个页签都能点进去看看。"
			})
		);
		const btn = el("button", { cls: "lg-btn lg-btn-link", attr: { type: "button" }, text: "清空示例" });
		btn.addEventListener("click", () => {
			const n = clearDemo(this.plugin.store);
			new Notice(`已清空 ${n} 条示例记录，你的账本从这里开始`);
			this.render();
		});
		bar.appendChild(btn);
		return bar;
	}

	/* ---------------- 最上面四张卡片 ---------------- */

	private buildTopCards(year: number): HTMLElement {
		const wrap = el("div", { cls: "lg-topcards" });
		wrap.appendChild(this.buildGoalCard(year));
		// 「大件」是能关的模块：关掉就少一张卡，栅格跟着变，不留空位
		const withService = this.plugin.moduleOn("service");
		if (withService) wrap.appendChild(this.buildWuCard());

		/**
		 * 记号卡片不再写死两张：设置里哪些记号「置顶」，这里就有几张。
		 *
		 * 一行只摆得下 4 张，置顶的记号多到摆不下时按时间取舍 ——
		 * 最近还有记录的排前面，久没动过的自然被挤到后面（设置页里还能看到它们，也照样能勾、能筛）。
		 */
		const data = this.plugin.store.data;
		const slots = Math.max(0, 4 - (withService ? 2 : 1));
		const marks = pinnedMarks(data.settings)
			.map((m) => ({ m, last: markedEntries(data, m.id)[0]?.date ?? "" }))
			.sort((a, b) => (a.last === b.last ? 0 : a.last < b.last ? 1 : -1))
			.slice(0, slots)
			.map((x) => x.m);
		for (const m of marks) wrap.appendChild(this.buildMarkCard(m));

		// 列数按卡片总数走，最多 4 列；多了换行，不会挤成一条缝
		const total = (withService ? 2 : 1) + marks.length;
		wrap.style.setProperty("--lg-cols", String(Math.max(1, Math.min(total, 4))));
		return wrap;
	}

	/**
	 * 「订阅 / 充值 / 回收」面板：挂在日历右边栏的最上头。
	 *
	 * 三件事都满足「钱先出去了，之后还有下文」，所以放一处；但它们是三件事，
	 * 各占一栏、互相不叠加：
	 * - 订阅：到点还会再扣，怕忘了续费
	 * - 充值卡：一次充进去慢慢刷，怕过期、怕忘了余额
	 * - 回收：买了还会卖掉，怕忘了买价、怕算不清实际花了多少
	 * 以前把回收接在订阅列表底下，看着像「订阅的下一段」，第一次用的人会以为
	 * 它们是一条账上的两截 —— 所以拆成三个并列的栏。
	 */
	private buildRecurBoard(): HTMLElement {
		const data = this.plugin.store.data;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;
		const board = subscriptionBoard(data);
		const cards = cardRows(data);
		const temps = tempRows(data);

		// 三栏各有自己的开关：关掉哪一栏，标签就先不出现，但数据一条不动
		const on = {
			sub: this.plugin.moduleOn("recur"),
			card: this.plugin.moduleOn("card"),
			temp: this.plugin.moduleOn("resale")
		};
		const counts = { sub: board.items.length, card: cards.length, temp: temps.length };
		const order = ["sub", "card", "temp"] as const;
		const open = order.filter((k) => on[k]);
		// 当前这栏被关掉、或者空着而别处有东西，就落到开着的、有内容的那栏
		if (!on[this.recurTab] || (!counts[this.recurTab] && open.some((k) => counts[k]))) {
			this.recurTab = open.find((k) => counts[k]) ?? open[0] ?? "sub";
		}
		const tab = this.recurTab;

		const card = el("div", { cls: "lg-card lg-sub-board" });
		const head = el("div", { cls: "lg-card-head" });
		head.appendChild(
			el("h3", { text: "🔁", attr: { title: "订阅、储值卡、回收 —— 都是钱先出去、之后还得回头看的东西" } })
		);

		const tabs = el("div", { cls: "lg-recur-tabs" });
		open.forEach((key) => {
			const label = key === "sub" ? `订阅 ${counts.sub}` : key === "card" ? `充值 ${counts.card}` : `回收 ${counts.temp}`;
			const btn = el("button", { cls: "lg-recur-tab" + (tab === key ? " is-on" : ""), attr: { type: "button" }, text: label });
			btn.addEventListener("click", () => {
				if (this.recurTab === key) return;
				this.recurTab = key;
				this.render();
			});
			tabs.appendChild(btn);
		});
		head.appendChild(tabs);

		// 充值那一栏的「加一张卡」用卡片图标，比一个「＋」更像在加东西
		const add = iconBtn(
			tab === "card" ? "credit-card" : "plus",
			tab === "card" ? "新增一张充值卡" : tab === "temp" ? "记一笔以后会卖掉的支出" : "记一笔订阅",
			() => {
				if (tab === "card") new CardModal(this.app, this.plugin).open();
				// 订阅、回收本来就是普通支出，走正常记账、分别勾「每月扣/每年扣」「回收」就行
				else this.plugin.openEntry({ date: this.defaultAddDate(this.plugin.ui.month) });
			}
		);
		head.appendChild(add);
		card.appendChild(head);

		if (tab === "card") this.renderCardBody(card, cards, cur, dec);
		else if (tab === "temp") this.renderTempBody(card, temps, cur, dec, true);
		else this.renderSubBody(card, board, cur, dec);
		return card;
	}

	/** 订阅那一栏：上月/本月 + 清单 + 折算合计。回收不接在这儿了，它自己一栏 */
	private renderSubBody(card: HTMLElement, board: SubBoard, cur: string, dec: number): void {
		if (!board.items.length) {
			card.appendChild(
				el("div", {
					cls: "lg-empty-desc",
					text: "记账时把「订阅」选成每月/每年，这儿会替你盯着续费日"
				})
			);
			return;
		}

		/* 上月 / 本月：这两个月实际记下的订阅支出 */
		const nets = el("div", { cls: "lg-sub-nets" });
		[board.lastMonth, board.thisMonth].forEach((s, i) => {
			const cell = el("div", { cls: "lg-sub-net" + (i ? " is-now" : "") });
			const top = el("div", { cls: "lg-sub-net-top" });
			// 「10月」比「上月」更实在 —— 跨年的时候「上月」会指到去年
			top.appendChild(el("span", { cls: "lg-sub-net-k", text: i ? `本月 ${s.label}` : `上月 ${s.label}` }));
			top.appendChild(el("span", { cls: "lg-sub-net-count", text: s.count ? `${s.count} 项` : "无" }));
			cell.appendChild(top);
			cell.appendChild(el("div", { cls: "lg-sub-net-amt" + (s.count ? "" : " is-none"), text: s.count ? fmtMoney(s.total, cur, dec) : "—" }));
			cell.setAttribute("title", s.count ? `${s.label}续了：${s.names.join("、")}` : `${s.label}没有记订阅`);
			nets.appendChild(cell);
		});
		card.appendChild(nets);

		const list = el("div", { cls: "lg-sub-items" });
		board.items.forEach((it) => list.appendChild(this.buildSubRow(it, cur, dec)));
		card.appendChild(list);

		// 过期太久没记的那几个不算钱 —— 多半已经退了，混在合计里等于虚增开销
		const alive = board.items.filter((i) => !i.stale).length;
		const foot =
			alive < board.items.length
				? `在续 ${alive} 项 · 折合每年 ${fmtMoney(board.yearlyTotal, cur, dec)}`
				: `折合每年 ${fmtMoney(board.yearlyTotal, cur, dec)}`;
		card.appendChild(el("div", { cls: "lg-sub-foot", text: foot }));
	}

	/**
	 * 「回收」一栏：买了还会二手卖的支出（卡带、相机、押金）。
	 *
	 * 和订阅是两件事：订阅的下文是「还会再扣」，这里的下文是「卖掉能抵回来一笔」。
	 * 所以每行给的是净额，不是买价：买 300 卖 250，这笔开销就是 50。
	 *
	 * standalone=true 时它自己占一栏（栏名和笔数在卡头的标签上），不加分隔标题。
	 */
	private renderTempBody(card: HTMLElement, rows: TempRow[], cur: string, dec: number, standalone = false): void {
		if (!rows.length) {
			card.appendChild(
				el("div", {
					cls: "lg-empty-desc",
					text: "买了以后还会卖掉的（卡带、相机、押金），记账时勾「回收」—— 这儿替你记住买价，和卖掉能回多少"
				})
			);
			return;
		}

		const buys = rows.reduce((s, r) => s + r.amount, 0);
		const backs = rows.reduce((s, r) => s + r.resale, 0);
		const net = Math.round((buys - backs) * 100) / 100;

		if (!standalone) {
			const head = el("div", { cls: "lg-sub-sep" });
			head.appendChild(el("span", { text: "🧾 回收" }));
			head.appendChild(el("span", { cls: "lg-sub-sep-n", text: `${rows.length} 笔` }));
			card.appendChild(head);
		}

		const list = el("div", { cls: "lg-sub-items lg-temp-items" });
		rows.forEach((r) => list.appendChild(this.buildTempRow(r, cur, dec)));
		card.appendChild(list);

		card.appendChild(
			el("div", {
				cls: "lg-sub-foot",
				text:
					backs === 0
						? `${rows.length} 笔 · 买 ${fmtMoney(buys, cur, dec)} · 回收价还没填，先按买价计`
						: net < 0
							? `${rows.length} 笔 · 买 ${fmtMoney(buys, cur, dec)} · 卖得比买价高，倒赚 ${fmtMoney(-net, cur, dec)}`
							: `${rows.length} 笔 · 买 ${fmtMoney(buys, cur, dec)} · 预计能回 ${fmtMoney(backs, cur, dec)} · 实际 ${fmtMoney(net, cur, dec)}`
			})
		);
	}

	/** 「会出掉」的一行：左边名字，右边净额；第二行写买价、回收价和日期 */
	private buildTempRow(r: TempRow, cur: string, dec: number): HTMLElement {
		const e = r.entry;
		const cat = this.plugin.store.category(e.categoryId);
		const row = el("div", { cls: "lg-sub-item lg-temp-item" });
		row.appendChild(el("span", { cls: "lg-sub-emo", text: e.icon || cat?.icon || "🧾" }));

		const main = el("div", { cls: "lg-sub-main" });
		const l1 = el("div", { cls: "lg-sub-l1" });
		l1.appendChild(el("span", { cls: "lg-sub-name", text: e.note || cat?.name || "临时支出" }));
		const amt = el("span", { cls: "lg-sub-amt" });
		// 净额为负 = 卖得比买价还高，那不是开销而是进账，颜色跟着换
		amt.appendChild(
			el("b", { cls: r.net < 0 ? "is-plus" : "", text: r.net < 0 ? `+${fmtMoney(-r.net, cur, dec)}` : fmtMoney(r.net, cur, dec) })
		);
		// 没填回收价时净额就等于买价，再写一遍买价只是重复，标一句「买价」就够
		amt.appendChild(el("i", { text: r.resale ? `/买 ${fmtMoney(r.amount, cur, dec)}` : "/买价" }));
		l1.appendChild(amt);
		main.appendChild(l1);

		const l2 = el("div", { cls: "lg-sub-l2" });
		l2.appendChild(el("span", { cls: "lg-sub-date", text: e.date.slice(5) }));
		l2.appendChild(
			el("span", {
				cls: "lg-sub-tip" + (r.resale ? "" : " is-stale"),
				text: r.resale ? `出掉能回 ${fmtMoney(r.resale, cur, dec)}` : "还没填回收价"
			})
		);
		main.appendChild(l2);
		row.appendChild(main);

		row.setAttribute(
			"title",
			`买 ${fmtMoney(r.amount, cur, dec)} · 回收 ${fmtMoney(r.resale, cur, dec)} · 实际 ${fmtMoney(r.net, cur, dec)}\n这笔已经按净额算进当月支出了 · 点一下改`
		);
		row.addClass("is-clickable");
		row.addEventListener("click", () => this.plugin.openEntry({ entry: e }));
		return row;
	}

	/** 充值那一半：每张卡还剩多少、什么时候过期 */
	private renderCardBody(card: HTMLElement, rows: CardRow[], cur: string, dec: number): void {
		if (!rows.length) {
			card.appendChild(
				el("div", { cls: "lg-empty-desc", text: "买了储值卡/礼品卡，点右上角 ＋ 记一张，这儿会替你盯着余额和过期日" })
			);
			return;
		}

		const list = el("div", { cls: "lg-sub-items lg-card-items" });
		rows.forEach((r) => list.appendChild(this.buildCardRow(r, cur, dec)));
		card.appendChild(list);

		// 合计只算「还能用的」：过期的钱花不出去了，算进去等于虚增资产
		const usable = rows.filter((r) => !r.expired);
		const left = usable.reduce((s, r) => s + Math.max(0, r.remaining), 0);
		const soon = rows.filter((r) => r.soon).length;
		const foot = soon
			? `${usable.length} 张可用 · 余额 ${fmtMoney(left, cur, dec)} · ${soon} 张 30 天内到期`
			: `${usable.length} 张可用 · 余额 ${fmtMoney(left, cur, dec)}`;
		card.appendChild(el("div", { cls: "lg-sub-foot", text: foot }));
	}

	/** 一张卡：名称 + 余额，第二行是过期日，下面一条细进度条表示花掉多少 */
	private buildCardRow(r: CardRow, cur: string, dec: number): HTMLElement {
		const row = el("div", { cls: "lg-sub-item lg-card-item" + (r.expired ? " is-expired" : "") + (r.low ? " is-low" : "") });

		const main = el("div", { cls: "lg-sub-main" });
		const l1 = el("div", { cls: "lg-sub-l1" });
		l1.appendChild(el("span", { cls: "lg-sub-emo", text: r.card.icon || "🎫" }));
		l1.appendChild(el("span", { cls: "lg-sub-name", text: r.card.name }));
		const amt = el("span", { cls: "lg-sub-amt" + (r.expired ? " is-dead" : "") });
		amt.appendChild(el("b", { text: fmtMoney(Math.max(0, r.remaining), cur, dec) }));
		amt.appendChild(el("i", { text: "/" + fmtMoney(r.total, cur, dec) }));
		l1.appendChild(amt);
		main.appendChild(l1);

		const l2 = el("div", { cls: "lg-sub-l2" });
		if (r.daysLeft === null) {
			l2.appendChild(el("span", { cls: "lg-sub-date", text: "不过期" }));
		} else if (r.expired) {
			l2.appendChild(el("span", { cls: "lg-sub-tip is-over", text: `已过期 ${r.card.expiresAt}` }));
		} else {
			l2.appendChild(el("span", { cls: "lg-sub-date", text: r.card.expiresAt || "" }));
			l2.appendChild(
				el("span", { cls: `lg-sub-tip${r.soon ? " is-soon" : ""}`, text: r.daysLeft === 0 ? "今天到期" : `${r.daysLeft} 天` })
			);
		}
		if (r.usedCount) l2.appendChild(el("span", { cls: "lg-sub-used", text: `已用 ${r.usedCount} 笔` }));
		main.appendChild(l2);

		// 进度条：花掉的越多，条越长。只占 2px，不抢文字的注意力
		if (r.total > 0) {
			const bar = el("div", { cls: "lg-card-bar" });
			const fill = el("i");
			fill.style.width = `${Math.round(r.ratio * 100)}%`;
			bar.appendChild(fill);
			main.appendChild(bar);
		}

		row.appendChild(main);
		row.setAttribute(
			"title",
			`本金 ${fmtMoney(r.card.amount, cur, dec)}${r.card.bonus ? ` ＋ 赠金 ${fmtMoney(r.card.bonus, cur, dec)}` : ""} · 已用 ${fmtMoney(r.consumed, cur, dec)}（${r.usedCount} 笔）${r.bonusUsed ? `，其中赠金 ${fmtMoney(r.bonusUsed, cur, dec)}` : ""}\n买于 ${r.card.purchasedAt}${r.card.expiresAt ? ` · 过期 ${r.card.expiresAt}` : " · 不过期"}\n点一下看这张卡的明细`
		);
		row.addClass("is-clickable");
		row.addEventListener("click", () => new CardDetailModal(this.app, this.plugin, r.card).open());
		return row;
	}

	/** 订阅清单里的一行：名字、价格、续订日。日期才是最要紧的那一栏 */
	private buildSubRow(it: SubItem, cur: string, dec: number): HTMLElement {
		const cat = this.plugin.store.category(it.entry.categoryId);
		// 提前几天算「快到期」由设置决定，默认 7 天
		const soonDays = Math.max(0, Math.min(60, this.plugin.store.data.settings.subSoonDays ?? 7));
		const row = el("div", { cls: "lg-sub-item" + (it.stale ? " is-stale" : "") });
		row.appendChild(el("span", { cls: "lg-sub-emo", text: it.entry.icon || cat?.icon || "🔁" }));

		const main = el("div", { cls: "lg-sub-main" });
		const l1 = el("div", { cls: "lg-sub-l1" });
		l1.appendChild(el("span", { cls: "lg-sub-name", text: it.name }));
		const amt = el("span", { cls: "lg-sub-amt" });
		amt.appendChild(el("b", { text: fmtMoney(it.amount, cur, dec) }));
		amt.appendChild(el("i", { text: it.cycle === "year" ? "/年" : "/月" }));
		l1.appendChild(amt);
		main.appendChild(l1);

		// 续订日：跟今年同年的只写月-日，跨年的把年份也带上
		const thisYear = todayISO().slice(0, 4);
		const short = (d: string) => (d.startsWith(thisYear) ? d.slice(5) : d);
		const l2 = el("div", { cls: "lg-sub-l2" });
		let tip = "";
		let tipCls = "";
		if (it.stale) {
			l2.appendChild(el("span", { cls: "lg-sub-date", text: `上次 ${short(it.lastDate)}` }));
			tip = "可能没续了";
			tipCls = " is-stale";
		} else {
			l2.appendChild(el("span", { cls: "lg-sub-date", text: `${short(it.nextDate)} 续` }));
			if (it.daysLeft < 0) {
				tip = `已过 ${-it.daysLeft} 天`;
				tipCls = " is-over";
			} else if (it.daysLeft === 0) {
				tip = "就是今天";
				tipCls = " is-soon";
			} else if (it.daysLeft <= soonDays) {
				tip = `${it.daysLeft} 天后`;
				tipCls = " is-soon";
			} else {
				tip = `${it.daysLeft} 天后`;
			}
		}
		// 「续了」：订阅是花了钱才记一笔，所以续费动作就是「照上一期再记一遍，日期改成今天」。
		// 平时藏着（窄栏里放不下），到期/过期的时候才常显 —— 那才是要动手的时候。
		const renew = el("button", { cls: "lg-sub-act", attr: { type: "button" }, text: "续了" });
		renew.setAttribute("title", `按今天的日期再记一笔 ${fmtMoney(it.amount, cur, dec)}`);
		if (!it.stale && it.daysLeft <= soonDays) row.classList.add("is-due");
		renew.addEventListener("click", (ev) => {
			ev.stopPropagation();
			const copy = this.plugin.store.duplicateEntry(it.entry.id, "today");
			if (copy) new Notice(`已记一笔 · ${it.name} ${fmtMoney(it.amount, cur, dec)}`);
		});
		if (tip) l2.appendChild(el("span", { cls: "lg-sub-tip" + tipCls, text: tip }));
		// 同名订阅记过好几期时，把「已经续了多久」摆在行尾 —— 只看最近一期看不出资历
		if (it.periods > 1) {
			l2.appendChild(
				el("span", {
					cls: "lg-sub-years",
					attr: { title: `${it.firstDate.replace(/-/g, "/")} 起 · 共记 ${it.periods} 期` },
					text: it.cycle === "year" ? `已续 ${it.periods} 年` : `已记 ${it.periods} 期`
				})
			);
		}
		l2.appendChild(renew);
		main.appendChild(l2);
		row.appendChild(main);

		row.setAttribute(
			"title",
			`${it.cycle === "year" ? "每年" : "每月"} ${fmtMoney(it.amount, cur, dec)} · 上次 ${it.lastDate} · 下次 ${it.nextDate} · 共 ${it.periods} 期（${it.firstDate} 起）\n点一下改这条`
		);
		row.addEventListener("click", () => this.plugin.openEntry({ entry: it.entry }));
		return row;
	}

	/**
	 * 年度目标：一段自由文本。
	 * 不做成「数字目标 + 进度条」，因为真正想记下来的往往是「今年要存 3 万」
	 * 「少点外卖」这种没法算成百分比的话。
	 */
	private buildGoalCard(year: number): HTMLElement {
		const data = this.plugin.store.data;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;
		const goal = this.plugin.store.goal(year).trim();
		const open = () => new GoalModal(this.app, this.plugin, year, () => this.render()).open();

		const card = el("div", { cls: "lg-goal-card" + (goal ? "" : " is-empty") });
		card.setAttribute("title", goal ? "点一下改这段字" : "点一下写下今年的目标");

		const head = el("div", { cls: "lg-goal-head" });
		const title = el("div", { cls: "lg-goal-title" });
		const label = cardLabel(this.plugin, "goal");
		title.appendChild(el("span", { cls: "lg-goal-ico", text: label.icon }));
		title.appendChild(el("span", { text: `${year} ${label.title}` }));
		// 改标题的频率很低，别用一个醒目的大按钮占着卡片头
		title.appendChild(
			iconBtn(
				"pencil",
				"改这张卡片的标题和图标",
				() => new CardTitleModal(this.app, this.plugin, "goal", () => this.render(), { withYear: year }).open(),
				"lg-title-pencil"
			)
		);
		head.appendChild(title);
		card.appendChild(head);

		card.appendChild(
			goal
				? el("div", { cls: "lg-goal-text", text: goal })
				: el("div", {
						cls: "lg-goal-text is-placeholder",
						text: "写一句今年想干的事——存下 3 万、少点外卖、把相机买了，都行"
					})
		);

		// 用 yearAgg 而不是自己扫一遍：分次记录要按摊到这一年的部分算
		const ya = yearAgg(data, year, this.plugin.moduleOn("trip"));
		const exp = ya.expense;
		const inc = ya.income;
		const net = inc - exp;
		const foot = el("div", { cls: "lg-goal-foot" });
		foot.appendChild(el("span", { text: `${year} 年已花 ` }));
		foot.appendChild(el("b", { cls: "is-expense", text: fmtMoney(exp, cur, dec) }));
		foot.appendChild(el("span", { text: " · 已存 " }));
		foot.appendChild(el("b", { cls: net >= 0 ? "is-income" : "is-expense", text: fmtMoney(net, cur, dec) }));
		card.appendChild(foot);

		card.addEventListener("click", (ev) => {
			if ((ev.target as HTMLElement).closest("button")) return;
			open();
		});
		return card;
	}

	/** 「大件」：从账本里的支出中挑出来的耐用品，这里只看每天摊多少钱 */
	private buildWuCard(): HTMLElement {
		const data = this.plugin.store.data;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;
		const rows = serviceRows(data);
		const sum = serviceSummary(rows);

		const card = el("div", { cls: "lg-wu-card" });
		const head = el("div", { cls: "lg-wu-head" });
		const title = el("div", { cls: "lg-wu-title" });
		const label = cardLabel(this.plugin, "service");
		title.appendChild(el("span", { cls: "lg-wu-ico", text: label.icon }));
		title.appendChild(el("span", { text: label.title }));
		title.appendChild(
			iconBtn(
				"pencil",
				"改这张卡片的标题和图标",
				() => new CardTitleModal(this.app, this.plugin, "service", () => this.render()).open(),
				"lg-title-pencil"
			)
		);
		head.appendChild(title);

		const all = el("button", {
			cls: "lg-link-btn",
			attr: { type: "button" },
			text: sum.count ? `全部 ${sum.count} 件 →` : "管理 →"
		});
		all.addEventListener("click", () => void this.plugin.activateView(VIEW_TYPE_SERVICE));
		head.appendChild(all);
		card.appendChild(head);

		if (!sum.ownedCount) {
			const empty = el("div", { cls: "lg-wu-empty" });
			empty.appendChild(
				el("span", {
					cls: "lg-wu-empty-text",
					text: sum.count ? "全都结束了，现在没人在岗" : "把一次买、天天用的东西收编进来，看它每天花你多少钱"
				})
			);
			const pick = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "挑几个" });
			pick.addEventListener("click", () => new ServicePickerModal(this.app, this.plugin).open());
			empty.appendChild(pick);
			card.appendChild(empty);
			return card;
		}

		const active = rows.filter((r) => r.active).sort((a, b) => b.per - a.per);

		const body = el("div", { cls: "lg-wu-body" });
		const big = el("div", { cls: "lg-wu-big" });
		big.appendChild(el("div", { cls: "lg-wu-big-num", text: fmtMoney(sum.dailyTotal, cur, dec) }));
		big.appendChild(el("div", { cls: "lg-wu-big-unit", text: "每天合计" }));
		big.appendChild(el("div", { cls: "lg-wu-big-sub", text: `${sum.ownedCount} 件在役 · 投入 ${fmtMoney(sum.ownedTotal, cur, dec)}` }));
		body.appendChild(big);

		const list = el("div", { cls: "lg-wu-list" });
		active.slice(0, 3).forEach((r) => {
			const cat = this.plugin.store.category(r.entry.categoryId);
			const row = el("div", { cls: "lg-wu-row" });
			row.appendChild(el("span", { cls: "lg-wu-emo", text: r.entry.icon || cat?.icon || "📦" }));
			row.appendChild(el("span", { cls: "lg-wu-row-name", text: r.entry.note || cat?.name || "未命名" }));
			row.appendChild(el("span", { cls: "lg-wu-row-daily", text: fmtMoney(r.per, cur, dec) }));
			row.appendChild(el("span", { cls: "lg-wu-row-days", text: `${r.units} ${r.unitLabel}` }));
			row.setAttribute("title", "点一下改这条支出");
			row.addEventListener("click", () => this.plugin.openEntry({ entry: r.entry }));
			list.appendChild(row);
		});
		body.appendChild(list);
		card.appendChild(body);

		return card;
	}

	/**
	 * 一张记号卡片：设置里置顶了哪个记号，就长哪一张。
	 *
	 * 卡里只摆最近 3 笔 —— 顶部是并排的，全铺开会把日历挤下去。
	 * 想看全就点「查看全部」，弹窗里按年翻，列表自己滚。
	 */
	private buildMarkCard(def: MarkDef): HTMLElement {
		const data = this.plugin.store.data;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;
		const expense = def.kind === "expense";
		const rows = markedEntries(data, def.id);
		const total = rows.reduce((s, e) => s + e.amount, 0);

		const card = el("div", { cls: "lg-flag-card" + (expense ? " is-bad" : " is-lucky") });
		const head = el("div", { cls: "lg-flag-head" });
		const title = el("div", { cls: "lg-flag-title" });
		title.appendChild(el("span", { cls: "lg-flag-ico", text: def.icon }));
		title.appendChild(el("span", { text: def.name }));
		title.appendChild(
			iconBtn("pencil", "改这个记号的名字、图标、要不要置顶", () => this.plugin.openSettings("marks"), "lg-title-pencil")
		);
		head.appendChild(title);

		// 「全部」和笔数同一行，摆在卡头右端：卡片底下就不用再留一个孤零零的按钮，
		// 一张卡少一整行，两张卡并排也不会一边高一边矮
		const right = el("div", { cls: "lg-flag-head-right" });
		right.appendChild(el("span", { cls: "lg-flag-count", text: rows.length ? `${rows.length} 笔` : "还没有" }));
		if (rows.length) {
			const more = el("button", {
				cls: "lg-flag-more",
				attr: { type: "button", title: `这个记号一共 ${rows.length} 笔，点开按年看` },
				text: "全部"
			});
			more.addEventListener("click", (ev) => {
				ev.stopPropagation();
				new MarkDetailModal(this.app, this.plugin, def.id).open();
			});
			right.appendChild(more);
		}
		head.appendChild(right);
		card.appendChild(head);

		if (!rows.length) {
			card.appendChild(
				el("div", {
					cls: "lg-flag-empty",
					text: expense ? "记账时勾一下，这类支出都记在这儿" : "记账时勾一下，这类收入都记在这儿"
				})
			);
			return card;
		}

		const body = el("div", { cls: "lg-flag-body" });
		const big = el("div", { cls: "lg-flag-big" });
		big.appendChild(el("div", { cls: "lg-flag-num", text: fmtMoney(total, cur, dec) }));
		big.appendChild(el("div", { cls: "lg-flag-unit", text: "累计" }));
		body.appendChild(big);

		const list = el("div", { cls: "lg-flag-list" });
		// 首页摆得下几条由设置决定（默认三条）。挑过「上首页」的按用户挑的摆，
		// 一条都没挑过时才回落到最近的几条 —— 不替用户按日期决定
		const maxHome = Math.max(1, Math.min(9, this.plugin.store.data.settings.markHomeCount || 3));
		const picked = rows.filter((e) => e.home === true);
		const shown = picked.length ? picked.slice(0, maxHome) : rows.slice(0, maxHome);
		shown.forEach((e) => {
			const cat = this.plugin.store.category(e.categoryId);
			const row = el("div", { cls: "lg-flag-row" });
			row.appendChild(el("span", { cls: "lg-flag-emo", text: e.icon || cat?.icon || def.icon }));
			// 标题是这笔东西叫什么（note），下面一行才是备注里写的原因（memo）。
			// 分类只用来选图标 —— 分类名是账本的分类法，不是这笔东西的名字，
			// 拿它当标题，卡片上就只剩「电子设备 / 运动 / 住房」这种看不出买了什么的东西。
			// 老账本曾把原因用「 · 」拼进名称，这里会拆开兜一下
			const [head, ...tail] = (e.note || "").split("·").map((x) => x.trim());
			const title = head || cat?.name || "记录";
			const sub = (e.memo || "").trim() || tail.join(" · ");
			const main = el("div", { cls: "lg-flag-main" });
			main.appendChild(el("div", { cls: "lg-flag-name", text: title }));
			if (sub) main.appendChild(el("div", { cls: "lg-flag-reason", text: sub }));
			row.appendChild(main);
			// 亏了：金额底下补一句。设置里开着才显示
			const amtBox = el("div", { cls: "lg-flag-amtbox" });
			amtBox.appendChild(
				el("span", { cls: "lg-flag-amt", text: (e.kind === "income" ? "+" : "") + fmtMoney(e.amount, cur, dec) })
			);
			const gap = lossOf(e);
			if (gap > 0 && this.plugin.store.data.settings.lossOn === true) {
				const inBudget = this.plugin.store.data.settings.lossInBudget !== false;
				amtBox.appendChild(
					el("span", {
						cls: "lg-flag-gap",
						attr: { title: inBudget ? "亏的钱不进现金流，但算进当月支出和预算" : "只记一笔，不算进支出和预算" },
						text: "亏" + " " + fmtMoney(gap, cur, dec)
					})
				);
			}
			row.appendChild(amtBox);
			row.setAttribute("title", [`${e.date}`, "点一下改这条（可在这里取消记号）"].join("\n"));
			row.addEventListener("click", () => this.plugin.openEntry({ entry: e }));
			list.appendChild(row);
		});
		body.appendChild(list);

		card.appendChild(body);

		return card;
	}

	/* ---------------- 日历 ---------------- */

	private buildCalendar(agg: MonthAgg, year: number, month: number): HTMLElement {
		const data = this.plugin.store.data;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;
		const weekStart = data.settings.weekStart;
		const today = todayISO();

		const wrap = el("div", { cls: "lg-main" });

		if (this.filterCategoryId) {
			const cat = this.plugin.store.category(this.filterCategoryId);
			if (!cat) this.filterCategoryId = null;
			else {
				const bar = el("div", { cls: "lg-filter-bar" });
				bar.appendChild(el("span", { cls: "lg-dot", style: { "--dot": cat.color } }));
				bar.appendChild(el("span", { text: `只显示「${cat.name}」` }));
				const clearBtn = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "清除筛选" });
				clearBtn.addEventListener("click", () => {
					this.filterCategoryId = null;
					this.render();
				});
				bar.appendChild(clearBtn);
				wrap.appendChild(bar);
			}
		}

		const head = el("div", { cls: "lg-week-head" });
		weekdayLabel(weekStart).forEach((label, i) => {
			const wd = (i + weekStart) % 7;
			head.appendChild(el("div", { cls: "lg-week-cell" + (wd === 0 || wd === 6 ? " is-weekend" : ""), text: label }));
		});
		wrap.appendChild(head);

		const grid = el("div", { cls: "lg-grid" });
		const cells = monthGrid(year, month, weekStart);
		const dailyBudget = agg.budget > 0 ? agg.budget / daysInMonth(year, month) : 0;
		const weekRange = currentWeekRange(weekStart);
		const byDay = dayItemsMap(data, this.plugin.moduleOn("trip"));

		cells.forEach((cell) => {
			const cellEl = el("div", { cls: "lg-cell", attr: { "data-date": cell.date } });
			if (!cell.inMonth) cellEl.addClass("is-out");
			if (cell.date === today) cellEl.addClass("is-today");
			const wd = new Date(cell.date + "T00:00:00").getDay();
			if (wd === 0 || wd === 6) cellEl.addClass("is-weekend");
			if (cell.date > today) cellEl.addClass("is-future");
			if (cell.date >= weekRange[0] && cell.date <= weekRange[1]) cellEl.addClass("is-current-week");

			let items = (byDay.get(cell.date) || []).slice();
			if (!data.settings.showIncomeInCalendar) items = items.filter((it) => it.entry.kind === "expense");
			if (this.filterCategoryId) items = items.filter((it) => it.entry.categoryId === this.filterCategoryId);

			const headEl = el("div", { cls: "lg-cell-head" });
			headEl.appendChild(el("span", { cls: "lg-daynum", text: String(cell.day) }));
			const totalEl = el("span", { cls: "lg-daytotal" });
			// 出差垫付照旧画在格子里，但不进当天合计 —— 那笔钱公司会还。
			// 已经到账的叫「已报」，还在等报销的叫「待报」，两种都不算。
			const advancedTotal = items.reduce((s, it) => s + (it.advanced && it.entry.kind === "expense" ? it.amount : 0), 0);
			const pendingTotal = items.reduce((s, it) => s + (it.pending && it.entry.kind === "expense" ? it.amount : 0), 0);
			const total = items.reduce(
				(s, it) => s + (it.entry.kind === "expense" && !it.advanced && !it.pending ? it.amount : 0),
				0
			);
			const inc = items.reduce((s, it) => s + (it.entry.kind === "income" ? it.amount : 0), 0);
			const skipped: string[] = [];
			if (advancedTotal > 0) skipped.push(`已报销的垫付 ${fmtMoney(advancedTotal, cur, dec)}`);
			if (pendingTotal > 0) skipped.push(`待报销的垫付 ${fmtMoney(pendingTotal, cur, dec)}`);
			if (skipped.length) totalEl.setAttribute("title", `不含${skipped.join("、")}（出差垫付，报回来才算）`);
			if (total > 0) {
				totalEl.setText(fmtMoney(total, cur, dec));
				if (dailyBudget && total > dailyBudget && data.settings.dailyBudgetHint) totalEl.addClass("is-over");
			} else if (inc > 0) {
				totalEl.setText("+" + fmtMoney(inc, cur, dec));
				totalEl.addClass("is-income");
			} else if (total < 0) {
				// 净额账（打牌）赢了的那一天：支出被抵成负数，这天其实是进账
				totalEl.setText("+" + fmtMoney(-total, cur, dec));
				totalEl.addClass("is-income");
			} else if (inc < 0) {
				// 反过来：净额记的收入那天净输，钱是出去的
				totalEl.setText(fmtMoney(inc, cur, dec));
				totalEl.addClass("is-expense");
			} else if (pendingTotal > 0) {
				// 这一天只有待报销的垫付：合计位写「待报 ¥688」，
				// 空着会让人以为这天没记东西 —— 钱是花了的，只是公司会还
				totalEl.setText(`待报 ${fmtMoney(pendingTotal, cur, dec)}`);
				totalEl.addClass("is-pending");
			}
			headEl.appendChild(totalEl);
			cellEl.appendChild(headEl);

			const itemsEl = el("div", { cls: "lg-cell-items" });
			items.forEach((it) => itemsEl.appendChild(this.buildChip(it, cur, dec)));
			cellEl.appendChild(itemsEl);

			const addBtn = el("button", { cls: "lg-cell-add", attr: { type: "button", title: "记一笔" }, text: "＋" });
			addBtn.addEventListener("click", (ev) => {
				ev.stopPropagation();
				this.plugin.openEntry({ date: cell.date });
			});
			cellEl.appendChild(addBtn);

			cellEl.addEventListener("click", (ev) => {
				if (this.swallowClick) return;
				if ((ev.target as HTMLElement).closest(".lg-chip")) return;
				this.plugin.openEntry({ date: cell.date });
			});

			grid.appendChild(cellEl);
		});
		wrap.appendChild(grid);

		const foot = el("div", { cls: "lg-cal-foot" });
		foot.appendChild(el("span", { text: `点任意一天记一笔 · 拖动记录可以换日子 · ← → 切换月份` }));
		wrap.appendChild(foot);

		return wrap;
	}

	private buildChip(item: DayItem, cur: string, dec: number): HTMLElement {
		const e = item.entry;
		const cat = this.plugin.store.category(e.categoryId);
		const spread = !!e.spread;
		const chip = el("div", {
			cls:
				"lg-chip" +
				(e.kind === "income" ? " is-income" : "") +
				(spread ? " is-spread" : "") +
				(item.advanced ? " is-advanced" : item.pending ? " is-pending" : "") +
				(this.hitId === e.id ? " is-hit" : ""),
			attr: { "data-entry-id": e.id }
		});
		chip.style.setProperty("--chip", cat?.color || "#9AA0A6");
		const titleParts = [cat?.name, e.note, e.memo].filter(Boolean).join(" · ");
		// 临时支出的金额是净额（买价 − 回收价），格子里只放一个数，来龙去脉放 title
		const titleLines = [titleParts];
		if (spread) titleLines.push(`第 ${item.index}/${item.count} 次 · 每次 ${fmtMoney(item.amount, cur, dec)}，整笔 ${fmtMoney(e.amount, cur, dec)}`);
		// 多条明细的那一笔：格子放整条的钱，里面是哪几项写进 title
		if (item.items?.length) {
			const names = item.items.map((it) => `${it.note || "—"} ${fmtMoney(it.amount, cur, dec)}`).join("、");
			const netted = item.items.some((it) => it.amount < 0);
			titleLines.push(
				`🧾 里面 ${item.items.length} 项：${names}（${netted ? "有进有出，按净额算" : "合计"} ${fmtMoney(item.amount, cur, dec)}）`
			);
		}
		if (e.temp) {
			titleLines.push(
				`🧾 回收：买 ${fmtMoney(e.amount, cur, dec)} − 回收 ${fmtMoney(e.resale || 0, cur, dec)} ＝ 实际 ${fmtMoney(item.amount, cur, dec)}`
			);
		}
		if (item.advanced) {
			titleLines.push(`🧳 出差垫付：已经报销，不计入你的支出（核销在「出差」页）`);
		} else if (item.pending) {
			titleLines.push(`🧳 出差垫付：还没报回来，先不计入支出（报销到账后在「出差」页核销）`);
		}
		chip.setAttribute("title", titleLines.filter(Boolean).join("\n"));
		// 出差垫付：别再用圆点占位，直接挂个「已报 / 待报」，一眼看出为什么它不算当天合计
		if (item.advanced) chip.appendChild(el("span", { cls: "lg-chip-adv", text: "已报" }));
		else if (item.pending) chip.appendChild(el("span", { cls: "lg-chip-adv is-pending", text: "待报" }));
		// 分次的用一个小小的 ⟳ 顶掉圆点：格子里本来就窄，虚线边 + 这个符号已经说明它是摊开的一次，
		// 「第几次 / 共几次」放进 title，不跟名字抢地方
		else if (spread) chip.appendChild(el("span", { cls: "lg-chip-loop", text: "⟳" }));
		// 会出掉的用 ↩：这笔钱以后能抵回来一部分（这一步属于进阶模块，模块关着就不标）
		else if (e.temp && this.plugin.moduleOn("resale")) chip.appendChild(el("span", { cls: "lg-chip-loop", text: "↩" }));
		// 多条明细的一笔：用 🧾 顶掉圆点，一眼看出这条里面是一串零碎
		else if (item.items?.length) chip.appendChild(el("span", { cls: "lg-chip-ico", text: "🧾" }));
		else if (e.icon) chip.appendChild(el("span", { cls: "lg-chip-ico", text: e.icon }));
		else chip.appendChild(el("span", { cls: "lg-chip-dot" }));
		chip.appendChild(el("span", { cls: "lg-chip-name", text: e.note || cat?.name || "记录" }));
		// 有备注的加一个小小的书签角，扫一眼就知道这条里面有明细
		if (e.memo) chip.appendChild(el("span", { cls: "lg-chip-memo", text: "✎" }));
		// 负数的这一次：净额账里方向相反的那一场（赢了的那天记在支出上、输了的那天记在收入上），
		// 别在负号前面再拼一个「+」
		const amt = item.amount;
		chip.appendChild(
			el("span", {
				cls: "lg-chip-amt" + (amt < 0 ? " is-credit" : ""),
				text: (e.kind === "income" && amt > 0 ? "+" : "") + fmtMoney(amt, cur, dec)
			})
		);
		chip.addEventListener("click", (ev) => {
			ev.stopPropagation();
			if (this.swallowClick) return;
			this.plugin.openEntry({ entry: e });
		});
		// 分次的那几次不允许拖：拖走一次会把整组的起点弄乱，想改去弹窗里改
		if (!spread) chip.addEventListener("pointerdown", (ev) => this.startDrag(ev, e, chip));
		// 右键：复制一笔 / 复制到下周 / 拆开 / 删除（固定开支每周复制很省事）
		attachEntryMenu(this.plugin, chip, () => e);
		return chip;
	}

	/* ---------------- 拖着记录换日子 ---------------- */

	private startDrag(ev: PointerEvent, e: Entry, chip: HTMLElement): void {
		if (ev.button !== 0 || this.drag) return;
		this.drag = { id: e.id, date: e.date, el: chip, startX: ev.clientX, startY: ev.clientY, offX: 0, offY: 0, active: false };
		// 抓住指针，这样松手在窗口外面也能收到 pointerup，不会卡在拖拽状态
		try {
			chip.setPointerCapture(ev.pointerId);
		} catch {
			/* 某些环境不支持，忽略 */
		}

		const move = (me: PointerEvent) => this.onDragMove(me);
		const end = (ue: PointerEvent) => {
			activeDocument.removeEventListener("pointermove", move);
			activeDocument.removeEventListener("pointerup", end);
			activeDocument.removeEventListener("pointercancel", end);
			void ue;
			this.endDrag();
		};
		activeDocument.addEventListener("pointermove", move);
		activeDocument.addEventListener("pointerup", end);
		activeDocument.addEventListener("pointercancel", end);
	}

	private onDragMove(ev: PointerEvent): void {
		const d = this.drag;
		if (!d) return;

		if (!d.active) {
			// 超过 5px 才算拖，否则老老实实当一次点击
			if (Math.abs(ev.clientX - d.startX) < 5 && Math.abs(ev.clientY - d.startY) < 5) return;
			d.active = true;
			const rect = d.el.getBoundingClientRect();
			d.offX = d.startX - rect.left;
			d.offY = d.startY - rect.top;
			const ghost = d.el.cloneNode(true) as HTMLElement;
			ghost.addClass("lg-chip-ghost");
			ghost.style.width = `${rect.width}px`;
			activeDocument.body.appendChild(ghost);
			this.ghost = ghost;
			d.el.addClass("is-dragging");
			activeDocument.body.addClass("lg-dragging-chip");
		}

		if (this.ghost) {
			this.ghost.style.left = `${ev.clientX - d.offX}px`;
			this.ghost.style.top = `${ev.clientY - d.offY}px`;
		}
		this.markDrop(ev.clientX, ev.clientY);
		this.autoScroll(ev.clientY);
	}

	private markDrop(x: number, y: number): void {
		const d = this.drag;
		if (!d) return;
		const hit = activeDocument.elementFromPoint(x, y) as HTMLElement | null;
		const cell = (hit?.closest(".lg-cell") as HTMLElement | null) || null;
		const next = cell && cell.dataset.date !== d.date ? cell : null;
		if (next === this.dropCell) return;
		this.dropCell?.removeClass("is-drop-target");
		this.dropCell = next;
		this.dropCell?.addClass("is-drop-target");
	}

	/** 日历装不下时（小窗口），拖到上下边缘自动滚 */
	private autoScroll(clientY: number): void {
		const box = this.contentEl.querySelector<HTMLElement>(".lg-main");
		if (!box) return;
		const r = box.getBoundingClientRect();
		const edge = 48;
		if (clientY < r.top + edge) box.scrollTop -= 12;
		else if (clientY > r.bottom - edge) box.scrollTop += 12;
	}

	private endDrag(): void {
		const d = this.drag;
		this.drag = null;
		if (!d || !d.active) return;

		this.swallowClick = true;
		window.setTimeout(() => (this.swallowClick = false), 150);

		const target = this.dropCell;
		this.dropCell = null;
		target?.removeClass("is-drop-target");
		this.ghost?.remove();
		this.ghost = null;
		d.el.removeClass("is-dragging");
		activeDocument.body.removeClass("lg-dragging-chip");

		if (!target) return;
		const date = target.dataset.date;
		if (!date || date === d.date) return;
		// 拖到格子外的月份也要跟着走，store 会自己算月份
		if (this.plugin.store.moveEntryToDate(d.id, date)) {
			new Notice(`挪到 ${date.replace(/-/g, "/")} 了`);
		}
	}

	/* ---------------- 右侧汇总 ---------------- */

	private buildSide(agg: MonthAgg): HTMLElement {
		const data = this.plugin.store.data;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;
		const side = el("aside", { cls: "lg-side" });

		/* 订阅 / 储值卡 / 回收放最上面：它们管的是「别忘了续费、别让卡过期、别忘了能卖钱」，
		   比看账更急。三个开关各自独立，全关才整块不画 */
		if (this.plugin.moduleOn("recur") || this.plugin.moduleOn("card") || this.plugin.moduleOn("resale")) {
			side.appendChild(this.buildRecurBoard());
		}

		/* 概览 */
		const card = el("div", { cls: "lg-card" });
		const head = el("div", { cls: "lg-card-head" });
		head.appendChild(el("h3", { text: "本月概览" }));
		head.appendChild(el("span", { cls: "lg-card-sub", text: monthLabel(agg.key) }));
		card.appendChild(head);

		const rows = el("div", { cls: "lg-stat-list" });
		// 出差单：这个月有没有核销掉的垫付 / 只算净额的收入。数字本身已经按净额聚合了，
		// 这里只补一句「为什么比流水少」，不然对不上会以为是漏记
		const acct = tripAccounting(data, this.plugin.moduleOn("trip"));
		const advancedHere = data.entries
			.filter((e) => e.kind === "expense" && e.month === agg.key && acct.advanced.has(e.id))
			.reduce((s, e) => s + netOf(e), 0);
		const nettedHere = data.entries
			.filter((e) => e.kind === "income" && e.month === agg.key && acct.incomeNet.has(e.id))
			.reduce((s, e) => s + (e.amount - (acct.incomeNet.get(e.id) as number)), 0);
		const expRow = statRow("支出", fmtMoney(agg.expense, cur, dec), "is-expense");
		if (advancedHere > 0) expRow.setAttribute("title", `已扣掉已报销的出差垫付 ${fmtMoney(advancedHere, cur, dec)}`);
		rows.appendChild(expRow);
		// 还挂在「待报销」里的垫付：钱已经花出去了，只是公司还没还 ——
		// 不写这一行，支出比流水少一截，看着像漏记了
		const pend = pendingReimb(data, agg.key, this.plugin.moduleOn("trip"));
		if (pend.total > 0) {
			rows.appendChild(
				el("div", {
					cls: "lg-stat-sub",
					// 只含垫付：补贴本来就没发过，不算「少算了支出」。
					// 别和「出差」页那个「待报销」（应报 − 已到账，含补贴）混成一个数
					attr: {
						title: `这几笔标了「出差待报销」，先没算进支出。这个数只含垫付 —— 补贴本来就还没发，不是漏算。报销到账后挂进报销单核销，这行就消掉了`
					},
					text: `其中 ${fmtMoney(pend.total, cur, dec)}（${pend.count}笔）是出差垫付，待报销`
				})
			);
		}
		const incRow = statRow("收入", fmtMoney(agg.income, cur, dec), "is-income");
		if (nettedHere > 0) incRow.setAttribute("title", `到账全额 ${fmtMoney(agg.income + nettedHere, cur, dec)}，其中 ${fmtMoney(nettedHere, cur, dec)} 是垫付回收，净收入 ${fmtMoney(agg.income, cur, dec)}`);
		rows.appendChild(incRow);
		rows.appendChild(statRow("结余", fmtMoney(agg.net, cur, dec), agg.net >= 0 ? "is-income" : "is-expense", true));
		card.appendChild(rows);

		/* 预算 */
		const budgetBox = el("div", { cls: "lg-budget" });
		// 预算模块关掉：整块不画。数据照旧算，「结余」那一行不受影响 —— 关的是展示，不是口径
		if (!this.plugin.moduleOn("budget")) budgetBox.addClass("lg-mod-off");
		const budget = agg.budget;
		// 月初就说了「这个月不用管预算」：不画进度条，也不提示超支，只留个入口能改回来
		const budgetSkipped = this.plugin.store.data.budgetSkip?.[agg.key] === true;
		if (budgetSkipped) {
			const tip = el("div", { cls: "lg-budget-skip", attr: { title: "点一下改" } });
			tip.appendChild(el("div", { cls: "lg-budget-skip-t", text: "本月不算预算" }));
			tip.appendChild(el("div", { cls: "lg-budget-skip-s", text: "不判断超支，也不进年度年度结余" }));
			tip.addEventListener("click", () => new BudgetTableModal(this.app, this.plugin, agg.year, agg.key).open());
			budgetBox.appendChild(tip);
		} else if (budget > 0) {
			const used = pct(agg.expense, budget);
			const over = agg.expense > budget;
			const top = el("div", { cls: "lg-budget-top" });
			const label = el("span", { cls: "lg-budget-label" });
			label.appendChild(el("span", { text: "预算 " }));
			label.appendChild(el("b", { text: fmtMoney(budget, cur, dec) }));
			top.appendChild(label);
			top.appendChild(el("span", { cls: "lg-budget-pct" + (over ? " is-over" : ""), text: `${Math.round((agg.expense / budget) * 100)}%` }));
			budgetBox.appendChild(top);

			const bar = el("div", { cls: "lg-bar" });
			const fill = el("i", { cls: over ? "is-over" : used > 80 ? "is-warn" : "" });
			fill.style.width = `${Math.min(100, used)}%`;
			bar.appendChild(fill);
			budgetBox.appendChild(bar);

			const remaining = budget - agg.expense;
			const foot = el("div", { cls: "lg-budget-foot" });
			foot.appendChild(
				el("span", {
					text: over
						? `已超支 ${fmtMoney(-remaining, cur, dec)}`
						: `还可花 ${fmtMoney(remaining, cur, dec)}`
				})
			);
			budgetBox.appendChild(foot);

			const now = new Date();
			const isCurrent = agg.key === todayISO().slice(0, 7);
			const left = isCurrent ? daysInMonth(agg.year, agg.month) - now.getDate() + 1 : 0;
			if (isCurrent && !over && left > 0) {
				budgetBox.appendChild(el("div", { cls: "lg-budget-hint", text: `剩 ${left} 天 · 每天约 ${fmtMoney(remaining / left, cur, dec)}` }));
			}
			if (isCurrent && over) {
				budgetBox.appendChild(el("div", { cls: "lg-budget-hint is-over", text: "这个月超预算了，接下来省着点" }));
			}

			// 超支原因：写下来才知道钱从哪个洞漏的。没写就给个入口，别让它永远是空白
			if (over) {
				const reason = this.plugin.store.budgetNoteOf(agg.key);
				if (reason) {
					const why = el("div", { cls: "lg-budget-why", attr: { title: "点一下改" } });
					why.appendChild(el("span", { cls: "lg-budget-why-k", text: "超支原因" }));
					why.appendChild(el("span", { cls: "lg-budget-why-v", text: reason }));
					why.addEventListener("click", () =>
						new BudgetTableModal(this.app, this.plugin, agg.year, agg.key, "note").open()
					);
					budgetBox.appendChild(why);
				} else {
					const why = el("button", { cls: "lg-btn lg-btn-link lg-budget-why-add", attr: { type: "button" }, text: "＋ 记下超支原因" });
					why.addEventListener("click", () => new BudgetTableModal(this.app, this.plugin, agg.year, agg.key, "note").open());
					budgetBox.appendChild(why);
				}
			}
		} else {
			const setBtn = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-block", attr: { type: "button" }, text: "设置本月预算" });
			setBtn.addEventListener("click", () => new BudgetTableModal(this.app, this.plugin, agg.year, agg.key).open());
			budgetBox.appendChild(setBtn);
		}
		card.appendChild(budgetBox);

		const meta = el("div", { cls: "lg-meta" });
		const avg = agg.activeDays ? agg.expense / agg.activeDays : 0;
		meta.setText(`${agg.count} 笔 · 记账日均 ${fmtMoney(avg, cur, dec)}`);
		card.appendChild(meta);
		side.appendChild(card);

		/* 分类 */
		const catCard = el("div", { cls: "lg-card" });
		const catHead = el("div", { cls: "lg-card-head" });
		catHead.appendChild(el("h3", { text: "支出分类" }));
		catHead.appendChild(el("span", { cls: "lg-card-sub", text: `${agg.byCategory.length} 类` }));
		catCard.appendChild(catHead);

		if (!agg.byCategory.length) {
			catCard.appendChild(el("div", { cls: "lg-empty-desc", text: "本月还没有支出记录" }));
		} else {
			const max = agg.byCategory[0].amount || 1;
			const list = el("div", { cls: "lg-cat-list" });
			agg.byCategory.slice(0, 8).forEach((item) => {
				const row = el("div", { cls: "lg-cat-row" + (this.filterCategoryId === item.id ? " is-active" : "") });
				row.appendChild(el("span", { cls: "lg-dot", style: { "--dot": item.color } }));
				const main = el("div", { cls: "lg-cat-main" });
				const top = el("div", { cls: "lg-cat-top" });
				top.appendChild(el("span", { cls: "lg-cat-name", text: item.name }));
				top.appendChild(el("span", { cls: "lg-cat-amount", text: fmtMoney(item.amount, cur, dec) }));
				main.appendChild(top);
				const bar = el("div", { cls: "lg-cat-bar" });
				const fill = el("i");
				fill.style.width = `${Math.max(2, (item.amount / max) * 100)}%`;
				fill.style.background = item.color;
				bar.appendChild(fill);
				main.appendChild(bar);
				row.appendChild(main);
				row.appendChild(el("span", { cls: "lg-cat-pct", text: `${Math.round((item.amount / (agg.expense || 1)) * 100)}%` }));
				if (item.id === LOSS_CAT_ID) {
					// 亏损不是真分类，点进去也筛不出记录 —— 别让它看着能点
					row.addClass("is-static");
					row.setAttribute("title", "买贵了 / 收少了的那部分。不进现金流，但算在这个月的支出和预算里");
				} else {
					row.addEventListener("click", () => {
						this.filterCategoryId = this.filterCategoryId === item.id ? null : item.id;
						this.render();
					});
				}
				list.appendChild(row);
			});
			catCard.appendChild(list);
		}
		side.appendChild(catCard);

		/* 支出排名前 5 */
		side.appendChild(this.buildTop5(agg));

		/* 收入 */
		const incCard = el("div", { cls: "lg-card" });
		const incHead = el("div", { cls: "lg-card-head" });
		incHead.appendChild(el("h3", { text: "本月收入" }));
		incHead.appendChild(
			iconBtn("plus", "记一笔收入", () => this.plugin.openEntry({ kind: "income", date: agg.key }), "lg-icon-btn lg-icon-btn-sm")
		);
		incCard.appendChild(incHead);

		const incomes = data.entries
			.filter((e) => e.month === agg.key && e.kind === "income")
			.sort((a, b) => b.amount - a.amount);
		if (!incomes.length) {
			incCard.appendChild(el("div", { cls: "lg-empty-desc", text: "还没有记录收入，点右上角 ＋ 添加" }));
		} else {
			const list = el("div", { cls: "lg-inc-list" });
			const tripByIncome = new Map<string, ReturnType<typeof tripRows>[number]>();
			for (const r of tripRows(data)) for (const e of r.incomes) tripByIncome.set(e.id, r);
			incomes.forEach((e) => {
				const cat = this.plugin.store.category(e.categoryId);
				const row = el("div", {
					cls: "lg-inc-row" + (this.hitId === e.id ? " is-hit" : ""),
					attr: { "data-entry-id": e.id }
				});
				row.appendChild(el("span", { cls: "lg-dot", style: { "--dot": cat?.color || "#3FA37A" } }));
				const nameBox = el("span", { cls: "lg-inc-namebox" });
				nameBox.appendChild(el("span", { cls: "lg-inc-name", text: (e.icon ? e.icon + " " : "") + (e.note || cat?.name || "收入") }));
				const net = acct.incomeNet.get(e.id);
				const trip = tripByIncome.get(e.id);
				if (net !== undefined) {
					const back = Math.round((e.amount - net) * 100) / 100;
					nameBox.appendChild(
						el("span", {
							cls: "lg-inc-trip",
							attr: { title: `「${trip?.trip.name || "出差"}」到账 ${fmtMoney(e.amount, cur, dec)}，其中 ${fmtMoney(back, cur, dec)} 是垫付回收，净收入 ${fmtMoney(net, cur, dec)}` },
							text: `🧳 垫付回收 ${fmtMoney(back, cur, dec)} · 净 ${fmtMoney(net, cur, dec)}`
						})
					);
				}
				row.appendChild(nameBox);
				row.appendChild(el("span", { cls: "lg-inc-amt", text: "+" + fmtMoney(e.amount, cur, dec) }));
				row.addEventListener("click", () => this.plugin.openEntry({ entry: e }));
				list.appendChild(row);
			});
			incCard.appendChild(list);
		}
		side.appendChild(incCard);

		return side;
	}

	/** 本月最贵的 5 笔 —— 这个月钱都砸哪儿了 */
	private buildTop5(agg: MonthAgg): HTMLElement {
		const data = this.plugin.store.data;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;

		const card = el("div", { cls: "lg-card" });
		const head = el("div", { cls: "lg-card-head" });
		head.appendChild(el("h3", { text: "支出排名前 5" }));
		head.appendChild(el("span", { cls: "lg-card-sub", text: agg.expenseCount ? `${agg.expenseCount} 笔里最贵的` : monthLabel(agg.key) }));
		card.appendChild(head);

		// 按「摊到本月的金额」排名：分次记录 9 月也在这儿露脸，不会只在付款那个月出现
		const top = entryShares(data)
			.filter((s) => s.month === agg.key && s.entry.kind === "expense")
			.sort((a, b) => b.amount - a.amount)
			.slice(0, 5);

		if (!top.length) {
			card.appendChild(el("div", { cls: "lg-empty-desc", text: "本月还没有支出记录" }));
			return card;
		}

		const max = top[0].amount || 1;
		const list = el("div", { cls: "lg-top5" });
		top.forEach((sh, i) => {
			const e = sh.entry;
			const cat = this.plugin.store.category(e.categoryId);
			const color = cat?.color || "#9AA0A6";
			const row = el("div", { cls: "lg-top5-row" });
			row.style.setProperty("--cat", color);

			// 背景里那条淡色条 = 相对第一名的比例，不占额外行高
			const fill = el("i", { cls: "lg-top5-fill" });
			fill.style.width = `${Math.max(4, (sh.amount / max) * 100)}%`;
			row.appendChild(fill);

			row.appendChild(el("span", { cls: "lg-top5-rank", text: String(i + 1) }));
			row.appendChild(el("span", { cls: "lg-top5-name", text: (e.icon ? e.icon + " " : "") + (e.note || cat?.name || "记录") }));
			row.appendChild(el("span", { cls: "lg-top5-amt", text: fmtMoney(sh.amount, cur, dec) }));
			row.appendChild(
				el("span", {
					cls: "lg-top5-sub",
					text: e.spread
						? `${cat?.name || "未分类"} · 分 ${e.spread.count} 次`
						: `${cat?.name || "未分类"} · ${e.precision === "day" ? e.date.slice(5).replace("-", "/") : "整月"}`
				})
			);
			row.setAttribute("title", e.spread ? `整笔 ${fmtMoney(e.amount, cur, dec)}，本月摊到 ${fmtMoney(sh.amount, cur, dec)}` : "点一下改这笔");
			row.addEventListener("click", () => this.plugin.openEntry({ entry: e }));
			list.appendChild(row);
		});
		card.appendChild(list);

		return card;
	}
}

function statRow(label: string, value: string, cls: string, strong = false): HTMLElement {
	const row = el("div", { cls: "lg-stat-row" + (strong ? " is-strong" : "") });
	row.appendChild(el("span", { cls: "lg-stat-label", text: label }));
	row.appendChild(el("span", { cls: `lg-stat-value ${cls}`, text: value }));
	return row;
}

/** 本周的起止日期，用于在月历里轻轻标出「这周」 */
function currentWeekRange(weekStart: 0 | 1): [string, string] {
	const today = new Date(todayISO() + "T00:00:00");
	const offset = (today.getDay() - weekStart + 7) % 7;
	const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
	const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
	return [todayISO(start), todayISO(end)];
}


