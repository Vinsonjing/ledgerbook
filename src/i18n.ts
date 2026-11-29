/**
 * 界面文案的最小实现。
 *
 * 一句话：代码里写中文，英文词典按中文原文查。
 * 不引第三方 i18n 库 —— 一个插件只有两种语言，多带 30KB 不值得。
 *
 * 两个约定，改文案的时候要守住：
 * 1. 只翻**静态**文案。分类名、备注、金额这些是用户数据，绝不能进词典 ——
 *    用户把分类叫「其他」，那是数据，不是标签，翻掉就等于改了他的账本。
 * 2. 词典里查不到的键原样返回中文。所以漏翻的地方是「还是中文」，不会崩。
 */
import { EN } from "./i18n/en";

export type UiLang = "zh" | "en";
export type UiLangPref = "auto" | UiLang;

let current: UiLang | null = null;

/**
 * 跟随 Obsidian 的界面语言。
 *
 * Obsidian 把语言存在 localStorage 的 `language` 里（"zh" / "zh-TW" / "en" …），
 * 没有公开 API 可读，这是社区插件的通行做法。
 */
export function resolveUiLang(pref: UiLangPref = "auto"): UiLang {
	if (pref === "zh" || pref === "en") return pref;
	try {
		const raw = (window.localStorage.getItem("language") || "").toLowerCase();
		if (raw) return raw.startsWith("zh") ? "zh" : "en";
	} catch {
		/* localStorage 不可用就退回浏览器语言 */
	}
	const nav = (navigator.language || "zh").toLowerCase();
	return nav.startsWith("zh") ? "zh" : "en";
}

export function setUiLang(pref: UiLangPref = "auto"): void {
	current = resolveUiLang(pref);
}

export function uiLang(): UiLang {
	if (!current) current = resolveUiLang();
	return current;
}

export function isEnglish(): boolean {
	return uiLang() === "en";
}

/**
 * 取一条界面文案。
 *
 * `{n}` / `{name}` 这种占位符留给调用方传值：中文原文里带插值的地方，
 * 英文词典里也用同样的占位符，语序不同才对得上。
 */
export function t(zh: string, vars?: Record<string, string | number>): string {
	const raw = isEnglish() ? EN[zh] || zh : zh;
	if (!vars) return raw;
	return raw.replace(/\{(\w+)\}/g, (all, key: string) => (key in vars ? String(vars[key]) : all));
}

/** 记录词典里实在没有、但值得补的条目（只在开发时打一行，不打扰用户） */
export function missingKey(zh: string): void {
	if (!isEnglish()) return;
	if (EN[zh]) return;
	console.warn("[ledgerbook] missing translation:", zh);
}
