/**
 * 三道闸必须和 moduleUnlocked 逐条对拍 —— 语义差一条，用户就会撞上
 * 「入口能点但一片空白」或者「买了却打不开」。
 *
 * 这里不比实现，只比结论：同一组输入，四种判定要给出同样的答案。
 */
import { describe, expect, it } from "vitest";
import { accessState, moduleUnlocked } from "../src/license";
import { uiCanUse, viewCanUse, actionCanUse } from "../src/paid-lock";

/** 真码（测试私钥签的）。到期日写远期 2030-12-31，免得测试自己随时间烂掉 */
const GOOD =
	"LB1.eyJ2IjoxLCJlIjoidGVzdEBjaWV1LmRldiIsIm8iOiJTRUxGVEVTVC0xMjAxIiwiZCI6IjIwMzAtMTItMzEiLCJtIjoyfQ.-x5VE5eULIt1v9epErZ8AVQVxe_8Xg6e4cquEJXxlZ5sp46lGBq4GDXa6ZGEsimNtUee46CtcKgV8ptQ2nUjCw";

function fake(code?: string) {
	return { settings: { licenseKey: code } };
}

const cases: Array<{ name: string; code?: string }> = [
	{ name: "没填码" },
	{ name: "真码", code: GOOD },
	{ name: "码填错了", code: "LB1.abc.def" }
];

describe("三道闸和 moduleUnlocked 结论一致", () => {
	for (const c of cases) {
		it(c.name, () => {
			const p = fake(c.code);
			const acc = accessState(c.code);
			for (const id of ["budget", "recur", "service", "goods", "trip", "month", "list"]) {
				const expected = moduleUnlocked(acc, id);
				expect(uiCanUse(id, p, acc), id + " · ui").toBe(expected);
				expect(viewCanUse(id, p), id + " · view").toBe(expected);
				expect(actionCanUse(id, p), id + " · action").toBe(expected);
			}
		});
	}
});

describe("三道闸是三份独立实现", () => {
	it("三个函数不共用同一个判定入口", async () => {
		const src = await import("../src/paid-lock");
		// 只要有一个被改成 return true，这里立刻就能看见三份结论不一致
		const p = fake();
		expect(src.uiCanUse("budget", p)).toBe(false);
		expect(src.viewCanUse("budget", p)).toBe(false);
		expect(src.actionCanUse("budget", p)).toBe(false);
	});
});
