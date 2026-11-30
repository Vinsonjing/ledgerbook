/**
 * 账本数据规模的体检脚本（不参与打包，只是开发时量一量）。
 *
 *   node scripts/bench-data.mjs [条数]
 *
 * 量三件事：解析、拼串、写盘前的那次全量读取。
 * 目的：把「一万条会不会卡」从感觉变成数字，优化才有靶子。
 */
const N = Number(process.argv[2] || 10000);

const cats = ["c-food", "c-transport", "c-shopping", "c-house", "c-fun"];
function makeEntry(i) {
	return {
		id: `e-${i}`,
		kind: i % 12 === 0 ? "income" : "expense",
		amount: Math.round((Math.random() * 300 + 1) * 100) / 100,
		date: `202${2 + (i % 4)}-${String((i % 12) + 1).padStart(2, "0")}-${String((i % 28) + 1).padStart(2, "0")}`,
		month: `202${2 + (i % 4)}-${String((i % 12) + 1).padStart(2, "0")}`,
		precision: "day",
		categoryId: cats[i % cats.length],
		note: "午饭 " + i,
		createdAt: i,
		updatedAt: i
	};
}

const entries = Array.from({ length: N }, (_, i) => makeEntry(i));

// 复刻 store.ts 里的 compactJson：一条记录一行
function compactJson(entries) {
	const list = (arr) => (arr.length ? `[\n${arr.map((x) => "    " + JSON.stringify(x)).join(",\n")}\n  ]` : "[]");
	return ["{", `  "version": 13,`, `  "entries": ${list(entries)},`, `  "categories": ${list([])}`, "}"].join("\n");
}

function time(label, fn) {
	const t0 = performance.now();
	const r = fn();
	const t1 = performance.now();
	console.log(`${label.padEnd(28)} ${(t1 - t0).toFixed(1)} ms`);
	return r;
}

const payload = time("序列化（拼串）", () => compactJson(entries));
const body = [payload];
const sizeMB = (Buffer.byteLength(payload) / 1024 / 1024).toFixed(2);
console.log(`载荷大小                     ${sizeMB} MB`);

time("解析 JSON.parse", () => JSON.parse(payload));
time("解析（第 2 次，已预热）", () => JSON.parse(payload));
time("读盘原文比较（字符串相等）", () => payload === body[0]);
console.log(`行数                         ${payload.split("\n").length}`);
