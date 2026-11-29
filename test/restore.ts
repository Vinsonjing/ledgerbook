import "./shim";
import { readFileSync, writeFileSync, copyFileSync } from "fs";
import { previewImport } from "../src/csv";
import { LedgerStore } from "../src/store";
import type { Entry, LedgerData } from "../src/types";

const ledgerPath = process.argv[2];
const expenseCsv = process.argv[3];
const incomeCsv = process.argv[4];

const fakePlugin = { settings: { dataPath: "Life/记账/账本.md" } } as any;
const store = new LedgerStore({} as any, fakePlugin);

// 1. 以当前（空的）账本为底：分类、设置、预算都沿用
const base = store.parseContent(readFileSync(ledgerPath, "utf8"));
if (!base) throw new Error("当前账本读不出来");
const data: LedgerData = store.migrate(base);
console.log("底稿：", data.entries.length, "条记录，", data.categories.length, "个分类");

// 2. 依次导入支出表、收入表（和设置里点两次导入的效果一致）
let seq = Date.now();
function importCsv(path: string, label: string) {
	const preview = previewImport(readFileSync(path, "utf8"), { data } as any);
	const created = new Map<string, string>();
	for (const u of preview.unknownCategories) {
		let cat = data.categories.find((c) => c.kind === u.kind && c.name === u.name);
		if (!cat) {
			cat = { id: `c-${seq++}`, name: u.name, kind: u.kind, color: u.color || "#9AA0A6", icon: "•" };
			data.categories.push(cat);
		}
		created.set(`${u.kind}|${u.name}`, cat.id);
	}

	const seen = new Set(data.entries.map((e) => `${e.date}|${e.amount}|${e.kind}|${e.note}`));
	let dup = 0;
	let added = 0;
	for (const r of preview.rows) {
		const key = `${r.date}|${r.amount}|${r.kind}|${r.note}`;
		if (seen.has(key)) {
			dup++;
			continue;
		}
		seen.add(key);
		const catId =
			created.get(`${r.kind}|${r.categoryName}`) ||
			data.categories.find((c) => c.kind === r.kind && c.name === r.categoryName)?.id ||
			data.categories.find((c) => c.kind === r.kind)?.id;
		if (!catId) continue;
		const date = r.kind === "income" ? r.date.slice(0, 7) : r.date.slice(0, 10);
		const entry: Entry = {
			id: `e-${seq++}`,
			kind: r.kind,
			amount: Math.round(r.amount * 100) / 100,
			date,
			month: date.slice(0, 7),
			precision: r.kind === "income" ? "month" : "day",
			categoryId: catId,
			note: r.note || "",
			createdAt: seq,
			updatedAt: seq
		};
		data.entries.push(entry);
		added++;
	}
	console.log(`${label}: 解析 ${preview.rows.length}，新增 ${added}，重复 ${dup}，跳过 ${preview.skipped}，新建分类 ${created.size}`);
}

importCsv(expenseCsv, "支出表");
importCsv(incomeCsv, "收入表");

// 3. 用插件的序列化写出
(store as any).data = data;
const out = store.serialize();
const back = store.parseContent(out);
if (!back) throw new Error("序列化后无法回读");
const kinds: Record<string, number> = {};
back.entries.forEach((e) => (kinds[e.kind] = (kinds[e.kind] || 0) + 1));
console.log("\n最终：", back.entries.length, "条", kinds, "分类", back.categories.length, "个");
const months = back.entries.map((e) => e.month).sort();
console.log("时间范围：", months[0], "→", months[months.length - 1]);

copyFileSync(ledgerPath, ledgerPath.replace(/\.md$/, "-恢复前-空账本.md"));
writeFileSync(ledgerPath, out, "utf8");
console.log("已写入", ledgerPath, out.length, "字节 /", out.split("\n").length, "行");
