import { ItemView, WorkspaceLeaf } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import { VIEW_TYPE_MONTH, VIEW_TYPE_YEAR } from "../constants";
import { budgetPool, yearAgg } from "../selectors";
import type { BudgetRow } from "../selectors";
import type { MonthAgg, YearAgg } from "../types";
import { fmtMoney, todayISO } from "../utils";
import { BudgetTableModal } from "./budget-table";
import {capturePageScroll, clear, el } from "./dom";
import { buildPoolBanner } from "./pool-banner";
import { buildToolbar } from "./toolbar";

export class YearView extends ItemView {
	private unsub?: () => void;

	constructor(leaf: WorkspaceLeaf, private plugin: FinanceLedgerPlugin) {
		super(leaf);
	}

	getViewType(): string {
		return VIEW_TYPE_YEAR;
	}

	getDisplayText(): string {
		return "财务账本 · 年";
	}

	getIcon(): string {
		return "calendar-range";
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
		const c = this.contentEl;
		const restoreScroll = capturePageScroll(c);
		clear(c);
		const data = this.plugin.store.data;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;
		const year = this.plugin.ui.year;
		const tripOn = this.plugin.moduleOn("trip");
		const agg = yearAgg(data, year, tripOn);
		const prev = yearAgg(data, year - 1, tripOn);
		const pool = budgetPool(data, year, tripOn);
		const poolRows = new Map(pool.rows.map((r) => [r.key, r]));
		// 预算与年度结转是进阶模块：没授权、或用户在设置里关掉了，年页就只管年度汇总，
		// 预算池、横幅、每月卡上的预算行与刻度一个都不画 —— 不是画出来再藏，是不占地方
		const budgetOn = this.plugin.moduleOn("budget");

		c.appendChild(
			buildToolbar(this.plugin, this.leaf, "year", {
				title: `${year}年`,
				onPrev: () => this.setYear(year - 1),
				onNext: () => this.setYear(year + 1),
				onToday: () => this.setYear(new Date().getFullYear()),
				onAdd: () => this.plugin.openEntry({ date: todayISO() }),
				onSearch: () => this.plugin.openSearch()
			})
		);

		const page = el("div", { cls: "lg-page" });

		/* KPI */
		const kpis = el("div", { cls: "lg-kpi-row" + (budgetOn && pool.setCount ? " lg-kpi-row-5" : "") });
		const monthsWithData = agg.months.filter((m) => m.count > 0).length;
		kpis.appendChild(
			kpiCard("年度支出", fmtMoney(agg.expense, cur, dec), this.deltaText(agg.expense, prev.expense, cur, dec), "is-expense")
		);
		kpis.appendChild(kpiCard("年度收入", fmtMoney(agg.income, cur, dec), this.deltaText(agg.income, prev.income, cur, dec), "is-income"));
		kpis.appendChild(kpiCard("年度结余", fmtMoney(agg.net, cur, dec), agg.income ? `储蓄率 ${Math.round((agg.net / agg.income) * 100)}%` : "", agg.net >= 0 ? "is-income" : "is-expense"));
		kpis.appendChild(kpiCard("月均支出", fmtMoney(monthsWithData ? agg.expense / monthsWithData : 0, cur, dec), `${monthsWithData} 个月有记录`));
		// 预算池：省下的月抵掉超掉的月之后还剩多少，比单看某个月有用
		if (budgetOn && pool.setCount) {
			kpis.appendChild(
				kpiCard(
					"预算池",
					fmtMoney(pool.balance, cur, dec),
					// 五张卡并排时这里最容易被截，省/超给整数就够看了
					`${pool.setCount} 个月 · 省 ${fmtMoney(Math.round(pool.saved), cur, dec)} 抵 ${fmtMoney(Math.round(pool.over), cur, dec)}`,
					pool.balance >= 0 ? "is-income" : "is-expense",
					// 兼职收入塞不进这行小字，挂在 tooltip 上：想知道这个正数是怎么来的，鼠标停一下就看见。
					// 挨着把「抵消前」也写出来 —— 卡片上是抵消后的数，两个数一起看才知道外快补了多少
					pool.extra > 0
						? `预算 ${fmtMoney(pool.budget, cur, dec)} − 支出 ${fmtMoney(pool.expense, cur, dec)} = ${
								pool.grossBalance >= 0 ? "攒下" : "多花"
							} ${fmtMoney(Math.abs(pool.grossBalance), cur, dec)}；兼职 ${fmtMoney(pool.extra, cur, dec)} 补进来 → ${
								pool.balance >= 0 ? "攒下" : "多花"
							} ${fmtMoney(Math.abs(pool.balance), cur, dec)}`
						: ""
				)
			);
		}
		page.appendChild(kpis);

		/* 省下的和超掉的先抵一抵：这张横幅回答的是「今年到底还能不能花」 */
		if (budgetOn) {
			const banner = buildPoolBanner(pool, cur, dec, () => new BudgetTableModal(this.app, this.plugin, year).open());
			if (banner) page.appendChild(banner);
		}

		/* 12 个月 */
		const gridCard = el("div", { cls: "lg-card" });
		const head = el("div", { cls: "lg-card-head" });
		head.appendChild(el("h3", { text: "月度明细" }));
		// 预算写在标题右边，但口径要跟总额一致：未到的月份、勾了「不算」的月份都不进去，
		// 否则标题写 ¥47,000、总额只认 ¥40,000，看着像算错了
		const pendingCount = pool.rows.filter((r) => r.future && !r.skip && r.budget > 0).length;
		const budgetBits: string[] = [];
		if (budgetOn) {
			if (pool.setCount) budgetBits.push(`已过 ${pool.setCount} 个月 · 预算 ${fmtMoney(pool.budget, cur, dec)}`);
			if (pendingCount) budgetBits.push(`${pendingCount} 个月未到`);
			if (pool.skipped) budgetBits.push(`${pool.skipped} 个月不算`);
		}
		const budgetNote = budgetBits.join(" · ");
		const tools = el("div", { cls: "lg-bgt-tools" });
		tools.appendChild(el("span", { cls: "lg-card-sub", text: [budgetNote, "点月份进入月历"].filter(Boolean).join(" · ") }));
		if (budgetOn) {
			const editBtn = el("button", { cls: "lg-btn lg-btn-ghost lg-bgt-open", attr: { type: "button" }, text: "改预算" });
			editBtn.addEventListener("click", () => new BudgetTableModal(this.app, this.plugin, year).open());
			tools.appendChild(editBtn);
		}
		head.appendChild(tools);
		gridCard.appendChild(head);

		const grid = el("div", { cls: "lg-month-grid" });
		// 条形要有个统一标尺：支出和预算谁大按谁算，不然「没超预算」的月看起来也顶满
		// 没开预算时只看支出 —— 否则被隐藏的预算会把标尺拉高，条形都短一截
		const scale = Math.max(1, ...agg.months.map((m) => (budgetOn ? Math.max(m.expense, m.budget) : m.expense)));
		agg.months.forEach((m) => grid.appendChild(this.buildMonthCard(m, poolRows.get(m.key), scale, cur, dec, budgetOn)));
		gridCard.appendChild(grid);
		page.appendChild(gridCard);

		/* 分类排行 */
		page.appendChild(this.buildYearCategories(agg, cur, dec));

		c.appendChild(page); restoreScroll();
	}

	private setYear(year: number): void {
		this.plugin.ui.year = year;
		this.render();
	}

	private deltaText(current: number, prev: number, cur: string, dec: number): string {
		if (!prev) return "";
		const diff = current - prev;
		if (Math.abs(diff) < 1) return "与去年持平";
		const p = Math.round((Math.abs(diff) / prev) * 100);
		const head = `较去年${diff > 0 ? "多" : "少"} ${fmtMoney(Math.abs(diff), cur, dec)}`;
		return p > 999 ? head : `${head}（${p}%）`;
	}

	private buildMonthCard(m: MonthAgg, row: BudgetRow | undefined, scale: number, cur: string, dec: number, budgetOn: boolean): HTMLElement {
		const isCurrent = m.key === todayISO().slice(0, 7);
		const card = el("div", { cls: "lg-month-card" + (isCurrent ? " is-current" : "") + (m.count ? "" : " is-empty") });

		const top = el("div", { cls: "lg-month-top" });
		top.appendChild(el("span", { cls: "lg-month-name", text: `${m.month + 1}月` }));
		// 兼职收入只用来解释总额为什么还有钱，不参与「超没超」—— 超支原因该写还是得写
		const extra = row?.extra || 0;
		if (budgetOn && row?.skip) top.appendChild(el("span", { cls: "lg-badge is-skip", text: "不算" }));
		else if (budgetOn && m.budget > 0 && m.expense > m.budget) top.appendChild(el("span", { cls: "lg-badge is-over", text: "超预算" }));
		else if (m.expenseCount) top.appendChild(el("span", { cls: "lg-month-count", text: `${m.expenseCount} 笔` }));
		card.appendChild(top);

		const amount = el("div", { cls: "lg-month-amount" });
		amount.appendChild(el("span", { cls: "lg-month-exp", text: fmtMoney(m.expense, cur, dec) }));
		card.appendChild(amount);

		/* 预算：设了就把数字和用掉几成一起写出来，没设也明说一声 —— 空着会被当成「没超」 */
		if (budgetOn) {
			const bud = el("div", { cls: "lg-month-budget" });
			if (m.budget > 0) {
				const over = m.expense > m.budget;
				const diff = m.budget - m.expense;
				bud.appendChild(el("span", { cls: "lg-month-budget-label", text: `预算 ${fmtMoney(m.budget, cur, dec)}` }));
				// 兼职收入补进来才没超的月份，得把这条线写出来，否则「超 ¥800」看着像总额算错了。
				// 紧跟预算后面，别被 margin-left:auto 的右侧数字推到一起去
				if (extra > 0 && !row?.skip) {
					const tag = el("span", { cls: "lg-month-extra", text: `+兼职 ${fmtMoney(extra, cur, dec)}` });
					tag.setAttribute(
						"title",
						`这个月超了也补得回来：预算 ${fmtMoney(m.budget, cur, dec)} − 支出 ${fmtMoney(m.expense, cur, dec)} ＋ 兼职 ${fmtMoney(extra, cur, dec)}`
					);
					bud.appendChild(tag);
				}
				const right = el("span", { cls: "lg-month-budget-right" });
				// 勾了「不算」的月份不评价超没超：这是自己说的「这个月不用管」
				if (row?.skip) {
					right.appendChild(el("span", { cls: "lg-month-diff", text: "不计入" }));
				} else if (row?.future && !m.count) {
					// 还没到的月份别写「省了 3000」—— 那钱还没花，也还没省
					right.appendChild(el("span", { cls: "lg-month-diff", text: "未到" }));
				} else {
					right.appendChild(el("span", { cls: "lg-month-diff " + (over ? "is-over" : "is-saved"), text: over ? `超 ${fmtMoney(-diff, cur, dec)}` : `省 ${fmtMoney(diff, cur, dec)}` }));
					right.appendChild(el("span", { cls: "lg-month-budget-pct" + (over ? " is-over" : ""), text: `${Math.round((m.expense / m.budget) * 100)}%` }));
				}
				bud.appendChild(right);
			} else {
				bud.appendChild(el("span", { cls: "lg-month-budget-label is-none", text: "未设预算" }));
			}
			card.appendChild(bud);
		}

		// 超支原因直接印在卡上：年底回看时，最想知道的就是「这几笔为什么超」
		if (budgetOn && row?.over && row.note) {
			card.appendChild(el("div", { cls: "lg-month-why", attr: { title: row.note }, text: row.note }));
		}

		const sub = el("div", { cls: "lg-month-sub" });
		sub.appendChild(el("span", { text: `收入 ${fmtMoney(m.income, cur, dec)}` }));
		sub.appendChild(el("span", { cls: m.net >= 0 ? "is-income" : "is-expense", text: `结余 ${fmtMoney(m.net, cur, dec)}` }));
		card.appendChild(sub);

		const bar = el("div", { cls: "lg-month-bar" });
		const fill = el("i");
		fill.style.width = `${Math.max(m.expense ? 3 : 0, (m.expense / scale) * 100)}%`;
		bar.appendChild(fill);
		// 预算刻度：条形到哪儿算「刚好花完」，一眼能对上
		if (budgetOn && m.budget > 0) {
			const mark = el("span", { cls: "lg-month-mark" });
			mark.style.left = `${Math.min(100, (m.budget / scale) * 100)}%`;
			bar.appendChild(mark);
		}
		card.appendChild(bar);

		card.addEventListener("click", () => {
			this.plugin.ui.month = m.key;
			void this.plugin.switchView(this.leaf, VIEW_TYPE_MONTH);
		});
		return card;
	}

	private buildYearCategories(agg: YearAgg, cur: string, dec: number): HTMLElement {
		const card = el("div", { cls: "lg-card" });
		const head = el("div", { cls: "lg-card-head" });
		head.appendChild(el("h3", { text: `${agg.year} 年支出分类` }));
		head.appendChild(el("span", { cls: "lg-card-sub", text: `${agg.byCategory.length} 类 · 共 ${agg.count} 笔` }));
		card.appendChild(head);

		if (!agg.byCategory.length) {
			card.appendChild(el("div", { cls: "lg-empty-desc", text: "这一年还没有支出记录" }));
			return card;
		}

		const wrap = el("div", { cls: "lg-rank" });
		const max = agg.byCategory[0].amount || 1;
		agg.byCategory.slice(0, 12).forEach((item, idx) => {
			const row = el("div", { cls: "lg-rank-row" });
			row.appendChild(el("span", { cls: "lg-rank-idx", text: String(idx + 1) }));
			row.appendChild(el("span", { cls: "lg-dot", style: { "--dot": item.color } }));
			row.appendChild(el("span", { cls: "lg-rank-name", text: item.name }));
			const bar = el("div", { cls: "lg-rank-bar" });
			const fill = el("i");
			fill.style.width = `${Math.max(2, (item.amount / max) * 100)}%`;
			fill.style.background = item.color;
			bar.appendChild(fill);
			row.appendChild(bar);
			row.appendChild(el("span", { cls: "lg-rank-amount", text: fmtMoney(item.amount, cur, dec) }));
			row.appendChild(el("span", { cls: "lg-rank-pct", text: `${Math.round((item.amount / (agg.expense || 1)) * 100)}%` }));
			wrap.appendChild(row);
		});
		card.appendChild(wrap);
		return card;
	}
}

function kpiCard(label: string, value: string, sub: string, cls = "", title = ""): HTMLElement {
	const card = el("div", { cls: "lg-kpi" });
	card.appendChild(el("div", { cls: "lg-kpi-label", text: label }));
	card.appendChild(el("div", { cls: `lg-kpi-value ${cls}`, text: value }));
	if (sub) card.appendChild(el("div", { cls: "lg-kpi-sub", text: sub }));
	if (title) card.setAttribute("title", title);
	return card;
}


