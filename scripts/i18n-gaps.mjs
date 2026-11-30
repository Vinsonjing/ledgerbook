/**
 * i18n 缺口扫描：找出源码里出现、但英文词典里还没有的中文文案。
 *
 *   node scripts/i18n-gaps.mjs          只报数
 *   node scripts/i18n-gaps.mjs --list   连条目一起打出来
 *
 * 只扫「参数位置的中文字面量」（t("…")、text: "…"、setName("…")、setDesc("…")），
 * 不扫分类名/备注这类用户数据 —— 那些本来就不该翻译。
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve("src");
const files = [];
(function walk(dir) {
	for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
		const p = path.join(dir, e.name);
		if (e.isDirectory()) walk(p);
		else if (p.endsWith(".ts")) files.push(p);
	}
})(root);

const CJK = /[\u4e00-\u9fa5]/;

/**
 * 按设计保留中文的两条，别把它们当缺口：
 * - 「中文」：语言选项本来就该用母语写，英文界面里也写「中文」
 * - 「兼职」：那是个默认分类名（用户数据），显示了别人的分类名就等于改了他的账本
 */
const KEEP_ZH = new Set(["中文", "兼职"]);
const patterns = [
	/\bt\(\s*"((?:[^"\\]|\\.)*)"/g,
	/\btext:\s*"((?:[^"\\]|\\.)*)"/g,
	/\bsetName\(\s*"((?:[^"\\]|\\.)*)"/g,
	/\bsetDesc\(\s*"((?:[^"\\]|\\.)*)"/g,
	/\bsetPlaceholder\(\s*"((?:[^"\\]|\\.)*)"/g,
	/\bsetButtonText\(\s*"((?:[^"\\]|\\.)*)"/g,
	/\bname:\s*"((?:[^"\\]|\\.)*)"/g,
	/\btitle:\s*"((?:[^"\\]|\\.)*)"/g,
	/\baddOption\(\s*"[^"]*",\s*"((?:[^"\\]|\\.)*)"/g
];

const found = new Map();
for (const f of files) {
	// 默认分类 / 习惯 / 账户名是「种子数据」，不是界面文案 —— 翻了等于改用户账本，跳过
	if (f.endsWith("defaults.ts")) continue;
	const src = fs.readFileSync(f, "utf8");
	for (const re of patterns) {
		re.lastIndex = 0;
		let m;
		while ((m = re.exec(src))) {
			const s = m[1];
			if (!s || !CJK.test(s)) continue;
			if (!found.has(s)) found.set(s, new Set());
			found.get(s).add(path.relative(root, f));
		}
	}
}

// 词典 key
const enSrc = fs.readFileSync(path.join(root, "i18n", "en.ts"), "utf8");
const dict = new Set();
for (const m of enSrc.matchAll(/^\s*"((?:[^"\\]|\\.)*)"\s*:/gm)) dict.add(m[1]);

const missing = [...found.keys()].filter((k) => !dict.has(k) && !KEEP_ZH.has(k));
console.log(`源码里的中文文案：${found.size} 条`);
console.log(`英文词典：${dict.size} 条`);
console.log(`缺口：${missing.length} 条（另有 ${[...found.keys()].filter((k) => KEEP_ZH.has(k)).length} 条按设计保留中文）`);
if (process.argv.includes("--list")) {
	const byFile = new Map();
	for (const k of missing) {
		const where = [...found.get(k)].join(",");
		if (!byFile.has(where)) byFile.set(where, []);
		byFile.get(where).push(k);
	}
	for (const [file, keys] of [...byFile.entries()].sort((a, b) => b[1].length - a[1].length)) {
		console.log(`\n## ${file}  (${keys.length})`);
		for (const k of keys) console.log("  " + JSON.stringify(k));
	}
}
