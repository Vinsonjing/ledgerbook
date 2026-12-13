import { describe, expect, it } from "vitest";
import { createDefaultData } from "../src/defaults";
import {
	dayItemsMap,
	entryShares,
	monthAgg,
	pendingReimb,
	tripAccounting,
	yearAgg
} from "../src/selectors";
import type { Entry, LedgerData, Trip } from "../src/types";

/**
 * 出差是**付费模块**，关掉之后不能还牵着基础账：
 * - 以前标过「出差待报销」的垫付，模块关着时得照普通支出算进当月支出，
 *   否则关个开关，账上的支出就自己少了一截；
 * - 以前核销过的单子同理，不能再把垫付从支出里剔掉；
 * - 日历格子上那些「待报」标记也不能再画 —— 付费功能的样式不许影响基础功能。
 *
 * 这里用同一份数据跑两遍（开 / 关），把「关掉就等于哪天都没出过差」这件事钉住。
 */

let seq = 0;
function expense(date: string, amount: number, extra: Partial<Entry> = {}): Entry {
	seq++;
	return {
		id: `e${seq}`,
		kind: "expense",
		amount,
		date,
		month: date.slice(0, 7),
		precision: "day",
		categoryId: "c-food",
		note: "测试",
		createdAt: seq,
		...extra
	};
}

function income(date: string, amount: number, extra: Partial<Entry> = {}): Entry {
	seq++;
	return {
		id: `i${seq}`,
		kind: "income",
		amount,
		date,
		month: date.slice(0, 7),
		precision: "month",
		categoryId: "i-salary",
		note: "工资",
		createdAt: seq,
		...extra
	};
}

/** 一张已经报完的单子（垫付核销 + 到账） + 一笔还在待报的垫付 + 一笔普通支出 */
function data(): LedgerData {
	const d = createDefaultData();
	const hotel = expense("2026-12-14", 600, { id: "hotel" });
	const train = expense("2026-12-12", 400, { id: "train" });
	const arrived = income("2026-12", 1200, { id: "arrive" });
	const pending = expense("2026-12-20", 300, { id: "pending", pendingReimb: true });
	const lunch = expense("2026-12-21", 50, { id: "lunch" });
	d.entries = [hotel, train, arrived, pending, lunch];
	const t: Trip = {
		id: "tp1",
		name: "北京出差",
		legs: [{ from: "2026-12-12", to: "2026-12-14", perDay: 0 }],
		entryIds: ["train", "hotel"],
		incomeEntryIds: ["arrive"],
		createdAt: 1
	};
	d.trips = [t];
	return d;
}

describe("出差模块关掉之后，垫付回到普通支出", () => {
	it("开着：待报的 300 不进支出，核销的 1000 也不进", () => {
		const d = data();
		const ids = entryShares(d, true).map((s) => s.entry.id);
		expect(ids).not.toContain("pending");
		expect(ids).not.toContain("train");
		expect(monthAgg(d, "2026-12", true).expense).toBe(50);
	});

	it("关着：垫付 1300 + 午饭 50 全算支出，和普通记账没区别", () => {
		const d = data();
		const agg = monthAgg(d, "2026-12", false);
		expect(agg.expense).toBe(1350);
		const ids = entryShares(d, false).map((s) => s.entry.id);
		expect(ids).toContain("pending");
		expect(ids).toContain("train");
	});

	it("关着的时候到账不再折成净收入：1200 全额算收入", () => {
		const d = data();
		expect(monthAgg(d, "2026-12", true).income).toBe(200);
		expect(monthAgg(d, "2026-12", false).income).toBe(1200);
	});

	it("年视图跟着走同一套口径", () => {
		const d = data();
		expect(yearAgg(d, 2026, true).expense).toBe(50);
		expect(yearAgg(d, 2026, false).expense).toBe(1350);
	});
});

describe("出差模块关掉之后，界面标记也不再画", () => {
	it("日历条目的 pending / advanced 标记都清了", () => {
		const d = data();
		const on = dayItemsMap(d, true);
		const off = dayItemsMap(d, false);
		const flatOn = [...on.values()].flat();
		const flatOff = [...off.values()].flat();
		expect(flatOn.some((i) => i.pending)).toBe(true);
		expect(flatOn.some((i) => i.advanced)).toBe(true);
		expect(flatOff.some((i) => i.pending || i.advanced)).toBe(false);
		// 条目本身还在，只是不再标成出差
		expect(flatOff.some((i) => i.entry.id === "train")).toBe(true);
	});

	it("核销表和待报合计都空掉，不再有「其中 ¥300 待报销」这行小字", () => {
		const d = data();
		expect(tripAccounting(d, true).advanced.size).toBe(2);
		expect(tripAccounting(d, false).advanced.size).toBe(0);
		expect(pendingReimb(d, "2026-12", true).total).toBe(300);
		expect(pendingReimb(d, "2026-12", false)).toEqual({ total: 0, count: 0 });
	});
});
