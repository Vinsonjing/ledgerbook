import { describe, expect, it } from "vitest";
import { cleanLabel, normalizeDate, parseAmountValue, parseCSV, toCSV } from "../src/csv";

/**
 * 导入是「一次性毁掉一堆数据」的最短路径：解析错一行，账本就多一条假账。
 * 所以这里既测正常写法，也测各家导出工具的怪写法。
 */
describe("parseCSV", () => {
	it("逗号分隔的普通表格", () => {
		expect(parseCSV("日期,金额\n2026-01-02,38")).toEqual([
			["日期", "金额"],
			["2026-01-02", "38"]
		]);
	});

	it("带引号的字段里可以有逗号和换行", () => {
		const rows = parseCSV('日期,备注\n2026-01-02,"午饭,加了个鸡腿"');
		expect(rows[1][1]).toBe("午饭,加了个鸡腿");
	});

	it("双引号转义（Excel 里写两个引号）", () => {
		expect(parseCSV('a\n"他说""好"""')[1][0]).toBe('他说"好"');
	});

	it("从 Excel 直接粘贴的 Tab 分隔也认", () => {
		expect(parseCSV("日期\t金额\n2026-01-02\t38")[1]).toEqual(["2026-01-02", "38"]);
	});

	it("吃掉 BOM 和空行", () => {
		expect(parseCSV("\uFEFF日期,金额\r\n\r\n2026-01-02,38\r\n")).toEqual([
			["日期", "金额"],
			["2026-01-02", "38"]
		]);
	});
});

describe("toCSV", () => {
	it("带 BOM、CRLF，能被 Excel 直接认", () => {
		const out = toCSV([["日期", "金额"], ["2026-01-02", 38]]);
		expect(out.startsWith("\uFEFF")).toBe(true);
		expect(out).toContain("\r\n");
	});

	it("逗号、引号、换行都转义", () => {
		expect(toCSV([["a,b", 'say "hi"', "两\n行"]])).toBe('\uFEFF"a,b","say ""hi""","两\n行"');
	});

	it("导出再导入，内容不变（往返一致）", () => {
		const rows = [
			["日期", "金额", "备注"],
			["2026-01-02", "38.5", '午饭, 加了"鸡腿"']
		];
		expect(parseCSV(toCSV(rows))).toEqual(rows);
	});
});

describe("normalizeDate", () => {
	it("各种分隔符", () => {
		expect(normalizeDate("2026-1-2")).toEqual({ date: "2026-01-02", monthOnly: false });
		expect(normalizeDate("2026/01/02")).toEqual({ date: "2026-01-02", monthOnly: false });
		expect(normalizeDate("2026年1月2日")).toEqual({ date: "2026-01-02", monthOnly: false });
	});

	it("只有月份 = 收入那类记录", () => {
		expect(normalizeDate("2026-01")).toEqual({ date: "2026-01", monthOnly: true });
		expect(normalizeDate("2026年1月")).toEqual({ date: "2026-01", monthOnly: true });
	});

	it("美式 月/日/年", () => {
		expect(normalizeDate("1/2/2026")).toEqual({ date: "2026-01-02", monthOnly: false });
	});

	it("读不出来就是 null", () => {
		expect(normalizeDate("昨天")).toBeNull();
		expect(normalizeDate("")).toBeNull();
	});
});

describe("parseAmountValue", () => {
	it("普通数字", () => {
		expect(parseAmountValue("38")).toBe(38);
		expect(parseAmountValue("38.5")).toBe(38.5);
	});

	it("货币符号和千分位", () => {
		expect(parseAmountValue("¥1,200.50")).toBe(1200.5);
		expect(parseAmountValue("CN¥5,373.-")).toBe(5373);
	});

	it("负数三种写法", () => {
		expect(parseAmountValue("-¥120")).toBe(-120);
		expect(parseAmountValue("(1,200)")).toBe(-1200);
		expect(parseAmountValue("¥-120")).toBe(-120);
	});

	it("欧式小数逗号", () => {
		expect(parseAmountValue("1.234,56")).toBe(1234.56);
	});

	it("带单位", () => {
		expect(parseAmountValue("1200.50 元")).toBe(1200.5);
	});

	it("空值和乱码返回 null", () => {
		expect(parseAmountValue("")).toBeNull();
		expect(parseAmountValue("—")).toBeNull();
	});
});

describe("cleanLabel —— Notion 关系属性留下的页面路径", () => {
	it("只取括号前面那截", () => {
		expect(cleanLabel("Entertainment (Finance%20Record/outcome%20type/Entertainment%20ab.md)")).toBe("Entertainment");
	});

	it("还原 %20 这类转义", () => {
		expect(cleanLabel("Eat%20%26%20Drink (x/y.md)")).toBe("Eat & Drink");
	});

	it("没有括号就原样压缩空格", () => {
		expect(cleanLabel("  午饭   加鸡腿  ")).toBe("午饭 加鸡腿");
	});
});
