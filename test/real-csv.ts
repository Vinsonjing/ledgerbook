import { readFileSync } from "fs";
import { previewImport } from "../src/csv";

const path = process.argv[2];
const csv = readFileSync(path, "utf8");

const store: any = {
	data: {
		categories: [
			{ id: "c-food", name: "餐饮", kind: "expense", color: "#E8836B" },
			{ id: "c-other", name: "其他", kind: "expense", color: "#9AA0A6" },
			{ id: "c-travel", name: "旅行", kind: "expense", color: "#5B8FF9" },
			{ id: "i-salary", name: "工资", kind: "income", color: "#3FA37A" }
		]
	}
};

const p = previewImport(csv, store);
console.log("headers:", p.headers);
console.log("mapping:", p.mapping);
console.log("missing:", p.missing);
console.log("rows:", p.rows.length, "| skipped:", p.skipped, "| total:", p.total, "| income:", p.incomeTotal);
console.log("range:", p.range);
const kinds: Record<string, number> = {};
p.rows.forEach((r: any) => (kinds[r.kind] = (kinds[r.kind] || 0) + 1));
console.log("kind 分布:", kinds);
console.log("unknown cats:", p.unknownCategories.map((u: any) => `${u.name}/${u.kind}`).join(", "));
console.log("skip 原因统计:");
const reasons: Record<string, number> = {};
p.skippedRows.forEach((s: any) => (reasons[s.reason] = (reasons[s.reason] || 0) + 1));
console.log(reasons);
console.log("前 5 条跳过:", p.skippedRows.slice(0, 5).map((s: any) => `${s.line}: ${s.reason} | ${s.raw.slice(0, 90)}`));
console.log("前 5 条导入:", p.rows.slice(0, 5).map((r: any) => `${r.date} ${r.kind} ${r.amount} ${r.categoryName} | ${r.note}`));
