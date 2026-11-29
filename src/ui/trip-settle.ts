import type { TripRow } from "../selectors";
import { fmtMoney } from "../utils";
import { el } from "./dom";

/**
 * 一张报销单的「结账行」：
 * 垫付 ¥2,927.87 · 补贴 ¥5,400 · 应报 ¥8,327.87 · 到账 ¥8,576.45 · 净收入 ¥5,648.58 · 多报 ¥248.58
 *
 * 报销单弹窗底部、出差总览的卡片、明细里那条到账记录，三处都用这一份 ——
 * 同一张单子在不同地方必须是一个数，各写一份早晚会跑偏。
 */
export interface TripSettleNumbers {
	/** 垫付合计 */
	cost: number;
	/** 补贴合计（各段 天数 × 每天） */
	allowance: number;
	/** 应报 = 垫付 + 补贴 */
	expected: number;
	/** 到账合计 */
	received: number;
	/** 净收入 = 到账 − 垫付 */
	net: number;
	/** 到账 − 应报：正 = 多报，负 = 少报 */
	diff: number;
	/** 到账够了、垫付已核销 */
	settled: boolean;
}

export function settleOfRow(r: TripRow): TripSettleNumbers {
	return {
		cost: r.cost,
		allowance: r.allowance,
		expected: r.expected,
		received: r.received,
		net: r.netIncome,
		diff: r.diff,
		settled: r.settled
	};
}

export function tripSettleItems(s: TripSettleNumbers, cur: string, dec: number): HTMLElement[] {
	const out: HTMLElement[] = [];
	out.push(el("span", { cls: "lg-trip-sum-item", text: `垫付 ${fmtMoney(s.cost, cur, dec)}` }));
	out.push(el("span", { cls: "lg-trip-sum-item", text: `补贴 ${fmtMoney(s.allowance, cur, dec)}` }));
	out.push(el("span", { cls: "lg-trip-sum-item", text: `应报 ${fmtMoney(s.expected, cur, dec)}` }));
	out.push(
		el("span", { cls: "lg-trip-sum-item" + (s.received ? " is-income" : ""), text: `到账 ${fmtMoney(s.received, cur, dec)}` })
	);
	if (s.settled) {
		out.push(el("span", { cls: "lg-trip-sum-item is-net", text: `净收入 ${fmtMoney(s.net, cur, dec)}` }));
		if (Math.abs(s.diff) >= 0.005) {
			out.push(
				el("span", {
					cls: "lg-trip-sum-item " + (s.diff > 0 ? "is-over" : "is-under"),
					text: (s.diff > 0 ? "多报 " : "少报 ") + fmtMoney(Math.abs(s.diff), cur, dec)
				})
			);
		}
	}
	return out;
}

/** 明细里那条记录下面的一行：单子名 + 结账数字，窄了就换行 */
export function tripSettleBlock(r: TripRow, cur: string, dec: number): HTMLElement {
	const box = el("div", { cls: "lg-lnote-settle" });
	const s = settleOfRow(r);
	tripSettleItems(s, cur, dec).forEach((n) => box.appendChild(n));
	return box;
}
