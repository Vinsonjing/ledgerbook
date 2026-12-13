import { describe, expect, it } from "vitest";
import { createDefaultData } from "../src/defaults";
import { PERSONAL } from "../src/personal";
import { serviceRows } from "../src/selectors";
import type { LedgerData } from "../src/types";
import { addDays, todayISO } from "../src/utils";

/**
 * 「按活跃天」的隔离。
 *
 * 这个基准的分母来自「生活日志」插件的训练打卡（见 src/personal.ts）——
 * 别人没装那个插件，摆出来只会永远退化成自然日，所以发行版里它整个不出现。
 * 这里锁的是两件事：
 * 1. 默认构建就是公开版（PERSONAL 必须是 false，谁要是把默认值改反了，测试立刻红）
 * 2. 老账本里真存着 basis: "active" 的，按「按天」摊，不是按打卡天数摊、更不能算错
 */

function data(): LedgerData {
	const d = createDefaultData();
	d.entries = [];
	d.services = [];
	d.workouts = [];
	return d;
}

const start = addDays(todayISO(), -10);

function gymCard(d: LedgerData, basis: "active" | "calendar" | "count"): void {
	d.entries.push({
		id: "e-gym",
		kind: "expense",
		amount: 1000,
		date: start,
		month: start.slice(0, 7),
		precision: "day",
		categoryId: "c-health",
		note: "健身年卡",
		createdAt: 1,
		updatedAt: 1
	} as never);
	d.services.push({ entryId: "e-gym", basis, periods: [{ from: start }], createdAt: 1 } as never);
}

describe("按活跃天的隔离", () => {
	it("默认构建是公开版：PERSONAL 为 false", () => {
		expect(PERSONAL).toBe(false);
	});

	it("老账本里的 basis: active 按「按天」摊，不按打卡天数摊", () => {
		const d = data();
		gymCard(d, "active");
		// 十天里只去过两天
		d.workouts = [
			{ id: "w1", date: addDays(todayISO(), -6), serviceEntryId: "e-gym" },
			{ id: "w2", date: addDays(todayISO(), -3), serviceEntryId: "e-gym" }
		] as never;

		const row = serviceRows(d)[0];
		expect(row.basis).toBe("calendar");
		expect(row.unitLabel).toBe("天");
		// 自然日分母：从开始那天到今天（含首日），不是打卡的 2 天
		expect(row.units).toBeGreaterThan(2);
		expect(row.per).toBeCloseTo(1000 / row.units, 2);
	});

	it("按次的卡有上课日，也不会被悄悄改成「按活跃天」", () => {
		const d = data();
		gymCard(d, "count");
		d.entries[0] = {
			...d.entries[0],
			spread: { count: 10, every: 1, unit: "week", from: start }
		} as never;

		const row = serviceRows(d)[0];
		expect(row.basis).toBe("count");
		expect(row.unitLabel).toBe("次");
	});
});
