import "./shim";
import { LedgerStore } from "../src/store";
import { budgetPool, cardRows, dayItemsMap, daysInclusive, goodsGroups, goodsRows, goodsSummary, monthAgg, pendingReimb, projectRows, savingPoints, savingSummary, subscriptionBoard, tempRows, tripRows, tripSummary, yearAgg } from "../src/selectors";
import { createDefaultData } from "../src/defaults";
import { isHomeOverheadNote, isTravelCostCategoryName } from "../src/utils";

// 验证：订阅标记、卡片关联、卡本身，走一遍 migrate + 序列化 + 再读回来都还在
const store = new LedgerStore({} as any, {} as any);
const base = createDefaultData();
const raw: any = {
	...base,
	cards: [{ id: "card-1", name: "天猫超市卡", purchasedAt: "2026-10-02", amount: 1500, bonus: 100, expiresAt: "2027-03-31", createdAt: 1, updatedAt: 1 }],
	budgets: { "2026-01": 5000, "2026-02": 3000, "2026-02x": 999 },
	budgetNotes: { "2026-02": "过年涨了一截", "bad-key": "该丢掉" },
	// 只有 true 才算跳过；歪键、非 true 的值都该被洗掉
	budgetSkip: { "2026-03": true, "bad-key": true, "2026-04": "yes" },
	categories: [
		...base.categories,
		// 歪值：不是布尔就当没设过
		{ id: "i-side", name: "私活", kind: "income", color: "#8FA6C0", extra: "yes" },
		// 标在支出分类上：没这回事，读盘清掉
		{ id: "c-bad", name: "乱标", kind: "expense", color: "#8FA6C0", extra: true },
		// 明确关掉的：重载不能又给打开
		{ id: "i-nopool", name: "奖金二号", kind: "income", color: "#8FA6C0", extra: false }
	],
	entries: [
		{ id: "e1", kind: "expense", amount: 888, date: "2026-01-20", month: "2026-01", precision: "day", categoryId: base.categories[0].id, note: "88VIP", sub: "year", createdAt: 1, updatedAt: 1 },
		{ id: "e2", kind: "expense", amount: 268.5, date: "2026-10-12", month: "2026-10", precision: "day", categoryId: base.categories[0].id, note: "卫生纸", cardId: "card-1", createdAt: 2, updatedAt: 2 },
		// 用赠金抵了一部分的：amount 只有本金，赠金单独记
		{ id: "e4", kind: "expense", amount: 189.9, date: "2026-10-20", month: "2026-10", precision: "day", categoryId: base.categories[0].id, note: "牛奶", cardId: "card-1", cardBonus: 21.6, createdAt: 4, updatedAt: 4 },
		// 没有卡的赠金：没有意义，读盘时该清掉
		{ id: "e5", kind: "expense", amount: 5, date: "2026-10-21", month: "2026-10", precision: "day", categoryId: base.categories[0].id, note: "空赠金", cardBonus: 9, createdAt: 5, updatedAt: 5 },
		// 指向不存在的卡：应该被断掉
		{ id: "e3", kind: "expense", amount: 10, date: "2026-10-13", month: "2026-10", precision: "day", categoryId: base.categories[0].id, note: "幽灵卡", cardId: "card-404", createdAt: 3, updatedAt: 3 },
		// 会出掉：买价 + 回收价
		{ id: "e6", kind: "expense", amount: 320, date: "2026-09-12", month: "2026-09", precision: "day", categoryId: base.categories[0].id, note: "卡带", temp: true, resale: 260, createdAt: 6, updatedAt: 6 },
		// temp 不是 true：resale 就成了孤儿，两个都得丢
		{ id: "e7", kind: "expense", amount: 100, date: "2026-09-13", month: "2026-09", precision: "day", categoryId: base.categories[0].id, note: "歪标记", temp: "yes", resale: 60, createdAt: 7, updatedAt: 7 },
		// 回收价 0：等于还没卖，temp 留着、resale 清掉
		{ id: "e8", kind: "expense", amount: 50, date: "2026-09-14", month: "2026-09", precision: "day", categoryId: base.categories[0].id, note: "零回收", temp: true, resale: 0, createdAt: 8, updatedAt: 8 },
		// temp 和 sub 写在一起：会出掉优先，订阅让位
		{ id: "e9", kind: "expense", amount: 80, date: "2026-09-15", month: "2026-09", precision: "day", categoryId: base.categories[0].id, note: "两个都写", temp: true, resale: 30, sub: "month", createdAt: 9, updatedAt: 9 },
		// 兼职：进「兼职」分类就算进池子，不用在每一笔上做标记
		{ id: "x1", kind: "income", amount: 1800, date: "2026-10", month: "2026-10", precision: "month", categoryId: "i-parttime", note: "帮人写小程序", createdAt: 10, updatedAt: 10 },
		// 工资：不进池子
		{ id: "x2", kind: "income", amount: 900, date: "2026-10", month: "2026-10", precision: "month", categoryId: "i-salary", note: "工资", createdAt: 11, updatedAt: 11 },
		// 明细：一串零碎并成的一笔。金额是几项之和，明细读盘、落盘都得活着
		{
			id: "e10",
			kind: "expense",
			amount: 58,
			date: "2026-10-22",
			month: "2026-10",
			precision: "day",
			categoryId: base.categories[0].id,
			note: "早饭等 4 项",
			items: [
				{ note: "早饭", amount: 8 },
				{ note: "奶茶", amount: 12 },
				{ note: "水果", amount: 15 },
				{ note: "打车", amount: 23 }
			],
			createdAt: 12,
			updatedAt: 12
		},
		// 歪明细：算不出来的金额、0 元都该被丢掉，只剩「瓶子」
		{
			id: "e11",
			kind: "expense",
			amount: 9,
			date: "2026-10-23",
			month: "2026-10",
			precision: "day",
			categoryId: base.categories[0].id,
			note: "歪明细",
			items: [
				{ note: "瓶子", amount: "9" },
				{ note: "零元", amount: 0 },
				{ note: "乱写", amount: "abc" }
			],
			createdAt: 13,
			updatedAt: 13
		}
	]
};

const m = store.migrate(raw);
(store as any).data = m;

const e1 = m.entries.find((e) => e.id === "e1")!;
const e2 = m.entries.find((e) => e.id === "e2")!;
const e3 = m.entries.find((e) => e.id === "e3")!;
console.log("订阅标记:", e1.sub === "year" ? "ok" : `丢了 (${e1.sub})`);
console.log("卡片关联:", e2.cardId === "card-1" ? "ok" : `丢了 (${e2.cardId})`);
console.log("幽灵卡已断:", e3.cardId === undefined ? "ok" : `没断 (${e3.cardId})`);
console.log(
	"赠金抵消:",
	m.entries.find((e) => e.id === "e4")!.cardBonus === 21.6 ? "ok" : `丢了 (${m.entries.find((e) => e.id === "e4")!.cardBonus})`,
	"· 没卡的赠金已清:",
	m.entries.find((e) => e.id === "e5")!.cardBonus === undefined ? "ok" : "还在"
);
console.log("卡数量:", m.cards.length);

/* 明细：一条记录里的小项，读盘不该被抹掉；歪项（0 元、算不出来的）该被丢掉 */
const it1 = m.entries.find((e) => e.id === "e10")!;
const it2 = m.entries.find((e) => e.id === "e11")!;
console.log(
	"明细:",
	it1.items?.length === 4 && it1.items[3].note === "打车" && it1.items[3].amount === 23 ? "ok" : `丢了 (${JSON.stringify(it1.items)})`,
	"· 歪项已清:",
	it2.items?.length === 1 && it2.items[0].note === "瓶子" && it2.items[0].amount === 9 ? "ok" : `异常 (${JSON.stringify(it2.items)})`,
	"· 金额仍是总额:", it1.amount === 58 ? "ok" : `异常 (${it1.amount})`
);

/* 分类上的「算进池子」：老账本默认只认「兼职」，歪值 / 支出分类上的都清掉 */
const catOf = (id: string) => m.categories.find((c) => c.id === id)!;
console.log(
	"分类标记:",
	catOf("i-parttime").extra === true ? "兼职 ok" : "兼职丢了",
	"· 歪值已清:", catOf("i-side").extra === undefined ? "ok" : `还在 (${catOf("i-side").extra})`,
	"· 支出上已清:", catOf("c-bad").extra === undefined ? "ok" : "还在",
	"· 明确关掉的不复活:", catOf("i-nopool").extra === false ? "ok" : `异常 (${catOf("i-nopool").extra})`
);

/* 兼职不再靠记录上的标记：同一个分类里的钱自动进池子，工资那笔不算 */
const x1 = m.entries.find((e) => e.id === "x1")!;
const x2 = m.entries.find((e) => e.id === "x2")!;
console.log("读完盘 · 兼职记录还在:", x1.categoryId === "i-parttime" && x1.amount === 1800 ? "ok" : "丢了", "· 工资在别的分类:", x2.categoryId === "i-salary" ? "ok" : "歪了");

const rows = cardRows(m);
console.log(
	"卡余额:",
	rows
		.map(
			(r) =>
				`${r.card.name} 剩 ${r.remaining}（共 ${r.total}，本金扣 ${r.used} + 赠金抵 ${r.bonusUsed} = 少了 ${r.consumed} / ${r.usedCount} 笔；本金剩 ${r.principalLeft} 赠金剩 ${r.bonusLeft}）`
		)
		.join("；")
);

// 序列化再读回来
const text = store.serialize();
const parsed = store.parseContent(text)!;
const m2 = store.migrate(parsed);
const e1b = m2.entries.find((e) => e.id === "e1")!;
const e2b = m2.entries.find((e) => e.id === "e2")!;
console.log("落盘后再读 · 订阅:", e1b.sub === "year" ? "ok" : "丢了");
console.log("落盘后再读 · 卡关联:", e2b.cardId === "card-1" ? "ok" : "丢了");
console.log(
	"落盘后再读 · 赠金抵消:",
	m2.entries.find((e) => e.id === "e4")!.cardBonus === 21.6 ? "ok" : `丢了 (${m2.entries.find((e) => e.id === "e4")!.cardBonus})`
);
console.log("落盘后再读 · 卡:", m2.cards.length === 1 ? "ok" : `异常 (${m2.cards.length})`);
// 分类标记要能过一遍序列化：漏在 compactJson 里就等于重载即丢
console.log(
	"落盘后再读 · 分类标记:",
	m2.categories.find((c) => c.id === "i-parttime")!.extra === true ? "ok" : "丢了",
	"· 关掉的没复活:",
	m2.categories.find((c) => c.id === "i-nopool")!.extra === false ? "ok" : "复活了"
);
console.log("预算:", m2.budgets["2026-01"] === 5000 ? "ok" : `异常 (${m2.budgets["2026-01"]})`, "· 歪键已清:", m2.budgets["2026-02x"] === undefined ? "ok" : "还在");
console.log("超支原因:", m2.budgetNotes["2026-02"] === "过年涨了一截" ? "ok" : `丢了 (${m2.budgetNotes["2026-02"]})`, "· 歪键已清:", m2.budgetNotes["bad-key"] === undefined ? "ok" : "还在");
console.log(
	"跳过结算:",
	m2.budgetSkip["2026-03"] === true ? "ok" : "丢了",
	"· 歪键已清:",
	m2.budgetSkip["bad-key"] === undefined ? "ok" : "还在",
	"· 非 true 已清:",
	m2.budgetSkip["2026-04"] === undefined ? "ok" : "还在"
);
// 预算表走的批量保存：整张表一次落库
// 注意这里要看 store.data —— m2 是读盘后重新 migrate 出来的另一份对象
(store as any).touch = () => {};
const sd = (store as any).data;
store.setBudgetsBulk([
	{ key: "2026-01", amount: 4800, note: "" },
	{ key: "2026-02", amount: 0, note: "" },
	{ key: "2026-03", amount: 2500, note: "三月超了", skip: true },
	{ key: "2026-04", amount: 2500, skip: false },
	{ key: "bad-key", amount: 999 }
]);
console.log(
	"批量保存:",
	sd.budgets["2026-01"] === 4800 ? "ok" : `异常 (${sd.budgets["2026-01"]})`,
	sd.budgets["2026-02"] === undefined ? "· 清零已删" : "· 清零没删",
	sd.budgets["bad-key"] === undefined ? "· 歪键已丢" : "· 歪键进来了"
);
console.log("批量原因:", sd.budgetNotes["2026-03"] === "三月超了" ? "ok" : "丢了", "· 空原因已清:", sd.budgetNotes["2026-02"] === undefined ? "ok" : "还在");

console.log(
	"批量跳过:",
	sd.budgetSkip["2026-03"] === true ? "ok" : "没进去",
	"· 取消勾选已删:",
	sd.budgetSkip["2026-04"] === undefined ? "ok" : "还在"
);

const pool = budgetPool(m2, 2026);
console.log(
	"池子:",
	`已结 ${pool.setCount} 个月 · 预算 ${pool.budget} · 支出 ${pool.expense} · 余额 ${pool.balance} · 未来 ${pool.leftMonths} 个月 · 跳过 ${pool.skipped} 个月`
);
// 抵消前 / 抵消后是两个数：只给一个，三千多到底是花超了还是补完还剩，全看人自己猜
console.log(
	"池子 · 抵消前:",
	pool.grossBalance === Math.round((pool.budget - pool.expense) * 100) / 100 ? `ok（${pool.grossBalance}）` : `异常 (${pool.grossBalance})`,
	"· 加上兼职:", Math.abs(pool.balance - (pool.grossBalance + pool.extra)) < 0.005 ? `ok（${pool.grossBalance} + ${pool.extra} = ${pool.balance}）` : "对不上"
);

/* 会出掉：这两个字段最容易被「逐字段重建」漏掉，读盘 + 落盘各验一遍 */
const t6 = m2.entries.find((e) => e.id === "e6")!;
const t7 = m2.entries.find((e) => e.id === "e7")!;
const t8 = m2.entries.find((e) => e.id === "e8")!;
const t9 = m2.entries.find((e) => e.id === "e9")!;
console.log(
	"落盘后再读 · 会出掉:",
	t6.temp === true && t6.resale === 260 ? "ok" : `丢了 (temp=${t6.temp} resale=${t6.resale})`,
	"· 歪标记已清:",
	t7.temp === undefined && t7.resale === undefined ? "ok" : "还在",
	"· 回收价 0 已清:",
	t8.temp === true && t8.resale === undefined ? "ok" : `异常 (${t8.resale})`,
	"· 与订阅互斥:",
	t9.temp === true && t9.sub === undefined ? "ok" : `异常 (sub=${t9.sub})`
);

// 明细再过一遍落盘 + 读盘：这是「逐字段重建」最容易漏的新字段
const it3 = m2.entries.find((e) => e.id === "e10")!;
console.log("落盘后再读 · 明细:", it3.items?.length === 4 && it3.items[1].amount === 12 ? "ok" : `丢了 (${JSON.stringify(it3.items)})`);

// upsertEntry：传 temp=false 要能把标记和回收价一起清掉
const saved = store.upsertEntry({ id: "e6", kind: "expense", amount: 320, date: "2026-09-12", categoryId: base.categories[0].id, temp: false });
console.log("取消会出掉:", saved.temp === undefined && saved.resale === undefined ? "ok" : `没清干净 (temp=${saved.temp} resale=${saved.resale})`);
// 再标回来，顺便验「标了会出掉会踢掉订阅」
store.upsertEntry({ id: "e6", kind: "expense", amount: 320, date: "2026-09-12", categoryId: base.categories[0].id, sub: "year", temp: true, resale: 250 });
const back = store.getEntry("e6")!;
console.log("标回会出掉:", back.temp === true && back.resale === 250 && back.sub === undefined ? "ok" : `异常 (sub=${back.sub} resale=${back.resale})`);

/* 多项录入：一批写进去，只落一次盘，每条的月份 / 类型 / 分类都得对 */
(store as any).touch = () => {};
const beforeCount = (store as any).data.entries.length;
const made = store.addEntries([
	{ kind: "expense", amount: 8, date: "2026-10-22", categoryId: "c-food", note: "早饭" },
	{ kind: "expense", amount: 12, date: "2026-10-22", categoryId: "c-food", note: "奶茶" },
	{ kind: "expense", amount: 15, date: "2026-10-22", categoryId: "c-food", note: "水果" },
	{ kind: "income", amount: 500, date: "2026-11", categoryId: "i-parttime", note: "帮人修图" }
]);
const added = (store as any).data.entries.slice(beforeCount);
console.log(
	"批量记:",
	made.length === 4 && added.length === 4 ? "ok" : `异常 (返回 ${made.length} / 落库 ${added.length})`,
	"· 月份:", added.every((e: any) => e.month === e.date.slice(0, 7)) ? "ok" : "歪了",
	"· 收入按月:", added[3].precision === "month" && added[3].date === "2026-11" ? "ok" : `异常 (${added[3].date})`,
	"· 合计:", added.slice(0, 3).reduce((s: number, e: any) => s + e.amount, 0) === 35 ? "35 ok" : "不对"
);
// 批量记的兼职收入也要进池子：分类说了算，不看记录上有没有标记
const pool2 = budgetPool((store as any).data, 2026);
console.log("池子认兼职:", pool2.extra === 2300 ? "ok (1800 + 500)" : `异常 (${pool2.extra})`);

/* 并成一条带明细：选中的几条 => 一条记录，几条的名字和钱变成它的 items */
const trio = added.slice(0, 3).map((e: any) => e.id);
const n0 = (store as any).data.entries.length;
const merged = store.mergeIntoItems(trio, { note: "", date: "", categoryId: "" })!;
const left3 = (store as any).data.entries.filter((e: any) => trio.includes(e.id));
console.log(
	"并成一条:",
	left3.length === 1 && (store as any).data.entries.length === n0 - 2 ? "ok" : `条数不对 (${left3.length})`,
	"· 合计:", merged.amount === 35 ? "35 ok" : `异常 (${merged.amount})`,
	"· 明细:", merged.items?.length === 3 && merged.items[0].note === "早饭" ? "ok" : `异常 (${JSON.stringify(merged.items)})`,
	"· 名称自动:", merged.note === "早饭 等 3 项" ? "ok" : `异常 (${merged.note})`,
	"· 日期取最近:", merged.date === "2026-10-22" ? "ok" : `异常 (${merged.date})`
);

// 支出和收入不能并成一条
const mixed = store.mergeIntoItems([merged.id, added[3].id], {});
console.log("混着并不行:", mixed === null ? "ok" : "居然并了");

// 「会出掉」按实际支出并进来，并完标记要清干净
const tempId = store.upsertEntry({ kind: "expense", amount: 1200, date: "2026-10-26", categoryId: "c-food", note: "卡带", temp: true, resale: 900 }).id;
const plainId = store.upsertEntry({ kind: "expense", amount: 50, date: "2026-10-27", categoryId: "c-food", note: "运费" }).id;
const mx = store.mergeIntoItems([tempId, plainId], {})!;
console.log(
	"会出掉按净额并:",
	mx.amount === 350 ? "ok (300 + 50)" : `异常 (${mx.amount})`,
	"· 标记已清:", mx.temp === undefined && mx.resale === undefined ? "ok" : `还在 (temp=${mx.temp})`
);

// 本来带明细的那条要摊开，不能变成「某某 等 3 项」套一层
const e10b = store.getEntry("e10")!;
const extraId = store.upsertEntry({ kind: "expense", amount: 20, date: "2026-10-25", categoryId: "c-food", note: "矿泉水" }).id;
const withItems = store.mergeIntoItems(["e10", extraId], {})!;
console.log(
	"带明细的再并:",
	withItems.items?.length === 5 ? "ok (4 + 1)" : `异常 (${withItems.items?.length})`,
	"· 合计:", withItems.amount === 78 ? "78 ok" : `异常 (${withItems.amount})`,
	"· 载体还是 e10:", withItems.id === "e10" && e10b.id === "e10" ? "ok" : "换了一条"
);

/* 明细项各带日期：写「11-10」/ 留空 / 只写日 都要落成正规日期，并按日期摊到日历和月度统计 */
const dayOne = store.upsertEntry({
	kind: "expense",
	amount: 63,
	date: "2026-11-12",
	categoryId: base.categories[0].id,
	note: "零碎几天",
	items: [
		{ note: "早饭", amount: 8, date: "11-11" },
		{ note: "奶茶", amount: 12 },
		{ note: "水果", amount: 15, date: "2026-11-10" },
		{ note: "打车", amount: 23, date: "13" },
		{ note: "歪日期", amount: 5, date: "13-45" }
	] as any
});
const dayItems = dayOne.items || [];
console.log(
	"行日期归一:",
	dayItems.length === 5 ? "ok" : `条数不对 (${dayItems.length})`,
	"· 11-11 补齐年份:", dayItems[0].date === "2026-11-11" ? "ok" : `异常 (${dayItems[0].date})`,
	"· 留空不存:", dayItems[1].date === undefined ? "ok" : `异常 (${dayItems[1].date})`,
	"· 完整日期:", dayItems[2].date === "2026-11-10" ? "ok" : `异常 (${dayItems[2].date})`,
	"· 只写日:", dayItems[3].date === "2026-11-13" ? "ok" : `异常 (${dayItems[3].date})`,
	"· 歪日期当没填:", dayItems[4].date === undefined ? "ok" : `异常 (${dayItems[4].date})`
);

const dayMap = dayItemsMap((store as any).data);
const at = (d: string) => (dayMap.get(d) || []).find((it) => it.entry.id === dayOne.id);
const aggDay = monthAgg((store as any).data, "2026-11");
console.log(
	"多笔不拆 · 落一格:",
	at("2026-11-12")?.amount === 63 ? "12 号 63 ok" : `异常 (${JSON.stringify(at("2026-11-12"))})`,
	"· 10/11/13 号都没有它:", !at("2026-11-10") && !at("2026-11-11") && !at("2026-11-13") ? "ok" : "还是拆了",
	"· 整条带上明细:", at("2026-11-12")?.items?.length === 5 ? "ok" : `没带 (${at("2026-11-12")?.items?.length})`,
	"· 月度一条 63:", aggDay.days["2026-11-12"]?.expense === 63 ? "ok" : `异常 (${aggDay.days["2026-11-12"]?.expense})`,
	"· 别的日子没沾:",
	!aggDay.days["2026-11-10"] && !aggDay.days["2026-11-11"] && !aggDay.days["2026-11-13"] ? "ok" : "漏到别的天了"
);

// 落盘 + 读盘：行日期漏在 migrate / compactJson 里就等于重载即丢
const text2 = store.serialize();
const back2 = store.migrate(store.parseContent(text2)!).entries.find((e) => e.id === dayOne.id)!;
console.log(
	"落盘后再读 · 行日期:",
	back2.items?.[0]?.date === "2026-11-11" && back2.items?.[3]?.date === "2026-11-13" ? "ok" : `丢了 (${JSON.stringify(back2.items)})`
);

// 拖着整条挪两天：每一项都跟着挪，别只挪外面那一格
store.moveEntryToDate(dayOne.id, "2026-11-14");
const moved = (store as any).data.entries.find((e: any) => e.id === dayOne.id)!;
console.log(
	"整体挪两天:",
	moved.date === "2026-11-14" ? "整条 ok" : `异常 (${moved.date})`,
	"· 10 号 → 12 号:", moved.items.find((it: any) => it.note === "水果")?.date === "2026-11-12" ? "ok" : "没动",
	"· 留空的仍留空:", moved.items.find((it: any) => it.note === "奶茶")?.date === undefined ? "ok" : "被写死了"
);

/* 储蓄快照：账户 / 投资标记 / 行明细 / 新投进去的钱，读盘和落盘都得活着 */
const savingRaw: any = {
	...base,
	accounts: [
		{ id: "a1", name: "中行", icon: "🏦", createdAt: 1 },
		{ id: "a2", name: "支付宝", createdAt: 2 },
		{ id: "a3", name: "黄金基金", invest: true, createdAt: 3 },
		// 歪值：不是 true 就当普通账户（真钱不能因为写错就消失）
		{ id: "a4", name: "歪账户", invest: "yes", createdAt: 4 }
	],
	savings: [
		{
			id: "s1",
			date: "2026-09-18",
			lines: [
				{ accountId: "a1", amount: 10000 },
				{ accountId: "a2", amount: 2000 },
				{ accountId: "a3", amount: 3000 }
			],
			createdAt: 1,
			updatedAt: 1
		},
		{
			id: "s2",
			date: "2026-10-18",
			lines: [
				{ accountId: "a1", amount: 11000 },
				{ accountId: "a2", amount: 2500 },
				{ accountId: "a3", amount: 3200 }
			],
			investIn: 300,
			note: "  补了 300  ",
			createdAt: 2,
			updatedAt: 2
		},
		// 没日期：留着也没法画，丢掉
		{ id: "s3", date: "", lines: [{ accountId: "a1", amount: 1 }], createdAt: 3 },
		// 指向不存在的账户：那一行丢掉，别的行照算
		{
			id: "s4",
			date: "2026-10-19",
			lines: [
				{ accountId: "a404", amount: 999 },
				{ accountId: "a1", amount: 12000 }
			],
			createdAt: 4,
			updatedAt: 4
		}
	]
};
const sm = store.migrate(savingRaw);
(store as any).data = sm;

console.log(
	"账户:",
	sm.accounts.length === 4 ? "ok" : `条数不对 (${sm.accounts.length})`,
	"· 投资标记:", sm.accounts.find((a) => a.id === "a3")!.invest === true ? "ok" : "丢了",
	"· 歪标记当普通:", sm.accounts.find((a) => a.id === "a4")!.invest === undefined ? "ok" : "被当成投资了"
);
console.log(
	"快照:",
	sm.savings.length === 3 ? "ok (没日期的丢了)" : `条数不对 (${sm.savings.length})`,
	"· 月份:" , sm.savings[0].month === "2026-09" ? "ok" : `异常 (${sm.savings[0].month})`,
	"· 新投进去:", sm.savings[1].investIn === 300 ? "ok" : `丢了 (${sm.savings[1].investIn})`,
	"· 备注去空格:", sm.savings[1].note === "补了 300" ? "ok" : `异常 (${sm.savings[1].note})`,
	"· 幽灵账户行丢掉:", sm.savings[2].lines.length === 1 && sm.savings[2].lines[0].amount === 12000 ? "ok" : `异常 (${JSON.stringify(sm.savings[2].lines)})`
);

const pts = savingPoints(sm);
const p1 = pts[0];
const p2 = pts[1];
console.log(
	"储蓄口径:",
	p1.total === 12000 ? "总储蓄只加卡里那组 ok" : `异常 (${p1.total})`,
	"· 其中投资:", p1.invest === 3000 ? "ok" : `异常 (${p1.invest})`,
	"· 现金:", p1.cash === 9000 ? "ok" : `异常 (${p1.cash})`,
	"· 较上次:", p2.delta === 1500 ? "+1500 ok" : `异常 (${p2.delta})`,
	"· 投资涨跌扣掉新投入:", p2.investDelta === -100 ? "-100 ok" : `异常 (${p2.investDelta})`
);

const sum = savingSummary(sm);
console.log(
	"汇总:",
	sum.latest!.id === undefined && sum.latest!.date === "2026-10-19" ? "最近一次 ok" : `异常 (${sum.latest?.date})`,
	"· 涨跌累计:", sum.pl === -3300 ? "-3300 ok" : `异常 (${sum.pl})`,
	"· 投资占比:", Math.round(sum.investRatio * 100) === 0 ? "0% ok（最后一次没填投资）" : `异常 (${Math.round(sum.investRatio * 100)}%)`
);

/* 落盘 + 读盘：accounts / savings 漏在 compactJson 里 = 记完一次、重载即空 */
const st = store.serialize();
const sm2 = store.migrate(store.parseContent(st)!);
const pts2 = savingPoints(sm2);
console.log(
	"落盘后再读 · 账户:",
	sm2.accounts.length === 4 && sm2.accounts.find((a) => a.id === "a3")!.invest === true ? "ok" : `丢了 (${sm2.accounts.length})`,
	"· 快照:", pts2.length === 3 ? "ok" : `丢了 (${pts2.length})`,
	"· 行还在:", pts2[0].lines === undefined && pts2[0].snapshot.lines.length === 3 ? "ok" : "异常",
	"· 新投进去:", pts2[1].investIn === 300 ? "ok" : "丢了"
);

/* 加一次、改一次、删账户 */
(store as any).data = sm2;
const addedSnap = store.upsertSnapshot({
	date: "2026-11-01",
	lines: [
		{ accountId: "a1", amount: 13000 },
		{ accountId: "a3", amount: 3300 }
	],
	investIn: 0,
	note: "十一月"
});
console.log(
	"新建快照:",
	addedSnap.month === "2026-11" && addedSnap.lines.length === 2 ? "ok" : "异常",
	"· 排到最后:", sm2.savings[sm2.savings.length - 1].id === addedSnap.id ? "ok" : "没排序",
	"· 总投资:", savingPoints(sm2).pop()!.invest === 3300 ? "ok" : "异常"
);
const edited = store.upsertSnapshot({ id: addedSnap.id, date: "2026-11-01", lines: [{ accountId: "a1", amount: 13500 }] });
console.log(
	"改快照:",
	edited.lines.length === 1 && savingPoints(sm2).pop()!.total === 13500 ? "ok" : "异常",
	"· 条数没变:", sm2.savings.length === 4 ? "ok" : `异常 (${sm2.savings.length})`
);
store.deleteAccount("a3");
console.log(
	"删账户:",
	sm2.accounts.some((a) => a.id === "a3") ? "还在" : "账户没了",
	"· 历史上的行也清掉:", sm2.savings.every((s) => !s.lines.some((l) => l.accountId === "a3")) ? "ok" : "还有残留",
	"· 别的行没动:", savingPoints(sm2)[0].snapshot.lines.length === 2 ? "ok" : "少了"
);

/* 老账本没有这两层：自动建一套账户，快照留空；但自己删光的不能又塞回来 */
const legacy: any = { ...base };
delete legacy.accounts;
delete legacy.savings;
const lm = store.migrate(legacy);
console.log(
	"老账本 · 自动建账户:",
	lm.accounts.length === 8 && lm.accounts.filter((a) => a.invest).length === 4 ? "ok（4 张卡 + 4 个投资）" : `异常 (${lm.accounts.length})`,
	"· 快照为空:", lm.savings.length === 0 ? "ok" : `多了 (${lm.savings.length})`
);
const emptied = store.migrate({ ...base, accounts: [], savings: [] } as any);
console.log("删光了不复活:", emptied.accounts.length === 0 ? "ok" : `又塞回来了 (${emptied.accounts.length})`);

/* 净额账：一局一局有输有赢。正数是花出去、负数是赢回来，整条按代数和记一条 */
const netRaw: any = {
	...base,
	entries: [
		{
			id: "n1",
			kind: "expense",
			amount: 44,
			date: "2026-09-29",
			month: "2026-09",
			precision: "day",
			categoryId: "c-fun",
			note: "麻将",
			items: [
				{ note: "9.29", amount: 58, date: "2026-09-29" },
				{ note: "9.26", amount: -86, date: "2026-09-26" },
				{ note: "9.25", amount: 32, date: "2026-09-25" },
				{ note: "9.18", amount: 40, date: "2026-09-18" }
			],
			createdAt: 1,
			updatedAt: 1
		},
		{
			// 净赢的那条：明细和是负的，所以整条是收入，但日期仍然按天
			id: "n2",
			kind: "income",
			amount: 128,
			date: "2026-09-28",
			month: "2026-09",
			precision: "day",
			categoryId: "i-other",
			note: "麻将赢了",
			items: [
				{ note: "9.28", amount: 58, date: "2026-09-28" },
				{ note: "9.27", amount: -186, date: "2026-09-27" }
			],
			createdAt: 2,
			updatedAt: 2
		}
	]
};
const nm = store.migrate(netRaw);
(store as any).data = nm;
const n1 = nm.entries.find((e) => e.id === "n1")!;
const n2 = nm.entries.find((e) => e.id === "n2")!;
console.log(
	"净额账 · 读盘不丢负号:",
	n1.items?.length === 4 && n1.items[1].amount === -86 ? "ok" : `丢了 (${JSON.stringify(n1.items)})`,
	"· 净赢那条仍是按天:", n2.precision === "day" && n2.items?.[1].date === "2026-09-27" ? "ok" : `异常 (${n2.precision}/${n2.items?.[1]?.date})`
);

const aggNet = monthAgg(nm, "2026-09");
console.log(
	"净额账 · 月度:",
	aggNet.expense === 44 ? "支出 44 ok (58+32+40-86)" : `异常 (${aggNet.expense})`,
	"· 收入:", aggNet.income === 128 ? "128 ok (186-58)" : `异常 (${aggNet.income})`
);

const netMap = dayItemsMap(nm);
const atN = (d: string) => (netMap.get(d) || []).find((it) => it.entry.id === "n1" || it.entry.id === "n2");
console.log(
	"净额账 · 多笔不拆:",
	atN("2026-09-29")?.amount === 44 ? "9.29 整条 44 ok" : `异常 (${atN("2026-09-29")?.amount})`,
	"· 9.26 没有它:", atN("2026-09-26") === undefined ? "ok" : "还是拆了",
	"· 9.18 也没有:", atN("2026-09-18") === undefined ? "ok" : "还是拆了",
	"· 赢的那条 9.28:", atN("2026-09-28")?.amount === 128 ? "128 ok" : `异常 (${atN("2026-09-28")?.amount})`
);

// 落盘 + 读盘：负号漏在 migrate / compactJson 里就等于重载一次净额变「只剩输的」
const nt = store.serialize();
const nm2 = store.migrate(store.parseContent(nt)!);
const n1b = nm2.entries.find((e) => e.id === "n1")!;
const n2b = nm2.entries.find((e) => e.id === "n2")!;
console.log(
	"落盘后再读 · 负号:",
	n1b.items?.length === 4 && n1b.items[1].amount === -86 ? "ok" : `丢了 (${JSON.stringify(n1b.items)})`,
	"· 净赢那条还在收入:", n2b.kind === "income" && n2b.amount === 128 ? "ok" : `异常 (${n2b.kind}/${n2b.amount})`
);

/* 弹窗只负责填正负，方向交给 store：净赢自动翻成收入，分类跟着挪到收入那边去 */
(store as any).data = nm2;
const beforeCats = nm2.categories.length;
const flipped = store.upsertEntry({
	kind: "expense",
	amount: 58,
	date: "2026-09-29",
	categoryId: "c-fun",
	note: "麻将（净赢）",
	items: [
		{ note: "9.29", amount: 58, date: "2026-09-29" },
		{ note: "9.26", amount: -186, date: "2026-09-26" }
	]
});
const flippedCat = store.category(flipped.categoryId);
console.log(
	"净赢自动翻成收入:",
	flipped.kind === "income" && flipped.amount === 128 ? "ok (128)" : `异常 (${flipped.kind}/${flipped.amount})`,
	"· 分类也换了边:", flippedCat?.kind === "income" ? "ok" : `异常 (${flippedCat?.kind})`,
	"· 同名收入分类自动建:", flippedCat?.name === "娱乐" ? "ok" : `异常 (${flippedCat?.name})`
);
// 再记一条：同名分类不该越建越多
store.upsertEntry({
	kind: "expense",
	amount: 30,
	date: "2026-09-30",
	categoryId: "c-fun",
	note: "麻将（又赢）",
	items: [{ note: "赢", amount: -30, date: "2026-09-30" }]
});
console.log(
	"同名分类不重复建:",
	nm2.categories.filter((c) => c.name === "娱乐").length === 2 ? "ok（支出 1 + 收入 1）" : `异常 (${nm2.categories.filter((c) => c.name === "娱乐").length})`,
	"· 分类总数 +1:", nm2.categories.length === beforeCats + 1 ? "ok" : `异常 (+${nm2.categories.length - beforeCats})`
);

// 收入侧不按明细符号推方向：兼职一堆零碎、全是正数，存下来还是收入（以前会被翻成支出）
const incCat = nm2.categories.find((c) => c.kind === "income")!;
const incCatsBefore = nm2.categories.length;
const keepIncome = store.upsertEntry({
	kind: "income",
	amount: 51.5,
	date: "2026-11",
	categoryId: incCat.id,
	note: "看广告",
	items: [
		{ note: "抖赚", amount: 16.5 },
		{ note: "红果", amount: 20 },
		{ note: "快手", amount: 15 }
	]
});
console.log(
	"收入明细不被翻成支出:",
	keepIncome.kind === "income" && keepIncome.amount === 51.5 ? "ok (51.5)" : `异常 (${keepIncome.kind}/${keepIncome.amount})`,
	"· 分类没换边:", keepIncome.categoryId === incCat.id ? "ok" : `异常 (${keepIncome.categoryId})`,
	"· 没凭空造分类:", nm2.categories.length === incCatsBefore ? "ok" : `异常 (+${nm2.categories.length - incCatsBefore})`
);
// 收入明细里有一项是退款（负数），合计还是正的 —— 也还是收入
const keepIncome2 = store.upsertEntry({
	kind: "income",
	amount: 450,
	date: "2026-11",
	categoryId: incCat.id,
	note: "卖相机",
	items: [
		{ note: "卖出", amount: 500 },
		{ note: "包邮", amount: -50 }
	]
});
console.log(
	"收入侧净额不翻:",
	keepIncome2.kind === "income" && keepIncome2.amount === 450 ? "ok (450)" : `异常 (${keepIncome2.kind}/${keepIncome2.amount})`
);
store.deleteEntry(keepIncome.id);
store.deleteEntry(keepIncome2.id);

// 净额正好抵平：store 不自己编一个方向，保持调用方传的值（弹窗会先拦下来）
const even = store.upsertEntry({
	kind: "expense",
	amount: 0,
	date: "2026-09-30",
	categoryId: "c-fun",
	note: "抵平",
	items: [
		{ note: "输", amount: 50 },
		{ note: "赢", amount: -50 }
	]
});
console.log("抵平不瞎翻:", even.kind === "expense" ? "ok" : `异常 (${even.kind})`);

// 并成一条时保留负号：几条净额账并起来，方向跟着代数和
store.deleteEntry(even.id);
const mA = store.upsertEntry({ kind: "expense", amount: 58, date: "2026-10-02", categoryId: "c-fun", note: "10.2 输", items: [{ note: "输", amount: 58, date: "2026-10-02" }] });
const mB = store.upsertEntry({ kind: "expense", amount: 66, date: "2026-10-05", categoryId: "c-fun", note: "10.5 输", items: [{ note: "输", amount: 66, date: "2026-10-05" }] });
const mC = store.upsertEntry({ kind: "expense", amount: 20, date: "2026-10-06", categoryId: "c-fun", note: "10.6 输", items: [{ note: "输", amount: 20, date: "2026-10-06" }] });
const mergedNet = store.mergeIntoItems([mA.id, mB.id, mC.id], {});
console.log(
	"净额几条并起来:",
	mergedNet?.items?.length === 3 && mergedNet.amount === 144 ? "ok (144)" : `异常 (${mergedNet?.amount}/${mergedNet?.items?.length})`,
	"· 明细都是正的:", (mergedNet?.items || []).every((it) => it.amount > 0) ? "ok" : "混进了负号"
);

/* 负余额：投资亏到本金以下、卡透支，都是真实余额。负数一路留住，不能像以前那样被 v > 0 吞掉 */
const negSaving: any = {
	...base,
	accounts: [
		{ id: "nc", name: "中行", createdAt: 1 },
		{ id: "ni", name: "基金", invest: true, createdAt: 2 }
	],
	savings: [
		{
			id: "ns1",
			date: "2026-10-20",
			lines: [
				{ accountId: "nc", amount: 5000 },
				{ accountId: "ni", amount: -1200 }
			],
			createdAt: 1,
			updatedAt: 1
		}
	]
};
const ng = store.migrate(negSaving);
(store as any).data = ng;
const ngP = savingPoints(ng)[0];
console.log(
	"负余额 · 读盘:",
	ngP.snapshot.lines.find((l) => l.accountId === "ni")?.amount === -1200 ? "ok (-1200)" : `丢了 (${JSON.stringify(ngP.snapshot.lines)})`,
	"· 总储蓄:", ngP.total === 5000 ? "5000 ok（只加卡里那组）" : `异常 (${ngP.total})`,
	"· 投资:", ngP.invest === -1200 ? "ok" : `异常 (${ngP.invest})`,
	"· 现金:", ngP.cash === 6200 ? "6200 ok（5000 − (−1200)）" : `异常 (${ngP.cash})`
);

// 存一次负余额 + 负的新投进去：以前 investIn > 0 也会把它顺手丢了
const ngSaved = store.upsertSnapshot({
	date: "2026-11-20",
	lines: [
		{ accountId: "nc", amount: 4800 },
		{ accountId: "ni", amount: -1700 }
	],
	investIn: -500
});
console.log(
	"负余额 · 存进去:",
	ngSaved.lines.find((l) => l.accountId === "ni")?.amount === -1700 ? "ok" : `丢了 (${JSON.stringify(ngSaved.lines)})`,
	"· 负的新投入留着:", ngSaved.investIn === -500 ? "ok" : `丢了 (${ngSaved.investIn})`
);

// 取出来 500 不算亏损：Δ投资 −1700−(−1200) = −500，再减掉 investIn(−500) 正好 0
const ngPts = savingPoints(ng);
console.log(
	"负余额 · 取钱不算亏:",
	ngPts[1].investDelta === 0 ? "0 ok" : `异常 (${ngPts[1].investDelta})`
);

// 落盘再读：负号漏在 migrate / compactJson 里 = 重载一次投资变回「没填」
const ngText = store.serialize();
const ng2 = store.migrate(store.parseContent(ngText)!);
const ng2Last = savingPoints(ng2).pop()!;
console.log(
	"负余额 · 落盘后再读:",
	ng2Last.snapshot.lines.find((l) => l.accountId === "ni")?.amount === -1700 ? "ok" : `丢了 (${JSON.stringify(ng2Last.snapshot.lines)})`,
	"· 负的新投入:", ng2Last.investIn === -500 ? "ok" : `丢了 (${ng2Last.investIn})`
);

/* 物品：长期要买的东西，按容量折单价再和上次比 */
const goodsRaw: any = {
	...base,
	entries: [
		{ id: "e-cat", kind: "expense", amount: 220, date: "2026-09-15", month: "2026-09", precision: "day", categoryId: "c-daily", note: "猫粮", createdAt: 1, updatedAt: 1 },
		{ id: "e-milk", kind: "expense", amount: 268, date: "2026-09-30", month: "2026-09", precision: "day", categoryId: "c-daily", note: "水乳", createdAt: 2, updatedAt: 2 }
	],
	goodsCategories: [
		{ id: "gc-pet", name: "宠物", color: "#C08A2E", icon: "🐾" },
		{ id: "gc-skin", name: "护肤", color: "#D98BA0", icon: "🧴" },
		// 歪数据：没名字的丢掉
		{ id: "gc-bad", name: "  ", color: "#000" }
	],
	goods: [
		{ id: "g1", name: "猫粮", amount: 10, unit: "斤", price: 180, date: "2026-05-12", categoryId: "gc-pet", createdAt: 1, updatedAt: 1 },
		{ id: "g2", name: "猫粮", amount: 10, unit: "斤", price: 200, date: "2026-07-20", categoryId: "gc-pet", createdAt: 2, updatedAt: 2 },
		// 从支出收编的：entryId 得留住
		{ id: "g3", name: "猫粮", amount: 10, unit: "斤", price: 220, date: "2026-09-15", entryId: "e-cat", note: "换牌子", categoryId: "gc-pet", createdAt: 3, updatedAt: 3 },
		// 单位换了的：另起一串数，不能和「斤」比
		{ id: "g4", name: "猫粮", amount: 5, unit: "kg", price: 130, date: "2026-10-01", categoryId: "gc-pet", createdAt: 4, updatedAt: 4 },
		{ id: "g5", name: "水乳", amount: 120, unit: "ml", price: 260, date: "2026-06-02", categoryId: "gc-skin", createdAt: 5, updatedAt: 5 },
		{ id: "g6", name: "水乳", amount: 150, unit: "ml", price: 268, date: "2026-09-30", entryId: "e-milk", categoryId: "gc-skin", createdAt: 6, updatedAt: 6 },
		// 脏数据：容量 0 除不出单价、没名字、没日期 —— 都该丢掉
		{ id: "g7", name: "烂数据", amount: 0, unit: "个", price: 10, date: "2026-10-02", createdAt: 7, updatedAt: 7 },
		{ id: "g8", name: "", amount: 3, unit: "个", price: 10, date: "2026-10-02", createdAt: 8, updatedAt: 8 },
		{ id: "g9", name: "没日期", amount: 3, unit: "个", price: 10, date: "", createdAt: 9, updatedAt: 9 },
		// 单位没写：读盘记成「份」，不然每次都是新物品
		{ id: "g10", name: "纸巾", amount: 24, unit: "", price: 60, date: "2026-10-03", createdAt: 10, updatedAt: 10 },
		// 指向不存在的支出和分类：线断掉，价格留着
		{ id: "g11", name: "纸巾", amount: 24, unit: "包", price: 50, date: "2026-10-04", entryId: "e-404", categoryId: "gc-404", createdAt: 11, updatedAt: 11 }
	]
};
const gd = store.migrate(goodsRaw);
(store as any).data = gd;
console.log(
	"物品 · 读盘:",
	gd.goods.length === 8 ? "ok（3 条脏数据丢掉）" : `异常 (${gd.goods.length})`,
	"· 收到的线:", gd.goods.find((g) => g.id === "g3")?.entryId === "e-cat" ? "ok" : "丢了",
	"· 断掉的线:", gd.goods.find((g) => g.id === "g11")?.entryId === undefined ? "ok" : "还挂着",
	"· 空单位:", gd.goods.find((g) => g.id === "g10")?.unit === "份" ? "ok（记成份）" : `异常 (${gd.goods.find((g) => g.id === "g10")?.unit})`,
	"· 分类:", gd.goods.find((g) => g.id === "g4")?.categoryId === "gc-pet" ? "ok（宠物）" : "丢了",
	"· 歪分类:", gd.goods.find((g) => g.id === "g11")?.categoryId === undefined ? "ok（变未分类）" : "留了个查不到的 id",
	"· 空名字分类:", gd.goodsCategories.length === 2 ? "ok（丢掉 1 个）" : `异常 (${gd.goodsCategories.length})`,
	"· 分类单位:",
		gd.goodsCategories.find((c) => c.id === "gc-pet")?.unit === "kg" && gd.goodsCategories.find((c) => c.id === "gc-skin")?.unit === "ml"
			? "ok（老账本按最近一次补：kg / ml）"
			: `异常 (${gd.goodsCategories.find((c) => c.id === "gc-pet")?.unit} / ${gd.goodsCategories.find((c) => c.id === "gc-skin")?.unit})`
);

const gRows = goodsRows(gd);
const gBy = (id: string) => gRows.find((r) => r.goods.id === id)!;
console.log(
	"物品 · 单价:",
	gBy("g1").unitPrice === 18 && gBy("g3").unitPrice === 22 ? "ok（18 / 22）" : `异常 (${gBy("g1").unitPrice} / ${gBy("g3").unitPrice})`,
	"· 贵了:", gBy("g3").diff === 2 && gBy("g3").pct !== undefined && Math.abs(gBy("g3").pct! - 0.1) < 1e-9 ? "ok（+2 / +10%）" : `异常 (${gBy("g3").diff} / ${gBy("g3").pct})`,
	"· 第一次:", gBy("g1").diff === undefined ? "ok" : "不该有对比"
);
// 换了单位的那条：单独一串，不能和「斤」的 22 比
console.log(
	"物品 · 换单位:",
	gBy("g4").diff === undefined ? "ok（kg 自己一串）" : `异常 (${gBy("g4").diff})`,
	"· 水乳涨价:", (() => {
		const d = gBy("g6").diff!;
		return Math.abs(d - (268 / 150 - 260 / 120)) < 0.0002 ? `ok (${d.toFixed(3)})` : `异常 (${d})`;
	})()
);

const gGroups = goodsGroups(gd);
const catGroup = gGroups.find((g) => g.name === "宠物")!;
const skinGroup = gGroups.find((g) => g.name === "护肤")!;
console.log(
	"物品 · 分组:",
	catGroup.rows.length === 4 && catGroup.units.length === 2 ? "ok（宠物 4 次 / 2 个单位）" : `异常 (${catGroup.rows.length}/${catGroup.units.length})`,
	"· 最新一条:", catGroup.latest.goods.id === "g4" ? "ok（kg 那条）" : `异常 (${catGroup.latest.goods.id})`,
	"· 组头是分类:", catGroup.categoryId === "gc-pet" && skinGroup?.categoryId === "gc-skin" ? "ok（宠物 / 护肤）" : "组头还是物品名",
	"· 品牌在行里:", catGroup.rows.some((r) => r.goods.name === "猫粮") ? "ok" : "具体物品丢了",
	"· 排序:", gGroups[0].name === "纸巾" ? "ok（最近买过的排前面）" : `异常 (${gGroups[0].name})`
);

const gSum = goodsSummary(gd, "2026-09");
console.log(
	"物品 · 汇总:",
	gSum.count === 3 ? "3 类 ok" : `异常 (${gSum.count})`,
	"· 比上次贵:", gSum.pricier === 0 ? "0 类 ok（最新那次都换了单位/更便宜）" : `异常 (${gSum.pricier})`,
	"· 比上次便宜:", gSum.cheaper === 1 ? "1 类 ok（护肤）" : `异常 (${gSum.cheaper})`,
	"· 9 月买入:", gSum.monthSpend === 488 && gSum.monthCount === 2 ? "ok（220+268）" : `异常 (${gSum.monthSpend}/${gSum.monthCount})`,
	"· 最近一次:", gSum.latest?.goods.id === "g11" ? "ok" : `异常 (${gSum.latest?.goods.id})`
);

// 落盘再读：goods 漏在 compactJson 里 = 重载一次全空
const gText = store.serialize();
const gd2 = store.migrate(store.parseContent(gText)!);
console.log(
	"物品 · 落盘后再读:",
	gd2.goods.length === gd.goods.length ? `ok（${gd2.goods.length} 条）` : `丢了 (${gd2.goods.length} / ${gd.goods.length})`,
	"· 单值还在:", gd2.goods.find((g) => g.id === "g3")?.amount === 10 && gd2.goods.find((g) => g.id === "g3")?.unit === "斤" ? "ok" : "容量或单位丢了",
	"· 分类还在:",
	gd2.goodsCategories.length === 2 && gd2.goods.find((g) => g.id === "g4")?.categoryId === "gc-pet"
		? "ok"
		: `丢了 (${gd2.goodsCategories.length} / ${gd2.goods.find((g) => g.id === "g4")?.categoryId})`
);

/* 增 / 改 / 删 + 收编支出 */
(store as any).data = gd2;
const gAdded = store.upsertGoods({ name: "猫砂", amount: 4, unit: "包", price: 120, date: "2026-10-08" });
console.log(
	"物品 · 新建:",
	gAdded && gAdded.unit === "包" && gAdded.amount === 4 ? "ok" : "失败",
	"· 容量 0 拒收:", store.upsertGoods({ name: "空", amount: 0, unit: "个", price: 10, date: "2026-10-09" }) === null ? "ok" : "不该收",
	"· 没名字拒收:", store.upsertGoods({ name: "  ", amount: 1, unit: "个", price: 10, date: "2026-10-09" }) === null ? "ok" : "不该收"
);
const gEdited = store.upsertGoods({ id: gAdded!.id, name: "猫砂", amount: 5, unit: "包", price: 120, date: "2026-10-08" })!;
console.log("物品 · 改容量:", gEdited.amount === 5 ? "ok（单价从 30 变 24）" : `异常 (${gEdited.amount})`);

// 从支出收编：挂上、再断开，两次都得落对
const linked = store.upsertGoods({ name: "牛奶", amount: 12, unit: "盒", price: 60, date: "2026-10-10", entryId: "e-cat" });
console.log(
	"物品 · 收编支出:",
	linked?.entryId === "e-cat" ? "ok" : "没挂上",
	"· 反查得到:", store.goodsOfEntry("e-cat")?.id === linked?.id ? "ok" : "查不到",
	"· 一支出一件:", gd2.goods.filter((g) => g.entryId === "e-cat").length === 1 ? "ok（原来那条松手了）" : "挂了两条"
);
store.upsertGoods({ id: linked!.id, name: "牛奶", amount: 12, unit: "盒", price: 60, date: "2026-10-10", entryId: null });
console.log("物品 · 断开支出:", store.goodsById(linked!.id)?.entryId === undefined ? "ok" : "还挂着");

// 支出删了：线断掉，价格留着 —— 挂在 g3 上的那条支出先删，看它是不是还连着
store.upsertGoods({ id: "g3", name: "猫粮", amount: 10, unit: "斤", price: 220, date: "2026-09-15", entryId: "e-cat" });
store.deleteEntry("e-cat");
const afterDel = store.migrate(store.parseContent(store.serialize())!);
console.log(
	"物品 · 支出删了:",
	afterDel.goods.find((g) => g.id === "g3")?.entryId === undefined ? "ok（线断了）" : "线还挂着",
	"· 价格还在:", afterDel.goods.find((g) => g.id === "g3")?.price === 220 ? "ok" : "价格也没了"
);

/* 物品分类：建 / 挂到记录 / 改名同步 / 删除转未分类 */
const gcFood = store.addGoodsCategory("食品", "#E8836B", "🍚", "包");
const gForce = store.upsertGoods({ id: gAdded!.id, name: "猫砂", amount: 5, unit: "袋", price: 120, date: "2026-10-08", categoryId: gcFood.id })!;
// 分类还没定单位：第一次记的单位就定成它的
const gcToy = store.addGoodsCategory("玩具", "#7FB069");
const gSeed = store.upsertGoods({ name: "逗猫棒", amount: 1, unit: "根", price: 15, date: "2026-10-11", categoryId: gcToy.id })!;
store.updateGoodsCategory(gcFood.id, { name: "吃的" });
const gcNow = store.goodsCategory(gcFood.id)!;
console.log(
	"物品分类 · 新建:",
	store.data.goodsCategories.some((c) => c.id === gcFood.id) ? "ok" : "没建出来",
	"· 挂上:", store.goodsById(gAdded!.id)?.categoryId === gcFood.id ? "ok" : "没挂上",
	"· 改名同步:", gcNow.name === "吃的" ? "ok" : `异常 (${gcNow.name})`,
	"· 计数:", store.countGoodsOfCategory(gcFood.id) === 1 ? "ok（1 次）" : `异常 (${store.countGoodsOfCategory(gcFood.id)})`,
	"· 单位跟分类走:", gForce.unit === "包" ? "ok（分类的「包」压过传进来的「袋」）" : `异常 (${gForce.unit})`,
	"· 没定单位时:", store.goodsCategory(gcToy.id)?.unit === "根" && gSeed.unit === "根" ? "ok（第一次记的定下来）" : `异常 (${store.goodsCategory(gcToy.id)?.unit})`,
	"· 同类上次:", store.lastGoodsOfCategory("gc-pet", "斤", "2026-10-01")?.id === "g3" ? "ok（按类找得到）" : "没找到"
);
const uncategorized = store.deleteGoodsCategory(gcFood.id);
console.log(
	"物品分类 · 删除:",
	uncategorized === 1 && !store.goodsCategory(gcFood.id) ? "ok（记录保留）" : `异常 (${uncategorized})`,
	"· 变未分类:", store.goodsById(gAdded!.id)?.categoryId === undefined ? "ok" : "还挂着",
	"· 物品还在:", !!store.goodsById(gAdded!.id) ? "ok" : "把物品也删了"
);

store.deleteGoods(gAdded!.id);
console.log("物品 · 删一条:", !store.data.goods.some((g) => g.id === gAdded!.id) ? "ok" : "没删掉");

/* 物品 · 支出分了明细：一项一项记，各挂各的 */
const itemData: any = {
	...base,
	entries: [
		{
			id: "e-set",
			kind: "expense",
			amount: 1115.72,
			date: "2024-05-20",
			month: "2024-05",
			precision: "day",
			categoryId: base.categories[0].id,
			note: "欧莱雅水乳",
			items: [
				{ note: "复颜妈妈", amount: 250.91 },
				{ note: "玻色因2", amount: 267.69 },
				{ note: "玻色因", amount: 253.34, date: "2024-05-18" },
				{ note: "胶原水", amount: 156.07 },
				{ note: "防晒", amount: 187.71, date: "2024-05-13" }
			],
			createdAt: 1,
			updatedAt: 1
		}
	],
	goods: [
		// 挂在第 2 项上：下标得留住
		{ id: "gi1", name: "玻色因2", amount: 30, unit: "ml", price: 267.69, date: "2024-05-20", entryId: "e-set", itemIndex: 1, createdAt: 1, updatedAt: 1 },
		// 越界：明细只有 5 项，退回「对整笔」，支出那条线还留着
		{ id: "gi2", name: "防晒", amount: 50, unit: "ml", price: 187.71, date: "2024-05-13", entryId: "e-set", itemIndex: 9, createdAt: 2, updatedAt: 2 },
		// 对整笔的老记录：语义不变
		{ id: "gi3", name: "欧莱雅水乳", amount: 1, unit: "套", price: 1115.72, date: "2024-05-20", entryId: "e-set", createdAt: 3, updatedAt: 3 },
		// 没挂支出却写着下标：没意义，清掉
		{ id: "gi4", name: "防晒", amount: 50, unit: "ml", price: 187.71, date: "2024-05-13", itemIndex: 1, createdAt: 4, updatedAt: 4 }
	]
};
const id1 = store.migrate(itemData);
(store as any).data = id1;
const iBy = (id: string) => id1.goods.find((g) => g.id === id)!;
console.log(
	"物品 · 分项读盘:",
	iBy("gi1").itemIndex === 1 && iBy("gi1").entryId === "e-set" ? "ok（第 2 项）" : `丢了 (${iBy("gi1").itemIndex})`,
	"· 越界退回整笔:", iBy("gi2").itemIndex === undefined && iBy("gi2").entryId === "e-set" ? "ok" : `异常 (${iBy("gi2").itemIndex}/${iBy("gi2").entryId})`,
	"· 整笔不受影响:", iBy("gi3").itemIndex === undefined ? "ok" : "多出了下标",
	"· 没挂支出:", iBy("gi4").itemIndex === undefined ? "ok（下标清掉）" : "留了个孤下标",
	"· 反查:",
	store.goodsOfEntryItem("e-set", 1)?.id === "gi1" ? "ok" : "查不到",
	"· 整笔反查:", store.goodsOfEntry("e-set")?.itemIndex === undefined ? "ok（不算分项）" : "把分项当成整笔了"
);

// 各记各的：同一笔支出的不同项可以同时挂着
store.upsertGoods({ name: "胶原水", amount: 200, unit: "ml", price: 156.07, date: "2024-05-20", entryId: "e-set", itemIndex: 3 });
store.upsertGoods({ name: "防晒", amount: 50, unit: "ml", price: 187.71, date: "2024-05-13", entryId: "e-set", itemIndex: 4 });
console.log(
	"物品 · 分项各记各的:",
	store.goodsOfEntryItem("e-set", 3)?.name === "胶原水" && store.goodsOfEntryItem("e-set", 4)?.name === "防晒" ? "ok" : "丢了一项",
	"· 整笔还在:", iBy("gi3").entryId === "e-set" ? "ok" : "被挤掉了"
);

// 同一项再记一遍：原来那条松手，不会在单价历史里多一个假的「上次」
const dup = store.upsertGoods({ name: "玻色因2", amount: 30, unit: "ml", price: 300, date: "2024-05-21", entryId: "e-set", itemIndex: 1 })!;
console.log(
	"物品 · 同一项只认一条:",
	iBy("gi1").entryId === undefined && store.goodsOfEntryItem("e-set", 1)?.id === dup.id ? "ok" : "挂了两条"
);

// 落盘再读：分项下标得跟着走
const iText = store.serialize();
const id2 = store.migrate(store.parseContent(iText)!);
(store as any).data = id2;
console.log(
	"物品 · 分项落盘:",
	id2.goods.find((g) => g.id === dup.id)?.itemIndex === 1 ? "ok" : "下标丢了",
	"· 越界那条仍然对整笔:", id2.goods.find((g) => g.id === "gi2")?.itemIndex === undefined ? "ok" : "下标又冒出来了"
);

// 明细被删短：下标越界的退回「对整笔」，线还留着
store.upsertEntry({
	id: "e-set",
	kind: "expense",
	amount: 1115.72,
	date: "2024-05-20",
	categoryId: base.categories[0].id,
	note: "欧莱雅水乳",
	items: [
		{ note: "复颜妈妈", amount: 250.91 },
		{ note: "玻色因2", amount: 267.69 }
	]
});
console.log(
	"物品 · 明细删短:",
	store.data.goods.filter((g) => g.entryId === "e-set").every((g) => g.itemIndex === undefined || g.itemIndex < 2)
		? "ok（3/4 项退回整笔）"
		: "还指着不存在的项",
	"· 第 2 项还在:", store.goodsOfEntryItem("e-set", 1)?.id === dup.id ? "ok" : "被误清了"
);

// 手滑传了个不存在的下标：不收，按「对整笔」存
const badItem = store.upsertGoods({ name: "乱指", amount: 1, unit: "个", price: 1, date: "2024-05-20", entryId: "e-set", itemIndex: 7 })!;
console.log("物品 · 歪下标:", badItem.itemIndex === undefined && badItem.entryId === "e-set" ? "ok（按整笔记）" : `异常 (${badItem.itemIndex})`);

/* 订阅面板 · 同名多期：年付要能看出「已经续了几年」 */
const subData: any = {
	...base,
	entries: [
		{ id: "s1", kind: "expense", amount: 99, date: "2022-09-03", month: "2022-09", precision: "day", categoryId: base.categories[0].id, note: "话费", sub: "year", createdAt: 1, updatedAt: 1 },
		{ id: "s2", kind: "expense", amount: 99, date: "2023-09-13", month: "2023-09", precision: "day", categoryId: base.categories[0].id, note: "话费", sub: "year", createdAt: 2, updatedAt: 2 },
		{ id: "s3", kind: "expense", amount: 89, date: "2025-09-06", month: "2025-09", precision: "day", categoryId: base.categories[0].id, note: "话费", sub: "year", createdAt: 3, updatedAt: 3 },
		{ id: "s4", kind: "expense", amount: 99, date: "2026-09-01", month: "2026-09", precision: "day", categoryId: base.categories[0].id, note: "话费", sub: "year", createdAt: 4, updatedAt: 4 },
		// 同年又记了一笔：同一个周期只算一期，不能变成「今年续了两年」
		{ id: "s5", kind: "expense", amount: 99, date: "2026-08-01", month: "2026-08", precision: "day", categoryId: base.categories[0].id, note: "话费", sub: "year", createdAt: 5, updatedAt: 5 },
		{ id: "m1", kind: "expense", amount: 25, date: "2026-09-01", month: "2026-09", precision: "day", categoryId: base.categories[0].id, note: "视频会员", sub: "month", createdAt: 6, updatedAt: 6 },
		{ id: "m2", kind: "expense", amount: 25, date: "2026-10-08", month: "2026-10", precision: "day", categoryId: base.categories[0].id, note: "视频会员", sub: "month", createdAt: 7, updatedAt: 7 },
		{ id: "m3", kind: "expense", amount: 25, date: "2026-11-01", month: "2026-11", precision: "day", categoryId: base.categories[0].id, note: "视频会员", sub: "month", createdAt: 8, updatedAt: 8 }
	]
};
const sb = subscriptionBoard(subData);
const phone = sb.items.find((i) => i.name === "话费")!;
const video = sb.items.find((i) => i.name === "视频会员")!;
console.log(
	"订阅 · 年付历史:",
	phone.periods === 4 ? "ok（4 年）" : `异常 (${phone.periods})`,
	"· 最早一期:", phone.firstDate === "2022-09-03" ? "ok" : `异常 (${phone.firstDate})`,
	"· 最近一期:", phone.lastDate === "2026-09-01" ? "ok" : `异常 (${phone.lastDate})`,
	"· 同年去重:", phone.periods === 4 ? "ok" : "把同一年算成两期了"
);
console.log(
	"订阅 · 月付历史:",
	video.periods === 3 ? "ok（3 期）" : `异常 (${video.periods})`,
	"· 最早一期:", video.firstDate === "2026-09-01" ? "ok" : `异常 (${video.firstDate})`
);

/* 会出掉：已经填了回收价的不再出现在待办里 */
const tempData: any = {
	...base,
	entries: [
		{ id: "t1", kind: "expense", amount: 320, date: "2026-09-12", month: "2026-09", precision: "day", categoryId: base.categories[0].id, note: "塞尔达卡带", temp: true, resale: 260, createdAt: 1, updatedAt: 1 },
		{ id: "t2", kind: "expense", amount: 680, date: "2026-11-05", month: "2026-11", precision: "day", categoryId: base.categories[0].id, note: "演唱会票", temp: true, createdAt: 2, updatedAt: 2 },
		{ id: "t3", kind: "expense", amount: 50, date: "2026-09-14", month: "2026-09", precision: "day", categoryId: base.categories[0].id, note: "零回收", temp: true, resale: 0, createdAt: 3, updatedAt: 3 }
	]
};
const tr = tempRows(tempData);
console.log(
	"会出掉 · 只列待回收:",
	tr.length === 2 ? "ok（2 笔）" : `异常 (${tr.length})`,
	"· 已回收的藏起来:", !tr.some((r) => r.entry.id === "t1") ? "ok" : "还在",
	"· 没填回收价的留着:", tr.some((r) => r.entry.id === "t2" && r.resale === 0) ? "ok" : "丢了"
);

/* 事项：成员引用、报销、一笔只归一个事项，都要过一遍序列化 */
const projectRaw: any = {
	...base,
	entries: [
		{ id: "p1", kind: "expense", amount: 200, date: "2026-03-02", month: "2026-03", precision: "day", categoryId: base.categories[0].id, note: "拍片", createdAt: 1, updatedAt: 1 },
		{ id: "p2", kind: "expense", amount: 800, date: "2026-03-20", month: "2026-03", precision: "day", categoryId: base.categories[0].id, note: "拔左牙", createdAt: 2, updatedAt: 2 },
		{ id: "p3", kind: "expense", amount: 900, date: "2026-04-03", month: "2026-04", precision: "day", categoryId: base.categories[0].id, note: "拔右牙", createdAt: 3, updatedAt: 3 },
		{ id: "p4", kind: "income", amount: 300, date: "2026-05", month: "2026-05", precision: "month", categoryId: "i-other", note: "单位报销", createdAt: 4, updatedAt: 4 }
	],
	projects: [
		{ id: "pj1", name: "拔智齿", entryIds: ["p1", "p2", "p3", "p4", "ghost"], refund: 500, refundDate: "2026-05-08", note: "单位报一半", createdAt: 1 },
		// 同一笔又写进第二件事：读盘时该以先出现的为准
		{ id: "pj2", name: "重复", entryIds: ["p2"], createdAt: 2 },
		// 歪金额：负数当没填
		{ id: "pj3", name: "歪的", entryIds: [], refund: -30, createdAt: 3 },
		{ id: "pj4", name: "", entryIds: [], createdAt: 4 }
	]
};
const pm = store.migrate(projectRaw);
store.data = pm;
const prow = projectRows(pm).find((r) => r.project.id === "pj1")!;
console.log(
	"事项 · 迁移:",
	prow.count === 4 ? "ok（4 笔）" : `异常 (${prow.count})`,
	"· 幽灵成员丢掉:", !prow.project.entryIds.includes("ghost") ? "ok" : "还在",
	"· 一笔只归一个:", (pm.projects.find((p) => p.id === "pj2")?.entryIds.length || 0) === 0 ? "ok" : "两处都有",
	"· 负数报销当没填:", pm.projects.find((p) => p.id === "pj3")?.refund === undefined ? "ok" : "留下了",
	"· 空名字兜底:", pm.projects.find((p) => p.id === "pj4")?.name === "未命名事项" ? "ok" : "空了"
);
console.log(
	"事项 · 合账:",
	prow.expenseTotal === 1900 ? "ok（支出 1900）" : `异常 (${prow.expenseTotal})`,
	"· 回收 = 报销 + 收入:", prow.recovered === 800 ? "ok（800）" : `异常 (${prow.recovered})`,
	"· 净支出:", prow.net === 1100 ? "ok（1100）" : `异常 (${prow.net})`,
	"· 日期范围:", prow.from === "2026-03-02" && prow.to === "2026-05" ? "ok" : `异常 (${prow.from}~${prow.to})`
);

const pText = store.serialize();
const pm2 = store.migrate(store.parseContent(pText)!);
const prow2 = projectRows(pm2).find((r) => r.project.id === "pj1")!;
console.log(
	"事项 · 落盘再读:",
	pm2.projects.length === 4 ? "ok（4 件）" : `异常 (${pm2.projects.length})`,
	"· 成员还在:", prow2.count === 4 ? "ok" : `异常 (${prow2.count})`,
	"· 报销还在:", prow2.project.refund === 500 ? "ok" : `异常 (${prow2.project.refund})`,
	"· 净支出不变:", prow2.net === 1100 ? "ok" : `异常 (${prow2.net})`
);

// 删记录：事项里跟着摘掉，别留个空名字
store.data = pm2;
store.deleteEntry("p1");
console.log("事项 · 删记录:", projectRows(store.data).find((r) => r.project.id === "pj1")!.count === 3 ? "ok（跟着摘掉）" : "还留着");

// 拆分次：归属要转到拆出来的几笔上，不能把事项清空
store.upsertEntry({ id: "sp1", kind: "expense", amount: 300, date: "2026-06-01", categoryId: base.categories[0].id, note: "分期", spread: { count: 3, freq: "month", from: "2026-06-01" } });
const spId = store.data.entries[store.data.entries.length - 1].id;
store.addProject({ name: "拆开测试", entryIds: [spId] });
const spPj = store.projectOfEntry(spId)!;
store.unmergeSpread(spId);
console.log(
	"事项 · 拆分次:",
	(store.data.projects.find((p) => p.id === spPj.id)?.entryIds.length || 0) === 3 ? "ok（跟着拆开）" : "事项被清空了"
);

/* 出差报销：垫付核销 + 每天补贴，剩下的才是净收入 */
const tripBase = {
	...base,
	entries: [
		{ id: "t-hotel", kind: "expense", amount: 174.52, date: "2026-08-29", month: "2026-08", precision: "day", categoryId: "c-transport", note: "北京酒店", createdAt: 1, updatedAt: 1 },
		{ id: "t-train", kind: "expense", amount: 497.74, date: "2026-08-29", month: "2026-08", precision: "day", categoryId: "c-transport", note: "马鞍山-北京", createdAt: 2, updatedAt: 2 },
		{ id: "t-taxi", kind: "expense", amount: 45.6, date: "2026-08-30", month: "2026-08", precision: "day", categoryId: "c-transport", note: "打车", createdAt: 3, updatedAt: 3 },
		{ id: "t-other", kind: "expense", amount: 100, date: "2026-08-15", month: "2026-08", precision: "day", categoryId: "c-food", note: "吃饭", createdAt: 4, updatedAt: 4 },
		{ id: "t-income", kind: "income", amount: 5874, date: "2026-11", month: "2026-11", precision: "month", categoryId: "i-salary", note: "出差报销", createdAt: 5, updatedAt: 5 }
	]
};
const tripRaw: any = {
	...tripBase,
	trips: [
		{
			id: "tp1",
			name: "8 月北京出差",
			legs: [{ from: "2026-08-01", to: "2026-08-31", perDay: 180 }],
			entryIds: ["t-hotel", "t-train", "t-taxi"],
			incomeEntryIds: ["t-income"],
			createdAt: 1
		}
	]
};
const td = store.migrate(tripRaw);
(store as any).data = td;
const trow = tripRows(td)[0];
console.log(
	"出差 · 行程:",
	daysInclusive("2026-08-29", "2026-08-31") === 3 ? "ok（29→31 = 3 天）" : "算错",
	"· 自动天数:", trow.days === 31 ? "ok（31 天）" : `异常 (${trow.days})`,
	"· 补贴:", trow.allowance === 5580 ? "ok（31 × 180）" : `异常 (${trow.allowance})`,
	"· 垫付:", trow.cost === 717.86 ? "ok（717.86）" : `异常 (${trow.cost})`,
	"· 应报:", trow.expected === 6297.86 ? "ok（6297.86）" : `异常 (${trow.expected})`,
	"· 净收入:", trow.netIncome === 5156.14 ? "ok（5874 − 717.86）" : `异常 (${trow.netIncome})`,
	"· 少报:", trow.diff === -423.86 ? "ok（−423.86）" : `异常 (${trow.diff})`,
	"· 已核销:", trow.settled ? "ok" : "没核销"
);

const aug = monthAgg(td, "2026-08");
const nov = monthAgg(td, "2026-11");
const y26 = yearAgg(td, 2026);
console.log(
	"出差 · 统计口径:",
	aug.expense === 100 ? "ok（8 月只算 100 吃饭）" : `异常 (${aug.expense})`,
	"· 11 月收入:", nov.income === 5156.14 ? "ok（只算净收入）" : `异常 (${nov.income})`,
	"· 年度净额:", y26.income - y26.expense === 5056.14 ? "ok（5056.14，和没核销时一个数）" : `异常 (${y26.income - y26.expense})`
);
const d29 = dayItemsMap(td).get("2026-08-29") || [];
console.log(
	"出差 · 日历:",
	d29.length === 2 && d29.every((it) => it.advanced) ? "ok（两笔都标了垫付）" : `异常 (${d29.length})`,
	"· 8/15 不是垫付:", (dayItemsMap(td).get("2026-08-15") || []).every((it) => !it.advanced) ? "ok" : "标错了"
);

// 只到账一半（还不够垫付）：先不核销，照常算支出
const partial = store.migrate({
	...tripBase,
	entries: tripBase.entries.map((e: any) => (e.id === "t-income" ? { ...e, amount: 500 } : e)),
	trips: [{ ...tripRaw.trips[0] }]
});
const pAug = monthAgg(partial, "2026-08");
const pRow = tripRows(partial)[0];
console.log(
	"出差 · 部分到账:",
	pAug.expense === 817.86 ? "ok（垫付照常算支出）" : `异常 (${pAug.expense})`,
	"· 没核销:", !pRow.settled ? "ok" : "提前核销了",
	"· 待报:", tripSummary([pRow]).pending === 5797.86 ? "ok（应报 − 已到账）" : `异常 (${tripSummary([pRow]).pending})`
);

// 没到账：一样不核销
const pending = store.migrate({
	...tripBase,
	entries: tripBase.entries.filter((e: any) => e.id !== "t-income"),
	trips: [{ ...tripRaw.trips[0], incomeEntryIds: [] }]
});
console.log(
	"出差 · 待报销:",
	monthAgg(pending, "2026-08").expense === 817.86 && !tripRows(pending)[0].settled ? "ok（支出照算、待报 6297.86）" : "异常"
);

// 多段 + 手动天数
const multi = store.migrate({
	...tripBase,
	trips: [
		{
			...tripRaw.trips[0],
			legs: [
				{ from: "2026-08-01", to: "2026-08-03", perDay: 180, place: "北京" },
				{ from: "2026-08-10", to: "2026-08-12", perDay: 200, days: 2, place: "上海" }
			]
		}
	]
});
const mrow = tripRows(multi)[0];
console.log(
	"出差 · 多段:",
	mrow.legs.length === 2 && mrow.days === 5 ? "ok（3 + 2 天）" : `异常 (${mrow.legs.length} 段 / ${mrow.days} 天)`,
	"· 分段标准:", mrow.allowance === 940 ? "ok（3×180 + 2×200）" : `异常 (${mrow.allowance})`
);

// 落盘再读：trips 漏写 = 重载后报销变回「没报」
const tText = store.serialize();
const td2 = store.migrate(store.parseContent(tText)!);
const trow2 = tripRows(td2)[0];
console.log(
	"出差 · 落盘再读:",
	td2.trips.length === 1 ? "ok" : "丢了",
	"· 垫付:", trow2.entries.length === 3 ? "ok（3 笔）" : `异常 (${trow2.entries.length})`,
	"· 到账:", trow2.incomes.length === 1 ? "ok" : `异常 (${trow2.incomes.length})`,
	"· 净收入不变:", trow2.netIncome === 5156.14 ? "ok" : `异常 (${trow2.netIncome})`
);

// 两条单子抢同一笔到账：以先出现的为准，别算两次
const dupTrip = store.migrate({
	...tripBase,
	trips: [
		{ ...tripRaw.trips[0] },
		{ id: "tp2", name: "抢同一笔", legs: [{ from: "2026-08-01", to: "2026-08-02" }], entryIds: ["t-other"], incomeEntryIds: ["t-income"], createdAt: 2 }
	]
});
console.log(
	"出差 · 一笔只挂一单:",
	dupTrip.trips[1].incomeEntryIds.length === 0 && dupTrip.trips[1].entryIds.length === 1 ? "ok（到账被先来的占住）" : "两边都挂了"
);

// 删记录：单子里跟着摘掉
(store as any).data = store.migrate(tripRaw);
store.deleteEntry("t-hotel");
console.log("出差 · 删记录:", store.data.trips[0].entryIds.includes("t-hotel") ? "还挂着" : "ok（跟着摘掉）");

// 并账：载体接住单子
(store as any).data = store.migrate(tripRaw);
const mergedTrip = store.mergeIntoItems(["t-hotel", "t-train"], { note: "北京那趟", date: "2026-08-29" });
console.log("出差 · 并账:", mergedTrip && store.data.trips[0].entryIds.includes(mergedTrip.id) ? "ok（载体接住）" : "单子被清空");

// 挑垫付的候选只认交通 / 住宿：行程那几天顺带买的日用不该混进来
const costHit = ["住房", "住宿", "交通", "打车", "高铁", "如家酒店"]
	.map((n) => isTravelCostCategoryName(n))
	.every(Boolean);
const costMiss = ["餐饮", "日用", "购物", "娱乐", "医疗"]
	.map((n) => isTravelCostCategoryName(n))
	.some(Boolean);
console.log(
	"出差 · 候选分类:",
	costHit && !costMiss ? "ok（住房 / 交通命中，日用购物不命中）" : `错了（hit=${costHit} miss=${costMiss}）`
);
console.log(
	"出差 · 房租水电:",
	isHomeOverheadNote("房租") && isHomeOverheadNote("水电费") && !isHomeOverheadNote("如家酒店")
		? "ok（房租水电跳过，酒店不算）"
		: "错了"
);

/* ------------------------------------------------------------------ *
 * 出差待报销：钱还没报回来，也先不算支出
 * 用户 11 月出差、报销要等到 12 月底才到账 —— 不先摘出去，11 月账单会被这一趟撑爆。
 * 标记挂在记录上，不依赖报销单；单子只是到账核销时用的。
 * ------------------------------------------------------------------ */
const pendRaw: any = {
	...tripBase,
	entries: [
		...tripBase.entries.map((e: any) =>
			["t-hotel", "t-train", "t-taxi"].includes(e.id) ? { ...e, pendingReimb: true } : e
		),
		{ id: "t-adv", kind: "expense", amount: 300, date: "2026-11-12", month: "2026-11", precision: "day", categoryId: "c-transport", note: "上海酒店", pendingReimb: true, createdAt: 6, updatedAt: 6 }
	],
	// 连报销单都不建：光靠标记就该生效
	trips: []
};
const pendData = store.migrate(pendRaw);
(store as any).data = pendData;
const pendAug = monthAgg(pendData, "2026-08");
const pendAll = pendingReimb(pendData);
const pendNov = pendingReimb(pendData, "2026-11");
console.log(
	"出差 · 待报销标记:",
	pendAug.expense === 100 ? "ok（717.86 垫付先不算）" : `异常 (${pendAug.expense})`,
	"· 待报合计:", pendAll.total === 1017.86 && pendAll.count === 4 ? "ok（1017.86 / 4 笔）" : `异常 (${pendAll.total}/${pendAll.count})`,
	"· 按月:", pendNov.total === 300 && pendNov.count === 1 ? "ok（11 月只看那笔 300）" : `异常 (${pendNov.total}/${pendNov.count})`
);

const pendDays = dayItemsMap(pendData).get("2026-08-29") || [];
console.log(
	"出差 · 待报日历:",
	pendDays.length === 2 && pendDays.every((it) => it.pending && !it.advanced) ? "ok（两笔都标了待报）" : `异常 (${JSON.stringify(pendDays.map((d) => !!d.pending))})`,
	"· 8/15 不算:", (dayItemsMap(pendData).get("2026-08-15") || []).every((it) => !it.pending) ? "ok" : "标错了"
);

// 落盘再读：migrate 是逐字段重建的，漏了 pendingReimb 重载一次垫付又变成支出
const pendText = store.serialize();
const pendData2 = store.migrate(store.parseContent(pendText)!);
console.log(
	"出差 · 待报落盘:",
	pendingReimb(pendData2).total === 1017.86 ? "ok" : `丢了 (${pendingReimb(pendData2).total})`,
	"· 支出口径:", monthAgg(pendData2, "2026-08").expense === 100 ? "ok（还是 100）" : `异常 (${monthAgg(pendData2, "2026-08").expense})`
);

// 取消标记：这笔立刻回到支出里
(store as any).data = store.migrate(pendRaw);
store.setPendingReimb("t-hotel", false);
console.log(
	"出差 · 取消待报:",
	monthAgg(store.data, "2026-08").expense === 274.52 ? "ok（100 + 174.52 回来了）" : `异常 (${monthAgg(store.data, "2026-08").expense})`,
	"· 待报:", pendingReimb(store.data).total === 843.34 ? "ok（少了 174.52）" : `异常 (${pendingReimb(store.data).total})`
);

// 到账核销之后就不再是「待报销」：那件事结束了
const pendSettled = store.migrate({
	...pendRaw,
	trips: [
		{
			id: "tp2",
			name: "8 月北京出差",
			legs: [{ from: "2026-08-29", to: "2026-08-31", perDay: 180 }],
			entryIds: ["t-hotel", "t-train", "t-taxi"],
			incomeEntryIds: ["t-income"],
			createdAt: 1
		}
	]
});
console.log(
	"出差 · 核销后不再待报:",
	pendingReimb(pendSettled).total === 300 ? "ok（只剩 11 月那笔 300）" : `异常 (${pendingReimb(pendSettled).total})`,
	"· 8 月支出:", monthAgg(pendSettled, "2026-08").expense === 100 ? "ok（还是只有 100）" : `异常 (${monthAgg(pendSettled, "2026-08").expense})`
);

// 收入不可能是「待报销」：一笔进账没有「我先垫着」这回事
(store as any).data = store.migrate(tripBase);
const pendIncome = store.upsertEntry({ kind: "income", amount: 100, date: "2026-11", categoryId: "i-salary", note: "工资", pendingReimb: true } as any);
console.log("出差 · 收入不留标记:", pendIncome.pendingReimb ? "错了（收入也标上了）" : "ok");
