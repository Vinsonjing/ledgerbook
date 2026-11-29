// src/utils.ts
var pad2 = (n) => n < 10 ? "0" + n : String(n);
function monthKeyOf(dateStr) {
  return (dateStr || "").slice(0, 7);
}

// src/csv.ts
function detectDelimiter(text) {
  const firstLine = text.split(/\r?\n/).find((l) => l.trim()) || "";
  let inQuotes = false;
  let tabs = 0;
  let commas = 0;
  for (const ch of firstLine) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes) {
      if (ch === "	") tabs++;
      else if (ch === ",") commas++;
    }
  }
  return tabs > commas ? "	" : ",";
}
function parseCSV(text) {
  const rows = [];
  let row = [];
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
var ALIASES = {
  date: ["\u65E5\u671F", "date", "\u65F6\u95F4", "\u4EA4\u6613\u65F6\u95F4", "\u8BB0\u8D26\u65E5\u671F", "\u6D88\u8D39\u65E5\u671F", "day"],
  amount: ["\u91D1\u989D", "amount", "money", "\u4EF7\u683C", "price", "value", "\u82B1\u8D39", "\u6D88\u8D39", "\u652F\u51FA\u91D1\u989D", "\u6536\u5165\u91D1\u989D", "\u6570\u503C", "cost", "sum"],
  kind: ["\u7C7B\u578B", "kind", "type", "\u6536\u652F", "\u6536\u652F\u7C7B\u578B", "\u65B9\u5411", "\u6536/\u652F"],
  category: ["\u5206\u7C7B", "\u7C7B\u522B", "category", "outcome type", "income type", "\u652F\u51FA\u7C7B\u578B", "\u6536\u5165\u7C7B\u578B", "\u6807\u7B7E", "tag", "\u7C7B\u76EE", "\u9879\u76EE\u5206\u7C7B"],
  note: ["\u540D\u79F0", "note", "name", "\u6807\u9898", "\u63CF\u8FF0", "title", "\u8BF4\u660E", "\u9879\u76EE", "item", "\u8BE6\u60C5"],
  // 备注是单独一列。没有名称列时会退回去当名称用（见 previewImport）
  memo: ["\u5907\u6CE8", "memo", "remark", "reminder", "\u8865\u5145\u8BF4\u660E", "\u9644\u6CE8"]
};
function findColumn(header, keys) {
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
function normalizeDate(raw) {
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
function parseAmountValue(raw) {
  const s0 = String(raw != null ? raw : "").trim();
  if (!s0) return null;
  const negative = /^\(.*\)$/.test(s0) || /^[-−]\s*[¥￥$]?/.test(s0) || /[-−]\s*[¥￥$]\s*\d/.test(s0);
  let s = s0.replace(/[^\d.,\-−]/g, "").replace(/−/g, "-");
  if (!s) return null;
  if (/,\d{1,2}$/.test(s) && /\.\d{3}/.test(s)) {
    s = s.replace(/\./g, "").replace(",", ".");
  } else {
    s = s.replace(/,/g, "");
  }
  s = s.replace(/(?!^)-/g, "");
  const n = Number.parseFloat(s);
  if (!Number.isFinite(n)) return null;
  return negative && n > 0 ? -n : n;
}
function cleanLabel(raw) {
  const s0 = String(raw != null ? raw : "");
  const cut = s0.search(/[(（]/);
  let s = cut > 0 ? s0.slice(0, cut) : s0;
  s = s.replace(/%[0-9A-Fa-f]{2}/g, (m) => {
    try {
      return decodeURIComponent(m);
    } catch (e) {
      return m;
    }
  });
  s = s.replace(/\s+/g, " ").trim();
  return s || s0.trim();
}
function relationKind(raw) {
  if (!raw) return null;
  let s = raw;
  if (/%[0-9A-Fa-f]{2}/.test(s)) {
    try {
      s = decodeURIComponent(s);
    } catch (e) {
    }
  }
  const low = s.toLowerCase();
  if (/income[\s_]?type/.test(low)) return "income";
  if (/outcome[\s_]?type/.test(low)) return "expense";
  return null;
}
function findRelation(row) {
  for (let i = 0; i < row.length; i++) {
    const k = relationKind(row[i] || "");
    if (k) return k;
  }
  return null;
}
function looksLikeKind(values) {
  const sample = values.map((v) => cleanLabel(v)).filter(Boolean).slice(0, 60);
  if (!sample.length) return false;
  const hits = sample.filter(
    (v) => /^(支出|收入|expense|income|out|in|收|支|支出\/收入|transfer)$/i.test(v) || /收入|income|支出|expense/i.test(v)
  ).length;
  return hits / sample.length >= 0.6;
}
var CATEGORY_CN = {
  rent: "\u4F4F\u623F",
  housing: "\u4F4F\u623F",
  house: "\u4F4F\u623F",
  travel: "\u65C5\u884C",
  trip: "\u65C5\u884C",
  food: "\u9910\u996E",
  meal: "\u9910\u996E",
  dining: "\u9910\u996E",
  "eat&drink": "\u9910\u996E",
  "food&drink": "\u9910\u996E",
  "eatout": "\u9910\u996E",
  grocery: "\u65E5\u7528",
  groceries: "\u65E5\u7528",
  daily: "\u65E5\u7528",
  electronics: "\u6570\u7801",
  device: "\u6570\u7801",
  digital: "\u6570\u7801",
  shopping: "\u8D2D\u7269",
  clothes: "\u8D2D\u7269",
  clothing: "\u8D2D\u7269",
  "clothes&cosmetics": "\u8D2D\u7269",
  cosmetics: "\u8D2D\u7269",
  beauty: "\u8D2D\u7269",
  transport: "\u4EA4\u901A",
  transportation: "\u4EA4\u901A",
  traffic: "\u4EA4\u901A",
  taxi: "\u4EA4\u901A",
  health: "\u533B\u7597",
  medical: "\u533B\u7597",
  entertainment: "\u5A31\u4E50",
  game: "\u5A31\u4E50",
  movie: "\u5A31\u4E50",
  party: "\u5A31\u4E50",
  gift: "\u4EBA\u60C5",
  present: "\u4EBA\u60C5",
  subscription: "\u8BA2\u9605",
  subscribe: "\u8BA2\u9605",
  study: "\u5B66\u4E60",
  book: "\u5B66\u4E60",
  education: "\u5B66\u4E60",
  phone: "\u901A\u8BAF",
  salary: "\u5DE5\u8D44",
  bonus: "\u5956\u91D1",
  investment: "\u7406\u8D22",
  invest: "\u7406\u8D22",
  other: "\u5176\u4ED6",
  misc: "\u5176\u4ED6"
};
function lookupKey(name) {
  return name.trim().toLowerCase().replace(/\s*&\s*/g, "&").replace(/\s+/g, "");
}
function localizeCategory(name) {
  const clean = cleanLabel(name);
  if (!clean) return "";
  return CATEGORY_CN[lookupKey(clean)] || clean;
}
var EMPTY = {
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
function repairAmountCell(row, amountCol, headerLen) {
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
function previewImport(text, store2) {
  const rows = parseCSV(text);
  if (rows.length < 2) return EMPTY;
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
  if (noteCol < 0 && memoCol >= 0) {
    noteCol = memoCol;
    memoCol = -1;
  }
  if (noteCol >= 0 && memoCol === noteCol) memoCol = -1;
  if (kindCol >= 0 && categoryCol === kindCol) {
    if (looksLikeKind(body.map((r) => r[kindCol] || ""))) categoryCol = -1;
    else kindCol = -1;
  }
  if (categoryCol < 0 && kindCol >= 0 && !looksLikeKind(body.map((r) => r[kindCol] || ""))) {
    categoryCol = kindCol;
    kindCol = -1;
  }
  const mapping = {
    date: dateCol >= 0 ? header[dateCol] : void 0,
    amount: amountCol >= 0 ? header[amountCol] : void 0,
    kind: kindCol >= 0 ? header[kindCol] : void 0,
    category: categoryCol >= 0 ? header[categoryCol] : void 0,
    note: noteCol >= 0 ? header[noteCol] : void 0,
    memo: memoCol >= 0 ? header[memoCol] : void 0
  };
  const missing = [];
  if (dateCol < 0) missing.push("\u65E5\u671F");
  if (amountCol < 0) missing.push("\u91D1\u989D");
  if (missing.length) return { ...EMPTY, headers: header, mapping, missing };
  const data = store2.data;
  const catByName = new Map(data.categories.map((c) => [c.name.trim().toLowerCase(), c]));
  const unknown = /* @__PURE__ */ new Map();
  const parsedRows = [];
  const skippedRows = [];
  let skipped = 0;
  let total = 0;
  let incomeTotal = 0;
  let minDate = "";
  let maxDate = "";
  let incomeVotes = 0;
  let expenseVotes = 0;
  for (const r of body) {
    const rel = findRelation(r);
    if (rel === "income") incomeVotes++;
    else if (rel === "expense") expenseVotes++;
  }
  const fileKind = incomeVotes > expenseVotes ? "income" : expenseVotes > 0 ? "expense" : null;
  const cell = (r, idx) => idx >= 0 ? (r[idx] || "").trim() : "";
  const remember = (r, line, reason) => {
    skipped++;
    if (skippedRows.length >= 300) return;
    skippedRows.push({
      line,
      date: cell(r, dateCol),
      amount: cell(r, amountCol),
      note: cell(r, noteCol),
      reason,
      raw: r.filter((c) => c.trim()).join(" \u2502 ").slice(0, 200)
    });
  };
  for (let i = 0; i < body.length; i++) {
    const r = repairAmountCell(body[i], amountCol, header.length);
    const line = headerIdx + i + 2;
    const parsedDate = normalizeDate(r[dateCol] || "");
    const amount = parseAmountValue(r[amountCol] || "");
    if (!parsedDate || amount === null) {
      const why = !parsedDate && amount === null ? "\u65E5\u671F\u548C\u91D1\u989D\u90FD\u8BFB\u4E0D\u51FA" : !parsedDate ? "\u65E5\u671F\u8BFB\u4E0D\u51FA" : "\u91D1\u989D\u8BFB\u4E0D\u51FA";
      remember(r, line, why);
      continue;
    }
    let kind = fileKind != null ? fileKind : "expense";
    if (kindCol >= 0) {
      const v = cleanLabel(r[kindCol] || "").toLowerCase();
      if (/收入|income|入账|进账/.test(v)) kind = "income";
    }
    const rk = findRelation(r);
    if (rk) kind = rk;
    if (amount < 0) kind = "expense";
    let rawCat = categoryCol >= 0 ? (r[categoryCol] || "").trim() : "";
    if (!cleanLabel(rawCat) && rk) {
      rawCat = r.find((cell2) => relationKind(cell2 || "")) || "";
    }
    const catName = localizeCategory(rawCat);
    const known = catName ? catByName.get(catName.toLowerCase()) : void 0;
    if (catName && (!known || known.kind !== kind)) unknown.set(`${kind}|${catName}`, { name: catName, kind });
    const date = kind === "income" ? monthKeyOf(parsedDate.date) : parsedDate.date;
    parsedRows.push({
      kind,
      amount: Math.abs(amount),
      date,
      categoryName: catName,
      note: noteCol >= 0 ? (r[noteCol] || "").trim() : "",
      memo: memoCol >= 0 ? (r[memoCol] || "").trim() || void 0 : void 0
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

// test/csv-test.ts
var csv = `name,money,date,info,month,year,type,AckMonth,EndDate,MinusBad,Status,days,\u670D\u5F79\u8BE6\u60C5
\u4E91\u5357\u6E38,"CN\xA55,373.-",2025/05/3,\u2192 2025/2026,2025.6,2025,Travel,,,,523,
\u4E91\u5357\u6E38,"CN\xA54,851.-",2025/5/3,\u2192 2025/2026,2025.6,2025,Travel,,,,186,
\u624B\u673Avivo,"CN\xA52,771.4",2026/2/1,\u2192 2026/2027,2026.2,2026,Electronics,-999,,,\u670D\u5F79\u4E2D,277,
\u79DF\u623F\uFF081\uFF09,"CN\xA52,300.3",2025/6/1,\u2192 2025/2026,2025.6,2025,Rent,,,,522,
\u79DF\u623F,"CN\xA52,300.3",2025/5/1,\u2192 2025/2026,2025.5,2025,Rent,,,,583,
\u79DF\u623F\uFF088\uFF09,"CN\xA52,200.4",2026/4/1,\u2192 2026/2027,2026.4,2026,Rent,,,,218,
`;
var store = {
  data: {
    categories: [
      { id: "c-food", name: "\u9910\u996E", kind: "expense", color: "#E8836B" },
      { id: "c-other", name: "\u5176\u4ED6", kind: "expense", color: "#9AA0A6" },
      { id: "i-salary", name: "\u5DE5\u8D44", kind: "income", color: "#3FA37A" }
    ],
    accounts: [{ id: "a-wechat", name: "\u5FAE\u4FE1" }]
  }
};
var p = previewImport(csv, store);
console.log("mapping:", p.mapping);
console.log("missing:", p.missing);
console.log("rows:", p.rows.length, "skipped:", p.skipped, "total:", p.total, "range:", p.range);
console.log("unknown:", p.unknownCategories.map((u) => u.name + "/" + u.kind));
console.log(JSON.stringify(p.rows, null, 1));
console.log("--- \u91D1\u989D\u89E3\u6790 ---");
["CN\xA55,373.-", "CN\xA52,771.4", "-\xA5120", "1,200 \u5143", "(300)", "1.234,56", "\xA50.5", "abc"].forEach(
  (v) => console.log(JSON.stringify(v), "\u2192", parseAmountValue(v))
);
console.log("--- \u65E5\u671F\u89E3\u6790 ---");
["2025/05/3", "2025.6", "2025\u5E745\u67083\u65E5", "2025-05-03", "05/03/2025"].forEach((v) => console.log(v, "\u2192", JSON.stringify(normalizeDate(v))));
console.log("--- \u5236\u8868\u7B26\u5206\u9694\uFF08Excel \u7C98\u8D34\uFF09---");
var tsv = "\u65E5\u671F	\u91D1\u989D	\u5206\u7C7B	\u5907\u6CE8\n2025/5/3	CN\xA55,373.-	Rent	\u79DF\u623F";
console.log(JSON.stringify(previewImport(tsv, store).rows));
console.log("--- \u540D\u79F0\u548C\u5907\u6CE8\u5206\u6210\u4E24\u5217 ---");
var twoCols = "\u65E5\u671F,\u91D1\u989D,\u5206\u7C7B,\u540D\u79F0,\u5907\u6CE8\n2025/5/3,64,\u9910\u996E,\u5403\u7684\u4E00\u5806,\u65E9\u996D 8 + \u5976\u8336 12 + \u6C34\u679C 15\n2025/5/4,12,\u9910\u996E,\u5730\u94C1,";
console.log(JSON.stringify(previewImport(twoCols, store).rows));
console.log("--- \u771F\u5B9E\u5BFC\u51FA\uFF1Atype \u5E26 Notion \u5173\u7CFB\u8DEF\u5F84\u540E\u7F00 ---");
var csv2 = `name,date,money,type
Switch,2025/5/29,CN\xA51,650.-,Entertainment (Finance%20Record/outcome%20type/Entertainment%20ab67137303014fdac60672279804737.md)
\u745E\u5E78\u5496\u5561,2025/6/14,CN\xA59.90,Eat&Drink (Finance%20Record/outcome%20type/Eat&Drink%20b756bdb2184ed48d289709cff7ce10e.md)
\u9B54\u725B\u5C0F\u4E32-1,2025/6/11,CN\xA555.00,Party (Finance%20Record/outcome%20type/Party%20c60a30851304945beae3733e5a3afd.md)
\u62D6\u978B+\u7259\u5237,2025/6/11,CN\xA518.00,Daily (Finance%20Record/outcome%20type/Daily%20c201c9adc9a8ea4541f4a74ff55dbb83e9d.md)
chatgpt p,2025/6/1,CN\xA515.02,Subscription (Finance%20Record/outcome%20type/Subscription%20b268c1cc0a04b9abd5ad83f033a49a5.md)
\u623F\u79DF,2025/6/7,CN\xA5566.11,Rent (Finance%20Record/outcome%20type/Rent%20c2058398701f37e403193d158df39e87165.md)
Adidas ne,2025/6/19,CN\xA5103.35,Clothes&Cosmetics (Finance%20Record/outcome%20type/Clothes&Cosmetics%20afdf2a3ac9a04ebdac41b01fd2fb898d.md)
\u4EA4\u901A,2025/6/30,CN\xA5205.96,Transport (Finance%20Record/outcome%20type/Transport%20c8c7c7339dbfe40bb93bf330fe6411d8.md)
\u65F7\u91CE\u4E4B\u606F,2025/6/10,CN\xA50.00,Entertainment (Finance%20Record/outcome%20type/Entertainment%20ab67137303014fdac60672279804737.md)
`;
var p2 = previewImport(csv2, store);
console.log("mapping:", p2.mapping);
console.log("rows:", p2.rows.length, "skipped:", p2.skipped, "total:", p2.total, "range:", p2.range);
console.log("\u5206\u7C7B\uFF1A", [...new Set(p2.rows.map((r) => r.categoryName))].join(" / "));
p2.rows.forEach((r) => console.log(`  ${r.date}  ${String(r.amount).padStart(8)}  ${r.categoryName}  ${r.note}`));
console.log("unknown:", p2.unknownCategories.map((u) => u.name + "/" + u.kind).join(", "));
console.log("--- \u6536\u5165\u8868\uFF1A\u7C7B\u578B\u5217\u5E26 income type \u8DEF\u5F84 ---");
var inc = `name,date,money,\u7C7B\u578B
\u5B9E\u4E60\u5DE5\u8D44,2023/6/9,CN\xA56,627.-,\u5B9E\u4E60\uFF08Finance%20Record/income%20type/%E5%AE%9E%E4%B9%A0%209efc6af0e8d74397b449725ef1c79427.md)
\u4F4E\u4FDD,2023/6/9,CN\xA5500.00,\u4F4E\u4FDD\uFF08Finance%20Record/income%20type/%E4%BD%8E%E4%BF%9D%209013e0f66850f0446680730258e2f21d1.md)
\u4F4E\u4FDD,2025/5/15,CN\xA5500.00,\u4F4E\u4FDD\uFF08Finance%20Record/income%20type/%E4%BD%8E%E4%BF%9D%209013e0f66850f0446680730258e2f21d1.md)
\u7F8E\u56E2\u9910\u8865,2025/5/31,CN\xA5540.00,\u9910\u996E\uFF08Finance%20Record/income%20type/%E9%A4%90%E9%A5%AE%202608dceac21547b9807705c3ab583caa.md)
\u5B9E\u4E60\u5DE5\u8D44,2023/7/11,CN\xA57,800.-,\u5B9E\u4E60\uFF08Finance%20Record/income%20type/%E5%AE%9E%E4%B9%A0%209efc6af0e8d74397b449725ef1c79427.md)
`;
var p3 = previewImport(inc, store);
console.log("mapping:", p3.mapping);
console.log("rows:", p3.rows.length, "skipped:", p3.skipped, "total:", p3.total, "range:", p3.range);
p3.rows.forEach((r) => console.log(`  ${r.date}  ${r.kind}  ${String(r.amount).padStart(8)}  ${r.categoryName}  ${r.note}`));
console.log("unknown:", p3.unknownCategories.map((u) => `${u.name}/${u.kind}`).join(", "));
