import { ItemView, WorkspaceLeaf } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import { VIEW_TYPE_SAVING } from "../constants";
import { savingSummary } from "../selectors";
import type { SavingPoint } from "../selectors";
import { fmtMoney, gapDays, todayISO } from "../utils";
import {capturePageScroll, clear, el } from "./dom";
import { buildInvestPL, buildSavingTrend } from "./saving-chart";
import { AccountsModal, SavingModal } from "./saving-modal";
import { buildToolbar } from "./toolbar";
import { licenseGate } from "./license-gate";

/**
 * 储蓄 = 一个月抄一次余额。
 *
 * 和账本流水是两回事：这边记「现在一共有多少钱」，那边记「这个月花了多少」。
 * 所以这里只有快照、曲线和涨跌，没有一笔一笔的账。
 */
export class SavingView extends ItemView {
	private unsub?: () => void;

	constructor(leaf: WorkspaceLeaf, private plugin: FinanceLedgerPlugin) {
		super(leaf);
	}

	getViewType(): string {
		return VIEW_TYPE_SAVING;
	}

	getDisplayText(): string {
		return "财务账本 · 储蓄";
	}

	getIcon(): string {
		return "piggy-bank";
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

	private openSnapshot(editing?: SavingPoint): void {
		new SavingModal(this.app, this.plugin, editing?.snapshot).open();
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
		const s = savingSummary(data);

		const accountsBtn = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button", title: "加账户、改名、停用" }, text: "账户" });
		accountsBtn.addEventListener("click", () => new AccountsModal(this.app, this.plugin).open());

		c.appendChild(
			buildToolbar(this.plugin, this.leaf, "saving", {
				title: s.latest ? `总储蓄 ${fmtMoney(s.total, cur, dec)}` : "储蓄",
				extra: [accountsBtn],
				onAdd: () => this.openSnapshot(),
				addLabel: "记一次",
				onSearch: () => this.plugin.openSearch()
			})
		);

		const page = el("div", { cls: "lg-page" });

		if (!s.points.length) {
			page.appendChild(this.buildEmpty());
			c.appendChild(page); restoreScroll();
			return;
		}

		const due = this.buildDue(s.latest);
		if (due) page.appendChild(due);

		page.appendChild(this.buildKpis(s, cur, dec));
		page.appendChild(this.buildTrendCard(s, cur, dec));
		page.appendChild(this.buildPLCard(s, cur, dec));
		page.appendChild(this.buildTable(s, cur, dec));
		c.appendChild(page); restoreScroll();
	}

	private buildEmpty(): HTMLElement {
		const box = el("div", { cls: "lg-empty-state" });
		box.appendChild(el("div", { cls: "lg-empty-emoji", text: "🐷" }));
		box.appendChild(el("h3", { text: "还没记过储蓄" }));
		box.appendChild(
			el("p", {
				text:
					"一个月抄一次余额就够：把卡里和投资里的钱各填一遍。\n" +
					"两次之间的差就是这个月攒下的钱，投资涨跌也单独看得出来。"
			})
		);
		const row = el("div", { cls: "lg-empty-actions" });
		const go = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "记第一次" });
		go.addEventListener("click", () => this.openSnapshot());
		row.appendChild(go);
		const acc = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "先看看账户" });
		acc.addEventListener("click", () => new AccountsModal(this.app, this.plugin).open());
		row.appendChild(acc);
		box.appendChild(row);
		return box;
	}

	/** 上次记是太久以前了？提醒一下 —— 隔太久，中间那段的涨跌就看不清 */
	private buildDue(latest?: SavingPoint): HTMLElement | null {
		if (!latest) return null;
		const days = gapDays(latest.date, todayISO());
		if (days < 32) return null;
		const bar = el("div", { cls: "lg-sav-due" });
		bar.appendChild(el("span", { cls: "lg-sav-due-ico", text: "🕒" }));
		bar.appendChild(el("span", { text: `上次记是 ${days} 天前（${latest.date}）。该再抄一遍余额了。` }));
		const go = el("button", { cls: "lg-btn lg-btn-sm", attr: { type: "button" }, text: "现在记" });
		go.addEventListener("click", () => this.openSnapshot());
		bar.appendChild(go);
		return bar;
	}

	private buildKpis(s: ReturnType<typeof savingSummary>, cur: string, dec: number): HTMLElement {
		const row = el("div", { cls: "lg-kpi-row" });
		const latest = s.latest!;

		const daysAgo = gapDays(latest.date, todayISO());
		row.appendChild(
			kpi("总储蓄", fmtMoney(s.total, cur, dec), "", `${latest.date} 记的${daysAgo > 0 ? ` · ${daysAgo} 天前` : " · 今天"}`)
		);
		row.appendChild(
			kpi(
				"其中投资",
				fmtMoney(s.invest, cur, dec),
				"",
				s.total > 0 ? `占 ${Math.round(s.investRatio * 100)}% · 现金 ${fmtMoney(s.cash, cur, dec)}` : "还没填投资"
			)
		);
		// 较上次
		if (s.delta === undefined) {
			row.appendChild(kpi("较上次", "—", "", "只有一次，还比不出变化"));
		} else {
			const up = s.delta >= 0;
			row.appendChild(
				kpi(
					"较上次",
					`${up ? "+" : "−"}${fmtMoney(Math.abs(s.delta), cur, dec)}`,
					up ? "is-gain" : "is-loss",
					`${up ? "多" : "少"}了这些 · 距上次 ${latest.gap} 个月`
				)
			);
		}
		// 投资涨跌
		if (s.investDelta === undefined) {
			row.appendChild(kpi("投资涨跌", "—", "", "记第二次才有得看"));
		} else {
			const up = s.investDelta >= 0;
			row.appendChild(
				kpi(
					"投资涨跌",
					`${up ? "+" : "−"}${fmtMoney(Math.abs(s.investDelta), cur, dec)}`,
					up ? "is-gain" : "is-loss",
					`累计 ${s.pl >= 0 ? "+" : "−"}${fmtMoney(Math.abs(s.pl), cur, dec)} · ${s.points.length - 1} 次`
				)
			);
		}
		return row;
	}

	private buildTrendCard(s: ReturnType<typeof savingSummary>, cur: string, dec: number): HTMLElement {
		const card = el("div", { cls: "lg-card" });
		const head = el("div", { cls: "lg-card-head" });
		head.appendChild(el("h3", { text: "总储蓄" }));
		const legend = el("div", { cls: "lg-legend" });
		legend.appendChild(el("span", { cls: "lg-legend-item is-sav-cash", text: "现金" }));
		legend.appendChild(el("span", { cls: "lg-legend-item is-sav-invest", text: "其中投资" }));
		head.appendChild(legend);
		card.appendChild(head);

		card.appendChild(buildSavingTrend(s.points, cur, dec));

		const first = s.points[0];
		const last = s.points[s.points.length - 1];
		const span = Math.max(1, s.points.length - 1);
		const avg = s.growth / span;
		card.appendChild(
			el("div", {
				cls: "lg-chart-foot",
				text:
					s.points.length > 1
						? `${first.date} 的 ${fmtMoney(first.total, cur, dec)} → ${last.date} 的 ${fmtMoney(last.total, cur, dec)}：` +
							`${s.growth >= 0 ? "多" : "少"}了 ${fmtMoney(Math.abs(s.growth), cur, dec)}` +
							`${s.growthPct !== undefined ? `（${s.growth >= 0 ? "+" : "−"}${Math.abs(Math.round(s.growthPct * 100))}%）` : ""}` +
							` · 平均每次 ${avg >= 0 ? "+" : "−"}${fmtMoney(Math.abs(avg), cur, dec)}`
						: "再记一次，这里就会连成一条线。"
			})
		);
		return card;
	}

	private buildPLCard(s: ReturnType<typeof savingSummary>, cur: string, dec: number): HTMLElement {
		const card = el("div", { cls: "lg-card" });
		const head = el("div", { cls: "lg-card-head" });
		head.appendChild(el("h3", { text: "投资涨跌" }));
		head.appendChild(el("span", { cls: "lg-card-sub", text: "只算市场那部分，已扣掉新投进去的钱" }));
		card.appendChild(head);
		card.appendChild(buildInvestPL(s.points, cur, dec));

		if (s.plBest && s.plWorst && s.points.length > 1) {
			const best = s.plBest.investDelta || 0;
			const worst = s.plWorst.investDelta || 0;
			const bits = [`累计 ${s.pl >= 0 ? "+" : "−"}${fmtMoney(Math.abs(s.pl), cur, dec)}`];
			if (best > 0) bits.push(`最好 ${s.plBest.month} +${fmtMoney(best, cur, dec)}`);
			if (worst < 0) bits.push(`最惨 ${s.plWorst.month} −${fmtMoney(-worst, cur, dec)}`);
			card.appendChild(el("div", { cls: "lg-chart-foot", text: bits.join(" · ") }));
		}
		return card;
	}

	private buildTable(s: ReturnType<typeof savingSummary>, cur: string, dec: number): HTMLElement {
		const card = el("div", { cls: "lg-card" });
		const head = el("div", { cls: "lg-card-head" });
		head.appendChild(el("h3", { text: "每次快照" }));
		head.appendChild(el("span", { cls: "lg-card-sub", text: "点一行改那次 · 涨跌是和上一次比" }));
		card.appendChild(head);

		const table = el("div", { cls: "lg-sav-table" });
		const header = el("div", { cls: "lg-sav-trow is-head" });
		["日期", "总储蓄", "其中投资", "较上次", "投资涨跌", "说明"].forEach((t, i) =>
			header.appendChild(el("span", { cls: i ? "is-num" : "", text: t }))
		);
		table.appendChild(header);

		// 新的在上：翻的时候先看到最近一次
		s.points
			.slice()
			.reverse()
			.forEach((p) => {
				const row = el("div", { cls: "lg-sav-trow" });
				row.appendChild(el("span", { text: p.date }));
				row.appendChild(el("span", { cls: "is-num", text: fmtMoney(p.total, cur, dec) }));
				row.appendChild(
					el("span", {
						cls: "is-num",
						text: p.invest ? `${fmtMoney(p.invest, cur, dec)}` : "—"
					})
				);
				row.appendChild(this.deltaCell(p.delta, cur, dec));
				row.appendChild(this.deltaCell(p.investDelta, cur, dec, p.investIn));

				const note = el("span", { cls: "lg-sav-note" });
				if (p.snapshot.note) note.setText(p.snapshot.note);
				else if (p.gap > 1) note.setText(`距上次 ${p.gap} 个月`);
				row.appendChild(note);

				row.setAttribute("title", this.rowTitle(p, cur, dec));
				row.addEventListener("click", () => this.openSnapshot(p));
				table.appendChild(row);
			});

		card.appendChild(table);
		return card;
	}

	private deltaCell(v: number | undefined, cur: string, dec: number, investIn?: number): HTMLElement {
		const cell = el("span", { cls: "is-num" });
		if (v === undefined) {
			cell.setText("—");
			return cell;
		}
		cell.addClass(v >= 0 ? "is-gain" : "is-loss");
		cell.setText(`${v >= 0 ? "+" : "−"}${fmtMoney(Math.abs(v), cur, dec)}`);
		if (investIn) cell.setAttribute("title", `其中新投进去 ${fmtMoney(investIn, cur, dec)}，已经扣掉`);
		return cell;
	}

	private rowTitle(p: SavingPoint, cur: string, dec: number): string {
		const store = this.plugin.store;
		const parts = p.snapshot.lines
			.map((l) => {
				const a = store.account(l.accountId);
				return `${a?.name || "已删账户"} ${fmtMoney(l.amount, cur, dec)}${a?.invest ? "（投资）" : ""}`;
			})
			.join("\n");
		return `${p.date} · 总储蓄 ${fmtMoney(p.total, cur, dec)}\n${parts}\n点一下改这一次`;
	}
}

function kpi(label: string, value: string, cls: string, sub: string): HTMLElement {
	const card = el("div", { cls: "lg-kpi" });
	card.appendChild(el("div", { cls: "lg-kpi-label", text: label }));
	card.appendChild(el("div", { cls: `lg-kpi-value ${cls}`, text: value }));
	if (sub) card.appendChild(el("div", { cls: "lg-kpi-sub", text: sub }));
	return card;
}


