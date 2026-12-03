import { describe, expect, it } from "vitest";
import { createDefaultData } from "../src/defaults";
import { monthAgg, netOf, overpayOf } from "../src/selectors";
import { LedgerStore } from "../src/store";
import type { Entry, LedgerData } from "../src/types";
import type { App } from "obsidian";
import type FinanceLedgerPlugin from "../src/main";

/**
 * 「现在多少钱」：买完降价了，只记一句「早买贵了多少」。
 *
 * 三件事不能坏：
 * 1. 差价算得对（买价 − 现价，现价更高就是 0）；
 * 2. 差价**不进任何合计** —— 没人退钱，支出照旧是买价；
 * 3. 这个字段读盘、保存都不能丢，收入上的要清掉。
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

describe("早买贵了多少", () => {
	it("777 买的，现在 500：贵 277", () => {
		expect(overpayOf(expense("gym", 777, 500))).toBe(277);
	});

	it("现价比买价还高，不算贵", () => {
		expect(overpayOf(expense("gym", 777, 999))).toBe(0);
	});

	it("没填现价就是 0", () => {
		expect(overpayOf(expense("gym", 777))).toBe(0);
	});

	it("收入不带这个数", () => {
		const e = { ...expense("x", 777, 500), kind: "income" as const };
		expect(overpayOf(e)).toBe(0);
	});

	it("差价不进月度支出", () => {
		const raw = createDefaultData();
		raw.entries = [expense("gym", 777, 500)];
		const data = storeOf(raw).data;
		expect(monthAgg(data, "2026-12").expense).toBe(777);
	});

	it("差价也不改净额（和回收是两回事）", () => {
		expect(netOf(expense("gym", 777, 500))).toBe(777);
	});
});

describe("现在多少钱存得住", () => {
	it("读盘保留", () => {
		const raw = createDefaultData();
		raw.entries = [expense("gym", 777, 500)];
		const data = storeOf(raw).data;
		expect(data.entries[0].priceNow).toBe(500);
	});

	it("保存写进去", () => {
		const store = storeOf(createDefaultData());
		const saved = store.upsertEntry(
			{ kind: "expense", amount: 777, date: "2026-12-01", categoryId: "c-food", note: "健身房年卡", priceNow: 500 },
			{ silent: true }
		);
		expect(saved.priceNow).toBe(500);
	});

	it("收入上存不住", () => {
		const store = storeOf(createDefaultData());
		const saved = store.upsertEntry(
			{ kind: "income", amount: 777, date: "2026-12", categoryId: "i-parttime", note: "退款", priceNow: 500 },
			{ silent: true }
		);
		expect(saved.priceNow).toBeUndefined();
	});
});
