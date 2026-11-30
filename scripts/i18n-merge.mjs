/**
 * 把 scripts/i18n-part*.json 里的译文并进 src/i18n/en.ts。
 *
 *   node scripts/i18n-merge.mjs
 *
 * 为什么要脚本而不是手改：键是中文原文，一条一个字符打错就永远查不到，
 * 而且漏翻是「悄悄退回中文」，不会报错。并完跑 npm run i18n:gaps 归零才算数。
 */
import fs from "node:fs";
import path from "node:path";

const enPath = path.resolve("src/i18n/en.ts");
let src = fs.readFileSync(enPath, "utf8");

const norm = (k) => k.replace(/\\\\n/g, "\n").replace(/\\\\"/g, `"`);
const existing = new Set([...src.matchAll(/^\s*"((?:[^"\\]|\\.)*)"\s*:/gm)].map((m) => norm(m[1])));

const parts = fs
	.readdirSync(path.resolve("scripts"))
	.filter((f) => /^i18n-part\d+\.json$/.test(f))
	.sort();

const lines = [];
let added = 0;
for (const f of parts) {
	const dict = JSON.parse(fs.readFileSync(path.resolve("scripts", f), "utf8"));
	for (const [zh, en] of Object.entries(dict)) {
		if (existing.has(norm(zh))) continue;
		lines.push(`\t${JSON.stringify(zh)}: ${JSON.stringify(en)},`);
		existing.add(norm(zh));
		added++;
	}
}

if (!lines.length) {
	console.log("没有新条目");
	process.exit(0);
}

// 插到最后一个 } 之前
const close = src.lastIndexOf("\n};");
if (close < 0) throw new Error("en.ts 里找不到结尾的 };");
src = `${src.slice(0, close)}\n\n\t// ---- 补齐：视图、弹窗、设置页剩下的文案 ----\n${lines.join("\n")}${src.slice(close)}`;
fs.writeFileSync(enPath, src);
console.log(`并入 ${added} 条`);
