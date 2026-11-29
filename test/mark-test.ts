import "./shim";
import { LedgerStore } from "../src/store";
import { createDefaultData } from "../src/defaults";
import { markedEntries } from "../src/selectors";

/* 记号（糟糕的支出 / 好运多多）写盘 → 读回 → 统计，整条链路跑一遍 */

const store = new LedgerStore({} as any, { settings: { dataPath: "x.md" } } as any);
store.data = createDefaultData();
(store as any).hydrated = true;

const fail: string[] = [];
const ok = (cond: boolean, msg: string) => {
	console.log(`${cond ? "ok  " : "FAIL"}  ${msg}`);
	if (!cond) fail.push(msg);
};

// 1. 记两笔支出 + 一笔收入，给支出打 bad、收入打 lucky
const e1 = store.upsertEntry({ kind: "expense", amount: 73.9, date: "2026-08-14", categoryId: "c-food", note: "冰淇淋", mark: "bad" });
store.upsertEntry({ kind: "expense", amount: 18.6, date: "2026-08-25", categoryId: "c-shopping", note: "头盔", mark: "bad" });
store.upsertEntry({ kind: "expense", amount: 45, date: "2026-08-11", categoryId: "c-fun", note: "电影票" });
const i1 = store.upsertEntry({ kind: "income", amount: 2000, date: "2026-08", categoryId: "i-bonus", note: "奖金", mark: "lucky" });

ok(e1.mark === "bad", "支出能打上 bad");
ok(i1.mark === "lucky", "收入能打上 lucky");

// 2. 方向不对的记号要被挡掉
const wrong = store.upsertEntry({ kind: "income", amount: 1, date: "2026-08", categoryId: "i-other", note: "测试", mark: "bad" });
ok(wrong.mark === undefined, "收入上不接受 bad");
store.deleteEntry(wrong.id);

// 3. 只改金额（不传 mark）不能把记号弄丢
store.upsertEntry({ id: e1.id, kind: "expense", amount: 80, date: "2026-08-14", categoryId: "c-food", note: "冰淇淋" });
ok(store.getEntry(e1.id)?.mark === "bad", "不传 mark 时保留原记号");

// 4. 传空串 = 明确取消
store.upsertEntry({ id: e1.id, kind: "expense", amount: 80, date: "2026-08-14", categoryId: "c-food", note: "冰淇淋", mark: "" });
ok(store.getEntry(e1.id)?.mark === undefined, "传空串能取消记号");
store.upsertEntry({ id: e1.id, kind: "expense", amount: 73.9, date: "2026-08-14", categoryId: "c-food", note: "冰淇淋", mark: "bad" });

// 5. 写盘再读回，记号还在
const text = store.serialize();
ok(text.includes('"mark":"bad"'), "序列化后带着 mark 字段");

const parsed = store.parseContent(text);
ok(!!parsed, "能解析回来");
const store2 = new LedgerStore({} as any, { settings: { dataPath: "x.md" } } as any);
const back = store2.migrate(parsed!);
const backE1 = back.entries.find((e) => e.note === "冰淇淋");
const backI1 = back.entries.find((e) => e.note === "奖金");
ok(backE1?.mark === "bad", "读回后支出记号还在");
ok(backI1?.mark === "lucky", "读回后收入记号还在");
ok(back.entries.find((e) => e.note === "电影票")?.mark === undefined, "没打记号的记录不会凭空长出 mark");

// 6. 卡片取数：不分月份，全部历史
const bad = markedEntries(back, "bad");
const lucky = markedEntries(back, "lucky");
ok(bad.length === 2, `糟糕的支出共 2 笔（实际 ${bad.length}）`);
ok(bad[0].date === "2026-08-25" && bad[1].date === "2026-08-14", "最近的排前面");
ok(lucky.length === 1 && lucky[0].amount === 2000, "好运多多 1 笔");

// 换到别的月份（甚至别的年份）也要照样出现
back.entries.push({
	id: "x1",
	kind: "expense",
	amount: 500,
	date: "2025-03-02",
	month: "2025-03",
	precision: "day",
	categoryId: "c-food",
	note: "去年踩的坑",
	mark: "bad",
	createdAt: 1,
	updatedAt: 1
} as any);
const allBad = markedEntries(back, "bad");
ok(allBad.length === 3, `跨年份累计 3 笔（实际 ${allBad.length}）`);
ok(allBad[allBad.length - 1].id === "x1", "最老的一笔排在最后");

// 7. 脏数据：收入上写了 bad，读盘时应该被清掉
const dirty = store2.migrate({
	version: 4,
	entries: [
		{ id: "d1", kind: "income", amount: 10, date: "2026-08", precision: "month", categoryId: "i-other", note: "脏", mark: "bad" },
		{ id: "d2", kind: "expense", amount: 10, date: "2026-08-01", precision: "day", categoryId: "c-other", note: "脏2", mark: "lucky" }
	],
	categories: createDefaultData().categories,
	budgets: {},
	services: [],
	settings: createDefaultData().settings
} as any);
ok(dirty.entries.every((e) => e.mark === undefined), "类型对不上的脏记号读盘时被清掉");

console.log(fail.length ? `\n${fail.length} 项失败` : "\n全部通过");
process.exit(fail.length ? 1 : 0);
