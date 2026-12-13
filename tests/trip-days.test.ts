import { describe, expect, it } from "vitest";
import { createDefaultData } from "../src/defaults";
import { daysInclusive, tripDaysOf, tripRows, workdaysInclusive } from "../src/selectors";
import { LedgerStore } from "../src/store";
import type { LedgerData, Trip } from "../src/types";
import type { App } from "obsidian";
import type FinanceLedgerPlugin from "../src/main";

/**
 * 补贴天数这件事只有两个坑：
 * 1. 「工作日」到底是几个工作日 —— 周五走、周一回是 2 天，不是 1 天也不是 4 天；
 * 2. 改了默认口径之后，已经报过的单子金额不能跟着变 —— 历史是历史。
 */

/** 2026-11-30 是周一，2026-12-04 是周五，12-05 周六，12-07 周一 */
describe("workdaysInclusive —— 只数周一到周五", () => {
	it("周一到周五 = 5 天", () => {
		expect(workdaysInclusive("2026-11-30", "2026-12-04")).toBe(5);
	});

	it("周五走、周一回 = 2 天（周末两天不算）", () => {
		expect(workdaysInclusive("2026-12-04", "2026-12-07")).toBe(2);
	});

	it("整段都在周末：一天都不算，但兜底给 1 天，不显示 0 元", () => {
		expect(workdaysInclusive("2026-12-05", "2026-12-06")).toBe(1);
	});

	it("同一天，落在工作日算 1 天、落在周六也算 1 天", () => {
		expect(workdaysInclusive("2026-12-03", "2026-12-03")).toBe(1);
		expect(workdaysInclusive("2026-12-05", "2026-12-05")).toBe(1);
	});
});

describe("tripDaysOf —— 两种口径的差别", () => {
	it("周五一走一回：自然日 4 天，工作日 2 天", () => {
		expect(daysInclusive("2026-12-04", "2026-12-07")).toBe(4);
		expect(tripDaysOf("2026-12-04", "2026-12-07", "natural")).toBe(4);
		expect(tripDaysOf("2026-12-04", "2026-12-07", "workday")).toBe(2);
	});

	it("没传口径 = 自然日，老数据照旧", () => {
		expect(tripDaysOf("2026-12-04", "2026-12-07")).toBe(4);
	});
});

function data(): LedgerData {
	return createDefaultData();
}

function trip(extra: Partial<Trip> = {}): Trip {
	return {
		id: "tp1",
		name: "上海出差",
		legs: [{ from: "2026-12-04", to: "2026-12-07", perDay: 200 }],
		entryIds: [],
		incomeEntryIds: [],
		createdAt: 1,
		...extra
	};
}

describe("tripRows —— 补贴按单子自己的口径算", () => {
	it("单子选了工作日：2 天 × 200 = 400", () => {
		const d = data();
		d.trips = [trip({ dayMode: "workday" })];
		const row = tripRows(d)[0];
		expect(row.days).toBe(2);
		expect(row.allowance).toBe(400);
	});

	it("老单子没有 dayMode：就算设置改成了工作日，也还是按自然日 4 天 × 200", () => {
		const d = data();
		d.settings.travelDayMode = "workday";
		d.trips = [trip()];
		const row = tripRows(d)[0];
		expect(row.days).toBe(4);
		expect(row.allowance).toBe(800);
	});

	it("手动写了天数就以它为准，口径管不着", () => {
		const d = data();
		d.trips = [trip({ dayMode: "workday", legs: [{ from: "2026-12-04", to: "2026-12-07", perDay: 200, days: 1 }] })];
		const row = tripRows(d)[0];
		expect(row.days).toBe(1);
		expect(row.allowance).toBe(200);
	});
});

/** 迁移是纯函数式的，直接拿一个空壳 store 调 migrate 就行 */
function migrate(raw: LedgerData): LedgerData {
	const store = new LedgerStore({} as App, { settings: { dataPath: "x.md" } } as unknown as FinanceLedgerPlugin);
	return store.migrate(raw);
}

describe("v14 —— 收入分类补「出差」", () => {
	it("新账本天生就有，而且是收入", () => {
		const cat = createDefaultData().categories.find((c) => c.id === "i-trip");
		expect(cat?.name).toBe("出差");
		expect(cat?.kind).toBe("income");
	});

	it("v13 的老账本读进来会补上", () => {
		const raw = data();
		raw.version = 13;
		raw.categories = raw.categories.filter((c) => c.id !== "i-trip");
		const out = migrate(raw);
		expect(out.categories.some((c) => c.id === "i-trip" && c.kind === "income")).toBe(true);
	});

	it("已经有同名分类的老账本不会多一条", () => {
		const raw = data();
		raw.version = 13;
		raw.categories = raw.categories.filter((c) => c.id !== "i-trip");
		raw.categories.push({ id: "i-mine", name: "出差", kind: "income", color: "#123456" });
		const out = migrate(raw);
		expect(out.categories.filter((c) => c.name === "出差")).toHaveLength(1);
	});

	it("删掉过的人不会被硬塞回来（版本已经是 14）", () => {
		const raw = data();
		raw.categories = raw.categories.filter((c) => c.id !== "i-trip");
		const out = migrate(raw);
		expect(out.categories.some((c) => c.id === "i-trip")).toBe(false);
	});
});

describe("老账本的 badReason 并进备注（memo），不并进名称（note）", () => {
	const raw = (): LedgerData => {
		const d = data();
		d.entries = [
			{
				id: "e1",
				kind: "expense",
				amount: 405,
				date: "2026-01-20",
				month: "2026-01",
				precision: "day",
				categoryId: d.categories.find((c) => c.kind === "expense")!.id,
				note: "空气净化器",
				memo: undefined,
				badReason: "用了几次就吃灰，没有可用的场景",
				mark: "bad",
				createdAt: 1,
				updatedAt: 1
			}
		];
		return d;
	};

	it("名称保持干净，原因落到备注里", () => {
		const out = migrate(raw());
		const e = out.entries[0];
		expect(e.note).toBe("空气净化器");
		expect(e.memo).toBe("用了几次就吃灰，没有可用的场景");
	});

	it("本来就有备注的两段都留着，用「 · 」隔开", () => {
		const d = raw();
		d.entries[0].memo = "家里那台旧的滤芯也该换了";
		const e = migrate(d).entries[0];
		expect(e.note).toBe("空气净化器");
		expect(e.memo).toBe("家里那台旧的滤芯也该换了 · 用了几次就吃灰，没有可用的场景");
	});

	it("没有 badReason 的老记录一个字段都不动", () => {
		const d = raw();
		d.entries[0].badReason = undefined;
		d.entries[0].memo = "原来的备注";
		const e = migrate(d).entries[0];
		expect(e.note).toBe("空气净化器");
		expect(e.memo).toBe("原来的备注");
	});

	it("上一版已经拼进名称的，读盘时拆回「名称 + 备注」", () => {
		const d = raw();
		d.entries[0].badReason = undefined;
		d.entries[0].note = "空气净化器 · 用了几次就吃灰，没有可用的场景";
		const e = migrate(d).entries[0];
		expect(e.note).toBe("空气净化器");
		expect(e.memo).toBe("用了几次就吃灰，没有可用的场景");
	});

	it("拆过一次之后重载不会再拆（幂等）", () => {
		const d = raw();
		d.entries[0].badReason = undefined;
		d.entries[0].note = "空气净化器 · 用了几次就吃灰，没有可用的场景";
		const once = migrate(d);
		const twice = migrate(once);
		expect(twice.entries[0].note).toBe("空气净化器");
		expect(twice.entries[0].memo).toBe("用了几次就吃灰，没有可用的场景");
	});
});
