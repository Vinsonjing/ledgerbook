import type { SavingPoint } from "../selectors";
import { fmtCompact, fmtMoney } from "../utils";
import { el } from "./dom";

/**
 * 储蓄曲线：每一次快照一根柱子，柱高是总储蓄。
 *
 * 底下金色那截是投资（它本来就算在总储蓄里，只是标出来），上面是没投出去的现金。
 * 两根柱子之间高出来的差，就是这一个月攒下的钱。
 */
export function buildSavingTrend(points: SavingPoint[], cur: string, dec: number): HTMLElement {
	const wrap = el("div", { cls: "lg-sav-wrap" });
	const chart = el("div", { cls: "lg-sav-chart" });
	const labels = el("div", { cls: "lg-sav-labels" });
	const max = Math.max(1, ...points.map((p) => Math.max(0, p.total)));

	points.forEach((p) => {
		const col = el("div", { cls: "lg-sav-col" });
		// 柱顶写个缩写金额：柱子从 0 起，差得不多时看着一样高，数字才是真的
		col.appendChild(el("div", { cls: "lg-sav-tip", text: p.total > 0 ? fmtCompact(p.total) : "—" }));

		const bar = el("div", { cls: "lg-sav-bar" });
		// 柱顶那行数字占 14px，所以比例算在「剩下的高度」上，不然最高的那根会顶出去
		bar.style.height = p.total > 0 ? `calc((100% - 14px) * ${Math.max(0.02, Math.min(1, p.total / max))})` : "1px";

		const investShare = p.total > 0 ? Math.max(0, Math.min(1, p.invest / p.total)) : 0;
		// 上面现金、下面投资：投资那截永远贴着底
		const cash = el("div", { cls: "lg-sav-seg is-cash" });
		cash.style.flex = `${Math.max(investShare > 0 ? 0.0001 : 1, 1 - investShare)} 1 0`;
		bar.appendChild(cash);
		if (investShare > 0) {
			const inv = el("div", { cls: "lg-sav-seg is-invest" });
			inv.style.flex = `${investShare} 1 0`;
			bar.appendChild(inv);
		}

		const diff = p.delta === undefined ? "" : `\n较上次 ${p.delta >= 0 ? "+" : ""}${fmtMoney(p.delta, cur, dec)}`;
		col.setAttribute(
			"title",
			`${p.date} · 总储蓄 ${fmtMoney(p.total, cur, dec)}\n现金 ${fmtMoney(p.cash, cur, dec)} + 投资 ${fmtMoney(p.invest, cur, dec)}${diff}`
		);
		col.appendChild(bar);
		chart.appendChild(col);

		const label = el("div", { cls: "lg-sav-label", text: monthTick(p) });
		if (p.month.endsWith("-01")) label.addClass("is-year");
		labels.appendChild(label);
	});

	wrap.appendChild(chart);
	wrap.appendChild(labels);
	return wrap;
}

/** 横轴刻度：平时只写月份，一月份那格带上年份，好认出跨年 */
function monthTick(p: SavingPoint): string {
	const month = Number(p.month.slice(5));
	return month === 1 ? `${p.month.slice(2, 4)}/1` : `${month}月`;
}

/**
 * 投资涨跌：以零轴为分界，涨了往上（红）、跌了往下（绿）—— 和国内行情一致。
 *
 * 数不是「投资余额差」那么粗暴：已经减掉了快照里填的「这个月新投进去的钱」，
 * 所以定投的月份不会看着像月月都赚。
 */
export function buildInvestPL(points: SavingPoint[], cur: string, dec: number): HTMLElement {
	const wrap = el("div", { cls: "lg-pl-wrap" });
	const rows = points.filter((p) => p.investDelta !== undefined);
	if (!rows.length) {
		wrap.appendChild(
			el("div", { cls: "lg-empty-desc", text: "至少要记两次才有涨跌可看 —— 涨跌是这一次和上一次之间差出来的。" })
		);
		return wrap;
	}

	const chart = el("div", { cls: "lg-pl-chart" });
	const labels = el("div", { cls: "lg-pl-labels" });
	const max = Math.max(1, ...rows.map((p) => Math.abs(p.investDelta || 0)));

	rows.forEach((p) => {
		const v = p.investDelta || 0;
		const col = el("div", { cls: "lg-pl-col" });
		if (v !== 0) {
			const bar = el("div", { cls: `lg-pl-bar ${v > 0 ? "is-gain" : "is-loss"}` });
			// 一半高度 = 最大的那次涨跌，所以柱高最多到中线到边的距离
			bar.style.height = `${Math.max(1.5, (Math.abs(v) / max) * 50)}%`;
			if (v > 0) bar.style.bottom = "50%";
			else bar.style.top = "50%";
			col.appendChild(bar);
		} else {
			col.appendChild(el("div", { cls: "lg-pl-zero" }));
		}
		const gap = p.gap > 1 ? `（隔了 ${p.gap} 个月）` : "";
		col.setAttribute("title", `${p.date}${gap}\n投资${v >= 0 ? "涨" : "跌"} ${fmtMoney(Math.abs(v), cur, dec)}${p.investIn ? `\n其中新投进去 ${fmtMoney(p.investIn, cur, dec)}（已扣掉）` : ""}`);
		chart.appendChild(col);
		labels.appendChild(el("div", { cls: "lg-pl-label", text: monthTick(p) }));
	});

	wrap.appendChild(chart);
	wrap.appendChild(labels);
	return wrap;
}
