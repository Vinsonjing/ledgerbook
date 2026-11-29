import "./shim";
import { LedgerStore } from "../src/store";
import { createDefaultData } from "../src/defaults";

/** 单笔图标：写进去 → 存盘 → 读回来 → 迁移，看还在不在 */
async function main() {
	const store = new LedgerStore({} as any, { settings: { dataPath: "Life/记账/账本.md" } } as any);
	(store as any).data = createDefaultData();
	(store as any).hydrated = true;

	const cat = store.data.categories.find((c) => c.kind === "expense")!;
	const a = store.upsertEntry({ kind: "expense", amount: 777, date: "2026-10-09", categoryId: cat.id, note: "健身房", icon: "🏋️" });
	const b = store.upsertEntry({ kind: "expense", amount: 12, date: "2026-10-10", categoryId: cat.id, note: "地铁" });
	console.log("写入后:", JSON.stringify({ a: a.icon, b: b.icon }));

	// 改成没有图标
	store.upsertEntry({ id: a.id, kind: "expense", amount: 777, date: "2026-10-09", categoryId: cat.id, note: "健身房", icon: "" });
	console.log("清空后:", JSON.stringify(store.data.entries.find((e) => e.id === a.id)?.icon));
	store.upsertEntry({ id: a.id, kind: "expense", amount: 777, date: "2026-10-09", categoryId: cat.id, note: "健身房", icon: "🏋️" });

	const text = store.serialize();
	const withIcon = text.split("\n").filter((l) => l.includes("icon")).length;
	console.log("序列化里带 icon 的行:", withIcon);

	const parsed = store.parseContent(text)!;
	const migrated = store.migrate(parsed);
	const back = migrated.entries.find((e) => e.note === "健身房");
	console.log("读回并迁移后:", JSON.stringify(back?.icon), back?.icon === "🏋️" ? "OK" : "丢失！");

	// 没有图标的记录不该多出 icon 字段
	const plain = migrated.entries.find((e) => e.note === "地铁");
	console.log("普通记录:", JSON.stringify(plain?.icon), "icon" in (plain as any) ? "(有 key)" : "(无 key)");
}

void main();
