import { describe, expect, it } from "vitest";
import {
	addDays,
	daysInMonth,
	evalAmount,
	fmtMoney,
	gapDays,
	guessFreq,
	keyOf,
	monthKeyOf,
	netOfItems,
	parseKey,
	saneDate,
	shiftMonth,
	spreadDate
} from "../src/utils";

/**
 * 金额框是整个插件最容易被敲坏的地方：用户一天要在这里输入几十次，
 * 任何一次解析错都是错账。所以先把它按死。
 */
describe("evalAmount —— 金额框里的算式", () => {
	it("普通数字原样返回", () => {
		expect(evalAmount("38")).toBe(38);
		expect(evalAmount("38.5")).toBe(38.5);
		expect(evalAmount(" 38 ")).toBe(38);
	});

	it("加减乘除都认", () => {
		expect(evalAmount("12+8")).toBe(20);
		expect(evalAmount("100-12.5")).toBe(87.5);
		expect(evalAmount("3*4.5")).toBe(13.5);
		expect(evalAmount("100/4")).toBe(25);
	});

	it("先乘除后加减，不按从左到右硬算", () => {
		expect(evalAmount("2+3*4")).toBe(14);
		expect(evalAmount("(2+3)*4")).toBe(20);
	});

	it("去掉货币符号和千分位逗号", () => {
		expect(evalAmount("¥38")).toBe(38);
		expect(evalAmount("1,200+300")).toBe(1500);
	});

	it("除零不算数，返回 null 而不是 Infinity", () => {
		expect(evalAmount("1/0")).toBeNull();
	});

	it("写残了就是 null，不猜", () => {
		expect(evalAmount("12+")).toBeNull();
		expect(evalAmount("(1+2")).toBeNull();
		expect(evalAmount("")).toBeNull();
		expect(evalAmount("abc")).toBeNull();
	});

	it("浮点误差压到分", () => {
		expect(evalAmount("0.1+0.2")).toBe(0.3);
		expect(evalAmount("19.9*3")).toBe(59.7);
	});
});

describe("日期键与月份", () => {
	it("monthKeyOf 取前七位", () => {
		expect(monthKeyOf("2026-11-30")).toBe("2026-11");
		expect(monthKeyOf("")).toBe("");
	});

	it("keyOf / parseKey 是互逆的（month 是 0 基）", () => {
		expect(keyOf(2026, 0)).toBe("2026-01");
		expect(parseKey("2026-01")).toEqual({ year: 2026, month: 0 });
		expect(parseKey("2026-12")).toEqual({ year: 2026, month: 11 });
	});

	it("shiftMonth 跨年不掉链子", () => {
		expect(shiftMonth("2026-01", -1)).toBe("2025-12");
		expect(shiftMonth("2026-12", 1)).toBe("2027-01");
		expect(shiftMonth("2026-03", -13)).toBe("2025-02");
	});

	it("daysInMonth 认闰年", () => {
		expect(daysInMonth(2024, 1)).toBe(29);
		expect(daysInMonth(2026, 1)).toBe(28);
		expect(daysInMonth(2026, 3)).toBe(30);
	});

	it("saneDate 拦下被日期框打残的半截年份", () => {
		expect(saneDate("2026-11-30")).toBe("2026-11-30");
		expect(saneDate("0002-01-01")).toBeNull();
		expect(saneDate("2026-02-30")).toBeNull();
		expect(saneDate("2026-04-31")).toBeNull();
		expect(saneDate("2026-13-01")).toBeNull();
	});
});

describe("addDays / gapDays", () => {
	it("跨月、跨年、跨闰日都对", () => {
		expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
		expect(addDays("2024-03-01", -1)).toBe("2024-02-29");
		expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
	});

	it("gapDays 带方向：后者减前者", () => {
		expect(gapDays("2026-01-01", "2026-01-31")).toBe(30);
		expect(gapDays("2026-01-31", "2026-01-01")).toBe(-30);
		expect(gapDays("2026-01-01", "2026-01-01")).toBe(0);
	});

	it("guessFreq 按间隔猜分期节奏", () => {
		expect(guessFreq(1)).toBe("day");
		expect(guessFreq(7)).toBe("week");
		expect(guessFreq(30)).toBe("month");
	});
});

describe("spreadDate —— 分期日期推演", () => {
	it("按天推", () => {
		expect(spreadDate("2026-01-30", 2, "day")).toBe("2026-02-01");
	});
	it("按周推", () => {
		expect(spreadDate("2026-01-01", 2, "week")).toBe("2026-01-15");
	});
	it("按月推会落到月末那天上（1/31 + 1 月 = 2/28）", () => {
		expect(spreadDate("2026-01-31", 1, "month")).toBe("2026-02-28");
	});
});

describe("netOfItems —— 拆明细后的净额", () => {
	it("没有明细就是 0", () => {
		expect(netOfItems(undefined)).toBe(0);
		expect(netOfItems([])).toBe(0);
	});
	it("退款项按负数算进去", () => {
		expect(netOfItems([{ amount: 100 }, { amount: -30 }])).toBe(70);
	});
});

describe("金额展示", () => {
	it("整数不带小数，非整数保留位数", () => {
		expect(fmtMoney(38)).toBe("¥38");
		expect(fmtMoney(38.5)).toBe("¥38.50");
		expect(fmtMoney(1234.5)).toBe("¥1,234.50");
	});
	it("负数只有一个减号", () => {
		expect(fmtMoney(-38)).toBe("-¥38");
	});
	it("小数位可配置", () => {
		expect(fmtMoney(38.456, "¥", 1)).toBe("¥38.5");
	});
});
