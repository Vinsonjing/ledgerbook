import { describe, expect, it } from "vitest";
import { MODULES, MODULE_BY_ID, TAB_MODULE, VIEW_MODULE, moduleOn } from "../src/modules";
import { LITE } from "../src/edition";
import { VIEW_TYPE_GOODS, VIEW_TYPE_LIST, VIEW_TYPE_MONTH, VIEW_TYPE_SAVING, VIEW_TYPE_SERVICE, VIEW_TYPE_STATS, VIEW_TYPE_TRIP, VIEW_TYPE_YEAR } from "../src/constants";

/**
 * 模块表既是「设置页长什么样」，也是以后唯一的收费结构出处。
 * 这几条断言守住的是：别登记重复 id、别让核心模块被关掉、别让页签指到不存在的模块。
 */
describe("模块登记表", () => {
	it("id 唯一", () => {
		const ids = MODULES.map((m) => m.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	it("每个模块都有名字和说明（设置页要直接拿来渲染）", () => {
		for (const m of MODULES) {
			expect(m.label.length).toBeGreaterThan(0);
			expect(m.desc.length).toBeGreaterThan(0);
		}
	});

	it("只有月视图是锁死的：它关了等于插件没装", () => {
		const locked = MODULES.filter((m) => m.locked).map((m) => m.id);
		expect(locked).toEqual(["month"]);
	});

	it("页签都能对上模块", () => {
		expect(Object.keys(TAB_MODULE).sort()).toEqual(["goods", "list", "month", "saving", "stats", "year"]);
	});

	it("九个视图都有归属模块（否则关不掉，也说不清归谁）", () => {
		for (const v of [VIEW_TYPE_MONTH, VIEW_TYPE_YEAR, VIEW_TYPE_STATS, VIEW_TYPE_LIST, VIEW_TYPE_SAVING, VIEW_TYPE_GOODS, VIEW_TYPE_TRIP, VIEW_TYPE_SERVICE]) {
			expect(VIEW_MODULE[v]).toBeTruthy();
		}
	});

	it("模块表里不再有免费/付费之分", () => {
		for (const m of MODULES) {
			expect(Object.keys(m)).not.toContain("tier");
		}
	});
});

describe("moduleOn —— 开关怎么读", () => {
	it("没存过就用默认值：现有模块一律开着", () => {
		for (const m of MODULES) {
			if (m.locked) continue;
			// 只有明确 defaultOn:false 的才默认关；lite 里付费模块一律当作关
			const want = m.paid && LITE ? false : m.defaultOn !== false;
			expect(moduleOn(undefined, m.id)).toBe(want);
		}
	});

	it("存过的值优先于默认值", () => {
		expect(moduleOn({ goods: false }, "goods")).toBe(false);
		// lite 里付费模块没有开关：存了 true 也不生效
		expect(moduleOn({ goods: true }, "goods")).toBe(!LITE);
	});

	it("锁死的模块怎么设都开着", () => {
		expect(moduleOn({ month: false }, "month")).toBe(true);
	});

	it("不认识的 id 当作开着，不让拼错的 id 把功能藏掉", () => {
		expect(moduleOn({}, "no-such-module")).toBe(true);
	});
});
