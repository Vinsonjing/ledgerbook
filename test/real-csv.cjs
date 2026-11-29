// test/real-csv.ts
var import_fs = require("fs");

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
  note: ["\u540D\u79F0", "\u5907\u6CE8", "note", "name", "\u6807\u9898", "\u63CF\u8FF0", "title", "\u8BF4\u660E", "\u9879\u76EE", "item", "\u8BE6\u60C5"]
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
  const s0 = String(raw ?? "").trim();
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
function relationKind(raw) {
  if (!raw) return null;
  let s = raw;
  if (/%[0-9A-Fa-f]{2}/.test(s)) {
    try {
      s = decodeURIComponent(s);
    } catch {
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
  const noteCol = findColumn(header, ALIASES.note);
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
    note: noteCol >= 0 ? header[noteCol] : void 0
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
    let kind = fileKind ?? "expense";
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
      note: noteCol >= 0 ? (r[noteCol] || "").trim() : ""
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

// test/real-csv.ts
var path = process.argv[2];
var csv = (0, import_fs.readFileSync)(path, "utf8");
var store = {
  data: {
    categories: [
      { id: "c-food", name: "\u9910\u996E", kind: "expense", color: "#E8836B" },
      { id: "c-other", name: "\u5176\u4ED6", kind: "expense", color: "#9AA0A6" },
      { id: "c-travel", name: "\u65C5\u884C", kind: "expense", color: "#5B8FF9" },
      { id: "i-salary", name: "\u5DE5\u8D44", kind: "income", color: "#3FA37A" }
    ]
  }
};
var p = previewImport(csv, store);
console.log("headers:", p.headers);
console.log("mapping:", p.mapping);
console.log("missing:", p.missing);
console.log("rows:", p.rows.length, "| skipped:", p.skipped, "| total:", p.total, "| income:", p.incomeTotal);
console.log("range:", p.range);
var kinds = {};
p.rows.forEach((r) => kinds[r.kind] = (kinds[r.kind] || 0) + 1);
console.log("kind \u5206\u5E03:", kinds);
console.log("unknown cats:", p.unknownCategories.map((u) => `${u.name}/${u.kind}`).join(", "));
console.log("skip \u539F\u56E0\u7EDF\u8BA1:");
var reasons = {};
p.skippedRows.forEach((s) => reasons[s.reason] = (reasons[s.reason] || 0) + 1);
console.log(reasons);
console.log("\u524D 5 \u6761\u8DF3\u8FC7:", p.skippedRows.slice(0, 5).map((s) => `${s.line}: ${s.reason} | ${s.raw.slice(0, 90)}`));
console.log("\u524D 5 \u6761\u5BFC\u5165:", p.rows.slice(0, 5).map((r) => `${r.date} ${r.kind} ${r.amount} ${r.categoryName} | ${r.note}`));
