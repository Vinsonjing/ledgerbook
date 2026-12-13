import { describe, expect, it } from "vitest";
import { createDefaultData } from "../src/defaults";
import { projectRows, projectTravelOf } from "../src/selectors";
import { LedgerStore } from "../src/store";
import type { Entry, LedgerData, Project, Trip } from "../src/types";
import type { App } from "obsidian";
import type FinanceLedgerPlugin from "../src/main";

/**
 * 项目集里的出差天数。
 *
 * 天数不让人另填一遍：报销单上从几号到几号已经写清楚了，
 * 这里只做两件事 —— 按那张单子的口径数出总天数，再摊到各个月。
 */

function storeOf(raw: LedgerData): LedgerStore {
	const store = new LedgerStore({} as App, { settings: { dataPath: "x.md" } } as unknown as FinanceLedgerPlugin);
	store.data = store.migrate(raw);
	return store;
}

function income(id: string, month: string, amount = 1000): Entry {
	return {
		id,
		kind: "income",
		amount,
		date: month,
		month,
		precision: "month",
		categoryId: "i-travel",
		note: "出差",
		createdAt: 1,
		updatedAt: 1
	};
}

function tripOf(legs: Trip["legs"], incomeIds: string[], dayMode?: Trip["dayMode"]): Trip {
	return { id: "t1", name: "出差", legs, entryIds: [], incomeEntryIds: incomeIds, dayMode, createdAt: 1 };
}

function projectOf(entryIds: string[]): Project {
	return { id: "p1", name: "出差补贴", entryIds, createdAt: 1 };
}

describe("出差天数：从报销单的日期来", () => {
	it("10/7 走到 11/6 回：10 月 25 天，11 月 6 天，一共 31 天", () => {
		const raw = createDefaultData();
		raw.entries = [income("e1", "2026-11")];
		raw.trips = [tripOf([{ from: "2026-10-07", to: "2026-11-06", perDay: 180 }], ["e1"])];
		const travel = projectTravelOf(raw, raw.entries);
		expect(travel?.days).toBe(31);
		expect(travel?.months).toEqual([
			{ month: "2026-10", monthDays: 31, days: 25 },
			{ month: "2026-11", monthDays: 30, days: 6 }
		]);
		expect(travel?.byEntry.e1).toBe(31);
	});

	it("单月 30 天：9/1 到 9/30 就是 30/30", () => {
		const raw = createDefaultData();
		raw.entries = [income("e1", "2026-10")];
		raw.trips = [tripOf([{ from: "2026-09-01", to: "2026-09-30", perDay: 180 }], ["e1"])];
		const travel = projectTravelOf(raw, raw.entries);
		expect(travel?.months).toEqual([{ month: "2026-09", monthDays: 30, days: 30 }]);
	});

	it("按工作日数：10/7 到 11/6 是 23 天（10 月 18、11 月 5）", () => {
		const raw = createDefaultData();
		raw.entries = [income("e1", "2026-11")];
		raw.trips = [tripOf([{ from: "2026-10-07", to: "2026-11-06", perDay: 180 }], ["e1"], "workday")];
		const travel = projectTravelOf(raw, raw.entries);
		expect(travel?.months).toEqual([
			{ month: "2026-10", monthDays: 31, days: 18 },
			{ month: "2026-11", monthDays: 30, days: 5 }
		]);
		expect(travel?.days).toBe(23);
	});

	it("行程上手填了天数：合计还是那个数，跨月按占比分", () => {
		const raw = createDefaultData();
		raw.entries = [income("e1", "2026-11")];
		raw.trips = [tripOf([{ from: "2026-10-07", to: "2026-11-06", perDay: 180, days: 10 }], ["e1"])];
		const travel = projectTravelOf(raw, raw.entries);
		expect(travel?.days).toBe(10);
		expect(travel?.months.reduce((s, m) => s + m.days, 0)).toBe(10);
	});

	it("收入没挂在任何报销单上：不给天数，不瞎猜", () => {
		const raw = createDefaultData();
		raw.entries = [income("e1", "2026-11")];
		raw.projects = [projectOf(["e1"])];
		expect(projectTravelOf(raw, raw.entries)).toBeUndefined();
	});

	it("两趟差：天数按趟加，月份合到一起", () => {
		const raw = createDefaultData();
		raw.entries = [income("e1", "2026-09"), income("e2", "2026-11")];
		raw.trips = [
			tripOf([{ from: "2026-09-01", to: "2026-09-10", perDay: 180 }], ["e1"]),
			{ id: "t2", name: "第二趟", legs: [{ from: "2026-11-01", to: "2026-11-05", perDay: 180 }], entryIds: [], incomeEntryIds: ["e2"], createdAt: 2 }
		];
		const travel = projectTravelOf(raw, raw.entries);
		expect(travel?.trips).toBe(2);
		expect(travel?.days).toBe(15);
		expect(travel?.byEntry).toEqual({ e1: 10, e2: 5 });
	});

	it("项目行里带上天数，没出差收入的项目不带", () => {
		const raw = createDefaultData();
		raw.entries = [income("e1", "2026-11")];
		raw.trips = [tripOf([{ from: "2026-10-07", to: "2026-11-06", perDay: 180 }], ["e1"])];
		raw.projects = [projectOf(["e1"]), { id: "p2", name: "拔智齿", entryIds: [], createdAt: 2 }];
		const rows = projectRows(storeOf(raw).data);
		expect(rows.find((r) => r.project.id === "p1")?.travel?.days).toBe(31);
		expect(rows.find((r) => r.project.id === "p2")?.travel).toBeUndefined();
	});
});
