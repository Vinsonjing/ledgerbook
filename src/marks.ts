import { defaultMarks } from "./defaults";
import type { LedgerSettings, MarkDef } from "./types";

/**
 * 记号（mark）这张表的读写口。
 *
 * 一句话原则：**settings.marks 是唯一事实来源**。
 * 卡片、记账弹窗、明细筛选、标签颜色全都从这里取，
 * 页面代码里不许再出现写死的 "bad" / "lucky" 判断 ——
 * 那两个只是内置记号的 id，用户可以把它们改名、换图标、取消置顶。
 */

/** 全部记号，支出在前、收入在后，同类保持用户排的顺序 */
export function allMarks(s: LedgerSettings): MarkDef[] {
	return s.marks ?? [];
}

/** 某一侧（支出 / 收入）能用的记号 */
export function marksFor(s: LedgerSettings, kind: "expense" | "income"): MarkDef[] {
	return allMarks(s).filter((m) => m.kind === kind);
}

/** 要挂在月视图最上方的那几张卡 */
export function pinnedMarks(s: LedgerSettings): MarkDef[] {
	return allMarks(s).filter((m) => m.pinned);
}

/** 按 id 找；找不到返回 undefined（记录上可能留着已被删掉的记号 id） */
export function markById(s: LedgerSettings, id: string | undefined): MarkDef | undefined {
	if (!id) return undefined;
	return allMarks(s).find((m) => m.id === id);
}

/** 动账之后要落盘，统一从这里拿一份可改的数组 */
export function markList(s: LedgerSettings): MarkDef[] {
	if (!Array.isArray(s.marks)) s.marks = defaultMarks();
	return s.marks;
}

export function newMarkId(): string {
	return "m-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/**
 * 读老账本时补一次，保证这张表永远可用：
 * - 没这一格（2.15 之前）→ 补上内置两条
 * - 有表但缺内置（理论上删不掉，保险起见）→ 补回来
 * - 每项把缺的字段填上，别让 undefined 漏到界面上
 *
 * 历史记录上的 mark 一律不动 —— 就算用户删了某个自定义记号，
 * 那条记录只是暂时「认不出记号」，数据还在。
 */
export function normalizeMarks(s: LedgerSettings): void {
	const list = Array.isArray(s.marks) ? s.marks.slice() : [];
	const seen = new Set<string>();
	const out: MarkDef[] = [];

	for (const raw of list) {
		if (!raw || typeof raw !== "object") continue;
		const id = String(raw.id || "").trim();
		if (!id || seen.has(id)) continue;
		seen.add(id);
		out.push({
			id,
			name: String(raw.name || "").trim() || id,
			icon: String(raw.icon || "").trim() || "🔖",
			kind: raw.kind === "income" ? "income" : "expense",
			pinned: raw.pinned !== false,
			builtin: raw.builtin === true,
			askReason: raw.askReason === true
		});
	}

	// 内置两条放在最前面，顺序按 defaultMarks 里写的来（先糟糕、后好运）
	const missing = defaultMarks().filter((d) => !seen.has(d.id));
	s.marks = [...missing, ...out];
}
