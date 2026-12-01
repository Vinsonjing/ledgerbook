import { ItemView, Notice, WorkspaceLeaf } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import { VIEW_TYPE_MONTH, VIEW_TYPE_SERVICE } from "../constants";
import { daysBetween, serviceRows, serviceSummary, IDLE_DAYS } from "../selectors";
import type { ServiceRow } from "../types";
import { fmtMoney, todayISO } from "../utils";
import {capturePageScroll, clear, el } from "./dom";
import { RetireModal, ServicePickerModal } from "./service-picker";
import { ServiceConfigModal } from "./service-config";
import { PERSONAL } from "../personal";
import { buildToolbar } from "./toolbar";
import { viewCanUse } from "../paid-lock";

type Filter = "active" | "all" | "retired" | "idle";
type Sort = "per" | "units" | "amount" | "progress";

const BASIS_LABEL: Record<string, string> = {
	calendar: "按天",
	// 只有个人版才有这一档，发行版里连这个键都不留（见 src/personal.ts）
	...(PERSONAL ? { active: "按活跃天" } : {}),
	count: "按次"
};

export class ServiceView extends ItemView {
	private unsub?: () => void;
	private filter: Filter = "active";
	private sort: Sort = "per";

	constructor(leaf: WorkspaceLeaf, private plugin: FinanceLedgerPlugin) {
		super(leaf);
	}

	getViewType(): string {
		return VIEW_TYPE_SERVICE;
	}

	getDisplayText(): string {
		return "大件";
	}

	getIcon(): string {
		return "package";
	}

	async onOpen(): Promise<void> {
		this.containerEl.addClass("lg-container");
		this.contentEl.addClass("lg-view");
		this.unsub = this.plugin.store.subscribe(() => this.render());
		this.render();
	}

	async onClose(): Promise<void> {
		this.unsub?.();
	}

	private openPicker(): void {
		new ServicePickerModal(this.app, this.plugin).open();
	}

	render(): void {
		// 没解锁就当场回月视图：不留提示卡，也不留一个点不进去的空页签
		if (!viewCanUse("service", this.plugin)) {
			void this.plugin.switchView(this.leaf, VIEW_TYPE_MONTH);
			return;
		}
		const c = this.contentEl;
		const restoreScroll = capturePageScroll(c);
		clear(c);
		const data = this.plugin.store.data;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;
		const rows = serviceRows(data);
		const summary = serviceSummary(rows);
		// 暂停中的东西还"在手上"，只是分母停住了 —— 不能让它从默认视图里消失，
		// 否则点了暂停就像把它弄丢了（之前就是这个体感）
		const living = rows.filter((r) => !r.retiredAt);
		const pausedCount = living.filter((r) => !r.active).length;
		const endedCount = rows.length - living.length;

		/* 工具栏 */
		const filterSel = el("select", { cls: "dropdown lg-select" });
		(
			[
				["active", "在役"],
				["idle", "疑似闲置"],
				["all", "全部"],
				["retired", "已结束"]
			] as [Filter, string][]
		).forEach(([v, label]) => {
			const opt = el("option", { attr: { value: v }, text: label });
			if (v === this.filter) opt.selected = true;
			filterSel.appendChild(opt);
		});
		filterSel.addEventListener("change", () => {
			this.filter = filterSel.value as Filter;
			this.render();
		});

		const sortSel = el("select", { cls: "dropdown lg-select" });
		(
			[
				["per", "按均价"],
				["progress", "按回本进度"],
				["units", "按用量"],
				["amount", "按金额"]
			] as [Sort, string][]
		).forEach(([v, label]) => {
			const opt = el("option", { attr: { value: v }, text: label });
			if (v === this.sort) opt.selected = true;
			sortSel.appendChild(opt);
		});
		sortSel.addEventListener("change", () => {
			this.sort = sortSel.value as Sort;
			this.render();
		});

		// 大件不是并列的一页，没有页签可以点回去，所以这里给个返回按钮
		const back = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: "← 月历" });
		back.addEventListener("click", () => void this.plugin.switchView(this.leaf, VIEW_TYPE_MONTH));

		c.appendChild(
			buildToolbar(this.plugin, this.leaf, "service", {
				title: `${living.length} 位在役`,
				extra: [back, filterSel, sortSel],
				onAdd: () => this.openPicker(),
				addLabel: "挑几个",
				onSearch: () => this.plugin.openSearch()
			})
		);

		const page = el("div", { cls: "lg-page" });

		if (!rows.length) {
			page.appendChild(this.buildEmpty());
			c.appendChild(page); restoreScroll();
			return;
		}

		/* KPI */
		const kpis = el("div", { cls: "lg-kpi-row" });
		kpis.appendChild(
			kpi(
				"在役",
				`${summary.ownedCount} 件`,
				`共收编 ${summary.count} 件${pausedCount ? ` · 暂停 ${pausedCount} 件` : ""}${endedCount ? ` · 已结束 ${endedCount} 件` : ""}`
			)
		);
		kpis.appendChild(kpi("在役投入", fmtMoney(summary.ownedTotal, cur, dec), `全部合计 ${fmtMoney(summary.total, cur, dec)}`, "is-expense"));
		kpis.appendChild(kpi("每天合计", fmtMoney(summary.dailyTotal, cur, dec), "同一天练几种只算一天"));
		kpis.appendChild(
			summary.idle.length
				? kpi("疑似闲置", `${summary.idle.length} 件`, `最久 ${summary.idle[0].idleDays} 天没动`, "is-warn")
				: kpi("已回本", `${summary.reachedCount} 件`, "均价到了你设的线")
		);
		page.appendChild(kpis);

		/* 列表 */
		let list = rows.filter((r) =>
			this.filter === "active"
				? !r.retiredAt
				: this.filter === "retired"
					? !!r.retiredAt
					: this.filter === "idle"
						? r.active && r.idleDays >= IDLE_DAYS
						: true
		);
		list = list.slice().sort((a, b) => {
			if (this.sort === "units") return b.units - a.units;
			if (this.sort === "amount") return b.netCost - a.netCost;
			if (this.sort === "progress") return b.progress - a.progress;
			return b.per - a.per;
		});

		if (!list.length) {
			page.appendChild(
				el("div", {
					cls: "lg-empty-desc",
					text: this.filter === "retired" ? "还没有结束的大件" : this.filter === "idle" ? "没有看起来闲置的东西 —— 都还在用" : "没有符合条件的记录"
				})
			);
		} else {
			const grid = el("div", { cls: "lg-svc-grid" });
			list.forEach((r) => grid.appendChild(this.buildCard(r, cur, dec)));
			page.appendChild(grid);
		}

		page.appendChild(
			el("div", {
				cls: "lg-svc-foot",
				text: `均价 = 净成本 ÷ 用过的天数：同一天练几种、上几节课都只算一天；课程按约好的上课日算，没有日期可算的卡才按次。按天基准只数「在用」的日子，搁置期间分母不涨。${IDLE_DAYS} 天没有使用记录会提示闲置，要不要暂停由你决定。`
			})
		);

		c.appendChild(page); restoreScroll();
	}

	private buildEmpty(): HTMLElement {
		const box = el("div", { cls: "lg-empty-state" });
		box.appendChild(el("div", { cls: "lg-empty-emoji", text: "🧰" }));
		box.appendChild(el("h3", { text: "还没有大件" }));
		box.appendChild(
			el("p", {
				text: "把「一次买、天天用」的支出收编进来——手机、耳机、投影仪、球拍。\n不另存价格和日期，直接勾选已有的支出记录。"
			})
		);
		const btn = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "挑几个大件" });
		btn.addEventListener("click", () => this.openPicker());
		box.appendChild(btn);
		return box;
	}

	private buildCard(r: ServiceRow, cur: string, dec: number): HTMLElement {
		const cat = this.plugin.store.category(r.entry.categoryId);
		const small = (n: number) => (n >= 100 ? fmtMoney(n, cur, 0) : fmtMoney(n, cur, dec));
		// 四种状态要能一眼分开：在役 / 已暂停 / 已退役（手动点的）/ 已到期（卡本身用完了）
		const paused = !r.active && !r.retiredAt;
		const lastTo = r.item.periods[r.item.periods.length - 1]?.to;
		const pausedDays = paused && lastTo ? Math.max(0, daysBetween(lastTo, todayISO())) : 0;
		const card = el(
			"div",
			{
				cls:
					"lg-svc-card" +
					(r.retiredAt ? " is-retired" : paused ? " is-paused" : "") +
					(r.idleDays >= IDLE_DAYS && r.active ? " is-idle" : "")
			}
		);
		card.style.setProperty("--cat", cat?.color || "#9AA0A6");

		const top = el("div", { cls: "lg-svc-top" });
		top.appendChild(el("span", { cls: "lg-svc-emoji", text: r.entry.icon || cat?.icon || "📦" }));
		top.appendChild(el("span", { cls: "lg-svc-name", text: r.entry.note || cat?.name || "未命名" }));
		top.appendChild(
			el("span", {
				cls:
					"lg-svc-badge" +
					(r.retiredAt ? (r.autoEnded ? " is-expired" : " is-retired") : paused ? " is-paused" : ""),
				text: r.retiredAt
					? r.autoEnded
						? "已到期"
						: "已退役"
					: paused
						? `已暂停${pausedDays ? ` · ${pausedDays} 天` : ""}`
						: "在役"
			})
		);
		card.appendChild(top);

		const daily = el("div", { cls: "lg-svc-daily" });
		daily.appendChild(el("span", { cls: "lg-svc-daily-num", text: r.units > 0 ? fmtMoney(r.per, cur, dec) : "—" }));
		daily.appendChild(el("span", { cls: "lg-svc-unit", text: `/ ${r.unitLabel}` }));
		daily.appendChild(el("span", { cls: "lg-svc-basis", text: BASIS_LABEL[r.basis] || "按天" }));
		card.appendChild(daily);

		// 分母是什么，必须写清楚，不然「¥57/天」会让人以为是随便除的
		const fromCheckin = this.plugin.store.activeDaysOf(r.entry.id).length > 0;
		const denom =
			r.basis === "count"
				? r.countTotal
					? `已上 ${r.usedCount || 0} / 共 ${r.countTotal} 次`
					: `已用 ${r.units} 次`
				: r.basis === "active"
					? fromCheckin
						? `练过 ${r.units} 天 · 来自训练打卡`
						: `按上课日 ${r.units} 天`
					: `在用 ${r.units} 天`;
		card.appendChild(el("div", { cls: "lg-svc-meta", text: `${denom} · 净成本 ${fmtMoney(r.netCost, cur, dec)}` }));
		card.appendChild(
			el("div", {
				cls: "lg-svc-sub",
				text: `${r.startDate.replace(/-/g, "/")} 起 · ${cat?.name || "未分类"}${r.retiredAt ? ` · ${r.retiredAt.replace(/-/g, "/")} ${r.autoEnded ? "到期" : "退役"}` : paused && lastTo ? ` · ${lastTo.replace(/-/g, "/")} 起暂停` : ""}${
					r.item.soldPrice ? ` · 卖出 ${small(r.item.soldPrice)}` : ""
				}${r.item.extraEntryIds?.length ? ` · 含 ${r.item.extraEntryIds.length} 笔维护` : ""}`
			})
		);

		// 到期是算出来的，得说清楚怎么回来 —— 不然会以为是坏了
		if (r.autoEnded) {
			const left = r.basis === "count" && r.countTotal ? r.countTotal - (r.usedCount || 0) : 0;
			card.appendChild(
				el("div", {
					cls: "lg-svc-ended-hint",
					text:
						left > 0
							? `这张卡到 ${r.retiredAt!.replace(/-/g, "/")} 过期了，还剩 ${left} 次没用完。想接着用就改那笔记录的次数或频率。`
							: "这笔分次记录已经用完了，所以自动结账。还想接着用就改那笔记录的次数或频率，或者另记一笔。"
				})
			);
		}

		// 回本进度：设了心理价位才有
		if (r.item.target) {
			const bar = el("div", { cls: "lg-svc-target" });
			const track = el("div", { cls: "lg-svc-target-track" });
			const fill = el("i", { cls: "lg-svc-target-fill" });
			fill.style.width = `${Math.max(2, Math.min(100, r.progress * 100))}%`;
			track.appendChild(fill);
			bar.appendChild(track);
			const hint = r.reached
				? `已回本 · 低于 ${fmtMoney(r.item.target, cur, 0)}/${r.unitLabel}`
				: r.wontReach
					? `到不了 ${fmtMoney(r.item.target, cur, 0)}/${r.unitLabel}（一共只有 ${r.countTotal} 次）`
					: `再 ${r.toTarget} ${r.unitLabel} 就到 ${fmtMoney(r.item.target, cur, 0)}/${r.unitLabel}`;
			bar.appendChild(el("span", { cls: "lg-svc-target-hint" + (r.reached ? " is-done" : r.wontReach ? " is-warn" : ""), text: hint }));
			card.appendChild(bar);
		}

		if (r.idleDays >= IDLE_DAYS && r.active) {
			card.appendChild(el("div", { cls: "lg-svc-idle-hint", text: `${r.idleDays} 天没有使用记录，分母还在涨吗？可以暂停计价` }));
		}

		const actions = el("div", { cls: "lg-svc-actions" });
		const cfg = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "设置" });
		cfg.addEventListener("click", (ev) => {
			ev.stopPropagation();
			new ServiceConfigModal(this.app, this.plugin, r, () => this.render()).open();
		});
		actions.appendChild(cfg);

		if (!r.retiredAt) {
			const pause = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: r.active ? "暂停" : "继续用" });
			pause.addEventListener("click", (ev) => {
				ev.stopPropagation();
				if (r.active) {
					this.plugin.store.pauseService(r.entry.id);
					new Notice(`已暂停计价：${r.entry.note || "这件东西"} 的分母不再增长`);
				} else {
					this.plugin.store.resumeService(r.entry.id);
					new Notice("已重新开始用，新开了一段");
				}
			});
			actions.appendChild(pause);

			const retire = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "退役" });
			retire.addEventListener("click", (ev) => {
				ev.stopPropagation();
				new RetireModal(this.app, this.plugin, r.entry, () => this.render()).open();
			});
			actions.appendChild(retire);
		} else if (r.autoEnded) {
			// 到期是算出来的，恢复按钮没有意义 —— 一恢复，下次算完还是到期。
			// 真要接着用，得去改那笔分次记录，这里只留一个门牌。
			const edit = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "改这笔记录" });
			edit.addEventListener("click", (ev) => {
				ev.stopPropagation();
				this.plugin.openEntry({ entry: r.entry });
			});
			actions.appendChild(edit);
		} else {
			const back = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "恢复服役" });
			back.addEventListener("click", (ev) => {
				ev.stopPropagation();
				this.plugin.store.restoreService(r.entry.id);
				new Notice("又上岗了");
			});
			actions.appendChild(back);
		}
		const remove = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "移出" });
		remove.addEventListener("click", (ev) => {
			ev.stopPropagation();
			this.plugin.store.removeService(r.entry.id);
			new Notice("已移出大件（支出记录还在）");
		});
		actions.appendChild(remove);
		card.appendChild(actions);

		card.addEventListener("click", (ev) => {
			if ((ev.target as HTMLElement).closest("button")) return;
			this.plugin.openEntry({ entry: r.entry });
		});
		card.setAttribute("title", "点卡片可以改这条支出");
		return card;
	}
}

function kpi(label: string, value: string, sub: string, cls = ""): HTMLElement {
	const card = el("div", { cls: "lg-kpi" });
	card.appendChild(el("div", { cls: "lg-kpi-label", text: label }));
	card.appendChild(el("div", { cls: `lg-kpi-value ${cls}`, text: value }));
	if (sub) card.appendChild(el("div", { cls: "lg-kpi-sub", text: sub }));
	return card;
}


