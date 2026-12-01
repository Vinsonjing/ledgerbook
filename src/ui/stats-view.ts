import { ItemView, WorkspaceLeaf } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import { VIEW_TYPE_SAVING, VIEW_TYPE_STATS, VIEW_TYPE_YEAR } from "../constants";
import { allTimeAgg, categoryTrend, highlights, pendingReimb, savingSummary, seasonality, yearlySeries } from "../selectors";
import type { AllTimeAgg, CatTrendRow, YearPoint } from "../selectors";
import { fmtMoney, monthLabel, todayISO } from "../utils";
import {capturePageScroll, clear, el } from "./dom";
import { buildSavingTrend } from "./saving-chart";
import { buildToolbar } from "./toolbar";
import { licenseGate } from "./license-gate";

/**
 * 统计 = 全期看板。看的是「这些年整体怎么变的」：
 * 年度之间谁涨谁跌、哪一类在膨胀、一年里哪个月最烧钱。
 * 想看某一年的明细去「年」页签 —— 那边是一年一年翻的。
 */
export class StatsView extends ItemView {
	private unsub?: () => void;

	constructor(leaf: WorkspaceLeaf, private plugin: FinanceLedgerPlugin) {
		super(leaf);
	}

	getViewType(): string {
		return VIEW_TYPE_STATS;
	}

	getDisplayText(): string {
		return "财务账本 · 统计";
	}

	getIcon(): string {
		return "pie-chart";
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

	render(): void {
		// 没授权就只画提示卡（LICENSE_ENFORCE 关着时这里永远放行）
		if (!licenseGate(this.contentEl, this.plugin)) return;
		const c = this.contentEl;
		const restoreScroll = capturePageScroll(c);
		clear(c);
		const data = this.plugin.store.data;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;
		const tripOn = this.plugin.moduleOn("trip");
		const all = allTimeAgg(data, tripOn);
		const series = yearlySeries(data, tripOn);

		c.appendChild(
			buildToolbar(this.plugin, this.leaf, "stats", {
				title: all.years.length ? `${all.years[0]}–${all.years[all.years.length - 1]} 全部` : "还没有数据",
				onAdd: () => this.plugin.openEntry({ date: todayISO() }),
				onSearch: () => this.plugin.openSearch()
			})
		);

		const page = el("div", { cls: "lg-page" });

		if (!data.entries.length) {
			const box = el("div", { cls: "lg-empty" });
			box.appendChild(el("div", { cls: "lg-empty-icon", text: "📈" }));
			box.appendChild(el("div", { cls: "lg-empty-title", text: "还没有记录" }));
			box.appendChild(el("div", { cls: "lg-empty-desc", text: "记几笔之后，这里会显示年度对比、分类趋势和季节性。" }));
			page.appendChild(box);
			page.appendChild(this.buildSavingCard(cur, dec));
			c.appendChild(page); restoreScroll();
			return;
		}

		page.appendChild(this.buildKpis(all, cur, dec));
		page.appendChild(this.buildSavingCard(cur, dec));
		page.appendChild(this.buildYearChart(series, cur, dec));
		page.appendChild(this.buildYearTable(series, cur, dec));
		page.appendChild(this.buildCategoryTrend(cur, dec));
		page.appendChild(this.buildSeasonality(cur, dec));
		page.appendChild(this.buildHighlights(cur, dec));

		c.appendChild(page); restoreScroll();
	}

	/* ---------------- 全期概览 ---------------- */

	private buildKpis(all: AllTimeAgg, cur: string, dec: number): HTMLElement {
		const row = el("div", { cls: "lg-kpi-row lg-kpi-row-5" });
		// 标了「出差待报销」的垫付没算进总支出：这行小字要交代，否则和流水对不上
		const pend = pendingReimb(this.plugin.store.data, undefined, this.plugin.moduleOn("trip"));
		row.appendChild(
			kpi(
				"总支出",
				fmtMoney(all.expense, cur, dec),
				"is-expense",
				pend.total > 0 ? `${all.expenseCount} 笔 · 另有 ${fmtMoney(pend.total, cur, dec)} 待报销` : `${all.expenseCount} 笔`
			)
		);
		row.appendChild(kpi("总收入", fmtMoney(all.income, cur, dec), "is-income", `${all.incomeCount} 笔`));
		row.appendChild(
			kpi("净结余", fmtMoney(all.net, cur, dec), all.net >= 0 ? "is-income" : "is-expense", all.income ? `储蓄率 ${Math.round((all.net / all.income) * 100)}%` : "")
		);
		row.appendChild(kpi("年均支出", fmtMoney(all.avgYearExpense, cur, dec), "", `按 ${all.years.length} 个有记录的年份`));
		row.appendChild(
			kpi("记账跨度", `${all.yearSpan} 年`, "", `${all.monthSpan} 个月 · ${all.activeDays} 天有支出`)
		);
		return row;
	}

	/* ---------------- 总储蓄（每月一次的余额快照） ---------------- */

	/**
	 * 汇总页里放一条储蓄曲线。
	 *
	 * 为什么放在这里：支出收入是「流水」，储蓄是「存量」—— 看完成绩单该看一眼家底。
	 * 数据来自「储蓄」页的快照，这边只读，要改去那边。
	 */
	private buildSavingCard(cur: string, dec: number): HTMLElement {
		const s = savingSummary(this.plugin.store.data);
		const card = el("div", { cls: "lg-card" });
		const head = el("div", { cls: "lg-card-head" });
		head.appendChild(el("h3", { text: "总储蓄" }));
		const go = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "去储蓄页 →" });
		go.addEventListener("click", () => void this.plugin.switchView(this.leaf, VIEW_TYPE_SAVING));
		head.appendChild(go);
		card.appendChild(head);

		if (!s.latest) {
			card.appendChild(
				el("div", {
					cls: "lg-empty-desc",
					text: "还没记过。储蓄不靠一笔一笔攒流水，一个月抄一次余额就够了 —— 攒下多少、投资涨跌多少，两次之间差出来。"
				})
			);
			return card;
		}

		const grid = el("div", { cls: "lg-stat-grid" });
		grid.appendChild(this.statTile("最新一次", fmtMoney(s.total, cur, dec), `${s.latest.date} · 含投资 ${fmtMoney(s.invest, cur, dec)}`));
		grid.appendChild(
			this.statTile(
				"较上次",
				s.delta === undefined ? "—" : `${s.delta >= 0 ? "+" : "−"}${fmtMoney(Math.abs(s.delta), cur, dec)}`,
				s.delta === undefined ? "只有一次快照" : `距上次 ${s.latest.gap} 个月`
			)
		);
		grid.appendChild(
			this.statTile(
				"投资涨跌",
				s.investDelta === undefined ? "—" : `${s.investDelta >= 0 ? "+" : "−"}${fmtMoney(Math.abs(s.investDelta), cur, dec)}`,
				s.points.length > 1 ? `累计 ${s.pl >= 0 ? "+" : "−"}${fmtMoney(Math.abs(s.pl), cur, dec)}` : "记第二次才有得看"
			)
		);
		grid.appendChild(this.statTile("在投资里", `${Math.round(s.investRatio * 100)}%`, `现金 ${fmtMoney(s.cash, cur, dec)}`));
		card.appendChild(grid);

		if (s.points.length > 1) {
			card.appendChild(buildSavingTrend(s.points, cur, dec));
			card.appendChild(
				el("div", {
					cls: "lg-chart-foot",
					text: `${s.points[0].date} → ${s.latest.date}：${s.growth >= 0 ? "多" : "少"}了 ${fmtMoney(Math.abs(s.growth), cur, dec)}${s.growthPct !== undefined ? `（${s.growth >= 0 ? "+" : "−"}${Math.abs(Math.round(s.growthPct * 100))}%）` : ""}`
				})
			);
		}
		return card;
	}

	/* ---------------- 年度对比柱状图 ---------------- */

	private buildYearChart(series: YearPoint[], cur: string, dec: number): HTMLElement {
		const card = el("div", { cls: "lg-card" });
		const head = el("div", { cls: "lg-card-head" });
		head.appendChild(el("h3", { text: "逐年对比" }));
		const legend = el("div", { cls: "lg-legend" });
		legend.appendChild(el("span", { cls: "lg-legend-item is-expense", text: "支出" }));
		legend.appendChild(el("span", { cls: "lg-legend-item is-income", text: "收入" }));
		head.appendChild(legend);
		card.appendChild(head);

		const max = Math.max(1, ...series.map((p) => Math.max(p.expense, p.income)));
		const chart = el("div", { cls: "lg-chart lg-chart-yearly" });
		const labels = el("div", { cls: "lg-chart-labels lg-chart-yearly" });
		series.forEach((p) => {
			const col = el("div", { cls: "lg-chart-col" });
			const bars = el("div", { cls: "lg-chart-bars" });

			const exp = el("div", { cls: "lg-chart-bar is-expense" });
			exp.style.height = `${(p.expense / max) * 100}%`;
			exp.setAttribute("title", `${p.year} 年支出 ${fmtMoney(p.expense, cur, dec)}`);

			const inc = el("div", { cls: "lg-chart-bar is-income" });
			inc.style.height = `${(p.income / max) * 100}%`;
			inc.setAttribute("title", `${p.year} 年收入 ${fmtMoney(p.income, cur, dec)}`);

			bars.appendChild(exp);
			bars.appendChild(inc);
			col.appendChild(bars);
			col.addEventListener("click", () => this.openYear(p.year));
			col.addClass("is-clickable");
			chart.appendChild(col);
			labels.appendChild(el("div", { cls: "lg-chart-label", text: String(p.year).slice(2) }));
		});
		card.appendChild(chart);
		card.appendChild(labels);

		const peak = series.slice().sort((a, b) => b.expense - a.expense)[0];
		card.appendChild(
			el("div", {
				cls: "lg-chart-foot",
				text: peak ? `花钱最多的是 ${peak.year} 年，${fmtMoney(peak.expense, cur, dec)} · 点柱子进入那一年` : ""
			})
		);
		return card;
	}

	/* ---------------- 年度明细表 ---------------- */

	private buildYearTable(series: YearPoint[], cur: string, dec: number): HTMLElement {
		const card = el("div", { cls: "lg-card" });
		const head = el("div", { cls: "lg-card-head" });
		head.appendChild(el("h3", { text: "年度明细" }));
		head.appendChild(el("span", { cls: "lg-card-sub", text: "同比看的是支出，点一行进入那一年" }));
		card.appendChild(head);

		const table = el("div", { cls: "lg-table lg-table-6" });
		const header = el("div", { cls: "lg-table-row is-head" });
		["年份", "支出", "收入", "结余", "笔数", "同比"].forEach((t, i) => header.appendChild(el("span", { cls: i ? "is-num" : "", text: t })));
		table.appendChild(header);

		series.forEach((p, i) => {
			const prev = i > 0 ? series[i - 1] : undefined;
			const row = el("div", { cls: "lg-table-row" });
			row.appendChild(el("span", { text: String(p.year) }));
			row.appendChild(el("span", { cls: "is-num is-expense", text: fmtMoney(p.expense, cur, dec) }));
			row.appendChild(el("span", { cls: "is-num is-income", text: fmtMoney(p.income, cur, dec) }));
			row.appendChild(el("span", { cls: "is-num " + (p.net >= 0 ? "is-income" : "is-expense"), text: fmtMoney(p.net, cur, dec) }));
			row.appendChild(el("span", { cls: "is-num", text: String(p.count) }));

			const cell = el("span", { cls: "is-num" });
			if (!prev || !prev.expense) {
				cell.setText("—");
			} else {
				const diff = p.expense - prev.expense;
				const pct = Math.round((Math.abs(diff) / prev.expense) * 100);
				const up = diff > 0;
				cell.addClass(up ? "is-expense" : "is-income");
				cell.setText(`${up ? "↑" : "↓"}${pct > 999 ? "999+" : pct}%`);
				cell.setAttribute("title", `比 ${prev.year} 年${up ? "多" : "少"} ${fmtMoney(Math.abs(diff), cur, dec)}`);
			}
			row.appendChild(cell);

			row.addEventListener("click", () => this.openYear(p.year));
			table.appendChild(row);
		});
		card.appendChild(table);
		return card;
	}

	/* ---------------- 分类跨年趋势 ---------------- */

	private buildCategoryTrend(cur: string, dec: number): HTMLElement {
		const { years, rows, total } = categoryTrend(this.plugin.store.data, 6, this.plugin.moduleOn("trip"));
		const card = el("div", { cls: "lg-card" });
		const head = el("div", { cls: "lg-card-head" });
		head.appendChild(el("h3", { text: "分类的这些年" }));
		head.appendChild(el("span", { cls: "lg-card-sub", text: `前 6 类 · ${years[0] || ""}–${years[years.length - 1] || ""}` }));
		card.appendChild(head);

		if (!rows.length) {
			card.appendChild(el("div", { cls: "lg-empty-desc", text: "还没有支出记录" }));
			return card;
		}

		const peak = Math.max(1, ...rows.flatMap((r) => r.byYear));
		const cols = `9px minmax(56px, 104px) repeat(${years.length}, minmax(52px, 1fr)) 92px 46px`;
		const wrap = el("div", { cls: "lg-heat" });

		const axis = el("div", { cls: "lg-heat-row is-head" });
		axis.style.gridTemplateColumns = cols;
		axis.appendChild(el("span"));
		axis.appendChild(el("span", { text: "分类" }));
		years.forEach((y) => axis.appendChild(el("span", { cls: "is-num", text: String(y) })));
		axis.appendChild(el("span", { cls: "is-num", text: "合计" }));
		axis.appendChild(el("span", { cls: "is-num", text: "占比" }));
		wrap.appendChild(axis);

		rows.forEach((r) => wrap.appendChild(this.buildTrendRow(r, years, cols, peak, total, cur, dec)));
		card.appendChild(wrap);
		card.appendChild(
			el("div", { cls: "lg-chart-foot", text: "每一格是那一年这一类花掉的钱，底色越长花得越多；点一格进入那一年。" })
		);
		return card;
	}

	private buildTrendRow(r: CatTrendRow, years: number[], cols: string, peak: number, total: number, cur: string, dec: number): HTMLElement {
		const row = el("div", { cls: "lg-heat-row" });
		row.style.gridTemplateColumns = cols;
		row.appendChild(el("span", { cls: "lg-dot", style: { "--dot": r.color } }));
		row.appendChild(el("span", { cls: "lg-heat-name", text: r.name }));

		r.byYear.forEach((v, i) => {
			const cell = el("div", { cls: "lg-heat-cell" + (v ? "" : " is-zero") });
			if (v) {
				const fill = el("i", { cls: "lg-heat-fill" });
				fill.style.width = `${Math.max(6, (v / peak) * 100)}%`;
				fill.style.background = r.color;
				cell.appendChild(fill);
			}
			cell.appendChild(el("span", { cls: "lg-heat-val", text: v ? fmtMoney(v, cur, dec) : "—" }));
			cell.setAttribute("title", `${years[i]} 年 ${r.name} ${fmtMoney(v, cur, dec)}`);
			if (v) cell.addEventListener("click", () => this.openYear(years[i]));
			row.appendChild(cell);
		});

		row.appendChild(el("span", { cls: "is-num lg-heat-total", text: fmtMoney(r.total, cur, dec) }));
		row.appendChild(el("span", { cls: "is-num lg-heat-pct", text: `${Math.round((r.total / (total || 1)) * 100)}%` }));
		return row;
	}

	/* ---------------- 月度季节性 ---------------- */

	private buildSeasonality(cur: string, dec: number): HTMLElement {
		const points = seasonality(this.plugin.store.data, this.plugin.moduleOn("trip"));
		const card = el("div", { cls: "lg-card" });
		const head = el("div", { cls: "lg-card-head" });
		head.appendChild(el("h3", { text: "一年里哪个月最烧钱" }));
		head.appendChild(el("span", { cls: "lg-card-sub", text: "各年同月平均" }));
		card.appendChild(head);

		const max = Math.max(1, ...points.map((p) => p.avgExpense));
		const peak = points.slice().sort((a, b) => b.avgExpense - a.avgExpense)[0];
		const chart = el("div", { cls: "lg-chart lg-chart-season" });
		const labels = el("div", { cls: "lg-chart-labels lg-chart-labels-season" });

		points.forEach((p) => {
			const col = el("div", { cls: "lg-chart-col" });
			const bars = el("div", { cls: "lg-chart-bars" });
			const bar = el("div", { cls: "lg-chart-bar is-expense" + (peak && p.month === peak.month ? " is-peak" : "") });
			bar.style.height = `${(p.avgExpense / max) * 100}%`;
			bar.setAttribute("title", `${p.month} 月：平均 ${fmtMoney(p.avgExpense, cur, dec)}（${p.years} 年有记录）`);
			bars.appendChild(bar);
			col.appendChild(bars);
			chart.appendChild(col);
			labels.appendChild(el("div", { cls: "lg-chart-label", text: `${p.month}` }));
		});
		card.appendChild(chart);
		card.appendChild(labels);

		if (peak) {
			const low = points.filter((p) => p.avgExpense > 0).sort((a, b) => a.avgExpense - b.avgExpense)[0];
			card.appendChild(
				el("div", {
					cls: "lg-chart-foot",
					text: `${peak.month} 月最狠，平均 ${fmtMoney(peak.avgExpense, cur, dec)}${low && low.month !== peak.month ? `；${low.month} 月最省，平均 ${fmtMoney(low.avgExpense, cur, dec)}` : ""}`
				})
			);
		}
		return card;
	}

	/* ---------------- 全期之最 ---------------- */

	private buildHighlights(cur: string, dec: number): HTMLElement {
		const h = highlights(this.plugin.store.data, this.plugin.moduleOn("trip"));
		const card = el("div", { cls: "lg-card" });
		const head = el("div", { cls: "lg-card-head" });
		head.appendChild(el("h3", { text: "全期之最" }));
		head.appendChild(el("span", { cls: "lg-card-sub", text: "回头看会「哇」一下的几个数字" }));
		card.appendChild(head);

		const grid = el("div", { cls: "lg-stat-grid" });
		grid.appendChild(this.statTile("最大单笔", h.maxEntry ? fmtMoney(h.maxEntry.amount, cur, dec) : "—", h.maxEntry ? `${h.maxEntry.note || h.maxEntryCategory || "记录"} · ${h.maxEntry.date}` : ""));
		grid.appendChild(this.statTile("最贵的一个月", h.maxMonth ? fmtMoney(h.maxMonth.amount, cur, dec) : "—", h.maxMonth ? monthLabel(h.maxMonth.key) : ""));
		grid.appendChild(this.statTile("单日最高", h.busiestDay ? fmtMoney(h.busiestDay.amount, cur, dec) : "—", h.busiestDay ? `${h.busiestDay.date} · ${h.busiestDay.count} 笔` : ""));
		grid.appendChild(this.statTile("最长连续记账", `${h.longestStreak} 天`, h.avgActiveDay ? `有支出的日子平均 ${fmtMoney(h.avgActiveDay, cur, dec)}/天` : ""));
		card.appendChild(grid);
		return card;
	}

	private statTile(label: string, value: string, sub: string): HTMLElement {
		const tile = el("div", { cls: "lg-stat-tile" });
		tile.appendChild(el("div", { cls: "lg-stat-tile-label", text: label }));
		tile.appendChild(el("div", { cls: "lg-stat-tile-value", text: value }));
		if (sub) tile.appendChild(el("div", { cls: "lg-stat-tile-sub", text: sub }));
		return tile;
	}

	private openYear(year: number): void {
		this.plugin.ui.year = year;
		void this.plugin.switchView(this.leaf, VIEW_TYPE_YEAR);
	}
}

function kpi(label: string, value: string, cls: string, sub: string): HTMLElement {
	const card = el("div", { cls: "lg-kpi" });
	card.appendChild(el("div", { cls: "lg-kpi-label", text: label }));
	card.appendChild(el("div", { cls: `lg-kpi-value ${cls}`, text: value }));
	if (sub) card.appendChild(el("div", { cls: "lg-kpi-sub", text: sub }));
	return card;
}


