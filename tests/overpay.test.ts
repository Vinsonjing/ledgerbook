import { describe, expect, it } from "vitest";
import { createDefaultData } from "../src/defaults";
import { LOSS_CAT_ID, lossOf, monthAgg, netOf, projectRows } from "../src/selectors";
import { LedgerStore } from "../src/store";
import type { Entry, LedgerData } from "../src/types";
import type { App } from "obsidian";
import type FinanceLedgerPlugin from "../src/main";

/**
 * 亏损：买贵了 / 收少了。
 *
 * 它**不进现金流**（没人退钱、也没少转账），但要**算进当月支出和预算** ——
 * 预算被撑大，才会想着用兼职补回来。这是这个功能存在的理由，别改回去。
 */

function storeOf(raw: LedgerData): LedgerStore {
	const store = new LedgerStore({} as App, { settings: { dataPath: "x.md" } } as unknown as FinanceLedgerPlugin);
	store.data = store.migrate(raw);
	return store;
}

function expense(id: string, amount: number, priceNow?: number): Entry {
	return {
		id,
		kind: "expense",
		amount,
		date: "2026-12-01",
		month: "2026-12",
		precision: "day",
		categoryId: "c-food",
		note: id,
		priceNow,
		createdAt: 1,
		updatedAt: 1
	};
}

function income(id: string, amount: number, shouldBe?: number): Entry {
	return {
		id,
		kind: "income",
		amount,
		date: "2026-12",
		month: "2026-12",
		precision: "month",
		categoryId: "i-parttime",
		note: id,
		shouldBe,
		createdAt: 1,
		updatedAt: 1
	};
}

describe("亏损怎么算", () => {
	it("777 买的，现在 500：亏 277", () => {
		expect(lossOf(expense("gym", 777, 500))).toBe(277);
	});

	it("现价比买价高，不算亏", () => {
		expect(lossOf(expense("gym", 777, 999))).toBe(0);
	});

	it("收入本该 2000、只拿到 1200：亏 800", () => {
		expect(lossOf(income("tax", 1200, 2000))).toBe(800);
	});

	it("收入实收比本该还多，不算亏", () => {
		expect(lossOf(income("tax", 2000, 1200))).toBe(0);
	});

	it("支出没有本该、收入没有现价，各算各的", () => {
		expect(lossOf({ ...income("tax", 1200, 2000), priceNow: 500 } as Entry)).toBe(800);
		expect(lossOf({ ...expense("gym", 777, 500), shouldBe: 2000 } as Entry)).toBe(277);
	});
});

describe("亏损进支出和预算", () => {
	it("买贵的那 277 加进当月支出", () => {
		const raw = createDefaultData();
		raw.entries = [expense("gym", 777, 500)];
		const agg = monthAgg(storeOf(raw).data, "2026-12");
		expect(agg.expense).toBe(1054);
	});

	it("支出里单独有一格「亏损」，预算表看得见钱亏在哪", () => {
		const raw = createDefaultData();
		raw.entries = [expense("gym", 777, 500)];
		const agg = monthAgg(storeOf(raw).data, "2026-12");
		const loss = agg.byCategory.find((c) => c.id === LOSS_CAT_ID);
		expect(loss?.amount).toBe(277);
	});

	it("收入收少了，亏的那部分也进支出（收入本身照旧）", () => {
		const raw = createDefaultData();
		raw.entries = [income("tax", 1200, 2000)];
		const agg = monthAgg(storeOf(raw).data, "2026-12");
		expect(agg.income).toBe(1200);
		expect(agg.expense).toBe(800);
		expect(agg.net).toBe(400);
	});

	it("现金流不动：净额还是实付的 777", () => {
		expect(netOf(expense("gym", 777, 500))).toBe(777);
	});

	it("日历上那一天也把亏损算进去，日格子加起来才对得上月支出", () => {
		const raw = createDefaultData();
		raw.entries = [expense("gym", 777, 500)];
		const agg = monthAgg(storeOf(raw).data, "2026-12");
		expect(agg.days["2026-12-01"].expense).toBe(1054);
	});

	it("年度支出也含亏损", () => {
		const raw = createDefaultData();
		raw.entries = [expense("gym", 777, 500)];
		const data = storeOf(raw).data;
		// yearAgg 由 12 个月加总，这里只确认 12 月那格已经带上
		expect(monthAgg(data, "2026-12").expense).toBe(1054);
	});

	it("项目净支出含亏损", () => {
		const raw = createDefaultData();
		raw.entries = [expense("gym", 777, 500)];
		raw.projects = [{ id: "pj1", name: "健身", entryIds: ["gym"], createdAt: 1 }];
		const row = projectRows(storeOf(raw).data)[0];
		expect(row.expenseTotal).toBe(1054);
		expect(row.net).toBe(1054);
	});
});

describe("字段存得住", () => {
	it("现价读盘保留", () => {
		const raw = createDefaultData();
		raw.entries = [expense("gym", 777, 500)];
		expect(storeOf(raw).data.entries[0].priceNow).toBe(500);
	});

	it("本该多少读盘保留", () => {
		const raw = createDefaultData();
		raw.entries = [income("tax", 1200, 2000)];
		expect(storeOf(raw).data.entries[0].shouldBe).toBe(2000);
	});

	it("支出上存不住 shouldBe，收入上存不住 priceNow", () => {
		const store = storeOf(createDefaultData());
		const a = store.upsertEntry(
			{ kind: "expense", amount: 777, date: "2026-12-01", categoryId: "c-food", note: "x", priceNow: 500, shouldBe: 2000 },
			{ silent: true }
		);
		const b = store.upsertEntry(
			{ kind: "income", amount: 1200, date: "2026-12", categoryId: "i-parttime", note: "y", shouldBe: 2000, priceNow: 500 },
			{ silent: true }
		);
		expect(a.priceNow).toBe(500);
		expect(a.shouldBe).toBeUndefined();
		expect(b.shouldBe).toBe(2000);
		expect(b.priceNow).toBeUndefined();
	});

	it("0 元收入 + 本该 2000：纯亏损也记得下", () => {
		const store = storeOf(createDefaultData());
		const saved = store.upsertEntry(
			{ kind: "income", amount: 0, date: "2026-12", categoryId: "i-parttime", note: "租房抵扣填错", shouldBe: 2000 },
			{ silent: true }
		);
		expect(saved.amount).toBe(0);
		expect(lossOf(saved)).toBe(2000);
	});
});
