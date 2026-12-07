import { ItemView, Notice, WorkspaceLeaf, setIcon } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import { VIEW_TYPE_LIST } from "../constants";
import type { Entry, ListFilter } from "../types";
import { lossOf, netOf, projectRows, tripRows } from "../selectors";
import { allMarks, markById } from "../marks";
import type { ProjectRow, TripRow } from "../selectors";
import { fmtMoney, saneDate, todayISO } from "../utils";
import {capturePageScroll, clear, dot, el, iconBtn } from "./dom";
import { buildToolbar } from "./toolbar";
import { BatchEditModal } from "./batch-modal";
import { ConfirmModal } from "./modals";
import { attachEntryMenu } from "./entry-menu";
import { MergeSpreadModal } from "./merge-spread-modal";
import { MergeItemsModal } from "./merge-items-modal";
import { ProjectModal } from "./project-modal";
import { ProjectSetModal } from "./project-set";
import { tripSettleBlock } from "./trip-settle";

const CHUNK = 200;

/**
 * 明细 = 一张能筛、能框选、能批量改的表。
 * 月历适合「记」，这张表适合「收拾」：把导进来的一堆零散分类归拢、把日期挪对。
 */
export class ListView extends ItemView {
	private unsub?: () => void;

	/** 拖拽框选 */
	private dragging = false;
	private anchor: number | null = null;
	private lastIdx: number | null = null;
	/** 拖拽过程中鼠标最后停在哪一行，松手后用它作为 shift 连选的起点 */
	private hoverIdx: number | null = null;
	private detachDrag?: () => void;

	private selected = new Set<string>();
	private rows: Entry[] = [];
	private visible = CHUNK;
	private sort = { key: "date" as "date" | "amount", desc: true };
	private qTimer: number | null = null;
	/** 筛选项里的搜索框是不是正在被用着 —— 整页重画后要抢回焦点 */
	private qFocused = false;
	/** 「自定义」那两个日期框里，哪一个正在被敲 —— 这时候不能整页重画 */
	private dateFocus: "from" | "to" | null = null;
	/** 打字期间被推迟的那次整页重画，等这一格离开再补上 */
	private pendingRender = false;
	private listHost: HTMLElement | null = null;
	private statEl: HTMLElement | null = null;
	/** 明细页顶部的「项目」：哪几件是展开的。只存在内存里，切走再回来恢复原样 */
	private expandedProjects = new Set<string>();

	private bodyEl: HTMLElement | null = null;
	private selBarEl: HTMLElement | null = null;
	private selCountEl: HTMLElement | null = null;
	private selSumEl: HTMLElement | null = null;

	constructor(leaf: WorkspaceLeaf, private plugin: FinanceLedgerPlugin) {
		super(leaf);
	}

	getViewType(): string {
		return VIEW_TYPE_LIST;
	}

	getDisplayText(): string {
		return "财务账本 · 明细";
	}

	getIcon(): string {
		return "list";
	}

	async onOpen(): Promise<void> {
		this.containerEl.addClass("lg-container");
		this.contentEl.addClass("lg-view");
		this.unsub = this.plugin.store.subscribe(() => this.render());
		this.render();
	}

	async onClose(): Promise<void> {
		this.unsub?.();
		this.detachDrag?.();
		if (this.qTimer) window.clearTimeout(this.qTimer);
	}

	private get filter(): ListFilter {
		if (!this.plugin.ui.list) {
			this.plugin.ui.list = { kind: "all", cats: [], marks: [], preset: "all", from: "", to: "", q: "" };
		}
		if (!Array.isArray(this.plugin.ui.list.marks)) this.plugin.ui.list.marks = [];
		return this.plugin.ui.list;
	}

	/* ---------------- 渲染 ---------------- */

	render(): void {
		// 没授权就只画提示卡（LICENSE_ENFORCE 关着时这里永远放行）
		// 有人正在日期框里敲字（比如自动保存刚好在这一刻 notify 了一下）：
		// 整页重画会把那一格换掉 —— 光标没了、刚敲的半截年份也丢了。
		// 这种时候只把表格和数据刷一遍，等这一格离开再补完整的一次。
		if (this.dateFocus) {
			this.pendingRender = true;
			this.refreshList();
			return;
		}
		this.pendingRender = false;

		this.detachDrag?.();
		this.detachDrag = undefined;

		const c = this.contentEl;
		const restoreScroll = capturePageScroll(c);
		clear(c);
		const data = this.plugin.store.data;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;
		const rows = this.filtered();
		this.rows = rows;
		this.pruneSelection();

		c.appendChild(
			buildToolbar(this.plugin, this.leaf, "list", {
				title: "全部记录",
				onAdd: () => this.plugin.openEntry({ date: todayISO() }),
				onSearch: () => this.plugin.openSearch()
			})
		);

		const page = el("div", { cls: "lg-page lg-list-page" });
		page.appendChild(this.buildProjects(cur, dec));
		page.appendChild(this.buildFilterBar(rows, cur, dec));

		// 表格单独一个容器：改日期范围时只重画这里面，筛选条（和正在敲的日期框）保持不动。
		// 整页重画会把用户正打字的那一格换掉，光标和刚敲的数字全丢 —— 年份就是这么变成 0022 的
		this.listHost = el("div", { cls: "lg-lhost" });
		page.appendChild(this.listHost);

		if (!data.entries.length) {
			const box = el("div", { cls: "lg-empty" });
			box.appendChild(el("div", { cls: "lg-empty-icon", text: "🗂" }));
			box.appendChild(el("div", { cls: "lg-empty-title", text: "还没有记录" }));
			box.appendChild(el("div", { cls: "lg-empty-desc", text: "先在「月」里记几笔，或者从设置里导入 CSV。" }));
			this.listHost.appendChild(box);
			this.bodyEl = null;
		} else {
			this.paintList();
		}

		c.appendChild(page); restoreScroll();
		// 选中栏浮在页面底部，不占布局高度 —— 否则一选中，表格整体往下跳，拖拽就选歪了
		c.appendChild(this.buildSelBar(cur, dec));
		this.paint();
	}

	/** 只重画表格（含「再显示 N 条」和页脚），筛选条一律不碰 */
	private paintList(): void {
		const host = this.listHost;
		if (!host) return;
		this.detachDrag?.();
		this.detachDrag = undefined;
		clear(host);

		const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
		const rows = this.rows;

		const table = el("div", { cls: "lg-ltable" });
		table.appendChild(this.buildHead());
		const body = el("div", { cls: "lg-lbody" });
		this.bodyEl = body;
		this.renderRows(body, rows, cur, dec);
		table.appendChild(body);
		host.appendChild(table);

		if (rows.length > this.visible) {
			const more = el("button", {
				cls: "lg-btn lg-btn-ghost lg-load-more",
				attr: { type: "button" },
				text: `再显示 ${Math.min(CHUNK, rows.length - this.visible)} 条（已显示 ${this.visible} / ${rows.length}）`
			});
			more.addEventListener("click", () => {
				this.visible += CHUNK;
				this.paintList();
			});
			host.appendChild(more);
		} else if (rows.length) {
			host.appendChild(
				el("div", {
					cls: "lg-list-foot",
					text: `共 ${rows.length} 条 · 点前面小方框可以挑着选（间隔的也行）· 按住鼠标往下拖可以连续框选`
				})
			);
		}

		this.bindDrag(body);
		this.paint();
	}

	/** 筛选条件改了一项：重算行、重画表格和「N 笔」那行统计 */
	private refreshList(): void {
		this.rows = this.filtered();
		this.pruneSelection();
		const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
		if (this.statEl) this.paintStat(this.statEl, this.rows, cur, dec);
		this.paintList();
	}

	private renderRows(body: HTMLElement, rows: Entry[], cur: string, dec: number): void {
		if (!rows.length) {
			body.appendChild(
				el("div", {
					cls: "lg-list-empty",
					text: "没有符合筛选条件的记录。"
				})
			);
			return;
		}
		const slice = rows.slice(0, this.visible);
		// 出差单只算一次：每行再去 tripRows 里翻一遍，200 行就是 200 次全表扫
		const tripRowsById = new Map(tripRows(this.plugin.store.data).map((r) => [r.trip.id, r]));
		slice.forEach((e, i) => body.appendChild(this.rowEl(e, i, cur, dec, tripRowsById)));
	}

	private rowEl(e: Entry, idx: number, cur: string, dec: number, tripRowsById: Map<string, TripRow>): HTMLElement {
		const cat = this.plugin.store.category(e.categoryId);
		// 订阅 / 刷卡 / 回收这些标记各有各的模块：关着就别再往每条记录上挂，
		// 不然免费版里满屏都是买不了也用不上的标签（激活之后自动回来）
		const subOn = this.plugin.moduleOn("recur");
		const cardOn = this.plugin.moduleOn("card");
		const resaleOn = this.plugin.moduleOn("resale");
		const row = el("div", {
			cls: "lg-lrow" + (e.kind === "income" ? " is-income" : ""),
			attr: { "data-id": e.id, "data-idx": String(idx) }
		});
		row.appendChild(el("span", { cls: "lg-lcheck" }));
		const dateCell = el("span", { cls: "lg-ldate" });
		dateCell.appendChild(el("span", { text: e.date }));
		if (e.precision === "month") dateCell.appendChild(el("span", { cls: "lg-ldate-m", text: "月" }));
		dateCell.setAttribute("title", e.precision === "month" ? "收入只记到月份" : e.date);
		row.appendChild(dateCell);

		const catCell = el("span", { cls: "lg-lcat" });
		catCell.appendChild(dot(cat?.color || "#9AA0A6"));
		catCell.appendChild(el("span", { cls: "lg-lcat-name", text: cat?.name || "未分类" }));
		row.appendChild(catCell);

		const nameCell = el("span", { cls: "lg-lnote" });
		const nameLine = el("span", { cls: "lg-lnote-name" });
		// 记号放在名字最前面，名字太长被截断时也还能看见。
		// 名字和颜色都从设置里的记号表取 —— 用户把「糟糕的支出」改成别的叫法，这里跟着变
		const def = markById(this.plugin.store.data.settings, e.mark);
		if (e.mark && def) {
			nameLine.appendChild(
				el("span", {
					cls: "lg-lnote-tag " + (def.kind === "expense" ? "is-bad" : "is-lucky"),
					attr: { title: def.name },
					text: def.name.length > 4 ? def.name.slice(0, 4) : def.name
				})
			);
		}
		// 抵进预算的收入：分类上勾了「算进预算池」的，标一个分类名 —— 这是辛苦钱，不是天上掉的。
		// 写死「兼职」的话，用户改了勾选就对不上
		if (e.kind === "income" && cat?.extra) nameLine.appendChild(el("span", { cls: "lg-lnote-tag is-extra", text: cat.name }));
		nameLine.appendChild(activeDocument.createTextNode((e.icon ? e.icon + " " : "") + (e.note || "—")));
		nameCell.appendChild(nameLine);
		if (e.memo) nameCell.appendChild(el("span", { cls: "lg-lnote-memo", text: e.memo }));
		// 自定义属性：一行小标签，值短的才铺出来 —— 用户加这两个字段就是为了在列表里一眼看到
		const custom = e.custom && Object.keys(e.custom).length ? e.custom : undefined;
		if (custom) {
			const line = el("span", { cls: "lg-lnote-custom" });
			for (const f of this.plugin.store.data.customFields) {
				const v = custom[f.id];
				if (v === undefined || v === "") continue;
				line.appendChild(
					el("span", { cls: "lg-lnote-custom-item", attr: { title: `${f.name}` }, text: `${f.name} ${v === true ? "✓" : v}` })
				);
			}
			if (line.childElementCount) nameCell.appendChild(line);
		}
		// 这笔归在哪件事上：同一个项目里的几笔散在不同月份，这里是唯一的线索
		const project = this.plugin.store.projectOfEntry(e.id);
		if (project) {
			nameCell.appendChild(
				el("span", { cls: "lg-lnote-project", attr: { title: "归在项目里，右上角「项目」栏可以看整件事的净支出" }, text: `🏷 ${project.name}` })
			);
		}
		// 出差单上的记录：垫付在到账后不算支出，到账只算净收入，这里标一下免得对不上。
		// 到账那条光写「出差 · 到账」没人看得出这趟到底报了多少，直接把整单的结账行摊开：
		// 垫付 / 补贴 / 应报 / 到账 / 净收入 / 多报少报，和报销单弹窗底部一模一样。
		const trip = this.plugin.moduleOn("trip") ? this.plugin.store.tripOfEntry(e.id) : undefined;
		if (trip) {
			const tr = tripRowsById.get(trip.id);
			nameCell.appendChild(
				el("span", {
					cls: "lg-lnote-project is-trip",
					attr: {
						title:
							e.kind === "income"
								? `这笔到账挂在「${trip.name}」上：垫付部分核销，只有净剩的算收入`
								: e.pendingReimb
									? `这笔垫付挂在「${trip.name}」上，标了「出差待报销」：先没算进支出，等报销到账再核销`
									: `这笔垫付挂在「${trip.name}」上：报销到账后不再计入你的支出`
					},
					text: `🧳 ${trip.name}${e.kind === "income" && !tr ? " · 到账" : e.kind === "expense" ? (e.pendingReimb ? " · 待报" : " · 垫付") : ""}`
				})
			);
			if (e.kind === "income" && tr) {
				nameCell.appendChild(tripSettleBlock(tr, cur, dec));
			}
		} else if (e.kind === "expense" && e.pendingReimb && this.plugin.moduleOn("trip")) {
			// 记的时候就勾了「出差待报销」、还没建单子：也得看得见，否则这条像凭空少算了
			nameCell.appendChild(
				el("span", {
					cls: "lg-lnote-project is-trip",
					attr: { title: "标了「出差待报销」：这笔先不算支出。报销到账后挂到报销单里核销，或者右键取消标记" },
					text: "🧳 出差待报销"
				})
			);
		}
		// 原因不再单独占一行：老记录的原因在读盘时已经并进备注，会跟备注一起显示
		if (e.spread) {
			const each = e.amount / e.spread.count;
			nameCell.appendChild(
				el("span", {
					cls: "lg-lnote-spread",
					text: `⟳ 分 ${e.spread.count} 次 · 每次 ${fmtMoney(each, cur, dec)}${e.spread.until ? ` · 到 ${e.spread.until}` : ""}`
				})
			);
		}
		if (e.sub && subOn) {
			// 订阅：把周期和折算写在同一行，不然一年一扣的 88VIP 看不出「其实每月都在花」
			const perMonth = e.sub === "month" ? e.amount : e.amount / 12;
			nameCell.appendChild(
				el("span", {
					cls: "lg-lnote-spread is-sub",
					text:
						e.sub === "year"
							? `🔁 每年扣 ${fmtMoney(e.amount, cur, dec)} · 折合每月 ${fmtMoney(perMonth, cur, dec)}`
							: `🔁 每月扣 ${fmtMoney(e.amount, cur, dec)}`
				})
			);
		}
		if (e.cardId && cardOn) {
			const card = this.plugin.store.card(e.cardId);
			if (card) {
				// 刷卡消费：写清楚钱是从哪张卡里出的，否则看不出「这笔不占现金」
				nameCell.appendChild(
					el("span", {
						cls: "lg-lnote-spread is-card",
						// 金额是本金，赠金抵掉的部分得写出来 —— 不然看这行会以为卡里少的钱对不上
						text: `🎫 ${card.name}${e.cardBonus ? ` · 赠金抵 ${fmtMoney(e.cardBonus, cur, dec)}` : ""}`
					})
				);
			}
		}
		if (e.temp && resaleOn) {
			// 临时支出：金额那栏已经是净额了，这一行负责说清「净额是怎么来的」
			const back = e.resale && e.resale > 0 ? e.resale : 0;
			nameCell.appendChild(
				el("span", {
					cls: "lg-lnote-spread is-temp",
					text: back
						? `🧾 回收 · 买 ${fmtMoney(e.amount, cur, dec)} − 回收 ${fmtMoney(back, cur, dec)} · 实际 ${fmtMoney(netOf(e), cur, dec)}`
						: `🧾 回收 · 回收价还没填，先按买价算`
				})
			);
		}
		{
			// 亏损：设置里开着才显示。填多少算多少 —— 不拿「现在值多少」倒推，
			// 正常贬值不是亏
			const gap = lossOf(e);
			const lossOn = this.plugin.store.data.settings.lossOn === true;
			if (gap > 0 && lossOn) {
				const inBudget = this.plugin.store.data.settings.lossInBudget !== false;
				nameCell.appendChild(
					el("span", {
						cls: "lg-lnote-spread is-gap",
						attr: {
							title: inBudget
								? "亏的钱不进现金流，但算进当月支出和预算"
								: "只记一笔，不算进支出和预算"
						},
						text: `亏 ${fmtMoney(gap, cur, dec)}${inBudget ? "（进预算）" : "（只记录）"}`
					})
				);
			}
		}
		if (e.items?.length) {
			// 一条记录里的小项：这是「一笔」花在哪了，不是几笔。点一下摊开看全
			const credit = e.items.some((it) => it.amount < 0);
			const line = el("span", { cls: "lg-lnote-spread is-items" });
			line.appendChild(activeDocument.createTextNode(`🧾 ${e.items.length} 项 · `));
			e.items.forEach((it, i) => {
				if (i) line.appendChild(activeDocument.createTextNode("、"));
				// 每一项各自不断行：摊开时只在项与项之间换行，别把「打车 ¥23」拆两半
				// 带负号的那几项是「钱回来了」：打牌赢的那场、退回来的钱，用收入色标出来
				const one = el("span", { cls: "lg-lnote-item" + (it.amount < 0 ? " is-credit" : "") });
				// 不是整条那天花的项：把日子写在自己前面，一眼看得出哪笔是哪天的
				// （只是记一下这事发生的日子；日历和统计还是按整条的日期算，不拆）
				if (it.date) one.appendChild(el("span", { cls: "lg-lnote-item-date", text: it.date.slice(5) }));
				one.appendChild(activeDocument.createTextNode(`${it.note || "—"} ${fmtMoney(it.amount, cur, dec)}`));
				if (it.amount < 0) one.setAttribute("title", "这一项是进账，抵掉同一笔里花出去的钱");
				line.appendChild(one);
			});
			line.setAttribute(
				"title",
				credit
					? `这几项有进有出，合计按净额算：${fmtMoney(e.amount, cur, dec)}（日历上整条落在 ${e.date}）`
					: `这一笔是 ${e.items.length} 项加起来的，整条落在 ${e.date}；点一下展开 / 收起`
			);
			line.addEventListener("click", (ev) => {
				ev.stopPropagation();
				line.classList.toggle("is-open");
			});
			nameCell.appendChild(line);
		}
		nameCell.setAttribute("title", [e.note, e.memo].filter(Boolean).join("\n"));
		row.appendChild(nameCell);
		const amtCell = el("span", {
			cls: "lg-lamt " + (e.kind === "income" ? "is-income" : "is-expense"),
			// 会出掉的写净额：这行金额得和月度统计、日历上的数字对得上
			text: (e.kind === "income" ? "+" : "") + fmtMoney(e.kind === "expense" ? netOf(e) : e.amount, cur, dec)
		});
		if (e.spread) amtCell.setAttribute("title", `这是整笔金额；日历和月度统计按 ${e.spread.count} 次摊开算`);
		if (e.items?.length) amtCell.setAttribute("title", `这一笔是 ${e.items.length} 项加起来的，合计 ${fmtMoney(e.amount, cur, dec)}`);
		if (e.temp) amtCell.setAttribute("title", `买价 ${fmtMoney(e.amount, cur, dec)}，出掉能回 ${fmtMoney(e.resale || 0, cur, dec)}，实际花掉 ${fmtMoney(netOf(e), cur, dec)}`);
		row.appendChild(amtCell);

		const edit = iconBtn("pencil", "编辑这一笔", () => this.plugin.openEntry({ entry: e }), "lg-icon-btn lg-lrow-edit");
		row.appendChild(edit);
		// 右键：复制一笔 / 复制到下周 / 拆开 / 删除
		attachEntryMenu(this.plugin, row, () => this.plugin.store.getEntry(e.id));
		return row;
	}

	/* ---------------- 项目 ---------------- */

	/**
	 * 明细页顶上那一栏：跨天的几笔支出归成一件事，报销抵在净支出里。
	 * 没有项目时也留着一条说明和「新建」—— 否则这个功能只藏在右键菜单里，没人会发现。
	 */
	private buildProjects(cur: string, dec: number): HTMLElement {
		const box = el("div", { cls: "lg-projects" });
		const head = el("div", { cls: "lg-projects-head" });
		const title = el("div", { cls: "lg-projects-title" });
		title.appendChild(el("span", { text: "项目" }));
		title.appendChild(el("span", { cls: "lg-projects-sub", text: "跨天的几笔归在一起 · 报销从净支出里抵" }));
		head.appendChild(title);

		// 明细页只列在用的项目；办完归档的收进「项目集」。
		// 入口摆在标题这一行右端，跟「新建」并排，不另外占一行
		const all = projectRows(this.plugin.store.data);
		const rows = all.filter((r) => r.project.archived !== true);
		const archived = all.length - rows.length;
		const setBtn = el("button", {
			cls: "lg-link-btn lg-link-btn-ico",
			attr: {
				type: "button",
				title: `项目集：所有项目都在这里${archived ? `（${archived} 个已归档）` : ""}`
			}
		});
		setIcon(setBtn, "folder-archive");
		setBtn.appendChild(el("span", { text: archived ? `项目集 ${archived}` : "项目集" }));
		setBtn.addEventListener("click", () => new ProjectSetModal(this.app, this.plugin, () => this.render()).open());
		head.appendChild(setBtn);

		const add = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "+ 新建项目" });
		add.addEventListener("click", () => new ProjectModal(this.app, this.plugin).open());
		head.appendChild(add);
		box.appendChild(head);

		if (!rows.length) {
			box.appendChild(
				el("div", {
					cls: "lg-projects-empty",
					text: all.length
						? "在用的项目都归档了，去「项目集」里翻。"
						: "还没有项目。拍片、复诊这种分几次花的钱可以归到一起；报销从账本里挑一笔收入就抵掉了。"
				})
			);
			return box;
		}
		const list = el("div", { cls: "lg-projects-list" });
		rows.forEach((r) => list.appendChild(this.projectCard(r, cur, dec)));
		box.appendChild(list);
		return box;
	}

	private projectCard(r: ProjectRow, cur: string, dec: number): HTMLElement {
		const open = this.expandedProjects.has(r.project.id);
		const card = el("div", { cls: "lg-project-card" + (open ? " is-open" : "") });

		const head = el("div", { cls: "lg-project-card-head" });
		head.appendChild(el("span", { cls: "lg-project-caret", text: open ? "▾" : "▸" }));
		const main = el("div", { cls: "lg-project-main" });
		const line = el("div", { cls: "lg-project-line" });
		line.appendChild(
			el("span", {
				cls: "lg-project-name",
				text: r.project.name,
				attr: r.project.note ? { title: r.project.note } : undefined
			})
		);
		line.appendChild(
			el("span", {
				cls: "lg-project-range",
				text: r.from
					? `${r.from}${r.to && r.to !== r.from ? ` → ${r.to}` : ""} · ${r.count} 笔${r.travel ? ` · 出差 ${r.travel.days} 天` : ""}`
					: "还没有记录"
			})
		);
		main.appendChild(line);
		const money = el("div", { cls: "lg-project-money" });
		money.appendChild(el("span", { cls: "is-expense", text: `支出 ${fmtMoney(r.expenseTotal, cur, dec)}` }));
		if (r.recovered > 0) money.appendChild(el("span", { cls: "is-recovered", text: `回收 ${fmtMoney(r.recovered, cur, dec)}` }));
		money.appendChild(
			el("span", {
				cls: "lg-project-net" + (r.net < 0 ? " is-income" : ""),
				text: `净支出 ${fmtMoney(r.net, cur, dec)}`
			})
		);
		main.appendChild(money);
		head.appendChild(main);
		const edit = el("button", { cls: "lg-link-btn", attr: { type: "button", title: "改名称、成员和报销" }, text: "编辑" });
		edit.addEventListener("click", (ev) => {
			ev.stopPropagation();
			new ProjectModal(this.app, this.plugin, r.project).open();
		});
		head.appendChild(edit);
		head.addEventListener("click", () => {
			if (open) this.expandedProjects.delete(r.project.id);
			else this.expandedProjects.add(r.project.id);
			this.render();
		});
		card.appendChild(head);

		if (!open) return card;
		const body = el("div", { cls: "lg-project-body" });
		if (!r.entries.length) {
			body.appendChild(el("div", { cls: "lg-field-note is-block", text: "还没有归进来的记录。点「编辑」从账本里挑，或者在任意一笔的右键菜单里归进来。" }));
		}
		// 出差收入：把「这个月一共几天、在外几天」摆出来，不用去翻报销单
		if (r.travel) {
			const line = el("div", { cls: "lg-project-travel" });
			line.appendChild(el("span", { cls: "lg-project-travel-k", text: "出差" }));
			line.appendChild(
				el("span", {
					cls: "lg-project-travel-v",
					text: r.travel.months.map((m) => `${Number(m.month.slice(5, 7))}月 ${m.days}/${m.monthDays}`).join(" · ")
				})
			);
			body.appendChild(line);
		}
		r.entries.forEach((e) => {
			const row = el("div", { cls: "lg-project-entry", attr: { title: "点开这一笔" } });
			row.appendChild(el("span", { cls: "lg-project-entry-date", text: e.date }));
			row.appendChild(el("span", { cls: "lg-project-entry-name", text: e.note || "未命名" }));
			// 这条收入是哪一趟差，那趟在外几天
			const days = r.travel?.byEntry[e.id];
			if (days) {
				row.classList.add("has-days");
				row.appendChild(
					el("span", { cls: "lg-project-entry-days", text: `${days} 天`, attr: { title: `这趟差在外 ${days} 天` } })
				);
			}
			row.appendChild(
				el("span", {
					cls: "lg-project-entry-amt " + (e.kind === "income" ? "is-income" : "is-expense"),
					text: (e.kind === "income" ? "+" : "") + fmtMoney(e.kind === "income" ? e.amount : netOf(e), cur, dec)
				})
			);
			row.addEventListener("click", () => this.plugin.openEntry({ entry: e }));
			body.appendChild(row);
		});
		card.appendChild(body);
		return card;
	}

	private buildHead(): HTMLElement {
		const head = el("div", { cls: "lg-lhead" });
		const all = el("button", { cls: "lg-lcheck lg-lcheck-all", attr: { type: "button", title: "全选当前筛选结果" } });
		all.addEventListener("click", () => this.toggleAll());
		head.appendChild(all);

		const dateCell = el("button", { cls: "lg-lsort", attr: { type: "button" }, text: "日期" + (this.sort.key === "date" ? (this.sort.desc ? " ↓" : " ↑") : "") });
		dateCell.addEventListener("click", () => this.setSort("date"));
		head.appendChild(dateCell);
		head.appendChild(el("span", { text: "分类" }));
		head.appendChild(el("span", { text: "名称" }));

		const amtCell = el("button", { cls: "lg-lsort is-num", attr: { type: "button" }, text: "金额" + (this.sort.key === "amount" ? (this.sort.desc ? " ↓" : " ↑") : "") });
		amtCell.addEventListener("click", () => this.setSort("amount"));
		head.appendChild(amtCell);
		head.appendChild(el("span"));
		return head;
	}

	/* ---------------- 筛选栏 ---------------- */

	private buildFilterBar(rows: Entry[], cur: string, dec: number): HTMLElement {
		const f = this.filter;
		const bar = el("div", { cls: "lg-filter" });

		const r1 = el("div", { cls: "lg-filter-row" });

		const kindSeg = el("div", { cls: "lg-seg lg-seg-sm" });
		([
			["all", "全部"],
			["expense", "支出"],
			["income", "收入"]
		] as const).forEach(([k, label]) => {
			const b = el("button", { cls: "lg-seg-btn" + (f.kind === k ? " is-active" : ""), attr: { type: "button" }, text: label });
			b.addEventListener("click", () => {
				f.kind = k;
				f.cats = [];
				this.resetSelection();
				this.render();
			});
			kindSeg.appendChild(b);
		});
		r1.appendChild(kindSeg);

		const timeSeg = el("div", { cls: "lg-seg lg-seg-sm" });
		([
			["all", "全部时间"],
			["year", "今年"],
			["month", "本月"],
			["custom", "自定义"]
		] as const).forEach(([k, label]) => {
			const b = el("button", { cls: "lg-seg-btn" + (f.preset === k ? " is-active" : ""), attr: { type: "button" }, text: label });
			b.addEventListener("click", () => {
				f.preset = k;
				this.resetSelection();
				this.render();
			});
			timeSeg.appendChild(b);
		});
		r1.appendChild(timeSeg);

		if (f.preset === "custom") {
			const range = el("div", { cls: "lg-filter-range" });
			range.appendChild(this.rangeBox("from", "起始日期", f.from, (v) => (f.from = v)));
			range.appendChild(el("span", { cls: "lg-filter-tilde", text: "→" }));
			range.appendChild(this.rangeBox("to", "结束日期", f.to, (v) => (f.to = v)));
			r1.appendChild(range);
		}

		const q = el("input", { cls: "lg-input lg-filter-q", attr: { type: "search", placeholder: "搜名称 / 备注 / 分类 / 金额", autocomplete: "off" } });
		q.value = f.q;
		const queueRender = () => {
			if (this.qTimer) window.clearTimeout(this.qTimer);
			this.qTimer = window.setTimeout(() => {
				this.resetSelection();
				this.render();
			}, 260);
		};
		// 拼音正拼着的时候不能重画：一重画这个输入框就没了，组合也断了，中文根本打不进去
		let composing = false;
		q.addEventListener("compositionstart", () => {
			composing = true;
		});
		q.addEventListener("compositionend", () => {
			composing = false;
			f.q = q.value;
			queueRender();
		});
		q.addEventListener("input", () => {
			f.q = q.value;
			if (!composing) queueRender();
		});
		q.addEventListener("focus", () => (this.qFocused = true));
		q.addEventListener("blur", () => (this.qFocused = false));
		if (this.qFocused) {
			// 整页重画之后把焦点和光标还回去，否则打完字一刷新光标就跑没了
			window.setTimeout(() => {
				q.focus();
				const n = q.value.length;
				q.setSelectionRange(n, n);
			}, 0);
		}
		r1.appendChild(q);

		const stat = el("div", { cls: "lg-filter-stat" });
		this.statEl = stat;
		this.paintStat(stat, rows, cur, dec);
		r1.appendChild(stat);

		bar.appendChild(r1);

		/* 分类 chips */
		const counts = new Map<string, number>();
		const pool = this.plugin.store.data.entries.filter((e) => f.kind === "all" || e.kind === f.kind);
		pool.forEach((e) => counts.set(e.categoryId, (counts.get(e.categoryId) || 0) + 1));
		const cats = this.plugin.store.data.categories
			.filter((c) => (f.kind === "all" || c.kind === f.kind) && counts.get(c.id))
			.sort((a, b) => (counts.get(b.id) || 0) - (counts.get(a.id) || 0));

		if (cats.length) {
			const r2 = el("div", { cls: "lg-filter-row lg-filter-cats" });
			cats.forEach((cat) => {
				const on = f.cats.includes(cat.id);
				const chip = el("button", {
					cls: "lg-fchip" + (on ? " is-on" : ""),
					attr: { type: "button" },
					style: { "--chip": cat.color }
				});
				chip.appendChild(dot(cat.color));
				chip.appendChild(el("span", { text: cat.name }));
				chip.appendChild(el("span", { cls: "lg-fchip-n", text: String(counts.get(cat.id) || 0) }));
				chip.addEventListener("click", () => {
					const i = f.cats.indexOf(cat.id);
					if (i >= 0) f.cats.splice(i, 1);
					else f.cats.push(cat.id);
					this.resetSelection();
					this.render();
				});
				r2.appendChild(chip);
			});
			if (f.cats.length) {
				const reset = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "清除分类" });
				reset.addEventListener("click", () => {
					f.cats = [];
					this.resetSelection();
					this.render();
				});
				r2.appendChild(reset);
			}
			bar.appendChild(r2);
		}

		/* 记号 chips：连没置顶的也一起列出来 —— 「不摆在首屏」不等于「查不到」 */
		const markCounts = new Map<string, number>();
		pool.forEach((e) => {
			if (e.mark) markCounts.set(e.mark, (markCounts.get(e.mark) || 0) + 1);
		});
		const markDefs = allMarks(this.plugin.store.data.settings).filter(
			(m) => (f.kind === "all" || m.kind === f.kind) && markCounts.get(m.id)
		);
		if (markDefs.length) {
			const r3 = el("div", { cls: "lg-filter-row lg-filter-marks" });
			markDefs.forEach((m) => {
				const on = (f.marks ?? []).includes(m.id);
				const chip = el("button", { cls: "lg-fchip" + (on ? " is-on" : ""), attr: { type: "button", title: m.name } });
				chip.appendChild(el("span", { text: m.icon }));
				chip.appendChild(el("span", { text: m.name }));
				chip.appendChild(el("span", { cls: "lg-fchip-n", text: String(markCounts.get(m.id) || 0) }));
				chip.addEventListener("click", () => {
					const list = f.marks ?? (f.marks = []);
					const i = list.indexOf(m.id);
					if (i >= 0) list.splice(i, 1);
					else list.push(m.id);
					this.resetSelection();
					this.render();
				});
				r3.appendChild(chip);
			});
			if ((f.marks ?? []).length) {
				const reset = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "清除记号" });
				reset.addEventListener("click", () => {
					f.marks = [];
					this.resetSelection();
					this.render();
				});
				r3.appendChild(reset);
			}
			bar.appendChild(r3);
		}

		return bar;
	}

	private paintStat(host: HTMLElement, rows: Entry[], cur: string, dec: number): void {
		clear(host);
		host.appendChild(el("span", { cls: "lg-filter-count", text: `${rows.length} 笔` }));
		const sum = rows.reduce((s, e) => s + (e.kind === "expense" ? e.amount : 0), 0);
		const incomeSum = rows.reduce((s, e) => s + (e.kind === "income" ? e.amount : 0), 0);
		// 这张表是「账单」，金额一律按整笔算；月视图和顶部卡片按次摊开，两边口径不同是正常的
		const sumTip = "按记录的整笔金额算（账单口径）。分次记录在月历和顶部卡片里是按次摊开的，那里数字会小一些。";
		if (sum) host.appendChild(el("span", { cls: "is-expense", attr: { title: sumTip }, text: `支出 ${fmtMoney(sum, cur, dec)}` }));
		if (incomeSum) host.appendChild(el("span", { cls: "is-income", text: `收入 ${fmtMoney(incomeSum, cur, dec)}` }));
	}

	/**
	 * 「自定义」里的日期框。
	 *
	 * 关键的一点：改完之后**不重画筛选栏**，只让表格跟着变。
	 * 之前是 change 里直接 render()，正在敲的那一格会被整块换掉 ——
	 * 改一个已经存在的日期时浏览器每敲一位就 change 一次，于是每一位都把框换掉，
	 * 光标没了、后面的数字落进新框里，2026 就变成了 0022 / 0002 这种。
	 * 另外半截年份不拿去筛（否则一条都筛不出来，还看不出为什么），敲完离开时改回真正生效的值。
	 */
	private rangeBox(slot: "from" | "to", title: string, value: string, set: (v: string) => void): HTMLInputElement {
		const inp = el("input", {
			cls: "lg-input lg-input-date",
			attr: { type: "date", title, min: "1900-01-01", max: "2100-12-31" }
		});
		inp.value = value;

		const current = () => (slot === "from" ? this.filter.from : this.filter.to);

		const apply = () => {
			const v = inp.value;
			// 还在敲的时候出现半截年份（0002、0020…）是正常的中间状态：不认它，也不用标红，
			// 等凑成一个像样的日子再说 —— 反正这一个框不会再被换掉
			if (v && !saneDate(v)) return;
			if (v === current()) return;
			set(v);
			this.resetSelection();
			this.refreshList();
		};

		inp.addEventListener("change", apply);
		inp.addEventListener("focus", () => (this.dateFocus = slot));
		inp.addEventListener("blur", () => {
			if (this.dateFocus === slot) this.dateFocus = null;
			// 带着一个认不出的日期离开：退回真正在用的那个，并说一声，别让人以为改好了
			if (inp.value && !saneDate(inp.value)) {
				inp.value = current();
				new Notice("这段日期先不算：年份要 1900–2100");
			}
			// 打字期间被推迟的那次重画补上（只在这一刻真的有过数据变化时才补，
			// 否则按 Tab 从起日跳到止日都会被重画打断）
			if (this.pendingRender) {
				this.pendingRender = false;
				window.setTimeout(() => this.render(), 0);
			}
		});

		return inp;
	}

	/* ---------------- 选中栏 ---------------- */

	private buildSelBar(cur: string, dec: number): HTMLElement {
		const bar = el("div", { cls: "lg-selbar" });
		this.selBarEl = bar;

		// 取消选择用一个小叉，不占一个按钮的位置 —— 选中栏本来就只有一行。
		// 放在最前面：窄屏换行时它跟着第一行走，不会孤零零占掉最后一行
		const cancel = el("button", {
			cls: "lg-selbar-x",
			attr: { type: "button", title: "取消选择", "aria-label": "取消选择" },
			text: "✕"
		});
		cancel.addEventListener("click", () => {
			this.resetSelection();
			this.paint();
		});
		bar.appendChild(cancel);

		this.selCountEl = el("span", { cls: "lg-selbar-count", text: "" });
		this.selSumEl = el("span", { cls: "lg-selbar-sum", text: "" });
		bar.appendChild(this.selCountEl);
		bar.appendChild(this.selSumEl);

		bar.appendChild(el("div", { cls: "lg-spacer" }));

		const mergeItemsBtn = el("button", {
			cls: "lg-btn lg-btn-sm",
			attr: { type: "button", title: "把选中的几笔并成一笔，每一项都留在这条的明细里" },
			text: "并成一条"
		});
		mergeItemsBtn.addEventListener("click", () => this.openMergeItems());
		bar.appendChild(mergeItemsBtn);

		const mergeBtn = el("button", { cls: "lg-btn lg-btn-sm", attr: { type: "button", title: "把选中的几笔合成一笔分次支出" }, text: "并入为分次" });
		mergeBtn.addEventListener("click", () => this.openMerge());
		bar.appendChild(mergeBtn);

		const catBtn = el("button", { cls: "lg-btn lg-btn-sm", attr: { type: "button" }, text: "改分类" });
		catBtn.addEventListener("click", () => this.openBatch("category"));
		bar.appendChild(catBtn);

		const dateBtn = el("button", { cls: "lg-btn lg-btn-sm", attr: { type: "button" }, text: "改日期" });
		dateBtn.addEventListener("click", () => this.openBatch("date"));
		bar.appendChild(dateBtn);

		const delBtn = el("button", { cls: "lg-btn lg-btn-sm lg-btn-danger-ghost", attr: { type: "button" }, text: "删除" });
		delBtn.addEventListener("click", () => this.confirmDelete());
		bar.appendChild(delBtn);

		// 数字留到 paint() 里填，避免这里再算一遍
		void cur;
		void dec;
		return bar;
	}

	private openBatch(mode: "category" | "date"): void {
		if (!this.selected.size) return;
		const ids = [...this.selected];
		new BatchEditModal(
			this.app,
			this.plugin,
			ids,
			() => {
				this.resetSelection();
				this.render();
			},
			mode
		).open();
	}

	/**
	 * 并成一条：选中的几条其实是同一件事（一堆积在一起记的小钱，或者当初拆开来记的），
	 * 收成一条记录，几条的名字和钱变成它的明细。支出收入都能并，但不能混着并。
	 */
	private openMergeItems(): void {
		if (!this.selected.size) return;
		const picked = [...this.selected].map((id) => this.plugin.store.getEntry(id)).filter((e): e is Entry => !!e);
		if (picked.length < 2) {
			new Notice("至少选 2 笔才能并");
			return;
		}
		if (picked.some((e) => e.kind !== picked[0].kind)) {
			new Notice("只能并同一类型的记录：支出和收入不能并成一条");
			return;
		}
		if (picked.some((e) => !e.items?.length && !(e.amount > 0))) {
			new Notice("有金额是 0 的（或者是「会出掉」倒赚的），先单独处理这笔");
			return;
		}
		new MergeItemsModal(this.app, this.plugin, picked, () => {
			this.resetSelection();
			this.render();
		}).open();
	}

	/**
	 * 并入为分次：把选中的一堆「网球 160」收成一笔 2560。
	 * 只认支出；收入没有「第几次」这回事。
	 */
	private openMerge(): void {
		if (!this.selected.size) return;
		const picked = [...this.selected]
			.map((id) => this.plugin.store.getEntry(id))
			.filter((e): e is Entry => !!e && e.kind === "expense");
		if (picked.length < 2) {
			new Notice("至少选 2 笔支出才能并入");
			return;
		}
		new MergeSpreadModal(this.app, this.plugin, picked, () => {
			this.resetSelection();
			this.render();
		}).open();
	}

	private confirmDelete(): void {		const n = this.selected.size;
		if (!n) return;
		const ids = [...this.selected];
		new ConfirmModal(this.app, {
			title: `删除 ${n} 笔记录`,
			message: `这 ${n} 笔会被永久删除，无法撤销（每天自动备份里还能找回）。确定吗？`,
			confirmText: `删除 ${n} 笔`,
			onConfirm: () => {
				this.plugin.store.deleteMany(ids);
				this.resetSelection();
				this.render();
			}
		}).open();
	}

	/* ---------------- 选择 ---------------- */

	private resetSelection(): void {
		this.selected.clear();
		this.lastIdx = null;
		this.visible = CHUNK;
	}

	private pruneSelection(): void {
		if (!this.selected.size) return;
		const alive = new Set(this.rows.map((e) => e.id));
		for (const id of [...this.selected]) if (!alive.has(id)) this.selected.delete(id);
	}

	private toggleAll(): void {
		const all = this.rows.every((e) => this.selected.has(e.id));
		if (all) this.selected.clear();
		else this.rows.forEach((e) => this.selected.add(e.id));
		this.paint();
	}

	private rangeSelect(a: number, b: number): void {
		const lo = Math.min(a, b);
		const hi = Math.max(a, b);
		for (let i = lo; i <= hi; i++) {
			const e = this.rows[i];
			if (e) this.selected.add(e.id);
		}
	}

	private paint(): void {
		if (this.bodyEl) {
			this.bodyEl.querySelectorAll<HTMLElement>(".lg-lrow").forEach((row) => {
				const on = this.selected.has(row.dataset.id || "");
				row.toggleClass("is-sel", on);
				const box = row.querySelector(".lg-lcheck");
				if (box) box.toggleClass("is-on", on);
			});
		}
		if (this.selBarEl) {
			const n = this.selected.size;
			this.selBarEl.toggleClass("is-empty", n === 0);
			if (this.selCountEl) this.selCountEl.setText(`已选 ${n} 笔`);
			if (this.selSumEl) {
				const ids = this.selected;
				let sum = 0;
				for (const e of this.plugin.store.data.entries) if (ids.has(e.id)) sum += e.kind === "expense" ? netOf(e) : e.amount;
				const { currency, decimal } = this.plugin.store.data.settings;
				this.selSumEl.setText(n ? `合计 ${fmtMoney(sum, currency, decimal)}` : "");
			}
		}
		const headAll = this.contentEl.querySelector(".lg-lcheck-all");
		if (headAll) headAll.toggleClass("is-on", this.rows.length > 0 && this.rows.every((e) => this.selected.has(e.id)));
	}

	private bindDrag(body: HTMLElement): void {
		const onDown = (ev: PointerEvent) => {
			if (ev.button !== 0) return;
			const t = ev.target as HTMLElement;
			if (t.closest("button")) return;
			const row = t.closest<HTMLElement>(".lg-lrow");
			if (!row) return;
			ev.preventDefault();
			const idx = Number(row.dataset.idx);
			const id = row.dataset.id as string;

			// 点前面的小方框 = 只切换这一行，其他已选的保持不动 —— 这样能间隔多选。
			// （点行身是「只选这一行」，按住拖是「连选一片」，三种互不干扰）
			if (t.closest(".lg-lcheck")) {
				if (ev.shiftKey && this.lastIdx != null) {
					this.rangeSelect(this.lastIdx, idx);
				} else if (this.selected.has(id)) {
					this.selected.delete(id);
				} else {
					this.selected.add(id);
				}
				this.anchor = idx;
				this.lastIdx = idx;
				this.paint();
				return;
			}

			this.anchor = idx;
			this.hoverIdx = idx;
			this.dragging = true;
			body.addClass("is-dragging");

			if (ev.shiftKey && this.lastIdx != null) {
				this.selected.clear();
				this.rangeSelect(this.lastIdx, idx);
			} else if (ev.metaKey || ev.ctrlKey) {
				if (this.selected.has(id)) this.selected.delete(id);
				else this.selected.add(id);
			} else {
				this.selected.clear();
				this.rangeSelect(idx, idx);
			}
			this.paint();
		};

		const onMove = (ev: PointerEvent) => {
			if (!this.dragging) return;
			const node = activeDocument.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
			const row = node ? (node.closest<HTMLElement>(".lg-lrow")) : null;
			if (row && this.anchor != null) {
				const idx = Number(row.dataset.idx);
				this.hoverIdx = idx;
				this.selected.clear();
				this.rangeSelect(this.anchor, idx);
				this.paint();
			}
			this.autoScroll(ev.clientY);
		};

		const onUp = () => {
			if (!this.dragging) return;
			this.dragging = false;
			body.removeClass("is-dragging");
			// 连选起点取「松手时那一行」，这样「拖一片 → shift 点下一片」能接上
			this.lastIdx = this.hoverIdx ?? this.anchor;
			this.hoverIdx = null;
		};

		const onDbl = (ev: MouseEvent) => {
			const t = ev.target as HTMLElement;
			if (t.closest("button") || t.closest(".lg-lcheck")) return;
			const row = t.closest<HTMLElement>(".lg-lrow");
			if (!row) return;
			const entry = this.plugin.store.data.entries.find((e) => e.id === row.dataset.id);
			if (entry) this.plugin.openEntry({ entry });
		};

		body.addEventListener("pointerdown", onDown);
		body.addEventListener("dblclick", onDbl);
		activeDocument.addEventListener("pointermove", onMove);
		activeDocument.addEventListener("pointerup", onUp);
		activeDocument.addEventListener("pointercancel", onUp);
		this.detachDrag = () => {
			body.removeEventListener("pointerdown", onDown);
			body.removeEventListener("dblclick", onDbl);
			activeDocument.removeEventListener("pointermove", onMove);
			activeDocument.removeEventListener("pointerup", onUp);
			activeDocument.removeEventListener("pointercancel", onUp);
		};
	}

	private autoScroll(y: number): void {
		const box = this.contentEl;
		const r = box.getBoundingClientRect();
		const edge = 48;
		if (y < r.top + edge) box.scrollTop -= 16;
		else if (y > r.bottom - edge) box.scrollTop += 16;
	}

	/* ---------------- 数据 ---------------- */

	private setSort(key: "date" | "amount"): void {
		if (this.sort.key === key) this.sort.desc = !this.sort.desc;
		else {
			this.sort.key = key;
			this.sort.desc = key === "date";
		}
		this.render();
	}

	private filtered(): Entry[] {
		const f = this.filter;
		const now = new Date();
		let from = f.from;
		let to = f.to;
		if (f.preset === "all") {
			from = "";
			to = "";
		} else if (f.preset === "year") {
			from = `${now.getFullYear()}-01-01`;
			to = `${now.getFullYear()}-12-31`;
		} else if (f.preset === "month") {
			const m = todayISO().slice(0, 7);
			from = `${m}-01`;
			to = `${m}-31`;
		}
		const q = f.q.trim().toLowerCase();
		const cats = new Set(f.cats);
		const marks = new Set(f.marks ?? []);
		const out = this.plugin.store.data.entries.filter((e) => {
			if (f.kind !== "all" && e.kind !== f.kind) return false;
			if (cats.size && !cats.has(e.categoryId)) return false;
			// 记号筛选：只挑选中的那几个。没打记号的一律不进（和分类一样是「只看这些」）
			if (marks.size && !(e.mark && marks.has(e.mark))) return false;
			const d = e.date.length === 7 ? `${e.date}-01` : e.date;
			if (from && d < from) return false;
			if (to && d > to) return false;
			if (q) {
				const name = this.plugin.store.category(e.categoryId)?.name || "";
				const hay = `${e.note} ${e.memo || ""} ${name} ${e.amount} ${e.date}`.toLowerCase();
				if (!hay.includes(q)) return false;
			}
			return true;
		});
		out.sort((a, b) => {
			let r: number;
			if (this.sort.key === "amount") r = a.amount - b.amount;
			else if (a.date !== b.date) r = a.date < b.date ? -1 : 1;
			else r = a.createdAt - b.createdAt;
			return this.sort.desc ? -r : r;
		});
		return out;
	}

	/** 外部（比如批量改完）想重新聚焦某一笔时用得上 */
	focusEntry(id: string): void {
		this.selected.clear();
		this.selected.add(id);
		this.paint();
	}
}


