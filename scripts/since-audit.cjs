const fs = require("fs");
const path = require("path");

function walk(dir, acc = []) {
	for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
		const p = path.join(dir, e.name);
		if (e.isDirectory()) walk(p, acc);
		else if (e.name.endsWith(".ts")) acc.push(p);
	}
	return acc;
}

const files = walk("src");
const names = new Set();
for (const f of files) {
	const s = fs.readFileSync(f, "utf8");
	const re = /import\s*(?:type\s*)?\{([^}]+)\}\s*from\s*"obsidian"/g;
	let m;
	while ((m = re.exec(s))) {
		for (const part of m[1].split(",")) {
			const n = part.trim().split(/\s+as\s+/)[0].trim();
			if (n) names.add(n);
		}
	}
}

const dts = fs.readFileSync("node_modules/obsidian/obsidian.d.ts", "utf8");
const lines = dts.split("\n");
const sinceOf = new Map();
for (let i = 0; i < lines.length; i++) {
	const m = /@since\s+([0-9][0-9.]*)/.exec(lines[i]);
	if (!m) continue;
	for (let j = i + 1; j < Math.min(i + 14, lines.length); j++) {
		const d = /export\s+(?:declare\s+)?(?:abstract\s+)?(?:function|class|interface|const|let|var)\s+([A-Za-z0-9_]+)/.exec(lines[j]);
		if (d) {
			if (!sinceOf.has(d[1])) sinceOf.set(d[1], m[1]);
			break;
		}
	}
}

const rows = [...names].map((n) => [sinceOf.get(n) || "-", n]);
rows.sort((a, b) => String(a[0]).localeCompare(String(b[0]), undefined, { numeric: true }));
console.log(`files=${files.length} names=${names.size}`);
for (const [v, n] of rows) console.log(v.padEnd(8), n);
