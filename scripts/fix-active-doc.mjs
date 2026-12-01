/**
 * 把 src 里直接用 document 的地方换成 Obsidian 的 activeDocument，
 * 并把 activeDocument 加进各文件的 obsidian 导入。
 *
 * 为什么：社区审核的 prefer-active-doc 会逐条提示「document 是主窗口的，
 * 弹窗（popout）里不生效」。这不是错误，但一条条挂在面板上很碍眼，
 * 而且确实影响把视图拖到独立窗口的用户。
 *
 * node scripts/fix-active-doc.mjs [--dry]
 */
import fs from "node:fs";
import path from "node:path";

const dry = process.argv.includes("--dry");
const root = path.join(process.cwd(), "src");

function walk(dir, out = []) {
	for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
		const p = path.join(dir, f.name);
		if (f.isDirectory()) walk(p, out);
		else if (f.name.endsWith(".ts")) out.push(p);
	}
	return out;
}

let changed = 0;
for (const file of walk(root)) {
	let src = fs.readFileSync(file, "utf8");
	if (!/\bdocument\s*\./.test(src)) continue;
	const before = src;
	// 只替换裸的 document.，别碰 activeDocument. / ownerDocument. / 注释里的词
	src = src.replace(/(^|[^\w.$])document\s*\./g, "$1activeDocument.");

	if (!/from\s+"obsidian"/.test(src)) {
		src = `import { activeDocument } from "obsidian";\n` + src;
	} else {
		src = src.replace(/import\s*\{([^}]*)\}\s*from\s*"obsidian";/, (m, names) => {
			if (names.includes("activeDocument")) return m;
			const list = names.trim().replace(/,$/, "");
			return `import { ${list}, activeDocument } from "obsidian";`;
		});
	}

	if (src !== before) {
		changed++;
		console.log((dry ? "will fix " : "fix ") + path.relative(process.cwd(), file));
		if (!dry) fs.writeFileSync(file, src, "utf8");
	}
}
console.log(`${changed} 个文件`);
