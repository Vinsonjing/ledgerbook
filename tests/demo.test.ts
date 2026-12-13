import { describe, expect, it } from "vitest";
import { clearDemo, demoBundle, hasDemo, seedDemo } from "../src/demo";
import { tripRows } from "../src/selectors";
import type { LedgerData } from "../src/types";
import type { LedgerStore } from "../src/store";

/**
 * 示例数据的验收口径：**一条演示一个功能**。
 *
 * 用户原话：示例不能都一样，网球多次、多项记在一起、订阅、按日均算这些每个功能点都要有一条，
 * 「不管付不付费重点是体现功能的多样性和价值」。所以这里按功能点逐一数，
 * 少一条就有一页是空的 —— 而空页看起来像插件没做完。
 */

function emptyData(): LedgerData {
	return {
		version: 13,
		entries: [],
		categories: [],
		budgets: {},
		budgetNotes: {},
		budgetSkip: {},
		services: [],
		projects: [],
		trips: [],
		goods: [],
		goodsCategories: [],
		cards: [],
		accounts: [],
		savings: [],
		settings: { currency: "¥", weekStart: 1, defaultBudget: 0, decimal: 2, goals: {} }
	} as unknown as LedgerData;
}

/** 够用的假 store：只实现 demo 用到的那几个口子 */
function fakeStore(data = emptyData()): LedgerStore {
	const store = {
		data,
		markChanged: () => {},
		deleteMany: (ids: string[]) => {
			const gone = new Set(ids);
			data.entries = data.entries.filter((e) => !gone.has(e.id));
		}
	};
	return store as unknown as LedgerStore;
}

describe("示例数据", () => {
	const b = demoBundle();

	it("覆盖每个功能点：分次、明细、订阅、储值卡、比价、大件、出差、项目、标记、储蓄、预算", () => {
		expect(b.entries).toHaveLength(20);
		// 分次：网球班 spread 16 次
		expect(b.entries.filter((e) => (e.spread?.count ?? 0) > 1)).toHaveLength(1);
		// 明细：一笔里挂两条
		expect(b.entries.filter((e) => (e.items?.length ?? 0) >= 2).length).toBeGreaterThanOrEqual(2);
		// 订阅：月付 + 年付各一条
		expect(b.entries.filter((e) => e.sub).map((e) => e.sub).sort()).toEqual(["month", "year"]);
		// 储值卡 / 物品比价 / 大件 / 出差（待报 + 已报）/ 项目 / 糟糕 / 好运
		expect(b.cards).toHaveLength(1);
		expect(b.goods).toHaveLength(2);
		expect(b.services).toHaveLength(2);
		expect(b.trips).toHaveLength(2);
		expect(b.projects).toHaveLength(1);
		expect(b.entries.some((e) => e.mark === "bad")).toBe(true);
		expect(b.entries.some((e) => e.mark === "lucky")).toBe(true);
		// 一级分次（「打牌」那种正负混填的明细）
		expect(b.entries.some((e) => (e.items ?? []).some((i) => i.amount < 0))).toBe(true);
		// 报销到账那条得是收入，而且挂到单子上 —— 不然「出差」页只有待报、看不到净额
		const reimb = b.entries.find((e) => e.id === "demo-20");
		expect(reimb?.kind).toBe("income");
		expect(b.trips.some((t) => t.incomeEntryIds.includes("demo-20"))).toBe(true);
		// 储蓄快照两条（不然储蓄页算不出「较上次」）
		expect(b.savings).toHaveLength(2);
		// 预算三个月一条线，其中上个月勾了「不算」（出差月不进年度结算）
		expect(Object.keys(b.budgets)).toHaveLength(3);
		const skipKeys = Object.keys(b.budgetSkip);
		expect(skipKeys).toHaveLength(1);
		expect(b.budgetSkip[skipKeys[0]]).toBe(true);
		expect(b.budgets[skipKeys[0]]).toBeGreaterThan(0);
	});

	it("出差两张单子：一张待报、一张已报，净收入正好是补贴", () => {
		const rows = tripRows({
			entries: b.entries,
			trips: b.trips,
			settings: { travelPerDay: 180 }
		} as unknown as LedgerData);
		expect(rows).toHaveLength(2);

		const done = rows.find((r) => r.received > 0);
		expect(done?.cost).toBe(1040);
		expect(done?.allowance).toBe(720);
		expect(done?.expected).toBe(1760);
		expect(done?.received).toBe(1760);
		// 到账减去垫付，剩下的才是自己赚的
		expect(done?.netIncome).toBe(720);
		expect(done?.diff).toBe(0);
		expect(done?.settled).toBe(true);

		const pending = rows.find((r) => r.received === 0);
		expect(pending?.cost).toBe(620);
		expect(pending?.settled).toBe(false);
	});

	it("id 全带 demo- 前缀，日期不堆在同一天", () => {
		for (const e of b.entries) expect(e.id.startsWith("demo-")).toBe(true);
		for (const list of [b.cards, b.goods, b.goodsCategories, b.trips, b.projects, b.savings]) {
			for (const x of list) expect(x.id.startsWith("demo-")).toBe(true);
		}
		expect(new Set(b.entries.map((e) => e.date)).size).toBeGreaterThanOrEqual(12);
	});

	it("大件挂得上记录：entryId 指回示例里那条", () => {
		const ids = new Set(b.entries.map((e) => e.id));
		for (const s of b.services) expect(ids.has(s.entryId)).toBe(true);
		for (const t of b.trips) for (const id of t.entryIds) expect(ids.has(id)).toBe(true);
		for (const p of b.projects) for (const id of p.entryIds) expect(ids.has(id)).toBe(true);
	});
});

describe("塞 / 清示例", () => {
	it("塞进 store 后能认出来，预算一起落进去", () => {
		const store = fakeStore();
		const n = seedDemo(store);
		expect(n).toBe(20);
		expect(hasDemo(store)).toBe(true);
		expect(Object.keys(store.data.budgets)).toHaveLength(3);
		// 「不算」那一勾也跟着进来，不然预算弹窗看不出来这功能
		expect(Object.keys(store.data.budgetSkip ?? {})).toHaveLength(1);
	});

	it("清示例只删 demo- 开头的，用户自己的记录和预算留住", () => {
		const store = fakeStore();
		seedDemo(store);
		const month = demoBundle().entries[0].month;
		// 用户在同一个示例月份里自己记了一笔、填了预算
		store.data.entries.push({ id: "mine-1", month, date: `${month}-01`, kind: "expense", amount: 9 } as never);
		store.data.budgets[month] = 1234;

		clearDemo(store);

		expect(hasDemo(store)).toBe(false);
		expect(store.data.entries.map((e) => e.id)).toEqual(["mine-1"]);
		expect(store.data.cards).toHaveLength(0);
		expect(store.data.services).toHaveLength(0);
		expect(store.data.savings).toHaveLength(0);
		// 这个月还有真实记录，预算留着；另外两个月是示例塞的，清掉
		expect(store.data.budgets[month]).toBe(1234);
		expect(Object.keys(store.data.budgets)).toHaveLength(1);
		// 「不算」的勾也一起清掉，别留一个孤立的 skip 在那儿
		expect(Object.keys(store.data.budgetSkip ?? {})).toHaveLength(0);
	});
});
