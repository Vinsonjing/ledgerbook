import "./shim";
import { LedgerStore } from "../src/store";
import { cardRows } from "../src/selectors";

/**
 * 「这笔用赠金抵了多少」的写入路径：
 * 存得进、改得掉、换卡重算、删卡清空、复制带走。
 * 光测 migrate 不够 —— 真正丢数据的是 upsertEntry 那一段。
 */
/** 假磁盘：按路径存，备份文件写到别的键上，别把主账本覆盖掉 */
const files = new Map<string, string>();
const LEDGER = "Life/记账/账本.md";
const app = {
	vault: {
		adapter: {
			exists: async (p: string) => files.has(p),
			read: async (p: string) => files.get(p) ?? "",
			write: async (p: string, data: string) => {
				files.set(p, data);
			}
		},
		getAbstractFileByPath: (p: string) => (files.has(p) ? { path: p } : null),
		create: async (p: string, data: string) => {
			files.set(p, data);
			return { path: p };
		},
		modify: async (f: any, data: string) => {
			files.set(f.path, data);
		}
	}
};
const plugin = { settings: { dataPath: "Life/记账/账本.md" } } as any;

(async () => {
	const store = new LedgerStore(app as any, plugin);
	await store.load();
	const card = store.upsertCard({ name: "天猫超市卡", purchasedAt: "2026-10-02", amount: 1500, bonus: 100 });
	const other = store.upsertCard({ name: "星巴克卡", purchasedAt: "2026-06-10", amount: 500 });

	const e = store.upsertEntry({
		kind: "expense",
		amount: 189.9,
		date: "2026-11-01",
		categoryId: store.categoriesOf("expense")[0].id,
		note: "两箱牛奶",
		cardId: card.id,
		cardBonus: 21.6
	});
	console.log("写入:", e.cardBonus === 21.6 ? "ok" : `异常 (${e.cardBonus})`);
	console.log("余额:", cardRows(store.data)[0].remaining === 1388.5 ? "ok" : `异常 (${cardRows(store.data)[0].remaining})`);
	console.log("本金/赠金剩:", (() => {
		const r = cardRows(store.data).find((x) => x.card.id === card.id)!;
		return `${r.principalLeft} / ${r.bonusLeft}`;
	})());

	// 只改金额、没传 cardBonus：赠金的数要留着，不能被抹成「全从本金扣」
	store.upsertEntry({
		id: e.id,
		kind: "expense",
		amount: 200,
		date: e.date,
		categoryId: e.categoryId,
		note: e.note,
		cardId: card.id
	});
	console.log("改金额后赠金还在:", e.cardBonus === 21.6 ? "ok" : `丢了 (${e.cardBonus})`);

	// 明确传 0 = 这笔不用赠金了
	store.upsertEntry({
		id: e.id,
		kind: "expense",
		amount: 200,
		date: e.date,
		categoryId: e.categoryId,
		note: e.note,
		cardId: card.id,
		cardBonus: 0
	});
	console.log("传 0 清掉:", e.cardBonus === undefined ? "ok" : `还在 (${e.cardBonus})`);

	// 换到一张没赠金的卡：上一张卡的数不能跟过来
	store.upsertEntry({
		id: e.id,
		kind: "expense",
		amount: 200,
		date: e.date,
		categoryId: e.categoryId,
		note: e.note,
		cardId: card.id,
		cardBonus: 30
	});
	store.upsertEntry({
		id: e.id,
		kind: "expense",
		amount: 200,
		date: e.date,
		categoryId: e.categoryId,
		note: e.note,
		cardId: other.id
	});
	console.log("换卡后赠金清掉:", e.cardBonus === undefined ? "ok" : `跟过来了 (${e.cardBonus})`);

	// 取消关联卡
	store.upsertEntry({
		id: e.id,
		kind: "expense",
		amount: 200,
		date: e.date,
		categoryId: e.categoryId,
		note: e.note,
		cardId: card.id,
		cardBonus: 30
	});
	store.upsertEntry({ id: e.id, kind: "expense", amount: 200, date: e.date, categoryId: e.categoryId, note: e.note, cardId: "" });
	console.log("取消关联后赠金清掉:", e.cardBonus === undefined ? "ok" : `还在 (${e.cardBonus})`);

	// 复制一笔：赠金抵消跟着走
	store.upsertEntry({
		id: e.id,
		kind: "expense",
		amount: 200,
		date: e.date,
		categoryId: e.categoryId,
		note: e.note,
		cardId: card.id,
		cardBonus: 30
	});
	const copy = store.duplicateEntry(e.id, "today");
	console.log("复制带走赠金:", copy.cardBonus === 30 ? "ok" : `丢了 (${copy.cardBonus})`);

	// 落盘 → 重读
	await store.flush();
	const again = new LedgerStore(app as any, plugin);
	await again.load();
	const back = again.data.entries.find((x) => x.id === e.id)!;
	console.log("重读后赠金:", back.cardBonus === 30 ? "ok" : `丢了 (${back.cardBonus})`);

	// 删卡：挂在它身上的记录要一起断干净
	again.deleteCard(card.id);
	await again.flush();
	const orphan = again.data.entries.find((x) => x.id === e.id)!;
	console.log("删卡后:", orphan.cardId === undefined && orphan.cardBonus === undefined ? "ok" : `残留 (${orphan.cardId}/${orphan.cardBonus})`);
})();
