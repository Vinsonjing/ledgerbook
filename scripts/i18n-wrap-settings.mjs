/**
 * 设置页文案的机械化改造：把 Setting API 上的中文字面量套上 t()。
 *
 *   node scripts/i18n-wrap-settings.mjs
 *
 * 为什么必须改：`el()` 会自动查词典，但 Obsidian 的 `new Setting(...).setName("中文")`
 * 是直传，不经过我们的函数 —— 词典里翻了也没用。这是「英文只做了一半」的真正原因。
 *
 * 只处理纯字面量、只处理含中文的、只处理指定的调用形态；改完靠 tsc 和预览页兜底。
 */
import fs from "node:fs";

const files = ["src/ui/settings-tab.ts", "src/ui/saving-modal.ts"];
const CJK = /[\u4e00-\u9fa5]/;
const calls = [
	[/\.setName\("((?:[^"\\]|\\.)*)"\)/g, '.setName(t("$1"))'],
	[/\.setDesc\("((?:[^"\\]|\\.)*)"\)/g, '.setDesc(t("$1"))'],
	[/\.setPlaceholder\("((?:[^"\\]|\\.)*)"\)/g, '.setPlaceholder(t("$1"))'],
	[/\.setButtonText\("((?:[^"\\]|\\.)*)"\)/g, '.setButtonText(t("$1"))'],
	[/\.addOption\("([^"]*)",\s*"((?:[^"\\]|\\.)*)"\)/g, '.addOption("$1", t("$2"))']
];

for (const file of files) {
	let src = fs.readFileSync(file, "utf8");
	let n = 0;
	for (const [re, to] of calls) {
		src = src.replace(re, (all, ...g) => {
			// 已经套过 t() 的不重复套
			if (all.includes('t("')) return all;
			const zh = g[g.length - 1];
			if (!CJK.test(zh)) return all;
			n++;
			return to.replace("$1", g[0]).replace("$2", g[1] ?? g[0]);
		});
	}
	// 确认 t 有导入
	if (n && !/import\s*\{[^}]*\bt\b[^}]*\}\s*from\s*"\.\.\/i18n"/.test(src)) {
		const rel = file.startsWith("src/ui/") ? "../i18n" : "./i18n";
		src = src.replace(/^(import .*from "obsidian";)/m, `$1\nimport { t } from "${rel}";`);
	}
	fs.writeFileSync(file, src);
	console.log(`${file}: 套上 ${n} 处`);
}
