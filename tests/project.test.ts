import { describe, expect, it } from "vitest";
import { createDefaultData } from "../src/defaults";
import { projectRows } from "../src/selectors";
import { LedgerStore } from "../src/store";
import type { Entry, LedgerData, Project } from "../src/types";
import type { App } from "obsidian";
import type FinanceLedgerPlugin from "../src/main";

/**
 * 项目集：项目能归档，归档的只在项目集里看。
 * 三件事不能坏：归档这个标记读盘不丢、归档的排在后面、归档不影响净支出。
 */

function migrate(raw: LedgerData): LedgerData {
	const store = new LedgerStore({} as App, { settings: { dataPath: "x.md" } } as unknown as FinanceLedgerPlugin);
	return store.migrate(raw);
}

function entry(id: string, date: string, amount: number): Entry {
	return {
		id,
		kind: "expense",
		amount,
		date,
		month: date.slice(0, 7),
		precision: "day",
		categoryId: "c-food",
		note: id,
		createdAt: 1,
		updatedAt: 1
	};
}

function project(id: string, extra: Partial<Project> = {}): Project {
	return { id, name: id, entryIds: [], createdAt: 1, ...extra };
}

describe("项目可以归档", () => {
	it("归档标记读盘不会丢", () => {
		const raw = createDefaultData();
		raw.projects = [project("pj-done", { archived: true }), project("pj-live")];
		const out = migrate(raw);
		expect(out.projects[0].archived).toBe(true);
		expect(out.projects[1].archived).toBeUndefined();
	});

	it("没归档的项目不会被写成 false", () => {
		const raw = createDefaultData();
		raw.projects = [project("pj-live")];
		const out = migrate(raw);
		// undefined 而不是 false：账本里不出现这个键，读起来跟老数据一样
		expect(out.projects[0].archived).toBeUndefined();
	});

	it("归档的排在后面，哪怕它最近还在花钱", () => {
		const raw = createDefaultData();
		raw.entries = [entry("e-new", "2026-12-01", 100), entry("e-old", "2024-01-01", 50)];
		raw.projects = [
			project("已办完的", { archived: true, entryIds: ["e-new"] }),
			project("在用的", { entryIds: ["e-old"] })
		];
		const rows = projectRows(raw);
		expect(rows.map((r) => r.project.id)).toEqual(["在用的", "已办完的"]);
	});

	it("归档只改出不出现，净支出照旧算", () => {
		const raw = createDefaultData();
		raw.entries = [entry("e1", "2026-12-01", 2400), { ...entry("e2", "2026-12-20", 1300), kind: "income" }];
		raw.projects = [project("拔智齿", { entryIds: ["e1", "e2"], archived: true })];
		const row = projectRows(raw)[0];
		expect(row.expenseTotal).toBe(2400);
		expect(row.recovered).toBe(1300);
		expect(row.net).toBe(1100);
	});

	it("项目上残留的手填回收不再算钱 —— 回收只认账本里的收入", () => {
		const raw = createDefaultData();
		raw.entries = [entry("e1", "2026-12-01", 2400)];
		raw.projects = [project("拔智齿", { entryIds: ["e1"], refund: 1300 })];
		const row = projectRows(raw)[0];
		expect(row.recovered).toBe(0);
		expect(row.net).toBe(2400);
	});
});
