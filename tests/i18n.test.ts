import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { EN } from "../src/i18n/en";

/**
 * 英文词典的防漏测试。
 *
 * 漏翻不会报错，只会在这里悄悄退回中文 —— 用户看到的就是「一半英文一半中文」。
 * 所以让测试替人盯着：只要新增了界面文案却没进词典，`npm test` 就红。
 *
 * 三条规则：
 * 1. 只查**界面文案**：el() 的 text / title、Setting 的 setName/setDesc/……、t() 的第一参数。
 * 2. 跳过 defaults.ts：默认分类、习惯、账户名是种子数据，不是文案。
 * 3. 允许「中文」「兼职」两条保持原样（语言名用母语写；「兼职」是分类名）。
 */
const ROOT = path.resolve(__dirname, "../src");
const CJK = /[\u4e00-\u9fa5]/;
const KEEP_ZH = new Set(["中文", "兼职"]);
/** 源码里读到的是 `\n` 这种转义写法，词典里存的是真换行 —— 比之前先还原 */
const norm = (k: string): string => k.replace(/\\n/g, "\n").replace(/\\"/g, '"');

const PATTERNS = [
	/\bt\(\s*"((?:[^"\\]|\\.)*)"/g,
	/\btext:\s*"((?:[^"\\]|\\.)*)"/g,
	/\btitle:\s*"((?:[^"\\]|\\.)*)"/g,
	/\bsetName\(\s*"((?:[^"\\]|\\.)*)"/g,
	/\bsetDesc\(\s*"((?:[^"\\]|\\.)*)"/g,
	/\bsetPlaceholder\(\s*"((?:[^"\\]|\\.)*)"/g,
	/\bsetButtonText\(\s*"((?:[^"\\]|\\.)*)"/g
];

function walk(dir: string, out: string[] = []): string[] {
	for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
		const p = path.join(dir, e.name);
		if (e.isDirectory()) walk(p, out);
		else if (p.endsWith(".ts")) out.push(p);
	}
	return out;
}

function missingKeys(): { key: string; file: string }[] {
	const out: { key: string; file: string }[] = [];
	for (const file of walk(ROOT)) {
		if (file.endsWith("defaults.ts")) continue;
		const src = fs.readFileSync(file, "utf8");
		const seen = new Set<string>();
		for (const re of PATTERNS) {
			re.lastIndex = 0;
			let m: RegExpExecArray | null;
			while ((m = re.exec(src))) {
				const key = m[1];
				const k = norm(key);
				if (!k || !CJK.test(k) || KEEP_ZH.has(k) || EN[k] || seen.has(k)) continue;
				seen.add(k);
				out.push({ key: k.slice(0, 40) + (k.length > 40 ? "…" : ""), file: path.relative(ROOT, file) });
			}
		}
	}
	return out;
}

describe("英文词典", () => {
	it("界面里出现的每条中文文案都有译文（漏了就在这里报出来）", () => {
		const gaps = missingKeys();
		const report = gaps.map((g) => `  ${g.file}: ${g.key}`).join("\n");
		expect(gaps.length, `缺 ${gaps.length} 条译文:\n${report}`).toBe(0);
	});

	it("译文不是空的、也不是原样中文", () => {
		for (const [zh, en] of Object.entries(EN)) {
			expect(en.trim().length, `${zh} 的译文是空的`).toBeGreaterThan(0);
			if (!KEEP_ZH.has(zh)) expect(en, `${zh} 没有真的翻`).not.toBe(zh);
		}
	});

	it("占位符一一对应（语序可以换，变量不能丢）", () => {
		const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
		for (const [zh, en] of Object.entries(EN)) {
			expect(vars(en), `${zh} 的占位符对不上`).toBe(vars(zh));
		}
	});
});
