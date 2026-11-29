import "./shim";
import { LedgerStore } from "../src/store";
import { createDefaultData } from "../src/defaults";
import { dayItemsMap, entryShares, monthAgg, spreadOccurrences, spreadInMonth, yearAgg } from "../src/selectors";
import type { LedgerData } from "../src/types";

/* 分次（一次付掉、按次摊开）：分摊金额守恒 → 月/日统计 → 复制 → 合并 → 拆开 → 读盘校验 */

const fail: string[] = [];
const ok = (cond: boolean, msg: string) => {
	console.log(`${cond ? "ok  " : "FAIL"}  ${msg}`);
	if (!cond) fail.push(msg);
};
const near = (a: number, b: number) => Math.abs(a - b) < 0.005;

const store = new LedgerStore({} as any, { settings: { dataPath: "x.md" } } as any);
store.data = createDefaultData();
(store as any).hydrated = true;

/* 1. 网球班：2560 分 16 次，每周，从 2026-08-05 起 */
const tennis = store.upsertEntry({
	kind: "expense",
	amount: 2560,
	date: "2026-08-05",
	categoryId: "c-fun",
	note: "网球班",
	mark: "bad",
	spread: { count: 16, freq: "week", from: "2026-08-05" }
});

ok(!!tennis.spread, "分次写进去了");
ok(tennis.spread!.count === 16, "次数 16");
ok(tennis.spread!.until === "2026-11-18", `结束日期自动算成 2026-11-18（实际 ${tennis.spread!.until}）`);

const occ = spreadOccurrences(tennis);
ok(occ.length === 16, "摊出 16 次");
ok(near(occ.reduce((s, o) => s + o.amount, 0), 2560), "16 次加起来刚好 2560，一分不差");
ok(occ.every((o) => near(o.amount, 160)), "每次 160");
ok(occ[0].date === "2026-08-05" && occ[1].date === "2026-08-12", "每隔 7 天一次");
ok(occ[15].date === "2026-11-18", "最后一次落在 11-18");

/* 2. 尾差：1000 分 3 次，最后一笔吃掉 0.01 */
const odd = store.upsertEntry({
	kind: "expense",
	amount: 1000,
	date: "2026-08-01",
	categoryId: "c-fun",
	note: "尾差测试",
	spread: { count: 3, freq: "month", from: "2026-08-01" }
});
const oddOcc = spreadOccurrences(odd);
ok(near(oddOcc.reduce((s, o) => s + o.amount, 0), 1000), "除不尽时合计仍然等于总额");
ok(near(oddOcc[2].amount, 333.34), `最后一笔补尾差 333.34（实际 ${oddOcc[2].amount}）`);
ok(oddOcc[2].date === "2026-10-01", "按月推：8-01 → 10-01");

/* 3. 月度统计：8 月摊到 4 次（8/5、8/12、8/19、8/26） */
const aug = monthAgg(store.data, "2026-08");
ok(near(spreadInMonth(tennis, "2026-08"), 640), `8 月摊到 640（实际 ${spreadInMonth(tennis, "2026-08")}）`);
ok(near(spreadInMonth(tennis, "2026-09"), 800), `9 月摊到 800（9 月有 5 次：9/2 9/9 9/16 9/23 9/30）`);
ok(near(spreadInMonth(tennis, "2026-11"), 480), "11 月摊到 480（3 次）");
ok(aug.expense >= 640, "8 月支出包含摊进来的 640");

/* 4. 日统计：日和必须等于月，不能出现「日历加起来对不上月支出」 */
const byDay = dayItemsMap(store.data);
const augDays = [...byDay.entries()].filter(([d]) => d.startsWith("2026-08"));
const daySum = augDays.reduce((s, [, items]) => s + items.filter((i) => i.entry.kind === "expense").reduce((a, b) => a + b.amount, 0), 0);
ok(near(daySum, aug.expense), `8 月各天加起来 ${daySum.toFixed(2)} = 月支出 ${aug.expense.toFixed(2)}`);
ok((byDay.get("2026-08-12") || []).some((i) => i.entry.id === tennis.id), "8/12 这天有网球班");
ok(!(byDay.get("2026-08-06") || []).some((i) => i.entry.id === tennis.id), "8/6 没有（不是天天有）");

/* 5. 年度统计：一年只算 1 笔，金额按摊到这一年的算 */
const y = yearAgg(store.data, 2026);
const tennisShare = entryShares(store.data).filter((s) => s.entry.id === tennis.id).reduce((s, x) => s + x.amount, 0);
ok(near(tennisShare, 2560), "跨到 2026 年的部分加起来还是 2560");
ok(entryShares(store.data).filter((s) => s.entry.id === tennis.id).length === 4, "摊到了 4 个月 → 4 条 share");
ok(y.expenseCount >= 2, "年度笔数按记录数算，不按次数算");

/* 6. 复制：复制到下周，起点跟着走 */
const copy = store.duplicateEntry(tennis.id, "week")!;
ok(copy.date === "2026-08-12", "复制出来的日期是下周同一天");
ok(copy.spread?.from === "2026-08-12", "分次的起点也跟着挪到 08-12");
ok(copy.amount === 2560 && copy.mark === "bad", "金额和记号一起复制");
store.deleteEntry(copy.id);

/* 7. 合并：把 16 条 160 收成一笔 2560 */
const made: string[] = [];
for (let i = 0; i < 16; i++) {
	const d = new Date(2026, 7, 5 + i * 7);
	const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
	made.push(store.upsertEntry({ kind: "expense", amount: 160, date: iso, categoryId: "c-fun", note: "网球课" }).id);
}
const before = store.data.entries.length;
const merged = store.mergeIntoSpread(made, { count: 16, freq: "week", from: "2026-08-05" })!;
ok(!!merged && merged.amount === 2560, `合并后整笔 2560（实际 ${merged?.amount}）`);
ok(store.data.entries.length === before - 15, "16 条变成 1 条");
ok(merged.spread?.count === 16 && merged.spread?.from === "2026-08-05", "次数和起点对");
ok(near(spreadInMonth(merged, "2026-08"), 640), "合并后 8 月还是摊 640，账面没变");

/* 8. 拆开：还原成 16 条 */
const un = store.unmergeSpread(merged.id);
ok(un === 16, `拆回 16 条（实际 ${un}）`);
const flat = store.data.entries.filter((e) => e.note === "网球课");
ok(flat.length === 16, "16 条都在");
ok(near(flat.reduce((s, e) => s + e.amount, 0), 2560), "拆开后合计仍是 2560");
ok(flat.every((e) => !e.spread), "拆开后不再是分次");

/* 9. 读盘：非法的分次要被清掉，合法的要留住 */
const data2 = store.migrate({
	version: 4,
	entries: [
		{ id: "s1", kind: "expense", amount: 300, date: "2026-08-01", precision: "day", categoryId: "c-fun", note: "合法", spread: { count: 6, freq: "week", from: "2026-08-01" } },
		{ id: "s2", kind: "expense", amount: 300, date: "2026-08-01", precision: "day", categoryId: "c-fun", note: "次数1", spread: { count: 1, freq: "week", from: "2026-08-01" } },
		{ id: "s3", kind: "expense", amount: 300, date: "2026-08-01", precision: "day", categoryId: "c-fun", note: "次数离谱", spread: { count: 9999, freq: "week", from: "2026-08-01" } },
		{ id: "s4", kind: "income", amount: 300, date: "2026-08", precision: "month", categoryId: "i-other", note: "收入不该有", spread: { count: 6, freq: "week", from: "2026-08-01" } },
		{ id: "s5", kind: "expense", amount: 300, date: "2026-08-01", precision: "day", categoryId: "c-fun", note: "节奏乱写", spread: { count: 4, freq: "hourly", from: "2026-08-01" } }
	],
	categories: createDefaultData().categories,
	budgets: {},
	services: [],
	settings: createDefaultData().settings
} as unknown as LedgerData);

const byId = (id: string) => data2.entries.find((e) => e.id === id);
ok(!!byId("s1")?.spread, "合法的分次读盘后还在");
ok(byId("s1")?.spread?.until === "2026-09-05", "until 读盘时按次数重算");
ok(byId("s2")?.spread === undefined, "1 次的当成普通记录");
ok(byId("s3")?.spread === undefined, "次数超范围被丢掉");
ok(byId("s4")?.spread === undefined, "收入不接受分次");
ok(byId("s5")?.spread?.freq === "week", "节奏写坏了兜底成每周");

console.log(fail.length ? `\n${fail.length} 项失败` : "\n全部通过");
process.exit(fail.length ? 1 : 0);
