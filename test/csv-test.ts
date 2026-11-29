import { previewImport, parseAmountValue, normalizeDate } from "../src/csv";

const csv = `name,money,date,info,month,year,type,AckMonth,EndDate,MinusBad,Status,days,服役详情
云南游,"CN¥5,373.-",2025/05/3,→ 2025/2026,2025.6,2025,Travel,,,,523,
云南游,"CN¥4,851.-",2025/5/3,→ 2025/2026,2025.6,2025,Travel,,,,186,
手机vivo,"CN¥2,771.4",2026/2/1,→ 2026/2027,2026.2,2026,Electronics,-999,,,服役中,277,
租房（1）,"CN¥2,300.3",2025/6/1,→ 2025/2026,2025.6,2025,Rent,,,,522,
租房,"CN¥2,300.3",2025/5/1,→ 2025/2026,2025.5,2025,Rent,,,,583,
租房（8）,"CN¥2,200.4",2026/4/1,→ 2026/2027,2026.4,2026,Rent,,,,218,
`;

const store: any = {
	data: {
		categories: [
			{ id: "c-food", name: "餐饮", kind: "expense", color: "#E8836B" },
			{ id: "c-other", name: "其他", kind: "expense", color: "#9AA0A6" },
			{ id: "i-salary", name: "工资", kind: "income", color: "#3FA37A" }
		],
		accounts: [{ id: "a-wechat", name: "微信" }]
	}
};

const p = previewImport(csv, store);
console.log("mapping:", p.mapping);
console.log("missing:", p.missing);
console.log("rows:", p.rows.length, "skipped:", p.skipped, "total:", p.total, "range:", p.range);
console.log("unknown:", p.unknownCategories.map((u) => u.name + "/" + u.kind));
console.log(JSON.stringify(p.rows, null, 1));

console.log("--- 金额解析 ---");
["CN¥5,373.-", "CN¥2,771.4", "-¥120", "1,200 元", "(300)", "1.234,56", "¥0.5", "abc"].forEach((v) =>
	console.log(JSON.stringify(v), "→", parseAmountValue(v))
);

console.log("--- 日期解析 ---");
["2025/05/3", "2025.6", "2025年5月3日", "2025-05-03", "05/03/2025"].forEach((v) => console.log(v, "→", JSON.stringify(normalizeDate(v))));

console.log("--- 制表符分隔（Excel 粘贴）---");
const tsv = "日期\t金额\t分类\t备注\n2025/5/3\tCN¥5,373.-\tRent\t租房";
console.log(JSON.stringify(previewImport(tsv, store).rows));

console.log("--- 名称和备注分成两列 ---");
const twoCols = "日期,金额,分类,名称,备注\n2025/5/3,64,餐饮,吃的一堆,早饭 8 + 奶茶 12 + 水果 15\n2025/5/4,12,餐饮,地铁,";
console.log(JSON.stringify(previewImport(twoCols, store).rows));

console.log("--- 真实导出：type 带 Notion 关系路径后缀 ---");
const csv2 = `name,date,money,type
Switch,2025/5/29,CN¥1,650.-,Entertainment (Finance%20Record/outcome%20type/Entertainment%20ab67137303014fdac60672279804737.md)
瑞幸咖啡,2025/6/14,CN¥9.90,Eat&Drink (Finance%20Record/outcome%20type/Eat&Drink%20b756bdb2184ed48d289709cff7ce10e.md)
魔牛小串-1,2025/6/11,CN¥55.00,Party (Finance%20Record/outcome%20type/Party%20c60a30851304945beae3733e5a3afd.md)
拖鞋+牙刷,2025/6/11,CN¥18.00,Daily (Finance%20Record/outcome%20type/Daily%20c201c9adc9a8ea4541f4a74ff55dbb83e9d.md)
chatgpt p,2025/6/1,CN¥15.02,Subscription (Finance%20Record/outcome%20type/Subscription%20b268c1cc0a04b9abd5ad83f033a49a5.md)
房租,2025/6/7,CN¥566.11,Rent (Finance%20Record/outcome%20type/Rent%20c2058398701f37e403193d158df39e87165.md)
Adidas ne,2025/6/19,CN¥103.35,Clothes&Cosmetics (Finance%20Record/outcome%20type/Clothes&Cosmetics%20afdf2a3ac9a04ebdac41b01fd2fb898d.md)
交通,2025/6/30,CN¥205.96,Transport (Finance%20Record/outcome%20type/Transport%20c8c7c7339dbfe40bb93bf330fe6411d8.md)
旷野之息,2025/6/10,CN¥0.00,Entertainment (Finance%20Record/outcome%20type/Entertainment%20ab67137303014fdac60672279804737.md)
`;
const p2 = previewImport(csv2, store);
console.log("mapping:", p2.mapping);
console.log("rows:", p2.rows.length, "skipped:", p2.skipped, "total:", p2.total, "range:", p2.range);
console.log("分类：", [...new Set(p2.rows.map((r) => r.categoryName))].join(" / "));
p2.rows.forEach((r) => console.log(`  ${r.date}  ${String(r.amount).padStart(8)}  ${r.categoryName}  ${r.note}`));
console.log("unknown:", p2.unknownCategories.map((u) => u.name + "/" + u.kind).join(", "));

console.log("--- 收入表：类型列带 income type 路径 ---");
const inc = `name,date,money,类型
实习工资,2023/6/9,CN¥6,627.-,实习（Finance%20Record/income%20type/%E5%AE%9E%E4%B9%A0%209efc6af0e8d74397b449725ef1c79427.md)
低保,2023/6/9,CN¥500.00,低保（Finance%20Record/income%20type/%E4%BD%8E%E4%BF%9D%209013e0f66850f0446680730258e2f21d1.md)
低保,2025/5/15,CN¥500.00,低保（Finance%20Record/income%20type/%E4%BD%8E%E4%BF%9D%209013e0f66850f0446680730258e2f21d1.md)
美团餐补,2025/5/31,CN¥540.00,餐饮（Finance%20Record/income%20type/%E9%A4%90%E9%A5%AE%202608dceac21547b9807705c3ab583caa.md)
实习工资,2023/7/11,CN¥7,800.-,实习（Finance%20Record/income%20type/%E5%AE%9E%E4%B9%A0%209efc6af0e8d74397b449725ef1c79427.md)
`;
const p3 = previewImport(inc, store);
console.log("mapping:", p3.mapping);
console.log("rows:", p3.rows.length, "skipped:", p3.skipped, "total:", p3.total, "range:", p3.range);
p3.rows.forEach((r) => console.log(`  ${r.date}  ${r.kind}  ${String(r.amount).padStart(8)}  ${r.categoryName}  ${r.note}`));
console.log("unknown:", p3.unknownCategories.map((u) => `${u.name}/${u.kind}`).join(", "));
