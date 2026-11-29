import "./shim";
import { LedgerStore } from "../src/store";
import { createDefaultData } from "../src/defaults";

/**
 * 备注（memo）：和名称分开的一行纯文本。
 * 重点不是「能存」，而是「读盘回来还在」—— migrate() 是逐字段重建的，漏一个就被抹掉。
 */
let fails = 0;
function ok(name: string, cond: boolean, extra = ""): void {
	console.log((cond ? "  ✓ " : "  ✗ ") + name + (extra ? "  " + extra : ""));
	if (!cond) fails++;
}

async function main() {
	// 假的 vault：让 touch→save 有地方写，测试输出里就不会一堆「保存失败」
	const files = new Map<string, string>();
	const app = {
		vault: {
			adapter: {
				exists: async (p: string) => files.has(p),
				write: async (p: string, t: string) => void files.set(p, t)
			},
			getAbstractFileByPath: () => null,
			create: async (p: string, t: string) => void files.set(p, t),
			createFolder: async () => {}
		}
	};
	const store = new LedgerStore(app as any, { settings: { dataPath: "Life/记账/账本.md" } } as any);
	(store as any).data = createDefaultData();
	(store as any).hydrated = true;

	const cat = store.data.categories.find((c) => c.kind === "expense")!;

	/* 1. 写入：名称和备注互不干扰 */
	const a = store.upsertEntry({
		kind: "expense",
		amount: 64,
		date: "2026-10-31",
		categoryId: cat.id,
		note: "eat (5)",
		memo: "早饭 8 + 奶茶 12 + 水果 15 + 便利店 29"
	});
	ok("名称保持原样", a.note === "eat (5)", a.note);
	ok("备注写进去了", a.memo === "早饭 8 + 奶茶 12 + 水果 15 + 便利店 29", a.memo || "(空)");

	/* 2. 不写备注的记录不该多出 memo 这个 key */
	const b = store.upsertEntry({ kind: "expense", amount: 12, date: "2026-10-31", categoryId: cat.id, note: "地铁" });
	ok("没备注的记录 memo 是空的", b.memo === undefined);

	/* 3. 换行压成空格（备注是「一行」纯文本） */
	const c = store.upsertEntry({ kind: "expense", amount: 5, date: "2026-10-31", categoryId: cat.id, note: "水", memo: "  一瓶\n两瓶  " });
	ok("换行压平并去掉首尾空格", c.memo === "一瓶 两瓶", JSON.stringify(c.memo));

	/* 4. 只改金额时不该把备注抹掉（没传 memo = 保持原样） */
	store.upsertEntry({ id: a.id, kind: "expense", amount: 70, date: "2026-10-31", categoryId: cat.id, note: "eat (5)" });
	ok("只改金额后备注还在", store.data.entries.find((e) => e.id === a.id)?.memo === a.memo);

	/* 5. 传空串 = 清掉 */
	store.upsertEntry({ id: a.id, kind: "expense", amount: 70, date: "2026-10-31", categoryId: cat.id, note: "eat (5)", memo: "  " });
	ok("传空白等于清掉", store.data.entries.find((e) => e.id === a.id)?.memo === undefined);
	store.upsertEntry({ id: a.id, kind: "expense", amount: 64, date: "2026-10-31", categoryId: cat.id, note: "eat (5)", memo: "早饭 8 + 奶茶 12 + 水果 15 + 便利店 29" });

	/* 6. 序列化 → 读回 → 迁移，备注要活着 */
	const text = store.serialize();
	ok("序列化里有 memo", text.includes('"memo"'));
	const migrated = store.migrate(store.parseContent(text)!)!;
	const back = migrated.entries.find((e) => e.id === a.id);
	ok("读回并迁移后备注还在", back?.memo === a.memo, back?.memo || "(丢了)");
	ok("读回并迁移后名称还在", back?.note === "eat (5)");
	ok("迁移不会给没备注的记录塞空 memo", migrated.entries.find((e) => e.id === b.id)?.memo === undefined);

	/* 7. 老账本（没有 memo 字段）读进来不炸 */
	const legacy = JSON.parse(store.parseContent(text) ? JSON.stringify(store.data) : "{}");
	for (const e of legacy.entries) delete e.memo;
	const legacyBack = store.migrate(legacy)!;
	ok("老数据没有 memo 也能读", legacyBack.entries.length === legacy.entries.length);
	ok("老数据读回后 memo 是 undefined", legacyBack.entries.every((e) => e.memo === undefined));

	/* 8. 搜索能搜到备注 */
	const { searchEntries } = await import("../src/search");
	const hits = searchEntries(store.data, "奶茶");
	ok("搜「奶茶」能搜到备注里的内容", hits.some((h) => h.entry.id === a.id));
	ok("命中的字段标成 memo", hits.find((h) => h.entry.id === a.id)?.field === "memo", hits.find((h) => h.entry.id === a.id)?.field);

	console.log(fails ? `\n${fails} 项没过` : "\n全部通过");
	process.exitCode = fails ? 1 : 0;
}

void main();
