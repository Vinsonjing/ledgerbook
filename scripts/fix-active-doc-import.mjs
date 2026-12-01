/**
 * activeDocument / activeWindow 是 Obsidian 注入的全局（obsidian.d.ts 里 declare global），
 * 不是模块导出 —— 所以不能 import。这里把误加进去的导入条清掉。
 */
import fs from "node:fs";
import path from "node:path";

function walk(dir, out = []) {
	for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
		const p = path.join(dir, f.name);
		if (f.isDirectory()) walk(p, out);
		else if (f.name.endsWith(".ts")) out.push(p);
	}
	return out;
}

let n = 0;
for (const file of walk(path.join(process.cwd(), "src"))) {
	let src = fs.readFileSync(file, "utf8");
	const before = src;
	src = src.replace(/^import \{ activeDocument \} from "obsidian";\n/m, "");
	src = src.replace(/import \{([^}]*)\} from "obsidian";/g, (m, names) => {
		if (!names.includes("activeDocument")) return m;
		const kept = names
			.split(",")
			.map((s) => s.trim())
			.filter(Boolean)
			.filter((s) => s !== "activeDocument");
		return kept.length ? `import { ${kept.join(", ")} } from "obsidian";` : "";
	});
	if (src !== before) {
		fs.writeFileSync(file, src, "utf8");
		n++;
		console.log("cleaned " + path.relative(process.cwd(), file));
	}
}
console.log(n + " 个文件");
