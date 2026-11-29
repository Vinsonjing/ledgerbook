import type { Entry, LedgerData } from "./types";
import { fmtMoney } from "./utils";

export interface SearchHit {
	entry: Entry;
	score: number;
	/** 命中在哪个字段，用来在结果里说明「为什么这条被搜出来」 */
	field: "note" | "memo" | "category" | "amount" | "date";
}

/**
 * 文本打分：完全相等 > 前缀 > 包含（越靠前越高） > 子序列（fzf 风格）
 * 子序列是为了容忍「wfn」这种漏字打法，中文则退化成「午饭」→「午饭」直接命中。
 */
function scoreText(hay: string, q: string): number {
	if (!hay) return 0;
	const h = hay.toLowerCase();
	if (h === q) return 100;
	const i = h.indexOf(q);
	if (i === 0) return 84;
	if (i > 0) return 66 - Math.min(12, i);
	let pos = -1;
	let gaps = 0;
	for (const ch of q) {
		const next = h.indexOf(ch, pos + 1);
		if (next < 0) return 0;
		gaps += next - pos - 1;
		pos = next;
	}
	return Math.max(10, 42 - gaps * 3);
}

const byDateDesc = (a: Entry, b: Entry): number => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt);

/**
 * 模糊搜索全部记录。
 * 查询为空时返回最近 N 笔（当作「最近记录」用）。
 */
export function searchEntries(data: LedgerData, query: string, limit = 40): SearchHit[] {
	const q = query.trim().toLowerCase();
	if (!q) {
		return data.entries
			.slice()
			.sort(byDateDesc)
			.slice(0, limit)
			.map((entry) => ({ entry, score: 0, field: "note" as const }));
	}

	const catName = new Map(data.categories.map((c) => [c.id, c.name]));
	const isAmountQuery = /^[¥￥]?\d+(\.\d+)?$/.test(q);
	const amountQuery = q.replace(/^[¥￥]/, "");
	// 只有像日期的查询才去匹配日期，否则搜「11」会把整个 11 月都翻出来
	const isDateQuery = /^\d{4}(-\d{1,2})?(-\d{1,2})?$/.test(q) || /^\d{1,2}\/\d{1,2}$/.test(q);

	const hits: SearchHit[] = [];
	for (const entry of data.entries) {
		let best = 0;
		let field: SearchHit["field"] = "note";
		const consider = (v: number, f: SearchHit["field"]) => {
			if (v > best) {
				best = v;
				field = f;
			}
		};

		consider(scoreText(entry.note || "", q), "note");
		// 明细里的小项也算名称：搜「奶茶」应该能找到那条「早饭等 4 项」
		for (const it of entry.items || []) consider(scoreText(it.note || "", q) - 4, "note");
		// 备注也能搜，但同样的匹配度下排在名称后面
		consider(scoreText(entry.memo || "", q) - 6, "memo");
		// 糟糕的原因也进搜索：想找「哪几笔是凑单买的」时，原因就是唯一线索
		consider(scoreText(entry.badReason || "", q) - 6, "memo");
		consider(scoreText(catName.get(entry.categoryId) || "", q), "category");

		if (isAmountQuery) {
			const plain = String(entry.amount);
			const pretty = fmtMoney(entry.amount, "", data.settings.decimal);
			if (plain === amountQuery || pretty === amountQuery) consider(112, "amount");
			else if (plain.startsWith(amountQuery)) consider(92, "amount");
		}
		if (isDateQuery) consider(scoreText(entry.date, q), "date");

		if (best > 0) hits.push({ entry, score: best, field });
	}

	hits.sort((a, b) => b.score - a.score || byDateDesc(a.entry, b.entry));
	return hits.slice(0, limit);
}
