import { describe, expect, it } from "vitest";
import { savingPoints, savingSummary } from "../src/selectors";
import type { LedgerData } from "../src/types";

/**
 * 储蓄快照的口径：**总储蓄包含投资**，现金 = 总储蓄 − 投资。
 *
 * 这里以前把投资只算进 invest、没算进 total，于是投资 1.8 万 + 现金 4.57 万
 * 会显示成「总储蓄 4.57 万、现金 2.77 万」—— 两个数都不对，用户在储蓄页一眼就能看出钱少了。
 */

const accounts = [
	{ id: "a-boc", name: "中行", createdAt: 1 },
	{ id: "a-alipay", name: "支付宝", createdAt: 1 },
	{ id: "a-fund", name: "基金", invest: true, createdAt: 1 }
];

function mk(partial: Partial<LedgerData>): LedgerData {
	return {
		version: 13,
		entries: [],
		categories: [],
		budgets: {},
		services: [],
		projects: [],
		trips: [],
		goods: [],
		goodsCategories: [],
		cards: [],
		accounts,
		savings: [],
		settings: { currency: "¥", weekStart: 1, defaultBudget: 0, decimal: 2, goals: {} },
		...partial
	} as unknown as LedgerData;
}

const snap = (id: string, date: string, boc: number, alipay: number, fund: number, investIn = 0) =>
	({
		id,
		date,
		month: date.slice(0, 7),
		lines: [
			{ accountId: "a-boc", amount: boc },
			{ accountId: "a-alipay", amount: alipay },
			{ accountId: "a-fund", amount: fund }
		],
		investIn,
		createdAt: 1,
		updatedAt: 1
	}) as any;

describe("储蓄快照的口径", () => {
	it("总储蓄 = 现金 + 投资，现金不含投资", () => {
		const data = mk({ savings: [snap("s1", "2026-12-01", 42000, 3200, 18000)] });
		const [p] = savingPoints(data);
		expect(p.invest).toBe(18000);
		expect(p.total).toBe(63200);
		expect(p.cash).toBe(45200);
		const sum = savingSummary(data);
		expect(sum.total).toBe(63200);
		expect(sum.cash).toBe(45200);
		expect(Math.round(sum.investRatio * 100)).toBe(28);
	});

	it("两次之间：多出来的钱 = 总储蓄差；投资涨跌要扣掉这个月新投进去的", () => {
		const data = mk({
			savings: [snap("s1", "2026-11-30", 40000, 2800, 16500, 1500), snap("s2", "2026-12-01", 42000, 3200, 18000, 2000)]
		});
		const [, b] = savingPoints(data);
		expect(b.total).toBe(63200);
		// 上月 40000 + 2800 + 16500 = 59300，本月 63200 → 多了 3900
		expect(b.delta).toBe(3900);
		// 投资从 16500 涨到 18000，但其中 2000 是新投的 → 实际跌了 500
		expect(b.investDelta).toBe(-500);
	});

	it("账户被删了、行还留着：钱算进总数，别悄悄丢掉", () => {
		const data = mk({
			savings: [
				{
					id: "s1",
					date: "2026-12-01",
					month: "2026-12",
					lines: [{ accountId: "a-gone", amount: 900 }],
					createdAt: 1,
					updatedAt: 1
				} as any
			]
		});
		expect(savingPoints(data)[0].total).toBe(900);
	});
});
