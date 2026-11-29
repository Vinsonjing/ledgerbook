// test/shim.ts
var El = class _El {
  constructor() {
    this.children = [];
    this.style = {};
    this.dataset = {};
    this.classList = { add() {
    }, remove() {
    }, toggle() {
    }, contains: () => false };
    this.textContent = "";
  }
  setAttribute() {
  }
  getAttribute() {
    return null;
  }
  appendChild(c) {
    this.children.push(c);
    return c;
  }
  removeChild() {
  }
  addEventListener() {
  }
  removeEventListener() {
  }
  querySelector() {
    return null;
  }
  querySelectorAll() {
    return [];
  }
  getBoundingClientRect() {
    return { x: 0, y: 0, width: 0, height: 0, top: 0, bottom: 0, left: 0, right: 0 };
  }
  setText() {
  }
  empty() {
  }
  addClass() {
  }
  removeClass() {
  }
  toggleClass() {
  }
  createEl() {
    return new _El();
  }
  createDiv() {
    return new _El();
  }
  focus() {
  }
  click() {
  }
  closest() {
    return null;
  }
};
var g = globalThis;
g.HTMLElement = El;
g.Element = El;
g.document = {
  createElement: () => new El(),
  createElementNS: () => new El(),
  body: new El(),
  addEventListener() {
  },
  removeEventListener() {
  },
  querySelector: () => null,
  querySelectorAll: () => []
};
g.window = { setTimeout: (fn) => {
  try {
    fn();
  } catch {
  }
  return 0;
}, clearTimeout() {
}, addEventListener() {
}, matchMedia: () => ({ matches: false, addEventListener() {
} }) };
g.navigator = { userAgent: "node" };

// test/restore.ts
var import_fs = require("fs");

// src/utils.ts
var pad2 = (n) => n < 10 ? "0" + n : String(n);
function uid(prefix = "e") {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}
function todayISO(d = /* @__PURE__ */ new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function monthKeyOf(dateStr) {
  return (dateStr || "").slice(0, 7);
}
function timestampLabel(d = /* @__PURE__ */ new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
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
  const data2 = store2.data;
  const catByName = new Map(data2.categories.map((c) => [c.name.trim().toLowerCase(), c]));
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

// test/obsidian-stub.ts
var Notice = class {
  constructor(msg) {
    console.log("[Notice]", msg);
  }
};
var TFile = class {
};
var TFolder = class {
};
function normalizePath(p) {
  return p.replace(/\\/g, "/").replace(/^\/+/, "");
}
var proto = HTMLElement.prototype;
if (!proto.addClass) {
  proto.addClass = function(...cls) {
    cls.filter(Boolean).forEach((c) => this.classList.add(c));
    return this;
  };
  proto.removeClass = function(...cls) {
    cls.filter(Boolean).forEach((c) => this.classList.remove(c));
    return this;
  };
  proto.toggleClass = function(cls, value) {
    this.classList.toggle(cls, value);
    return this;
  };
  proto.setText = function(text) {
    this.textContent = text;
    return this;
  };
  proto.empty = function() {
    while (this.firstChild) this.removeChild(this.firstChild);
    return this;
  };
  proto.createEl = function(tag, opts = {}) {
    const node = document.createElement(tag);
    if (opts.cls) node.className = opts.cls;
    if (opts.text) node.textContent = opts.text;
    this.appendChild(node);
    return node;
  };
  proto.createDiv = function(opts = {}) {
    return this.createEl("div", opts);
  };
}

// src/defaults.ts
var EXPENSE_CATEGORIES = [
  { id: "c-food", name: "\u9910\u996E", color: "#E8836B", icon: "\u{1F35C}" },
  { id: "c-transport", name: "\u4EA4\u901A", color: "#5B9BD5", icon: "\u{1F68C}" },
  { id: "c-shopping", name: "\u8D2D\u7269", color: "#C77DBB", icon: "\u{1F6CD}\uFE0F" },
  { id: "c-daily", name: "\u65E5\u7528", color: "#E0B44A", icon: "\u{1F9FB}" },
  { id: "c-house", name: "\u4F4F\u623F", color: "#8E7CC3", icon: "\u{1F3E0}" },
  { id: "c-fun", name: "\u5A31\u4E50", color: "#4FB3A8", icon: "\u{1F3AE}" },
  { id: "c-health", name: "\u533B\u7597", color: "#E06C75", icon: "\u{1F48A}" },
  { id: "c-study", name: "\u5B66\u4E60", color: "#6FA8DC", icon: "\u{1F4DA}" },
  { id: "c-gift", name: "\u4EBA\u60C5", color: "#D98BA0", icon: "\u{1F381}" },
  { id: "c-travel", name: "\u65C5\u884C", color: "#52A675", icon: "\u2708\uFE0F" },
  { id: "c-phone", name: "\u901A\u8BAF", color: "#7F8C9B", icon: "\u{1F4F1}" },
  { id: "c-other", name: "\u5176\u4ED6", color: "#9AA0A6", icon: "\u2728" }
];
var INCOME_CATEGORIES = [
  { id: "i-salary", name: "\u5DE5\u8D44", color: "#3FA37A", icon: "\u{1F4B0}" },
  { id: "i-bonus", name: "\u5956\u91D1", color: "#56B98C", icon: "\u{1F3AF}" },
  { id: "i-invest", name: "\u7406\u8D22", color: "#4E9A9A", icon: "\u{1F4C8}" },
  { id: "i-parttime", name: "\u517C\u804C", color: "#7AA6C2", icon: "\u{1F9E9}" },
  { id: "i-gift", name: "\u7EA2\u5305", color: "#D98BA0", icon: "\u{1F9E7}" },
  { id: "i-other", name: "\u5176\u4ED6\u6536\u5165", color: "#9AA0A6", icon: "\u2728" }
];
var DEFAULT_SETTINGS = {
  currency: "\xA5",
  weekStart: 1,
  defaultBudget: 0,
  decimal: 2,
  showIncomeInCalendar: true,
  dailyBudgetHint: true
};
var DATA_VERSION = 4;
function createDefaultData() {
  return {
    version: DATA_VERSION,
    entries: [],
    categories: [
      ...EXPENSE_CATEGORIES.map((c) => ({ ...c, kind: "expense" })),
      ...INCOME_CATEGORIES.map((c) => ({ ...c, kind: "income" }))
    ],
    budgets: {},
    services: [],
    settings: { ...DEFAULT_SETTINGS }
  };
}

// src/store.ts
var FENCE = "```";
var BACKUP_PREFIX = "\u8D26\u672C\u5907\u4EFD-";
var LedgerStore = class {
  constructor(app, plugin) {
    this.app = app;
    this.plugin = plugin;
    this.listeners = /* @__PURE__ */ new Set();
    this.saveTimer = null;
    this.writing = false;
    /** load() 成功读到磁盘内容后置 true。没置 true 之前一律不许写盘 —— 防止拿空数据盖掉真账本 */
    this.hydrated = false;
    this.data = createDefaultData();
  }
  get path() {
    return normalizePath(this.plugin.settings.dataPath);
  }
  /* ---------------- 载入 / 保存 ---------------- */
  async load() {
    const raw = await this.readRaw();
    this.hydrated = true;
    if (raw == null) {
      this.data = createDefaultData();
      this.notify();
      return;
    }
    const parsed = this.parseContent(raw);
    if (parsed) {
      const migrated = this.migrate(parsed);
      this.data = migrated;
      if ((parsed.version || 0) !== DATA_VERSION) {
        await this.backup("\u5347\u7EA7\u524D");
        await this.writeNow();
      }
    } else if (raw.trim().length > 0) {
      await this.backup("\u65E0\u6CD5\u89E3\u6790");
      new Notice("\u8D26\u672C\u6587\u4EF6\u8BFB\u4E0D\u51FA\u6765\uFF0C\u5DF2\u53E6\u5B58\u4E3A\u300C\u8D26\u672C\u5907\u4EFD-\u65E0\u6CD5\u89E3\u6790\u300D\uFF0C\u539F\u6587\u4EF6\u4FDD\u6301\u4E0D\u52A8\u3002", 12e3);
      this.data = createDefaultData();
    } else {
      this.data = createDefaultData();
    }
    this.notify();
  }
  parseContent(raw) {
    const fence = raw.match(/```(?:json)?\s*\r?\n([\s\S]*?)\r?\n```/);
    const candidates = [fence ? fence[1] : "", raw.trim().startsWith("{") ? raw.trim() : ""];
    for (const c of candidates) {
      if (!c) continue;
      try {
        const parsed = JSON.parse(c);
        if (parsed && typeof parsed === "object" && Array.isArray(parsed.entries)) return parsed;
      } catch {
      }
    }
    return null;
  }
  migrate(raw) {
    const data2 = {
      version: DATA_VERSION,
      entries: Array.isArray(raw.entries) ? raw.entries : [],
      categories: Array.isArray(raw.categories) && raw.categories.length ? raw.categories : createDefaultData().categories,
      budgets: raw.budgets && typeof raw.budgets === "object" ? raw.budgets : {},
      services: Array.isArray(raw.services) ? raw.services.filter((s) => s && s.entryId).map((s) => ({ entryId: s.entryId, retiredAt: s.retiredAt, createdAt: s.createdAt || Date.now() })) : [],
      settings: Object.assign({}, DEFAULT_SETTINGS, raw.settings || {})
    };
    for (const c of data2.categories) {
      if (!c.id) c.id = uid("c");
      if (c.kind !== "income") c.kind = "expense";
      if (!c.color) c.color = "#9AA0A6";
    }
    const catById = new Map(data2.categories.map((c) => [c.id, c]));
    ["expense", "income"].forEach((kind) => {
      if (!data2.categories.some((c) => c.kind === kind)) {
        data2.categories.push({
          id: uid("c"),
          name: kind === "expense" ? "\u5176\u4ED6" : "\u5176\u4ED6\u6536\u5165",
          kind,
          color: "#9AA0A6",
          icon: "\u2728"
        });
      }
    });
    const fallback = {
      expense: data2.categories.find((c) => c.kind === "expense").id,
      income: data2.categories.find((c) => c.kind === "income").id
    };
    data2.entries = data2.entries.filter((e) => e && typeof e.amount === "number" && !!e.date).map((e) => {
      const kind = e.kind === "income" ? "income" : "expense";
      const precision = e.precision === "month" || e.date.length === 7 ? "month" : "day";
      let categoryId = e.categoryId;
      const cat = catById.get(categoryId);
      if (!cat || cat.kind !== kind) categoryId = fallback[kind];
      return {
        id: e.id || uid("e"),
        kind,
        amount: Math.round(Number(e.amount) * 100) / 100,
        date: precision === "month" ? e.date.slice(0, 7) : e.date.slice(0, 10),
        month: monthKeyOf(e.date),
        precision,
        categoryId,
        note: e.note || "",
        createdAt: e.createdAt || Date.now(),
        updatedAt: e.updatedAt || e.createdAt || Date.now()
      };
    });
    const alive = new Set(data2.entries.map((e) => e.id));
    data2.services = data2.services.filter((s) => alive.has(s.entryId));
    return data2;
  }
  serialize() {
    const payload = compactJson(this.data);
    return [
      "---",
      "ledger: true",
      `updated: "${timestampLabel()}"`,
      `entries: ${this.data.entries.length}`,
      "---",
      "",
      "# \u8D22\u52A1\u8D26\u672C\u6570\u636E",
      "",
      "> \u8FD9\u4E2A\u6587\u4EF6\u7531 Obsidian\u300C\u8D22\u52A1\u8D26\u672C\u300D\u63D2\u4EF6\u81EA\u52A8\u8BFB\u5199\u3002",
      "> \u5E73\u65F6\u4E0D\u7528\u6253\u5F00\u5B83\uFF1A\u8BB0\u5F55\u591A\u4E86\u4EE5\u540E\u4E0B\u9762\u8FD9\u4E2A\u4EE3\u7801\u5757\u4F1A\u5F88\u957F\uFF0C\u7F16\u8F91\u5668\u4F1A\u5361\u3002",
      "> \u60F3\u7FFB\u8BB0\u5F55\u8BF7\u7528\u63D2\u4EF6\u9876\u90E8\u7684\u300C\u660E\u7EC6\u300D\u9875\u7B7E\uFF0C\u90A3\u91CC\u80FD\u7B5B\u9009\u3001\u80FD\u6279\u91CF\u6539\u3002",
      "> \u771F\u8981\u624B\u52A8\u6539\uFF0C\u5148\u5728\u8BBE\u7F6E\u91CC\u70B9\u4E00\u6B21\u300C\u7ACB\u5373\u5907\u4EFD\u300D\u3002",
      "",
      FENCE + "json",
      payload,
      FENCE,
      ""
    ].join("\n");
  }
  save() {
    if (this.saveTimer) window.clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => {
      this.saveTimer = null;
      void this.writeNow();
    }, 350);
  }
  async flush() {
    if (this.saveTimer) {
      window.clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    await this.writeNow();
  }
  async writeNow() {
    if (!this.hydrated) {
      console.warn("[finance-ledger] \u8D26\u672C\u8FD8\u6CA1\u8F7D\u5165\u5B8C\u6210\uFF0C\u8DF3\u8FC7\u8FD9\u6B21\u5199\u5165\u4EE5\u514D\u8986\u76D6\u6570\u636E");
      return;
    }
    if (!this.data.entries.length) {
      const existing = await this.readRaw();
      if (existing && /"entries"\s*:\s*\[\s*\{/.test(existing)) {
        console.error("[finance-ledger] \u62E6\u4E0B\u4E00\u6B21\u7A7A\u6570\u636E\u8986\u76D6");
        new Notice("\u8FD9\u6B21\u8981\u4FDD\u5B58\u7684\u5185\u5BB9\u662F\u7A7A\u7684\uFF0C\u4F46\u78C1\u76D8\u4E0A\u7684\u8D26\u672C\u6709\u8BB0\u5F55\uFF0C\u5DF2\u62E6\u4E0B\uFF0C\u539F\u6587\u4EF6\u6CA1\u6709\u6539\u52A8\u3002", 12e3);
        return;
      }
    }
    const content = this.serialize();
    this.writing = true;
    try {
      const adapter = this.app.vault.adapter;
      const file = this.app.vault.getAbstractFileByPath(this.path);
      if (file instanceof TFile) {
        await this.app.vault.modify(file, content);
      } else if (await adapter.exists(this.path)) {
        await adapter.write(this.path, content);
      } else {
        await this.ensureFolder();
        await this.app.vault.create(this.path, content);
      }
    } catch (err) {
      console.error("[finance-ledger] \u5199\u5165\u5931\u8D25", err);
      new Notice("\u8D26\u672C\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u6570\u636E\u6587\u4EF6\u8DEF\u5F84");
    } finally {
      window.setTimeout(() => this.writing = false, 600);
    }
  }
  async ensureFolder() {
    const parts = this.path.split("/");
    parts.pop();
    if (!parts.length) return;
    let cur = "";
    for (const p of parts) {
      cur = cur ? `${cur}/${p}` : p;
      const existing = this.app.vault.getAbstractFileByPath(cur);
      if (!existing) {
        try {
          await this.app.vault.createFolder(cur);
        } catch {
        }
      }
    }
  }
  /** 外部修改（比如同步）后重新载入 */
  async reloadFromDisk() {
    const raw = await this.readRaw();
    if (raw == null) return;
    const parsed = this.parseContent(raw);
    if (parsed) {
      this.data = this.migrate(parsed);
      this.notify();
    }
  }
  /** 直接问磁盘，不依赖 vault 索引（启动初期索引可能还没建好）。三条路都走一遍，再重试一次 */
  async readRaw() {
    const attempt = async () => {
      try {
        const adapter = this.app.vault.adapter;
        if (adapter && await adapter.exists(this.path)) return await adapter.read(this.path);
      } catch (err) {
        console.error("[finance-ledger] adapter \u8BFB\u76D8\u5931\u8D25", err);
      }
      try {
        const file = this.app.vault.getAbstractFileByPath(this.path);
        if (file instanceof TFile) return await this.app.vault.read(file);
        const any = this.app.vault.getFiles?.().find((f) => f.path === this.path);
        if (any) return await this.app.vault.read(any);
      } catch (err) {
        console.error("[finance-ledger] vault \u8BFB\u53D6\u5931\u8D25", err);
      }
      return null;
    };
    let raw = await attempt();
    if (raw == null) {
      await new Promise((r) => window.setTimeout(r, 150));
      raw = await attempt();
    }
    return raw;
  }
  shouldReload(path) {
    return !this.writing && this.saveTimer === null && normalizePath(path) === this.path;
  }
  /* ---------------- 备份 ---------------- */
  async backup(tag = "\u624B\u52A8") {
    const raw = await this.readRaw();
    if (!raw || !raw.trim()) return null;
    const folder = this.path.split("/").slice(0, -1).join("/");
    const d = /* @__PURE__ */ new Date();
    const p2 = (n) => String(n).padStart(2, "0");
    const stamp = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}-${p2(d.getHours())}-${p2(d.getMinutes())}-${p2(d.getSeconds())}`;
    const base2 = `${BACKUP_PREFIX}${tag}-${stamp}`;
    const folderPath = normalizePath(folder);
    try {
      let full = normalizePath(`${folder ? folderPath + "/" : ""}${base2}.md`);
      for (let i = 2; await this.app.vault.adapter.exists(full) && i < 100; i++) {
        full = normalizePath(`${folder ? folderPath + "/" : ""}${base2}-${i}.md`);
      }
      await this.app.vault.create(full, raw);
      await this.pruneBackups(folder);
      return full;
    } catch (err) {
      console.error("[finance-ledger] \u5907\u4EFD\u5931\u8D25", err);
      new Notice("\u8D26\u672C\u5907\u4EFD\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u76EE\u5F55\u6743\u9650");
      return null;
    }
  }
  async pruneBackups(folder) {
    const dir = this.app.vault.getAbstractFileByPath(normalizePath(folder || "/"));
    if (!(dir instanceof TFolder)) return;
    const backups = dir.children.filter((c) => c instanceof TFile && c.name.startsWith(BACKUP_PREFIX)).sort((a, b) => b.stat.mtime - a.stat.mtime);
    for (const old of backups.slice(12)) {
      try {
        await this.app.vault.delete(old);
      } catch {
      }
    }
  }
  /* ---------------- 订阅 ---------------- */
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  notify() {
    this.listeners.forEach((fn) => {
      try {
        fn();
      } catch (err) {
        console.error("[finance-ledger] \u6E32\u67D3\u5931\u8D25", err);
      }
    });
  }
  touch() {
    this.notify();
    this.save();
  }
  /* ---------------- 记录 ---------------- */
  upsertEntry(input) {
    const now = Date.now();
    const precision = input.kind === "income" ? input.date.length === 7 ? "month" : "day" : "day";
    const date = precision === "month" ? input.date.slice(0, 7) : input.date.slice(0, 10);
    const existing = input.id ? this.data.entries.find((e) => e.id === input.id) : void 0;
    if (existing) {
      Object.assign(existing, {
        kind: input.kind,
        amount: Math.round(input.amount * 100) / 100,
        date,
        month: monthKeyOf(date),
        precision,
        categoryId: input.categoryId,
        note: input.note || "",
        updatedAt: now
      });
      this.touch();
      return existing;
    }
    const entry = {
      id: uid("e"),
      kind: input.kind,
      amount: Math.round(input.amount * 100) / 100,
      date,
      month: monthKeyOf(date),
      precision,
      categoryId: input.categoryId,
      note: input.note || "",
      createdAt: now,
      updatedAt: now
    };
    this.data.entries.push(entry);
    this.touch();
    return entry;
  }
  deleteEntry(id) {
    const idx = this.data.entries.findIndex((e) => e.id === id);
    if (idx >= 0) {
      this.data.entries.splice(idx, 1);
      this.data.services = this.data.services.filter((s) => s.entryId !== id);
      this.touch();
    }
  }
  /** 批量改分类 / 改日期。收入保持「只到月」的精度，不会被塞进一个具体的天。 */
  updateMany(ids, patch) {
    const set = new Set(ids);
    const now = Date.now();
    let n = 0;
    for (const e of this.data.entries) {
      if (!set.has(e.id)) continue;
      if (patch.categoryId) e.categoryId = patch.categoryId;
      if (patch.date) {
        const raw = patch.date.length === 7 ? `${patch.date}-01` : patch.date.slice(0, 10);
        const date = e.kind === "income" ? raw.slice(0, 7) : raw;
        e.date = date;
        e.precision = e.kind === "income" ? "month" : "day";
        e.month = monthKeyOf(date);
      }
      e.updatedAt = now;
      n++;
    }
    if (n) this.touch();
    return n;
  }
  /** 批量平移日期。收入按结果所在的月份归类，所以跨月是正常结果。 */
  shiftMany(ids, days) {
    if (!days) return 0;
    const set = new Set(ids);
    const now = Date.now();
    let n = 0;
    for (const e of this.data.entries) {
      if (!set.has(e.id)) continue;
      const base2 = e.date.length === 7 ? `${e.date}-01` : e.date;
      const d = /* @__PURE__ */ new Date(`${base2}T00:00:00`);
      if (Number.isNaN(d.getTime())) continue;
      d.setDate(d.getDate() + days);
      const next = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      e.date = e.kind === "income" ? next.slice(0, 7) : next;
      e.precision = e.kind === "income" ? "month" : "day";
      e.month = monthKeyOf(e.date);
      e.updatedAt = now;
      n++;
    }
    if (n) this.touch();
    return n;
  }
  /** 只改月份，保留各自原本的「日」（31 号落到小月会自动收成月末） */
  setMonthMany(ids, month) {
    const set = new Set(ids);
    const [y, m] = month.split("-").map(Number);
    if (!y || !m) return 0;
    const lastDay = new Date(y, m, 0).getDate();
    const now = Date.now();
    let n = 0;
    for (const e of this.data.entries) {
      if (!set.has(e.id)) continue;
      if (e.kind === "income") {
        e.date = month;
        e.precision = "month";
      } else {
        const day = e.date.length === 10 ? Number(e.date.slice(8, 10)) : 1;
        e.date = `${month}-${String(Math.min(day || 1, lastDay)).padStart(2, "0")}`;
        e.precision = "day";
      }
      e.month = month;
      e.updatedAt = now;
      n++;
    }
    if (n) this.touch();
    return n;
  }
  deleteMany(ids) {
    const set = new Set(ids);
    const before = this.data.entries.length;
    this.data.entries = this.data.entries.filter((e) => !set.has(e.id));
    const gone = before - this.data.entries.length;
    if (gone) {
      this.data.services = this.data.services.filter((s) => !set.has(s.entryId));
      this.touch();
    }
    return gone;
  }
  /* ---------------- 老伙计（服役中的耐用品） ---------------- */
  isService(entryId) {
    return this.data.services.some((s) => s.entryId === entryId);
  }
  addServices(entryIds) {
    const have = new Set(this.data.services.map((s) => s.entryId));
    let n = 0;
    for (const id of entryIds) {
      const entry = this.getEntry(id);
      if (!entry || entry.kind !== "expense" || have.has(id)) continue;
      this.data.services.push({ entryId: id, createdAt: Date.now() });
      have.add(id);
      n++;
    }
    if (n) this.touch();
    return n;
  }
  removeService(entryId) {
    const before = this.data.services.length;
    this.data.services = this.data.services.filter((s) => s.entryId !== entryId);
    if (this.data.services.length !== before) this.touch();
  }
  retireService(entryId, date) {
    const item = this.data.services.find((s) => s.entryId === entryId);
    if (!item) return;
    item.retiredAt = date || todayISO();
    this.touch();
  }
  restoreService(entryId) {
    const item = this.data.services.find((s) => s.entryId === entryId);
    if (!item) return;
    delete item.retiredAt;
    this.touch();
  }
  getEntry(id) {
    return this.data.entries.find((e) => e.id === id);
  }
  /* ---------------- 分类 / 账户 ---------------- */
  category(id) {
    return this.data.categories.find((c) => c.id === id);
  }
  categoriesOf(kind, includeArchived = false) {
    return this.data.categories.filter((c) => c.kind === kind && (includeArchived || !c.archived));
  }
  addCategory(name, kind, color = "#9AA0A6", icon = "\u2728") {
    const cat = { id: uid("c"), name: name.trim() || "\u65B0\u5206\u7C7B", kind, color, icon };
    this.data.categories.push(cat);
    this.touch();
    return cat;
  }
  updateCategory(id, patch) {
    const cat = this.category(id);
    if (!cat) return;
    Object.assign(cat, patch);
    this.touch();
  }
  /** 有记录的分类不允许直接删除，避免历史数据变成孤儿 */
  countEntriesOfCategory(id) {
    return this.data.entries.filter((e) => e.categoryId === id).length;
  }
  deleteCategory(id) {
    if (this.countEntriesOfCategory(id) > 0) return false;
    const idx = this.data.categories.findIndex((c) => c.id === id);
    if (idx < 0) return false;
    this.data.categories.splice(idx, 1);
    this.touch();
    return true;
  }
  /** 把 A 分类下的记录整批挪到 B 分类，返回挪了多少条 */
  migrateCategory(fromId, toId) {
    if (!fromId || fromId === toId) return 0;
    if (!this.data.categories.some((c) => c.id === toId)) return 0;
    const now = Date.now();
    let n = 0;
    for (const e of this.data.entries) {
      if (e.categoryId !== fromId) continue;
      e.categoryId = toId;
      e.updatedAt = now;
      n++;
    }
    if (n) this.touch();
    return n;
  }
  /* ---------------- 预算 ---------------- */
  budgetOf(monthKey) {
    const custom = this.data.budgets[monthKey];
    if (typeof custom === "number") return custom;
    return this.data.settings.defaultBudget || 0;
  }
  setBudget(monthKey, amount) {
    if (!amount || amount <= 0) delete this.data.budgets[monthKey];
    else this.data.budgets[monthKey] = Math.round(amount * 100) / 100;
    this.touch();
  }
  /* ---------------- 批量 ---------------- */
  addMany(entries) {
    const now = Date.now();
    let n = 0;
    for (const input of entries) {
      if (input.amount == null || !input.date) continue;
      const precision = input.kind === "income" ? input.date.length === 7 ? "month" : "day" : "day";
      const date = precision === "month" ? input.date.slice(0, 7) : input.date.slice(0, 10);
      this.data.entries.push({
        id: uid("e"),
        kind: input.kind,
        amount: Math.round(input.amount * 100) / 100,
        date,
        month: monthKeyOf(date),
        precision,
        categoryId: input.categoryId,
        note: input.note || "",
        createdAt: now + n,
        updatedAt: now + n
      });
      n++;
    }
    if (n) {
      this.notify();
      void this.flush();
    }
    return n;
  }
  replaceAll(data2) {
    this.data = this.migrate(data2);
    this.touch();
  }
};
function compactJson(d) {
  const list = (arr) => arr.length ? `[
${arr.map((x) => "    " + JSON.stringify(x)).join(",\n")}
  ]` : "[]";
  return [
    "{",
    `  "version": ${d.version},`,
    `  "entries": ${list(d.entries)},`,
    `  "categories": ${list(d.categories)},`,
    `  "budgets": ${JSON.stringify(d.budgets)},`,
    `  "services": ${list(d.services)},`,
    `  "settings": ${JSON.stringify(d.settings)}`,
    "}"
  ].join("\n");
}

// test/restore.ts
var ledgerPath = process.argv[2];
var expenseCsv = process.argv[3];
var incomeCsv = process.argv[4];
var fakePlugin = { settings: { dataPath: "Life/\u8BB0\u8D26/\u8D26\u672C.md" } };
var store = new LedgerStore({}, fakePlugin);
var base = store.parseContent((0, import_fs.readFileSync)(ledgerPath, "utf8"));
if (!base) throw new Error("\u5F53\u524D\u8D26\u672C\u8BFB\u4E0D\u51FA\u6765");
var data = store.migrate(base);
console.log("\u5E95\u7A3F\uFF1A", data.entries.length, "\u6761\u8BB0\u5F55\uFF0C", data.categories.length, "\u4E2A\u5206\u7C7B");
var seq = Date.now();
function importCsv(path, label) {
  const preview = previewImport((0, import_fs.readFileSync)(path, "utf8"), { data });
  const created = /* @__PURE__ */ new Map();
  for (const u of preview.unknownCategories) {
    let cat = data.categories.find((c) => c.kind === u.kind && c.name === u.name);
    if (!cat) {
      cat = { id: `c-${seq++}`, name: u.name, kind: u.kind, color: u.color || "#9AA0A6", icon: "\u2022" };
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
    const catId = created.get(`${r.kind}|${r.categoryName}`) || data.categories.find((c) => c.kind === r.kind && c.name === r.categoryName)?.id || data.categories.find((c) => c.kind === r.kind)?.id;
    if (!catId) continue;
    const date = r.kind === "income" ? r.date.slice(0, 7) : r.date.slice(0, 10);
    const entry = {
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
  console.log(`${label}: \u89E3\u6790 ${preview.rows.length}\uFF0C\u65B0\u589E ${added}\uFF0C\u91CD\u590D ${dup}\uFF0C\u8DF3\u8FC7 ${preview.skipped}\uFF0C\u65B0\u5EFA\u5206\u7C7B ${created.size}`);
}
importCsv(expenseCsv, "\u652F\u51FA\u8868");
importCsv(incomeCsv, "\u6536\u5165\u8868");
store.data = data;
var out = store.serialize();
var back = store.parseContent(out);
if (!back) throw new Error("\u5E8F\u5217\u5316\u540E\u65E0\u6CD5\u56DE\u8BFB");
var kinds = {};
back.entries.forEach((e) => kinds[e.kind] = (kinds[e.kind] || 0) + 1);
console.log("\n\u6700\u7EC8\uFF1A", back.entries.length, "\u6761", kinds, "\u5206\u7C7B", back.categories.length, "\u4E2A");
var months = back.entries.map((e) => e.month).sort();
console.log("\u65F6\u95F4\u8303\u56F4\uFF1A", months[0], "\u2192", months[months.length - 1]);
(0, import_fs.copyFileSync)(ledgerPath, ledgerPath.replace(/\.md$/, "-\u6062\u590D\u524D-\u7A7A\u8D26\u672C.md"));
(0, import_fs.writeFileSync)(ledgerPath, out, "utf8");
console.log("\u5DF2\u5199\u5165", ledgerPath, out.length, "\u5B57\u8282 /", out.split("\n").length, "\u884C");
