import type { LedgerStore } from "./store";
import type { Kind } from "./types";
import { monthKeyOf, pad2, todayISO } from "./utils";

/** 先看表头行是逗号还是制表符分隔（Excel 粘贴是 Tab） */
function detectDelimiter(text: string): string {
	const firstLine = text.split(/\r?\n/).find((l) => l.trim()) || "";
	let inQuotes = false;
	let tabs = 0;
	let commas = 0;
	for (const ch of firstLine) {
		if (ch === '"') inQuotes = !inQuotes;
		else if (!inQuotes) {
			if (ch === "\t") tabs++;
			else if (ch === ",") commas++;
		}
	}
	return tabs > commas ? "\t" : ",";
}

export function parseCSV(text: string): string[][] {
	const rows: string[][] = [];
	let row: string[] = [];
	let field = "";
	let inQuotes = false;
	const s = text.replace(/^\uFEFF/, "");
	const delimiter = detectDelimiter(s);
	for (let i = 0; i < s.length; i++) {
		const ch = s[i];
		if (inQuotes) {
			if (ch === '"') {
				if (s[i + 1] === '"') {
					field += '"';
					i++;
				} else inQuotes = false;
			} else field += ch;
		} else if (ch === '"') {
			inQuotes = true;
		} else if (ch === delimiter) {
			row.push(field);
			field = "";
		} else if (ch === "\n") {
			row.push(field);
			rows.push(row);
			row = [];
			field = "";
		} else if (ch !== "\r") {
			field += ch;
		}
	}
	if (field.length || row.length) {
		row.push(field);
		rows.push(row);
	}
	return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

export function toCSV(rows: (string | number)[][]): string {
	const esc = (v: string | number) => {
		const s = String(v ?? "");
		return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
	};
	return "\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
}

const ALIASES: Record<string, string[]> = {
	date: ["日期", "date", "时间", "交易时间", "记账日期", "消费日期", "day"],
	amount: ["金额", "amount", "money", "价格", "price", "value", "花费", "消费", "支出金额", "收入金额", "数值", "cost", "sum"],
	kind: ["类型", "kind", "type", "收支", "收支类型", "方向", "收/支"],
	category: ["分类", "类别", "category", "outcome type", "income type", "支出类型", "收入类型", "标签", "tag", "类目", "项目分类"],
	note: ["名称", "note", "name", "标题", "描述", "title", "说明", "项目", "item", "详情"],
	// 备注是单独一列。没有名称列时会退回去当名称用（见 previewImport）
	memo: ["备注", "memo", "remark", "reminder", "补充说明", "附注"]
};

function findColumn(header: string[], keys: string[]): number {
	const norm = header.map((h) => h.trim().toLowerCase().replace(/\s+/g, " "));
	for (const key of keys) {
		const idx = norm.indexOf(key.toLowerCase());
		if (idx >= 0) return idx;
	}
	for (const key of keys) {
		const idx = norm.findIndex((h) => h.includes(key.toLowerCase()));
		if (idx >= 0) return idx;
	}
	return -1;
}

export function normalizeDate(raw: string): { date: string; monthOnly: boolean } | null {
	const s = (raw || "").trim();
	if (!s) return null;
	let m = s.match(/^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})/);
	if (m) return { date: `${m[1]}-${pad2(+m[2])}-${pad2(+m[3])}`, monthOnly: false };
	m = s.match(/^(\d{4})[-/.年](\d{1,2})月?$/);
	if (m) return { date: `${m[1]}-${pad2(+m[2])}`, monthOnly: true };
	m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
	if (m) return { date: `${m[3]}-${pad2(+m[1])}-${pad2(+m[2])}`, monthOnly: false };
	return null;
}

/**
 * 兼容 CN¥5,373.- / -¥120 / (1,200) / 1200.50 元 / 1.234,56 这类写法
 */
export function parseAmountValue(raw: string): number | null {
	const s0 = String(raw ?? "").trim();
	if (!s0) return null;
	const negative = /^\(.*\)$/.test(s0) || /^[-−]\s*[¥￥$]?/.test(s0) || /[-−]\s*[¥￥$]\s*\d/.test(s0);

	let s = s0.replace(/[^\d.,\-−]/g, "").replace(/−/g, "-");
	if (!s) return null;
	// 欧式 1.234,56
	if (/,\d{1,2}$/.test(s) && /\.\d{3}/.test(s)) {
		s = s.replace(/\./g, "").replace(",", ".");
	} else {
		s = s.replace(/,/g, "");
	}
	// 去掉非开头的负号（例如 "5,373.-" 末尾的横线只是小数分隔）
	s = s.replace(/(?!^)-/g, "");
	const n = Number.parseFloat(s);
	if (!Number.isFinite(n)) return null;
	return negative && n > 0 ? -n : n;
}

/**
 * Notion 的关系属性导出时会拖着一条页面路径，比如：
 *   Entertainment (Finance%20Record/outcome%20type/Entertainment%20ab6713....md)
 *   Eat&Drink (Finance%20Record/outcome%20type/Eat&Drink%20b756bdb....md)
 * 只取括号前面的那截，顺便还原 %20 之类的转义。
 */
export function cleanLabel(raw: string): string {
	const s0 = String(raw ?? "");
	const cut = s0.search(/[(（]/);
	let s = cut > 0 ? s0.slice(0, cut) : s0;
	s = s.replace(/%[0-9A-Fa-f]{2}/g, (m) => {
		try {
			return decodeURIComponent(m);
		} catch {
			return m;
		}
	});
	s = s.replace(/\s+/g, " ").trim();
	return s || s0.trim();
}

/**
 * Notion 关系属性导出的路径里带着来源表名：
 *   支出表 → Finance Record/outcome type/...
 *   收入表 → Finance Record/income type/...
 * 这是判断「这一整份文件是收入还是支出」最可靠的线索 ——
 * 收入表的金额也是正数，光看正负号区分不出来。
 */
function relationKind(raw: string): Kind | null {
	if (!raw) return null;
	let s = raw;
	if (/%[0-9A-Fa-f]{2}/.test(s)) {
		try {
			s = decodeURIComponent(s);
		} catch {
			/* 有残缺的转义就按原样看 */
		}
	}
	const low = s.toLowerCase();
	if (/income[\s_]?type/.test(low)) return "income";
	if (/outcome[\s_]?type/.test(low)) return "expense";
	return null;
}

/** 整行扫一遍找关系路径 —— 不假设它在哪一列 */
function findRelation(row: string[]): Kind | null {
	for (let i = 0; i < row.length; i++) {
		const k = relationKind(row[i] || "");
		if (k) return k;
	}
	return null;
}

/** 判断某一列的值到底是「收支方向」还是「分类」 */
function looksLikeKind(values: string[]): boolean {
	const sample = values.map((v) => cleanLabel(v)).filter(Boolean).slice(0, 60);
	if (!sample.length) return false;
	const hits = sample.filter(
		(v) => /^(支出|收入|expense|income|out|in|收|支|支出\/收入|transfer)$/i.test(v) || /收入|income|支出|expense/i.test(v)
	).length;
	return hits / sample.length >= 0.6;
}

/** 常见的英文分类 → 默认中文分类，导入时自动对号入座 */
const CATEGORY_CN: Record<string, string> = {
	rent: "住房",
	housing: "住房",
	house: "住房",
	travel: "旅行",
	trip: "旅行",
	food: "餐饮",
	meal: "餐饮",
	dining: "餐饮",
	"eat&drink": "餐饮",
	"food&drink": "餐饮",
	"eatout": "餐饮",
	grocery: "日用",
	groceries: "日用",
	daily: "日用",
	electronics: "数码",
	device: "数码",
	digital: "数码",
	shopping: "购物",
	clothes: "购物",
	clothing: "购物",
	"clothes&cosmetics": "购物",
	cosmetics: "购物",
	beauty: "购物",
	transport: "交通",
	transportation: "交通",
	traffic: "交通",
	taxi: "交通",
	health: "医疗",
	medical: "医疗",
	entertainment: "娱乐",
	game: "娱乐",
	movie: "娱乐",
	party: "娱乐",
	gift: "人情",
	present: "人情",
	subscription: "订阅",
	subscribe: "订阅",
	study: "学习",
	book: "学习",
	education: "学习",
	phone: "通讯",
	salary: "工资",
	bonus: "奖金",
	investment: "理财",
	invest: "理财",
	other: "其他",
	misc: "其他"
};

/** 查表用的归一化：小写、去掉 `&` 两边的空格和所有空白 */
function lookupKey(name: string): string {
	return name.trim().toLowerCase().replace(/\s*&\s*/g, "&").replace(/\s+/g, "");
}

function localizeCategory(name: string): string {
	const clean = cleanLabel(name);
	if (!clean) return "";
	return CATEGORY_CN[lookupKey(clean)] || clean;
}

export interface ImportRow {
	kind: Kind;
	amount: number;
	date: string;
	categoryName: string;
	note: string;
	/** 备注（表格里单独一列时才有） */
	memo?: string;
}

/** 没被导入的一行，留给用户自己判断要不要手补 */
export interface SkippedRow {
	/** 原文件里的行号（含表头，从 1 开始） */
	line: number;
	date: string;
	amount: string;
	note: string;
	reason: string;
	/** 整行原文，单元格之间用 │ 隔开 */
	raw: string;
}

export interface ImportPreview {
	rows: ImportRow[];
	skipped: number;
	/** 跳过行的明细，最多保留 300 条 */
	skippedRows: SkippedRow[];
	unknownCategories: { name: string; kind: Kind }[];
	headers: string[];
	mapping: { date?: string; amount?: string; kind?: string; category?: string; note?: string; memo?: string };
	range: [string, string] | null;
	/** 支出合计 */
	total: number;
	/** 收入合计 */
	incomeTotal: number;
	/** 缺少的必要列，比如 ["金额"] */
	missing: string[];
}

const EMPTY: ImportPreview = {
	rows: [],
	skipped: 0,
	skippedRows: [],
	unknownCategories: [],
	headers: [],
	mapping: {},
	range: null,
	total: 0,
	incomeTotal: 0,
	missing: []
};

/**
 * 有些导出/粘贴会把 `CN¥1,650.-` 不加引号直接吐出来，逗号被当成分隔符，
 * 金额被切成 `CN¥1` + `650.-` 两格。这里只在「格数比表头多」时才动手，
 * 把金额列后面那半截粘回去，避免静默记成 ¥1。
 */
function repairAmountCell(row: string[], amountCol: number, headerLen: number): string[] {
	if (amountCol < 0 || row.length <= headerLen) return row;
	const head = row[amountCol] || "";
	const tail = row[amountCol + 1] || "";
	if (!/^[^\d]*\d{1,3}$/.test(head.trim())) return row;
	if (!/^\d{3}([.,]\d+)?\s*\.?-?$/.test(tail.trim())) return row;
	const merged = row.slice();
	merged[amountCol] = `${head},${tail}`;
	merged.splice(amountCol + 1, 1);
	return merged;
}

export function previewImport(text: string, store: LedgerStore): ImportPreview {
	const rows = parseCSV(text);
	if (rows.length < 2) return EMPTY;

	// 表头不一定在第一行（Notion 有时会带标题行）
	let headerIdx = 0;
	for (let i = 0; i < Math.min(rows.length, 6); i++) {
		if (findColumn(rows[i], ALIASES.date) >= 0 && findColumn(rows[i], ALIASES.amount) >= 0) {
			headerIdx = i;
			break;
		}
	}
	const header = rows[headerIdx];
	const body = rows.slice(headerIdx + 1);

	let dateCol = findColumn(header, ALIASES.date);
	let amountCol = findColumn(header, ALIASES.amount);
	let kindCol = findColumn(header, ALIASES.kind);
	let categoryCol = findColumn(header, ALIASES.category);
	let noteCol = findColumn(header, ALIASES.note);
	let memoCol = findColumn(header, ALIASES.memo);
	// 只有「备注」没有「名称」的老表格：把备注当名称用，别让名称整列空掉
	if (noteCol < 0 && memoCol >= 0) {
		noteCol = memoCol;
		memoCol = -1;
	}
	if (noteCol >= 0 && memoCol === noteCol) memoCol = -1;

	// 同一列被 kind / category 同时命中（典型是 type）：看值决定它到底是哪一种
	if (kindCol >= 0 && categoryCol === kindCol) {
		if (looksLikeKind(body.map((r) => r[kindCol] || ""))) categoryCol = -1;
		else kindCol = -1;
	}
	// 没有分类列，但 kind 列其实装的是分类（Travel / Rent 这种）
	if (categoryCol < 0 && kindCol >= 0 && !looksLikeKind(body.map((r) => r[kindCol] || ""))) {
		categoryCol = kindCol;
		kindCol = -1;
	}

	const mapping: ImportPreview["mapping"] = {
		date: dateCol >= 0 ? header[dateCol] : undefined,
		amount: amountCol >= 0 ? header[amountCol] : undefined,
		kind: kindCol >= 0 ? header[kindCol] : undefined,
		category: categoryCol >= 0 ? header[categoryCol] : undefined,
		note: noteCol >= 0 ? header[noteCol] : undefined,
		memo: memoCol >= 0 ? header[memoCol] : undefined
	};

	const missing: string[] = [];
	if (dateCol < 0) missing.push("日期");
	if (amountCol < 0) missing.push("金额");
	if (missing.length) return { ...EMPTY, headers: header, mapping, missing };

	const data = store.data;
	const catByName = new Map(data.categories.map((c) => [c.name.trim().toLowerCase(), c]));
	const unknown = new Map<string, { name: string; kind: Kind }>();
	const parsedRows: ImportRow[] = [];
	const skippedRows: SkippedRow[] = [];
	let skipped = 0;
	let total = 0;
	let incomeTotal = 0;
	let minDate = "";
	let maxDate = "";

	// 整份文件是收入还是支出：数一下关系路径里 income type / outcome type 各出现几次。
	// 不能只看「分类列」——Notion 导出的列名五花八门，关系列可能被认成「类型」列，
	// 也可能压根没被认出来。逐格扫一遍最稳。
	let incomeVotes = 0;
	let expenseVotes = 0;
	for (const r of body) {
		const rel = findRelation(r);
		if (rel === "income") incomeVotes++;
		else if (rel === "expense") expenseVotes++;
	}
	const fileKind: Kind | null = incomeVotes > expenseVotes ? "income" : expenseVotes > 0 ? "expense" : null;

	const cell = (r: string[], idx: number) => (idx >= 0 ? (r[idx] || "").trim() : "");
	const remember = (r: string[], line: number, reason: string) => {
		skipped++;
		if (skippedRows.length >= 300) return;
		skippedRows.push({
			line,
			date: cell(r, dateCol),
			amount: cell(r, amountCol),
			note: cell(r, noteCol),
			reason,
			raw: r
				.filter((c) => c.trim())
				.join(" │ ")
				.slice(0, 200)
		});
	};

	for (let i = 0; i < body.length; i++) {
		const r = repairAmountCell(body[i], amountCol, header.length);
		const line = headerIdx + i + 2; // 文件里的 1-based 行号（表头占一行）
		const parsedDate = normalizeDate(r[dateCol] || "");
		const amount = parseAmountValue(r[amountCol] || "");
		// 只跳过「日期读不出」或「金额读不出」的行；¥0 是有效记录（赠送、押金、抵扣），照收
		if (!parsedDate || amount === null) {
			const why = !parsedDate && amount === null ? "日期和金额都读不出" : !parsedDate ? "日期读不出" : "金额读不出";
			remember(r, line, why);
			continue;
		}
		let kind: Kind = fileKind ?? "expense";
		if (kindCol >= 0) {
			const v = cleanLabel(r[kindCol] || "").toLowerCase();
			if (/收入|income|入账|进账/.test(v)) kind = "income";
		}
		// 单行上的关系路径最精确，优先于整份文件的判断
		const rk = findRelation(r);
		if (rk) kind = rk;
		if (amount < 0) kind = "expense";

		let rawCat = categoryCol >= 0 ? (r[categoryCol] || "").trim() : "";
		// 分类列是空的，但某格里带着关系路径 —— 那一格其实就是分类
		// （收入表就是这样：`类型` 列被认成了收支类型列，真正的分类没人认）
		if (!cleanLabel(rawCat) && rk) {
			rawCat = r.find((cell) => relationKind(cell || "")) || "";
		}
		const catName = localizeCategory(rawCat);
		const known = catName ? catByName.get(catName.toLowerCase()) : undefined;
		if (catName && (!known || known.kind !== kind)) unknown.set(`${kind}|${catName}`, { name: catName, kind });

		const date = kind === "income" ? monthKeyOf(parsedDate.date) : parsedDate.date;
		parsedRows.push({
			kind,
			amount: Math.abs(amount),
			date,
			categoryName: catName,
			note: noteCol >= 0 ? (r[noteCol] || "").trim() : "",
			memo: memoCol >= 0 ? (r[memoCol] || "").trim() || undefined : undefined
		});
		if (kind === "expense") total += Math.abs(amount);
		else incomeTotal += Math.abs(amount);
		if (!minDate || date < minDate) minDate = date;
		if (!maxDate || date > maxDate) maxDate = date;
	}

	return {
		rows: parsedRows,
		skipped,
		skippedRows,
		unknownCategories: [...unknown.values()],
		headers: header,
		mapping,
		range: minDate ? [minDate, maxDate] : null,
		total: Math.round(total * 100) / 100,
		incomeTotal: Math.round(incomeTotal * 100) / 100,
		missing
	};
}

export function exportRows(store: LedgerStore): (string | number)[][] {
	const fields = store.data.customFields || [];
	const rows: (string | number)[][] = [["日期", "类型", "分类", "金额", "名称", "备注", ...fields.map((f) => f.name)]];
	const sorted = store.data.entries.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.createdAt - b.createdAt));
	for (const e of sorted) {
		// 明细不单独占一行 —— 它本来就是这一笔的一部分，导成一句话塞进备注。
		// 各带日期的项把日期写在名字前面，否则导出之后就看不出是哪天花的
		const itemsText = e.items?.length
			? `明细：${e.items.map((it) => `${it.date ? it.date + " " : ""}${it.note || "—"} ${it.amount}`).join("；")}`
			: "";
		rows.push([
			e.date,
			e.kind === "income" ? "收入" : "支出",
			store.category(e.categoryId)?.name || "未分类",
			e.amount,
			e.note,
			[e.memo, itemsText].filter(Boolean).join(" · "),
			// 自定义属性按定义顺序各占一列：值没填就留空格，
			// 勾选写成是/否 —— 导出到 Excel 之后还能直接筛
			...fields.map((f) => {
				const v = e.custom?.[f.id];
				if (v === undefined || v === "") return "";
				if (typeof v === "boolean") return v ? "是" : "否";
				return v;
			})
		]);
	}
	return rows;
}

export function todayForFilename(): string {
	return todayISO().replace(/-/g, "");
}
