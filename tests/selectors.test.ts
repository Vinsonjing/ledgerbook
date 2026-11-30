import { describe, expect, it } from "vitest";
import { createDefaultData } from "../src/defaults";
import { monthAgg, netOf, spreadInMonth, yearAgg } from "../src/selectors";
import type { Entry, LedgerData } from "../src/types";

/**
 * 汇总口径是这个插件的命。这些用例锁死三件事：
 * 1. 支出加支出、收入抵支出，净额不会算反；
 * 2. 分次的记录当月只算摊到当月的那一份，不是一笔全砸在付款月；
 * 3. 收入只到月，不落到日历格子上。
 */
function data(): LedgerData {
	return createDefaultData();
}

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

function income(month: string, amount: number, extra: Partial<Entry> = {}): Entry {
	seq++;
	return {
		id: `i${seq}`,
		kind: "income",
		amount,
		date: month,
		month,
		precision: "month",
		categoryId: "c-salary",
		note: "工资",
		createdAt: seq,
		...extra
	};
}

describe("netOf —— 一条记录的净额", () => {
	it("普通支出就是金额本身", () => {
		expect(netOf(expense("2026-11-01", 38))).toBe(38);
	});

	it("临时支出扣掉二手回收价：300 买的 250 卖掉，实际只花 50", () => {
		const e = expense("2026-11-01", 300, { temp: true, resale: 250 });
		expect(netOf(e)).toBe(50);
	});

	it("卖得比买价高，净额是负数（这波反倒赚了）", () => {
		const e = expense("2026-11-01", 300, { temp: true, resale: 350 });
		expect(netOf(e)).toBe(-50);
	});

	it("不是临时支出就不看回收价", () => {
		const e = expense("2026-11-01", 300, { resale: 250 });
		expect(netOf(e)).toBe(300);
	});
});

describe("monthAgg —— 月度汇总", () => {
	it("支出、收入、结余、笔数", () => {
		const d = data();
		d.entries = [expense("2026-11-02", 30), expense("2026-11-05", 20), income("2026-11", 5000)];
		const agg = monthAgg(d, "2026-11");
		expect(agg.expense).toBe(50);
		expect(agg.income).toBe(5000);
		expect(agg.net).toBe(4950);
		expect(agg.count).toBe(3);
		expect(agg.activeDays).toBe(2);
	});

	it("只统计本月的，别的月不进账", () => {
		const d = data();
		d.entries = [expense("2026-10-31", 99), expense("2026-11-01", 1)];
		expect(monthAgg(d, "2026-11").expense).toBe(1);
	});

	it("预算：当月设了就用当月的，没设就落回默认值", () => {
		const d = data();
		d.settings.defaultBudget = 3000;
		d.budgets = { "2026-11": 5000 };
		expect(monthAgg(d, "2026-11").budget).toBe(5000);
		expect(monthAgg(d, "2026-12").budget).toBe(3000);
	});

	it("分次的钱当月只算一份", () => {
		const d = data();
		// 1200 分 12 个月，从 11 月开始扣
		d.entries = [expense("2026-11-10", 1200, { spread: { count: 12, freq: "month", from: "2026-11-10" } })];
		expect(monthAgg(d, "2026-11").expense).toBe(100);
		expect(monthAgg(d, "2026-12").expense).toBe(100);
	});

	it("收入只到月：不占日历格子，但算进收入", () => {
		const d = data();
		d.entries = [income("2026-11", 8000)];
		const agg = monthAgg(d, "2026-11");
		expect(agg.income).toBe(8000);
		expect(agg.activeDays).toBe(0);
	});
});

describe("spreadInMonth —— 摊到某个月的份额", () => {
	it("按月摊 12 次", () => {
		const e = expense("2026-11-10", 1200, { spread: { count: 12, freq: "month", from: "2026-11-10" } });
		expect(spreadInMonth(e, "2026-11")).toBe(100);
		expect(spreadInMonth(e, "2027-10")).toBe(100);
	});

	it("摊完之后的那几个月是 0", () => {
		const e = expense("2026-11-10", 300, { spread: { count: 3, freq: "month", from: "2026-11-10" } });
		expect(spreadInMonth(e, "2027-02")).toBe(0);
	});
});

describe("yearAgg —— 年度汇总", () => {
	it("十二个月加起来，不重不漏", () => {
		const d = data();
		d.entries = [expense("2026-01-05", 100), expense("2026-11-05", 200), income("2026-06", 1000)];
		const y = yearAgg(d, 2026);
		expect(y.months.length).toBe(12);
		expect(y.expense).toBe(300);
		expect(y.income).toBe(1000);
	});
});
