import { describe, expect, it } from "vitest";
import { createDefaultData } from "../src/defaults";
import { LOSS_CAT_ID, lossBudgetOn, lossOf, monthAgg, netOf, projectRows } from "../src/selectors";
import { LedgerStore } from "../src/store";
import type { Entry, LedgerData } from "../src/types";
import type { App } from "obsidian";
import type FinanceLedgerPlugin from "../src/main";

/**
 * 亏损：买贵了 / 收少了，自己认下来的那个数。
 *
 * 三条不能坏：
 * 1. 填多少就是多少，不拿「现在值多少」倒推 —— 正常贬值不是亏；
 * 2. 功能默认关，关着时一栏不出现、一分不算；开着才按第二个开关决定进不进预算；
 * 3. 老版本（2.15.40/41）存过 priceNow / shouldBe 的，折算成 loss 搬过来，别丢。
 */

function storeOf(raw: LedgerData): LedgerStore {
	const store = new LedgerStore({} as App, { settings: { dataPath: "x.md" } } as unknown as FinanceLedgerPlugin);
	store.data = store.migrate(raw);
	return store;
}

function expense(id: string, amount: number, loss?: number): Entry {
	return {
		id,
		kind: "expense",
		amount,
		date: "2026-12-01",
		month: "2026-12",
		precision: "day",
		categoryId: "c-food",
		note: id,
		loss,
		createdAt: 1,
		updatedAt: 1
	};
}

function income(id: string, amount: number, loss?: number): Entry {
	return {
		id,
		kind: "income",
		amount,
		date: "2026-12",
		month: "2026-12",
		precision: "month",
		categoryId: "i-parttime",
		note: id,
		loss,
		createdAt: 1,
		updatedAt: 1
	};
}

/** 打开亏损开关（默认是关的） */
function on(raw: LedgerData, inBudget = true): LedgerData {
	raw.settings.lossOn = true;
	raw.settings.lossInBudget = inBudget;
	return raw;
}

describe("亏损是填多少算多少", () => {
	it("填 277 就是 277", () => {
		expect(lossOf(expense("gym", 777, 277))).toBe(277);
	});

	it("没填就是 0", () => {
		expect(lossOf(expense("gym", 777))).toBe(0);
	});

	it("收入也能填", () => {
		expect(lossOf(income("tax", 1200, 800))).toBe(800);
	});
});

describe("默认关：什么都不影响", () => {
	it("默认设置里亏损是关的，预算联动也是关的", () => {
		const s = createDefaultData().settings;
		expect(s.lossOn).toBe(false);
		expect(s.lossInBudget).toBe(false);
	});

	it("关着的时候不进月支出", () => {
		const raw = createDefaultData();
		raw.entries = [expense("gym", 777, 277)];
		expect(monthAgg(storeOf(raw).data, "2026-12").expense).toBe(777);
	});

	it("关着的时候没有「亏损」这一格分类", () => {
		const raw = createDefaultData();
		raw.entries = [expense("gym", 777, 277)];
		const agg = monthAgg(storeOf(raw).data, "2026-12");
		expect(agg.byCategory.some((c) => c.id === LOSS_CAT_ID)).toBe(false);
	});

	it("只开了「亏损」、没开「计入预算」：只记录，不进预算", () => {
		const raw = createDefaultData();
		raw.settings.lossOn = true;
		raw.entries = [expense("gym", 777, 277)];
		const data = storeOf(raw).data;
		expect(lossBudgetOn(data)).toBe(false);
		expect(monthAgg(data, "2026-12").expense).toBe(777);
	});

	it("老账本压根没写过这两个键：一样不进预算", () => {
		const raw = createDefaultData();
		raw.settings.lossOn = true;
		delete raw.settings.lossInBudget;
		raw.entries = [expense("gym", 777, 277)];
		expect(monthAgg(storeOf(raw).data, "2026-12").expense).toBe(777);
	});
});

describe("开着且计入预算：进支出和预算", () => {
	it("买贵那 277 加进当月支出", () => {
		const raw = on(createDefaultData());
		raw.entries = [expense("gym", 777, 277)];
		expect(monthAgg(storeOf(raw).data, "2026-12").expense).toBe(1054);
	});

	it("分类里单独一格「亏损」", () => {
		const raw = on(createDefaultData());
		raw.entries = [expense("gym", 777, 277)];
		const agg = monthAgg(storeOf(raw).data, "2026-12");
		const loss = agg.byCategory.find((c) => c.id === LOSS_CAT_ID);
		expect(loss?.amount).toBe(277);
	});

	it("收入收少了，亏的也进支出（收入本身照旧）", () => {
		const raw = on(createDefaultData());
		raw.entries = [income("tax", 1200, 800)];
		const agg = monthAgg(storeOf(raw).data, "2026-12");
		expect(agg.income).toBe(1200);
		expect(agg.expense).toBe(800);
		expect(agg.net).toBe(400);
	});

	it("日历那一天也算上", () => {
		const raw = on(createDefaultData());
		raw.entries = [expense("gym", 777, 277)];
		expect(monthAgg(storeOf(raw).data, "2026-12").days["2026-12-01"].expense).toBe(1054);
	});

	it("现金流不动：净额还是 777", () => {
		expect(netOf(expense("gym", 777, 277))).toBe(777);
	});

	it("项目净支出含亏损", () => {
		const raw = on(createDefaultData());
		raw.entries = [expense("gym", 777, 277)];
		raw.projects = [{ id: "pj1", name: "健身", entryIds: ["gym"], createdAt: 1 }];
		const row = projectRows(storeOf(raw).data)[0];
		expect(row.expenseTotal).toBe(1054);
	});
});

describe("开着但选了只记录", () => {
	it("不进支出，也不算分类", () => {
		const raw = on(createDefaultData(), false);
		raw.entries = [expense("gym", 777, 277)];
		const agg = monthAgg(storeOf(raw).data, "2026-12");
		expect(agg.expense).toBe(777);
		expect(agg.byCategory.some((c) => c.id === LOSS_CAT_ID)).toBe(false);
	});

	it("项目净支出也不含", () => {
		const raw = on(createDefaultData(), false);
		raw.entries = [expense("gym", 777, 277)];
		raw.projects = [{ id: "pj1", name: "健身", entryIds: ["gym"], createdAt: 1 }];
		expect(projectRows(storeOf(raw).data)[0].expenseTotal).toBe(777);
	});
});

describe("字段存得住，老数据搬得过来", () => {
	it("loss 读盘保留", () => {
		const raw = createDefaultData();
		raw.entries = [expense("gym", 777, 277)];
		expect(storeOf(raw).data.entries[0].loss).toBe(277);
	});

	it("2.15.40 的 priceNow 折算成 loss", () => {
		const raw = createDefaultData();
		raw.entries = [{ ...expense("gym", 777), priceNow: 500 } as Entry];
		expect(storeOf(raw).data.entries[0].loss).toBe(277);
	});

	it("2.15.41 收入侧的 shouldBe 折算成 loss", () => {
		const raw = createDefaultData();
		raw.entries = [{ ...income("tax", 1200), shouldBe: 2000 } as Entry];
		expect(storeOf(raw).data.entries[0].loss).toBe(800);
	});

	it("保存写进去，0 等于清掉", () => {
		const store = storeOf(createDefaultData());
		const saved = store.upsertEntry(
			{ kind: "expense", amount: 777, date: "2026-12-01", categoryId: "c-food", note: "x", loss: 277 },
			{ silent: true }
		);
		expect(saved.loss).toBe(277);
		const cleared = store.upsertEntry(
			{ id: saved.id, kind: "expense", amount: 777, date: "2026-12-01", categoryId: "c-food", note: "x", loss: 0 },
			{ silent: true }
		);
		expect(cleared.loss).toBeUndefined();
	});
});
