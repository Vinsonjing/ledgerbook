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
  } catch (e) {
  }
  return 0;
}, clearTimeout() {
}, addEventListener() {
}, matchMedia: () => ({ matches: false, addEventListener() {
} }) };
g.navigator = { userAgent: "node" };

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

// src/workout-bridge.ts
var external = null;
function allWorkouts(data) {
  return external != null ? external : data.workouts;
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
  { id: "i-parttime", name: "\u517C\u804C", color: "#7AA6C2", icon: "\u{1F9E9}", extra: true },
  { id: "i-gift", name: "\u7EA2\u5305", color: "#D98BA0", icon: "\u{1F9E7}" },
  { id: "i-other", name: "\u5176\u4ED6\u6536\u5165", color: "#9AA0A6", icon: "\u2728" }
];
var DEFAULT_HABITS = [
  { id: "h-water", name: "\u559D\u591F\u6C34", icon: "\u{1F4A7}" },
  { id: "h-sleep", name: "\u65E9\u70B9\u7761", icon: "\u{1F319}" },
  { id: "h-read", name: "\u770B\u4E66", icon: "\u{1F4D6}" }
];
var DEFAULT_ACTIVITIES = [
  { id: "w-strength", name: "\u529B\u91CF\u8BAD\u7EC3", kind: "strength", icon: "\u{1F3CB}\uFE0F" },
  { id: "w-dumbbell", name: "\u54D1\u94C3\u8BFE", kind: "strength", icon: "\u{1F3CB}\uFE0F" },
  { id: "w-machine", name: "\u5668\u68B0", kind: "strength", icon: "\u2699\uFE0F" },
  { id: "w-core", name: "\u6838\u5FC3", kind: "strength", icon: "\u{1F9D7}" },
  { id: "w-treadmill", name: "\u722C\u5761", kind: "cardio", icon: "\u{1F3C3}" },
  { id: "w-swim", name: "\u6E38\u6CF3", kind: "cardio", icon: "\u{1F3CA}" },
  { id: "w-run", name: "\u8DD1\u6B65", kind: "cardio", icon: "\u{1F45F}" },
  { id: "w-bike", name: "\u5355\u8F66", kind: "cardio", icon: "\u{1F6B4}" },
  { id: "w-tennis", name: "\u7F51\u7403", kind: "ball", icon: "\u{1F3BE}" },
  { id: "w-badminton", name: "\u7FBD\u6BDB\u7403", kind: "ball", icon: "\u{1F3F8}" },
  { id: "w-basketball", name: "\u7BEE\u7403", kind: "ball", icon: "\u{1F3C0}" },
  { id: "w-walk", name: "\u6563\u6B65", kind: "other", icon: "\u{1F6B6}" },
  { id: "w-yoga", name: "\u745C\u4F3D", kind: "other", icon: "\u{1F9D8}" }
];
var DEFAULT_SETTINGS = {
  currency: "\xA5",
  weekStart: 1,
  defaultBudget: 0,
  decimal: 2,
  showIncomeInCalendar: true,
  dailyBudgetHint: true,
  goals: {}
};
var DATA_VERSION = 5;
function createDefaultData() {
  return {
    version: DATA_VERSION,
    entries: [],
    categories: [
      ...EXPENSE_CATEGORIES.map((c) => ({ ...c, kind: "expense" })),
      ...INCOME_CATEGORIES.map((c) => ({ ...c, kind: "income" }))
    ],
    budgets: {},
    budgetNotes: {},
    budgetSkip: {},
    services: [],
    activities: DEFAULT_ACTIVITIES.map((a) => ({ ...a })),
    workouts: [],
    attributableEntryIds: [],
    cards: [],
    habits: DEFAULT_HABITS.map((h) => ({ ...h })),
    habitLogs: [],
    daily: [],
    settings: { ...DEFAULT_SETTINGS }
  };
}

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
function keyOf(year, month) {
  return `${year}-${pad2(month + 1)}`;
}
function parseKey(key) {
  const [y2, m] = key.split("-");
  return { year: Number(y2), month: Math.max(0, Number(m) - 1) };
}
function timestampLabel(d = /* @__PURE__ */ new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function addDays(dateStr, delta) {
  const d = /* @__PURE__ */ new Date(dateStr + "T00:00:00");
  if (!Number.isFinite(d.getTime())) return dateStr;
  d.setDate(d.getDate() + delta);
  return todayISO(d);
}
function spreadDate(from, i, freq) {
  const d = /* @__PURE__ */ new Date(from + "T00:00:00");
  if (!Number.isFinite(d.getTime())) return from;
  if (freq === "month") {
    const day = d.getDate();
    const first = new Date(d.getFullYear(), d.getMonth() + i, 1);
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    first.setDate(Math.min(day, last));
    return todayISO(first);
  }
  const step = freq === "day" ? 1 : freq === "week" ? 7 : 14;
  d.setDate(d.getDate() + i * step);
  return todayISO(d);
}
function parseItemDate(raw, base) {
  const s = (raw || "").trim();
  if (!s) return void 0;
  const baseMonth = (base || todayISO()).slice(0, 7);
  const baseYear = baseMonth.slice(0, 4);
  const fit = (y2, m2, d) => {
    const year = Number(y2);
    const month = Number(m2);
    const day = Number(d);
    if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null;
    const iso = `${String(year).padStart(4, "0")}-${pad2(month)}-${pad2(day)}`;
    const probe = /* @__PURE__ */ new Date(iso + "T00:00:00");
    if (!Number.isFinite(probe.getTime()) || todayISO(probe) !== iso) return null;
    return iso;
  };
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (m) return fit(m[1], m[2], m[3]);
  m = /^(\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (m) {
    const hit = fit(baseYear, m[1], m[2]);
    if (hit && hit.slice(0, 7) > baseMonth) return fit(String(Number(baseYear) - 1), m[1], m[2]);
    return hit;
  }
  m = /^(\d{1,2})$/.exec(s);
  if (m) return fit(baseYear, baseMonth.slice(5, 7), m[1]);
  return null;
}
function gapDays(a, b) {
  const x = (/* @__PURE__ */ new Date(a + "T00:00:00")).getTime();
  const y2 = (/* @__PURE__ */ new Date(b + "T00:00:00")).getTime();
  if (!Number.isFinite(x) || !Number.isFinite(y2)) return 0;
  return Math.round((y2 - x) / 864e5);
}

// src/store.ts
var FENCE = "```";
var BACKUP_PREFIX = "\u8D26\u672C\u5907\u4EFD-";
var BASIS_KINDS = ["calendar", "active", "count"];
var ACTIVITY_KINDS = ["strength", "cardio", "ball", "other"];
var isDate = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
function normalizeService(raw) {
  const basis = BASIS_KINDS.includes(raw.basis) ? raw.basis : "calendar";
  const periods = Array.isArray(raw.periods) ? raw.periods.filter((p) => p && isDate(p.from)).map((p) => isDate(p.to) ? { from: p.from, to: p.to } : { from: p.from }).sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : 0) : [];
  return {
    entryId: raw.entryId,
    basis,
    periods,
    totalCount: typeof raw.totalCount === "number" && raw.totalCount > 0 ? Math.round(raw.totalCount) : void 0,
    target: typeof raw.target === "number" && raw.target > 0 ? raw.target : void 0,
    retiredAt: isDate(raw.retiredAt) ? raw.retiredAt : void 0,
    soldPrice: typeof raw.soldPrice === "number" && raw.soldPrice > 0 ? raw.soldPrice : void 0,
    extraEntryIds: Array.isArray(raw.extraEntryIds) ? raw.extraEntryIds.filter((x) => typeof x === "string") : void 0,
    createdAt: raw.createdAt || Date.now()
  };
}
function migrateServices(raw, entries) {
  const byId2 = new Map(entries.map((e) => [e.id, e]));
  return raw.filter((s) => s && typeof s.entryId === "string").map((s) => {
    const item = normalizeService(s);
    const entry = byId2.get(s.entryId);
    if (!BASIS_KINDS.includes(s.basis) && (entry == null ? void 0 : entry.spread) && entry.spread.count > 1) {
      item.basis = "count";
      item.totalCount = entry.spread.count;
    }
    return item;
  });
}
function normalizeSpread(raw, baseDate) {
  if (!raw) return void 0;
  const count = Math.floor(Number(raw.count));
  if (!Number.isFinite(count) || count < 2 || count > 999) return void 0;
  const freq = raw.freq === "day" || raw.freq === "biweek" || raw.freq === "month" ? raw.freq : "week";
  const from = /^\d{4}-\d{2}-\d{2}$/.test(raw.from || "") ? raw.from : baseDate.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) return void 0;
  return { count, freq, from, until: spreadDate(from, count - 1, freq) };
}
function autoNoteOf(items) {
  const named = items.filter((it) => (it.note || "").trim());
  if (named.length === 1) return named[0].note.trim();
  if (named.length > 1) return `${named[0].note.trim()} \u7B49 ${named.length} \u9879`;
  return `${items.length} \u9879\u96F6\u788E`;
}
function itemsFromRecords(list) {
  var _a9;
  const out = [];
  const days = new Set(list.map((e) => e.precision === "day" ? e.date : ""));
  const keepDay = days.size > 1;
  for (const e of list) {
    if ((_a9 = e.items) == null ? void 0 : _a9.length) {
      for (const it of e.items) {
        const one2 = { note: it.note, amount: it.amount };
        const d = it.date || (keepDay && e.precision === "day" ? e.date : void 0);
        if (d) one2.date = d;
        out.push(one2);
      }
      continue;
    }
    const net = e.temp && e.resale && e.resale > 0 ? Math.round((e.amount - e.resale) * 100) / 100 : e.amount;
    const one = { note: e.note, amount: net };
    if (keepDay && e.precision === "day" && e.date) one.date = e.date;
    out.push(one);
  }
  return out;
}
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
      } catch (e) {
      }
    }
    return null;
  }
  migrate(raw) {
    const data = {
      version: DATA_VERSION,
      entries: Array.isArray(raw.entries) ? raw.entries : [],
      categories: Array.isArray(raw.categories) && raw.categories.length ? raw.categories : createDefaultData().categories,
      budgets: raw.budgets && typeof raw.budgets === "object" ? raw.budgets : {},
      // 超支原因：老账本没有这一层，空着就行。下面会按超支与否清一遍
      budgetNotes: raw.budgetNotes && typeof raw.budgetNotes === "object" ? raw.budgetNotes : {},
      // 已经跳过结算的月份，老账本没有这一层
      budgetSkip: raw.budgetSkip && typeof raw.budgetSkip === "object" ? raw.budgetSkip : {},
      services: Array.isArray(raw.services) ? migrateServices(raw.services, raw.entries || []) : [],
      // 字段不存在 = 老数据，给一套默认；字段在但是空的 = 你自己删光了，别给塞回来
      activities: Array.isArray(raw.activities) ? raw.activities.filter((a) => a && a.id && a.name).map((a) => ({ ...a, kind: ACTIVITY_KINDS.includes(a.kind) ? a.kind : "other" })) : DEFAULT_ACTIVITIES.map((a) => ({ ...a })),
      workouts: Array.isArray(raw.workouts) ? raw.workouts.filter((w) => w && w.date && typeof w.minutes === "number" && w.activityId).map((w) => ({ ...w, month: w.month || monthKeyOf(w.date), minutes: Math.max(0, Math.round(w.minutes)), createdAt: w.createdAt || Date.now() })) : [],
      habits: Array.isArray(raw.habits) ? raw.habits.filter((h) => h && h.id && h.name) : DEFAULT_HABITS.map((h) => ({ ...h })),
      habitLogs: Array.isArray(raw.habitLogs) ? raw.habitLogs.filter((l) => l && l.date && Array.isArray(l.habitIds)).map((l) => ({ date: l.date, habitIds: l.habitIds })) : [],
      daily: Array.isArray(raw.daily) ? raw.daily.filter((d) => d && d.date).map((d) => ({ date: d.date, focus: Array.isArray(d.focus) ? d.focus.slice(0, 3) : [], line: d.line || void 0 })) : [],
      // 字段不存在 = 老账本，下面按已有打卡推断；存在但空 = 你自己清空了，别塞回来
      attributableEntryIds: Array.isArray(raw.attributableEntryIds) ? raw.attributableEntryIds.filter((x) => typeof x === "string") : [],
      // 储值卡：老账本没有这一层，走空数组（真正的清洗在 readData 里做，那儿能拿到今天）
      cards: Array.isArray(raw.cards) ? raw.cards : [],
      settings: Object.assign({}, DEFAULT_SETTINGS, raw.settings || {})
    };
    if (!data.settings.goals || typeof data.settings.goals !== "object") data.settings.goals = {};
    delete data.settings.foodSync;
    for (const c of data.categories) {
      if (!c.id) c.id = uid("c");
      if (c.kind !== "income") c.kind = "expense";
      if (!c.color) c.color = "#9AA0A6";
      if (c.kind !== "income") c.extra = void 0;
      else if (typeof c.extra !== "boolean") c.extra = c.id === "i-parttime" ? true : void 0;
    }
    const catById = new Map(data.categories.map((c) => [c.id, c]));
    ["expense", "income"].forEach((kind) => {
      if (!data.categories.some((c) => c.kind === kind)) {
        data.categories.push({
          id: uid("c"),
          name: kind === "expense" ? "\u5176\u4ED6" : "\u5176\u4ED6\u6536\u5165",
          kind,
          color: "#9AA0A6",
          icon: "\u2728"
        });
      }
    });
    const fallback = {
      expense: data.categories.find((c) => c.kind === "expense").id,
      income: data.categories.find((c) => c.kind === "income").id
    };
    data.entries = data.entries.filter((e) => e && typeof e.amount === "number" && !!e.date).map((e) => {
      const kind = e.kind === "income" ? "income" : "expense";
      const precision = e.precision === "month" || e.date.length === 7 ? "month" : "day";
      let categoryId = e.categoryId;
      const cat = catById.get(categoryId);
      if (!cat || cat.kind !== kind) categoryId = fallback[kind];
      const mark = e.mark === "bad" && kind === "expense" ? "bad" : e.mark === "lucky" && kind === "income" ? "lucky" : void 0;
      const date = precision === "month" ? e.date.slice(0, 7) : e.date.slice(0, 10);
      const cardId = kind === "expense" && typeof e.cardId === "string" ? e.cardId : void 0;
      const spread = kind === "expense" && precision === "day" ? normalizeSpread(e.spread, date) : void 0;
      const items = Array.isArray(e.items) ? e.items.map((it) => {
        const one = {
          note: typeof (it == null ? void 0 : it.note) === "string" ? it.note.trim() : "",
          amount: Math.round(Number(it == null ? void 0 : it.amount) * 100) / 100
        };
        const day = kind === "expense" && precision === "day" ? parseItemDate(String((it == null ? void 0 : it.date) || ""), date) : void 0;
        if (typeof day === "string" && day !== date) one.date = day;
        return one;
      }).filter((it) => Number.isFinite(it.amount) && it.amount > 0) : void 0;
      return {
        id: e.id || uid("e"),
        kind,
        amount: Math.round(Number(e.amount) * 100) / 100,
        date: precision === "month" ? e.date.slice(0, 7) : e.date.slice(0, 10),
        month: monthKeyOf(e.date),
        precision,
        categoryId,
        note: e.note || "",
        // 这里是一个字段一个字段重建的，漏一个就等于读盘时把它抹掉
        items: items && items.length ? items : void 0,
        memo: e.memo || void 0,
        icon: e.icon || void 0,
        mark,
        badReason: mark === "bad" ? e.badReason || void 0 : void 0,
        spread,
        // 订阅标记：漏了这一行，每次重载 Obsidian 都会把「按月/按年」抹掉
        // 临时支出和订阅互斥，手改账本写串了就以「会出掉」为准
        sub: kind === "expense" && e.temp !== true && (e.sub === "month" || e.sub === "year") ? e.sub : void 0,
        // 临时支出（会出掉）：漏了这行，重载一次就当成普通开销，净额全算回原价
        temp: kind === "expense" && e.temp === true ? true : void 0,
        // 回收价：没有临时支出标记就没有它 —— 普通开销没有「以后能卖钱」这回事
        resale: kind === "expense" && e.temp === true && typeof e.resale === "number" && e.resale > 0 ? Math.round(e.resale * 100) / 100 : void 0,
        cardId,
        // 用掉的赠金：漏了这行，重载一次就变成「全从本金扣的」
        // 没挂卡就不该有赠金 —— 没有卡，这钱是白抵给谁了
        cardBonus: cardId && typeof e.cardBonus === "number" && e.cardBonus > 0 ? Math.round(e.cardBonus * 100) / 100 : void 0,
        createdAt: e.createdAt || Date.now(),
        updatedAt: e.updatedAt || e.createdAt || Date.now()
      };
    });
    const alive = new Set(data.entries.map((e) => e.id));
    data.services = data.services.filter((s) => alive.has(s.entryId));
    if (!Array.isArray(raw.attributableEntryIds)) {
      const seeded = /* @__PURE__ */ new Set();
      for (const w of data.workouts) if (w.serviceEntryId && alive.has(w.serviceEntryId)) seeded.add(w.serviceEntryId);
      data.attributableEntryIds = [...seeded];
      for (const s of data.services) {
        if (seeded.has(s.entryId) && s.basis === "calendar") s.basis = "active";
      }
    }
    data.attributableEntryIds = data.attributableEntryIds.filter((id) => alive.has(id));
    data.cards = (Array.isArray(raw.cards) ? raw.cards : []).map((c) => {
      const src = c || {};
      const amount = Math.round(Number(src.amount) * 100) / 100;
      const bonus = Math.round(Number(src.bonus) * 100) / 100;
      return {
        id: src.id || uid("card"),
        name: (src.name || "").trim() || "\u672A\u547D\u540D\u5361",
        icon: src.icon || void 0,
        purchasedAt: isDate(src.purchasedAt) ? src.purchasedAt : todayISO(),
        amount: Number.isFinite(amount) && amount > 0 ? amount : 0,
        bonus: Number.isFinite(bonus) && bonus > 0 ? bonus : void 0,
        expiresAt: isDate(src.expiresAt) ? src.expiresAt : void 0,
        note: src.note || void 0,
        createdAt: Number(src.createdAt) || Date.now(),
        updatedAt: Number(src.updatedAt) || Number(src.createdAt) || Date.now()
      };
    }).filter((c) => c.amount > 0);
    const cardIds = new Set(data.cards.map((c) => c.id));
    for (const e of data.entries) {
      if (e.cardId && !cardIds.has(e.cardId)) {
        e.cardId = void 0;
        e.cardBonus = void 0;
      }
    }
    const budgets = {};
    for (const [k, v] of Object.entries(data.budgets || {})) {
      const n = Math.round(Number(v) * 100) / 100;
      if (/^\d{4}-\d{2}$/.test(k) && Number.isFinite(n) && n > 0) budgets[k] = n;
    }
    data.budgets = budgets;
    const budgetNotes = {};
    for (const [k, v] of Object.entries(data.budgetNotes || {})) {
      if (!/^\d{4}-\d{2}$/.test(k)) continue;
      const text = typeof v === "string" ? v.replace(/[\r\n]+/g, " ").trim() : "";
      if (text) budgetNotes[k] = text.slice(0, 200);
    }
    data.budgetNotes = budgetNotes;
    const budgetSkip = {};
    for (const [k, v] of Object.entries(data.budgetSkip || {})) {
      if (/^\d{4}-\d{2}$/.test(k) && v === true) budgetSkip[k] = true;
    }
    data.budgetSkip = budgetSkip;
    return data;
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
        } catch (e) {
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
      var _a9, _b4;
      try {
        const adapter = this.app.vault.adapter;
        if (adapter && await adapter.exists(this.path)) return await adapter.read(this.path);
      } catch (err) {
        console.error("[finance-ledger] adapter \u8BFB\u76D8\u5931\u8D25", err);
      }
      try {
        const file = this.app.vault.getAbstractFileByPath(this.path);
        if (file instanceof TFile) return await this.app.vault.read(file);
        const any = (_b4 = (_a9 = this.app.vault).getFiles) == null ? void 0 : _b4.call(_a9).find((f) => f.path === this.path);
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
    const dataFolder = this.path.split("/").slice(0, -1).join("/");
    const folder = (this.plugin.settings.backupFolder || "").trim() || dataFolder;
    const d = /* @__PURE__ */ new Date();
    const p2 = (n) => String(n).padStart(2, "0");
    const stamp = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}-${p2(d.getHours())}-${p2(d.getMinutes())}-${p2(d.getSeconds())}`;
    const base = `${BACKUP_PREFIX}${tag}-${stamp}`;
    const folderPath = normalizePath(folder);
    try {
      let full = normalizePath(`${folder ? folderPath + "/" : ""}${base}.md`);
      for (let i = 2; await this.app.vault.adapter.exists(full) && i < 100; i++) {
        full = normalizePath(`${folder ? folderPath + "/" : ""}${base}-${i}.md`);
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
      } catch (e) {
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
  /** 外部模块（食物开销联动）改完 data 之后调一下，落盘 + 重绘 */
  markChanged() {
    this.touch();
  }
  /* ---------------- 记录 ---------------- */
  upsertEntry(input, opts = {}) {
    const now = Date.now();
    const precision = input.kind === "income" ? input.date.length === 7 ? "month" : "day" : "day";
    const date = precision === "month" ? input.date.slice(0, 7) : input.date.slice(0, 10);
    const icon = (input.icon || "").trim();
    const memo = (input.memo || "").replace(/[\r\n]+/g, " ").trim();
    const markInput = input.mark;
    const markOf = () => {
      if (markInput === "bad") return input.kind === "expense" ? "bad" : void 0;
      if (markInput === "lucky") return input.kind === "income" ? "lucky" : void 0;
      return void 0;
    };
    const existing = input.id ? this.data.entries.find((e) => e.id === input.id) : void 0;
    const reasonOf = (prev) => {
      if (markOf() !== "bad") return void 0;
      if (input.badReason === void 0) return prev;
      return (input.badReason || "").replace(/[\r\n]+/g, " ").trim() || void 0;
    };
    const subOf = (prev, temp) => {
      if (input.kind !== "expense" || temp) return void 0;
      if (input.sub === "month" || input.sub === "year") return input.sub;
      if (input.sub === "") return void 0;
      return prev;
    };
    const tempOf = (prev) => {
      if (input.kind !== "expense") return void 0;
      if (input.temp === void 0) return prev;
      return input.temp === true ? true : void 0;
    };
    const resaleOf = (prev, temp) => {
      if (input.kind !== "expense" || !temp) return void 0;
      const raw = input.resale === void 0 ? prev : input.resale;
      const v = Math.round(Number(raw != null ? raw : 0) * 100) / 100;
      return Number.isFinite(v) && v > 0 ? v : void 0;
    };
    const cardOf = (prev) => {
      if (input.kind !== "expense") return void 0;
      const id = input.cardId === void 0 ? prev : input.cardId;
      if (!id) return void 0;
      return this.data.cards.some((c) => c.id === id) ? id : void 0;
    };
    const bonusOf = (prev, card, prevCard) => {
      if (input.kind !== "expense" || !card) return void 0;
      const keep = card === prevCard ? prev : void 0;
      const raw = input.cardBonus === void 0 ? keep : input.cardBonus;
      const v = Math.round(Number(raw) * 100) / 100;
      return v > 0 ? v : void 0;
    };
    const itemsOf = (prev) => {
      if (input.items === void 0) return prev;
      const byDay2 = input.kind === "expense" && precision === "day";
      const list = [];
      for (const it of input.items) {
        const v = Math.round(Number(it == null ? void 0 : it.amount) * 100) / 100;
        if (!(v > 0)) continue;
        const one = { note: ((it == null ? void 0 : it.note) || "").trim(), amount: v };
        const day = byDay2 ? parseItemDate(String((it == null ? void 0 : it.date) || ""), date) : void 0;
        if (typeof day === "string" && day !== date) one.date = day;
        list.push(one);
      }
      return list.length ? list : void 0;
    };
    const spreadOf = (prev) => {
      if (input.kind !== "expense" || precision !== "day") return void 0;
      if (input.spread !== void 0) return normalizeSpread(input.spread, date);
      if (!prev) return void 0;
      const followDate = prev.from === ((existing == null ? void 0 : existing.date) || "").slice(0, 10);
      return normalizeSpread({ ...prev, from: followDate ? date : prev.from }, date);
    };
    if (existing) {
      const nextCard = cardOf(existing.cardId);
      const nextTemp = tempOf(existing.temp);
      Object.assign(existing, {
        kind: input.kind,
        amount: Math.round(input.amount * 100) / 100,
        date,
        month: monthKeyOf(date),
        precision,
        categoryId: input.categoryId,
        note: input.note || "",
        // 明细：漏了这一行，编辑一条多项记录就等于把里面的小项全删了
        items: itemsOf(existing.items),
        // 和 icon 一样的规矩：没传 memo 就保留原来的
        memo: input.memo === void 0 ? existing.memo : memo || void 0,
        // 没传 icon 就保留原来的，别让「只改个金额」把图标抹掉
        icon: input.icon === void 0 ? existing.icon : icon || void 0,
        mark: markInput === void 0 ? existing.mark : markOf(),
        badReason: markInput === void 0 ? existing.badReason : reasonOf(existing.badReason),
        spread: spreadOf(existing.spread),
        sub: subOf(existing.sub, nextTemp),
        temp: nextTemp,
        resale: resaleOf(existing.resale, nextTemp),
        cardId: nextCard,
        cardBonus: bonusOf(existing.cardBonus, nextCard, existing.cardId),
        updatedAt: now
      });
      if (!opts.silent) this.touch();
      return existing;
    }
    const firstCard = cardOf(void 0);
    const firstTemp = tempOf(void 0);
    const entry = {
      id: uid("e"),
      kind: input.kind,
      amount: Math.round(input.amount * 100) / 100,
      date,
      month: monthKeyOf(date),
      precision,
      categoryId: input.categoryId,
      note: input.note || "",
      items: itemsOf(void 0),
      memo: memo || void 0,
      icon: icon || void 0,
      mark: markOf(),
      badReason: reasonOf(void 0),
      spread: spreadOf(void 0),
      sub: subOf(void 0, firstTemp),
      temp: firstTemp,
      resale: resaleOf(void 0, firstTemp),
      cardId: firstCard,
      cardBonus: bonusOf(void 0, firstCard),
      createdAt: now,
      updatedAt: now
    };
    this.data.entries.push(entry);
    if (!opts.silent) this.touch();
    return entry;
  }
  /**
   * 一次记很多笔：攒了一堆的零碎（早上一杯、中午一份、路上买瓶水），
   * 一条一条开弹窗太费劲，就一次性写成一串记录。
   *
   * 逐条调 upsertEntry 会重绘 + 排一次存盘 N 次 —— 二十行足够让界面卡一下，
   * 所以每条都静默写，最后只 touch 一次。
   */
  addEntries(inputs) {
    const out = [];
    for (const input of inputs) out.push(this.upsertEntry(input, { silent: true }));
    if (out.length) this.touch();
    return out;
  }
  /**
   * 把一笔记录挪到另一天（日历里拖着走）。
   * 只改日期和月份，其它字段一律不动 —— 特别是 icon 和金额，不能被一次拖动弄丢。
   *
   * 明细里各自带日期的行跟着整条一起平移：拖一下是「这一串零碎整体挪几天」，
   * 不是「只挪外面那一格、里面几项留在原地」。
   */
  moveEntryToDate(id, date) {
    const e = this.data.entries.find((x) => x.id === id);
    if (!e) return false;
    const next = e.precision === "month" ? date.slice(0, 7) : date.slice(0, 10);
    if (next === e.date) return false;
    const delta = e.precision === "day" ? gapDays(e.date.slice(0, 10), next) : 0;
    e.date = next;
    e.month = monthKeyOf(next);
    this.shiftItemDates(e, delta);
    e.updatedAt = Date.now();
    this.touch();
    return true;
  }
  /** 明细里的行日期整体平移。没填日期的行不用动 —— 它们本来就跟着整条走 */
  shiftItemDates(e, delta) {
    var _a9;
    if (!delta || !((_a9 = e.items) == null ? void 0 : _a9.length)) return;
    e.items = e.items.map((it) => it.date ? { ...it, date: addDays(it.date, delta) } : it);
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
        const delta = e.precision === "day" ? gapDays(e.date.slice(0, 10), date) : 0;
        e.date = date;
        e.precision = e.kind === "income" ? "month" : "day";
        e.month = monthKeyOf(date);
        this.shiftItemDates(e, delta);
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
      const base = e.date.length === 7 ? `${e.date}-01` : e.date;
      const d = /* @__PURE__ */ new Date(`${base}T00:00:00`);
      if (Number.isNaN(d.getTime())) continue;
      d.setDate(d.getDate() + days);
      const next = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      e.date = e.kind === "income" ? next.slice(0, 7) : next;
      e.precision = e.kind === "income" ? "month" : "day";
      e.month = monthKeyOf(e.date);
      this.shiftItemDates(e, days);
      e.updatedAt = now;
      n++;
    }
    if (n) this.touch();
    return n;
  }
  /** 只改月份，保留各自原本的「日」（31 号落到小月会自动收成月末） */
  setMonthMany(ids, month) {
    var _a9;
    const set = new Set(ids);
    const [y2, m] = month.split("-").map(Number);
    if (!y2 || !m) return 0;
    const lastDay = new Date(y2, m, 0).getDate();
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
        if ((_a9 = e.items) == null ? void 0 : _a9.length) {
          e.items = e.items.map((it) => {
            if (!it.date) return it;
            const d = Number(it.date.slice(8, 10)) || 1;
            return { ...it, date: `${month}-${String(Math.min(d, lastDay)).padStart(2, "0")}` };
          });
        }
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
    const before2 = this.data.entries.length;
    this.data.entries = this.data.entries.filter((e) => !set.has(e.id));
    const gone = before2 - this.data.entries.length;
    if (gone) {
      this.data.services = this.data.services.filter((s) => !set.has(s.entryId));
      this.touch();
    }
    return gone;
  }
  /**
   * 复制一笔（固定支出每周、每月都要记，复制比重新填快）。
   * shift 用日期节奏：same 就是同一天再来一笔，week 是下周同一天，month 是下个月同一天。
   * 分次记录整份复制（新的那份从新日期起算），记号也跟着走 —— 既然是「一样的再来一次」。
   */
  /**
   * 复制一笔记录。shift 是「日期往后挪多久」：
   * same = 同一天；day/week/month = 往后挪一格；today = 就记成今天（续费用）。
   */
  duplicateEntry(id, shift = "same") {
    const src = this.getEntry(id);
    if (!src) return void 0;
    const now = Date.now();
    const nextDate = shift === "today" ? todayISO() : shift === "same" || src.precision === "month" ? src.date : spreadDate(src.date.slice(0, 10), 1, shift === "week" ? "week" : shift === "month" ? "month" : "day");
    const copy2 = {
      id: uid("e"),
      kind: src.kind,
      amount: src.amount,
      date: src.precision === "month" ? src.date : nextDate,
      month: monthKeyOf(src.precision === "month" ? src.date : nextDate),
      precision: src.precision,
      categoryId: src.categoryId,
      note: src.note,
      // 明细跟着走：复制一笔「早饭+奶茶」的账，明细当然也是这几项
      items: src.items ? src.items.map((it) => ({ ...it })) : void 0,
      memo: src.memo,
      icon: src.icon,
      mark: src.mark,
      // 同一个坑往往再踩一次，原因跟着走，不用重填
      badReason: src.badReason,
      spread: src.spread ? normalizeSpread({ ...src.spread, from: nextDate }, nextDate) : void 0,
      // 复制的多半是「下个月的同一笔」，订阅标记要跟着走，否则新的一条就掉出订阅卡片了
      sub: src.sub,
      // 临时支出同理：又买了一张卡带，回收价大概率也差不多，先跟着，回头再改
      temp: src.temp,
      resale: src.resale,
      // 卡是「这张卡还能刷」的同一个钱包，复制出来也该是同一张
      cardId: src.cardId,
      // 复制同一笔时赠金抵消也跟着走，否则新的一条会凭空全算成本金
      cardBonus: src.cardBonus,
      createdAt: now,
      updatedAt: now
    };
    this.data.entries.push(copy2);
    this.touch();
    return copy2;
  }
  /* ---------------- 储值卡 ---------------- */
  card(id) {
    return this.data.cards.find((c) => c.id === id);
  }
  /** 新建或修改一张卡。买了卡不产生支出记录 —— 钱只是换了个地方放 */
  upsertCard(input) {
    const now = Date.now();
    const amount = Math.round(Number(input.amount) * 100) / 100;
    const bonus = Math.round(Number(input.bonus) * 100) / 100;
    const patch = {
      name: (input.name || "").trim() || "\u672A\u547D\u540D\u5361",
      icon: (input.icon || "").trim() || void 0,
      purchasedAt: isDate(input.purchasedAt) ? input.purchasedAt : todayISO(),
      amount: Number.isFinite(amount) && amount > 0 ? amount : 0,
      bonus: Number.isFinite(bonus) && bonus > 0 ? bonus : void 0,
      expiresAt: isDate(input.expiresAt) ? input.expiresAt : void 0,
      note: (input.note || "").replace(/[\r\n]+/g, " ").trim() || void 0,
      updatedAt: now
    };
    const existing = input.id ? this.data.cards.find((c) => c.id === input.id) : void 0;
    if (existing) {
      Object.assign(existing, patch);
      this.touch();
      return existing;
    }
    const card = { id: uid("card"), ...patch, createdAt: now };
    this.data.cards.push(card);
    this.touch();
    return card;
  }
  /** 删卡：卡没了，但用这张卡刷过的记录还在，只把关系断掉 */
  deleteCard(id) {
    this.data.cards = this.data.cards.filter((c) => c.id !== id);
    for (const e of this.data.entries) {
      if (e.cardId !== id) continue;
      e.cardId = void 0;
      e.cardBonus = void 0;
    }
    this.touch();
  }
  /**
   * 把一堆拆开的记录合并成一笔「分次」。
   *
   * 保留日期最早的那条当壳子（id 不变，图标、备注、记号都留着），金额改成合计，
   * spread 按传进来的次数/频率写上去，其余的记录删掉。
   * 合并后总额不变 —— 这是这个操作唯一的硬要求。
   */
  mergeIntoSpread(ids, opts) {
    const picked = this.data.entries.filter((e) => ids.includes(e.id) && e.kind === "expense");
    if (picked.length < 2) return null;
    picked.sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
    const keep = picked[0];
    const rest = picked.slice(1);
    const total = opts.total && opts.total > 0 ? opts.total : picked.reduce((s, e) => s + e.amount, 0);
    const from = opts.from || keep.date.slice(0, 10);
    const spread = normalizeSpread({ count: opts.count, freq: opts.freq, from }, from);
    if (!spread) return null;
    keep.amount = Math.round(total * 100) / 100;
    keep.date = from;
    keep.month = monthKeyOf(from);
    keep.precision = "day";
    keep.spread = spread;
    keep.updatedAt = Date.now();
    const gone = new Set(rest.map((e) => e.id));
    this.data.entries = this.data.entries.filter((e) => !gone.has(e.id));
    this.data.services = this.data.services.filter((s) => !gone.has(s.entryId));
    this.touch();
    return keep;
  }
  /**
   * 把选中的几条并成**一条**带明细的记录（不是分成次，也不是保住几条）。
   *
   * 载体是日期最早的那条 —— 留着它的 id，大物、可归属支出这些引用不至于断掉；
   * 其余几条删掉，它们的名字和钱变成这条的 items。
   * 本来是「多项」记录的就把它里面的项摊开，不会多出一层「某某 等 3 项」。
   *
   * 单笔专属的东西一律清掉：会出掉 / 订阅 / 分次 / 储值卡 / 糟了、赚了 的记号。
   * 合成一条之后它们没地方落 —— 一条记录只有一种「会出掉」，不可能有几项各自会出掉。
   * 「会出掉」的那几笔按**实际支出**（买价 − 回收价）并进来，页面上的合计才对得上。
   */
  mergeIntoItems(ids, patch = {}) {
    const picked = this.data.entries.filter((e) => ids.includes(e.id));
    if (picked.length < 2) return null;
    const kind = picked[0].kind;
    if (picked.some((e) => e.kind !== kind)) return null;
    const items = itemsFromRecords(picked);
    if (items.some((it) => !(it.amount > 0))) return null;
    const total = Math.round(items.reduce((s, it) => s + it.amount, 0) * 100) / 100;
    picked.sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
    const keep = picked[0];
    const rest = picked.slice(1);
    const rawDate = patch.date && patch.date.length >= 7 ? patch.date : picked[picked.length - 1].date;
    const date = kind === "income" ? rawDate.slice(0, 7) : rawDate.slice(0, 10);
    keep.amount = total;
    keep.date = date;
    keep.month = monthKeyOf(date);
    keep.precision = kind === "income" ? "month" : "day";
    if (patch.categoryId && this.data.categories.some((c) => c.id === patch.categoryId && c.kind === kind)) {
      keep.categoryId = patch.categoryId;
    }
    keep.note = (patch.note || "").trim() || autoNoteOf(items);
    keep.items = items;
    keep.memo = void 0;
    keep.icon = void 0;
    keep.mark = void 0;
    keep.badReason = void 0;
    keep.spread = void 0;
    keep.sub = void 0;
    keep.temp = void 0;
    keep.resale = void 0;
    keep.cardId = void 0;
    keep.cardBonus = void 0;
    keep.updatedAt = Date.now();
    const gone = new Set(rest.map((e) => e.id));
    this.data.entries = this.data.entries.filter((e) => !gone.has(e.id));
    this.data.services = this.data.services.filter((s) => s.entryId !== keep.id && !gone.has(s.entryId));
    this.data.attributableEntryIds = this.data.attributableEntryIds.filter((id) => id !== keep.id && !gone.has(id));
    this.touch();
    return keep;
  }
  /** 拆开：把一笔分次还原成 N 条真实记录（想回到「一条一条」的老样子时用） */
  unmergeSpread(id) {
    const e = this.getEntry(id);
    if (!e || !e.spread) return 0;
    const spread = e.spread;
    const each = Math.round(e.amount / spread.count * 100) / 100;
    const now = Date.now();
    const made2 = [];
    let left = Math.round(e.amount * 100);
    for (let i = 0; i < spread.count; i++) {
      const date = spreadDate(spread.from, i, spread.freq);
      const cents = i === spread.count - 1 ? left : Math.round(each * 100);
      left -= cents;
      made2.push({
        ...e,
        id: uid("e"),
        amount: cents / 100,
        date,
        month: monthKeyOf(date),
        precision: "day",
        spread: void 0,
        createdAt: now,
        updatedAt: now
      });
    }
    const idx = this.data.entries.findIndex((x) => x.id === id);
    this.data.entries.splice(idx, 1, ...made2);
    this.data.services = this.data.services.filter((s) => s.entryId !== id);
    this.touch();
    return made2.length;
  }
  /* ---------------- 大物（服役中的耐用品） ---------------- */
  isService(entryId) {
    return this.data.services.some((s) => s.entryId === entryId);
  }
  addServices(entryIds) {
    const have = new Set(this.data.services.map((s) => s.entryId));
    let n = 0;
    for (const id of entryIds) {
      const entry = this.getEntry(id);
      if (!entry || entry.kind !== "expense" || have.has(id)) continue;
      this.data.services.push({
        entryId: id,
        // 分次记录自己就知道「一共 16 次」，收编的时候直接落到按次基准，不用再问一遍
        basis: entry.spread && entry.spread.count > 1 ? "count" : "calendar",
        periods: [{ from: entry.date.slice(0, 10) }],
        createdAt: Date.now()
      });
      have.add(id);
      n++;
    }
    if (n) this.touch();
    return n;
  }
  /* ---------------- 可归属的支出 ---------------- */
  /** 打训练卡时能选的归属范围，按记录日期倒序（最近买的排前面） */
  attributableEntries() {
    const byId2 = new Map(this.data.entries.map((e) => [e.id, e]));
    return this.data.attributableEntryIds.map((id) => byId2.get(id)).filter((e) => !!e && e.kind === "expense").sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
  }
  isAttributable(entryId) {
    return this.data.attributableEntryIds.includes(entryId);
  }
  /**
   * 整份替换「可归属的支出」。
   *
   * 新进去的那几笔会顺手收编成大物：能选作训练归属的支出，本来就是「一次买、按次/按天用」的东西，
   * 收编之后单价才看得到。基准的落法：分次记录 = 按次，其余 = 按活跃天 —— 它的成本要跟着
   * 你真的去练的那些天数走，而不是拿自然日去除。
   * 返回被改动的东西，让界面能说清楚发生了什么。
   */
  setAttributable(ids) {
    const before2 = new Set(this.data.attributableEntryIds);
    const clean = ids.filter((id, i) => typeof id === "string" && ids.indexOf(id) === i);
    const added = clean.filter((id) => !before2.has(id));
    const madeService = [];
    const switched = [];
    for (const id of added) {
      const entry = this.getEntry(id);
      if (!entry || entry.kind !== "expense") continue;
      if (!this.isService(id)) {
        this.addServices([id]);
        madeService.push(entry.note || "\u672A\u547D\u540D");
      }
      const item = this.service(id);
      if (item && item.basis === "calendar") {
        item.basis = "active";
        switched.push(entry.note || "\u672A\u547D\u540D");
      }
    }
    this.data.attributableEntryIds = clean;
    this.touch();
    return { added: added.map((id) => this.getEntry(id)).filter((e) => !!e), madeService, switched };
  }
  service(entryId) {
    return this.data.services.find((s) => s.entryId === entryId);
  }
  /** 改大物的计价配置。只传要改的字段，其余保持原样 */
  updateService(entryId, patch) {
    const item = this.service(entryId);
    if (!item) return;
    Object.assign(item, patch);
    this.touch();
  }
  removeService(entryId) {
    const before2 = this.data.services.length;
    this.data.services = this.data.services.filter((s) => s.entryId !== entryId);
    if (this.data.services.length !== before2) this.touch();
  }
  retireService(entryId, date) {
    const item = this.service(entryId);
    if (!item) return;
    const day = date || todayISO();
    item.retiredAt = day;
    const last = item.periods[item.periods.length - 1];
    if (last && !last.to) last.to = day;
    this.touch();
  }
  restoreService(entryId) {
    const item = this.service(entryId);
    if (!item) return;
    delete item.retiredAt;
    const last = item.periods[item.periods.length - 1];
    if (last && last.to) item.periods.push({ from: todayISO() });
    this.touch();
  }
  /** 今天起暂停计价：搁置的东西不该继续拉低均价 */
  pauseService(entryId, date) {
    const item = this.service(entryId);
    if (!item) return;
    const day = date || todayISO();
    if (!item.periods.length) {
      const entry = this.getEntry(entryId);
      item.periods = [{ from: entry ? entry.date.slice(0, 10) : day }];
    }
    const last = item.periods[item.periods.length - 1];
    if (!last || last.to) return;
    last.to = day < last.from ? last.from : day;
    this.touch();
  }
  /** 重新开始用：新开一段，历史均价不被冲淡 */
  resumeService(entryId, date) {
    const item = this.service(entryId);
    if (!item) return;
    const day = date || todayISO();
    if (!item.periods.length) {
      const entry = this.getEntry(entryId);
      const from = entry ? entry.date.slice(0, 10) : day;
      item.periods = from < day ? [{ from, to: addDays(day, -1) }] : [];
    }
    const last = item.periods[item.periods.length - 1];
    if (last && !last.to) return;
    item.periods.push({ from: day });
    this.touch();
  }
  /** 整体替换使用区间（补填历史闲置时段用），自动排序并去掉空段 */
  setPeriods(entryId, periods) {
    const item = this.service(entryId);
    if (!item) return;
    item.periods = periods.filter((p) => p.from).map((p) => p.to ? { from: p.from, to: p.to } : { from: p.from }).sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : 0);
    this.touch();
  }
  /* ---------------- 训练打卡 ---------------- */
  activity(id) {
    return this.data.activities.find((a) => a.id === id);
  }
  activitiesOf(includeArchived = false) {
    return this.data.activities.filter((a) => includeArchived || !a.archived);
  }
  workoutsOf(date) {
    return this.data.workouts.filter((w) => w.date === date).sort((a, b) => b.createdAt - a.createdAt);
  }
  addWorkout(input) {
    const now = Date.now();
    const w = {
      id: uid("w"),
      date: input.date,
      month: monthKeyOf(input.date),
      activityId: input.activityId,
      minutes: Math.max(0, Math.round(input.minutes)),
      serviceEntryId: input.serviceEntryId || void 0,
      note: (input.note || "").trim() || void 0,
      createdAt: now
    };
    this.data.workouts.push(w);
    this.touch();
    return w;
  }
  updateWorkout(id, patch) {
    const w = this.data.workouts.find((x) => x.id === id);
    if (!w) return;
    Object.assign(w, patch);
    if (patch.date) {
      w.date = patch.date;
      w.month = monthKeyOf(patch.date);
    }
    if (typeof patch.minutes === "number") w.minutes = Math.max(0, Math.round(patch.minutes));
    if (patch.serviceEntryId === "") w.serviceEntryId = void 0;
    if (patch.note === "") w.note = void 0;
    this.touch();
  }
  removeWorkout(id) {
    const before2 = this.data.workouts.length;
    this.data.workouts = this.data.workouts.filter((w) => w.id !== id);
    if (this.data.workouts.length !== before2) this.touch();
  }
  /** 某件大物上，真实练过的那些天（去重，升序）—— 大物的「活跃天」分母就是它 */
  activeDaysOf(entryId) {
    const set = /* @__PURE__ */ new Set();
    for (const w of allWorkouts(this.data)) if (w.serviceEntryId === entryId) set.add(w.date);
    return [...set].sort();
  }
  addActivity(name, kind, icon = "\u{1F3C3}") {
    const a = { id: uid("w"), name: name.trim() || "\u65B0\u9879\u76EE", kind, icon };
    this.data.activities.push(a);
    this.touch();
    return a;
  }
  updateActivity(id, patch) {
    const a = this.data.activities.find((x) => x.id === id);
    if (!a) return;
    Object.assign(a, patch);
    this.touch();
  }
  /** 已经打过卡的项目只归档不删除：历史训练不能变成找不到项目的孤儿 */
  removeActivity(id) {
    const used = allWorkouts(this.data).some((w) => w.activityId === id);
    if (used) {
      const a = this.data.activities.find((x) => x.id === id);
      if (a) a.archived = true;
      this.touch();
      return false;
    }
    this.data.activities = this.data.activities.filter((a) => a.id !== id);
    this.touch();
    return true;
  }
  countWorkoutsOfActivity(id) {
    return allWorkouts(this.data).filter((w) => w.activityId === id).length;
  }
  /* ---------------- 习惯打卡 ---------------- */
  habitLog(date) {
    return this.data.habitLogs.find((l) => l.date === date);
  }
  toggleHabit(date, habitId) {
    let log = this.habitLog(date);
    if (!log) {
      log = { date, habitIds: [] };
      this.data.habitLogs.push(log);
    }
    const on = log.habitIds.includes(habitId);
    log.habitIds = on ? log.habitIds.filter((x) => x !== habitId) : [...log.habitIds, habitId];
    if (!log.habitIds.length) this.data.habitLogs = this.data.habitLogs.filter((l) => l.date !== date);
    this.touch();
    return !on;
  }
  addHabit(name, icon = "\u2705", weeklyTarget = 0) {
    const h = { id: uid("h"), name: name.trim() || "\u65B0\u4E60\u60EF", icon, weeklyTarget };
    this.data.habits.push(h);
    this.touch();
    return h;
  }
  updateHabit(id, patch) {
    const h = this.data.habits.find((x) => x.id === id);
    if (!h) return;
    Object.assign(h, patch);
    this.touch();
  }
  removeHabit(id) {
    this.data.habits = this.data.habits.filter((h) => h.id !== id);
    for (const l of this.data.habitLogs) l.habitIds = l.habitIds.filter((x) => x !== id);
    this.data.habitLogs = this.data.habitLogs.filter((l) => l.habitIds.length);
    this.touch();
  }
  /* ---------------- 今日三件事 / 一句话 ---------------- */
  dailyOf(date) {
    return this.data.daily.find((d) => d.date === date);
  }
  dailyFor(date) {
    let d = this.dailyOf(date);
    if (!d) {
      d = { date, focus: [] };
      this.data.daily.push(d);
    }
    return d;
  }
  setFocus(date, focus) {
    const clean = focus.map((s) => s.trim()).filter(Boolean).slice(0, 3);
    const exists = this.dailyOf(date);
    if (!clean.length && !(exists == null ? void 0 : exists.line)) {
      this.data.daily = this.data.daily.filter((d) => d.date !== date);
      this.touch();
      return;
    }
    this.dailyFor(date).focus = clean;
    this.touch();
  }
  setLine(date, line) {
    const text = line.replace(/[\r\n]+/g, " ").trim();
    const exists = this.dailyOf(date);
    if (!text && !(exists == null ? void 0 : exists.focus.length)) {
      this.data.daily = this.data.daily.filter((d) => d.date !== date);
      this.touch();
      return;
    }
    this.dailyFor(date).line = text || void 0;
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
  /** 那个月超支的原因。没超支就没有意义，UI 只在超支时才拿出来给人看 */
  budgetNoteOf(monthKey) {
    var _a9;
    return ((_a9 = this.data.budgetNotes) == null ? void 0 : _a9[monthKey]) || "";
  }
  setBudgetNote(monthKey, text) {
    const note = (text || "").replace(/[\r\n]+/g, " ").trim();
    if (!note) delete this.data.budgetNotes[monthKey];
    else this.data.budgetNotes[monthKey] = note.slice(0, 200);
    this.touch();
  }
  /**
   * 预算表格一次性落库。逐月 setBudget 会写 12 次盘，也会触发 12 次重绘，
   * 所以整张表一起改、只 touch 一次。
   * amount 为 0 表示「这一格清空」→ 回落到设置里的默认预算。
   */
  setBudgetsBulk(rows) {
    if (!this.data.budgetNotes) this.data.budgetNotes = {};
    if (!this.data.budgetSkip) this.data.budgetSkip = {};
    for (const row of rows) {
      if (!/^\d{4}-\d{2}$/.test(row.key)) continue;
      const amount = Math.round((Number(row.amount) || 0) * 100) / 100;
      if (amount > 0) this.data.budgets[row.key] = amount;
      else delete this.data.budgets[row.key];
      const note = (row.note || "").replace(/[\r\n]+/g, " ").trim();
      if (note) this.data.budgetNotes[row.key] = note.slice(0, 200);
      else delete this.data.budgetNotes[row.key];
      if (row.skip) this.data.budgetSkip[row.key] = true;
      else delete this.data.budgetSkip[row.key];
    }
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
        memo: (input.memo || "").replace(/[\r\n]+/g, " ").trim() || void 0,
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
  replaceAll(data) {
    this.data = this.migrate(data);
    this.touch();
  }
  /** 年度目标：一段自由文本，按年份存 */
  setGoal(year, text) {
    if (!this.data.settings.goals || typeof this.data.settings.goals !== "object") this.data.settings.goals = {};
    const key = String(year);
    const v = text.trim();
    if (v) this.data.settings.goals[key] = v;
    else delete this.data.settings.goals[key];
    this.touch();
  }
  goal(year) {
    var _a9;
    return ((_a9 = this.data.settings.goals) == null ? void 0 : _a9[String(year)]) || "";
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
    // 超支原因：忘了写这一行，重载 Obsidian 就全没了
    `  "budgetNotes": ${JSON.stringify(d.budgetNotes || {})},`,
    // 跳过结算的月份：同样忘了写就重载即丢
    `  "budgetSkip": ${JSON.stringify(d.budgetSkip || {})},`,
    `  "services": ${list(d.services)},`,
    `  "activities": ${list(d.activities)},`,
    `  "workouts": ${list(d.workouts)},`,
    // 一行就够，别用 list() 撑成多行
    `  "attributableEntryIds": ${JSON.stringify(d.attributableEntryIds || [])},`,
    // 储值卡：买卡不是支出，所以卡不在 entries 里，得单独存一份，不然重载就没了
    `  "cards": ${list(d.cards || [])},`,
    `  "habits": ${list(d.habits)},`,
    `  "habitLogs": ${list(d.habitLogs)},`,
    `  "daily": ${list(d.daily)},`,
    `  "settings": ${JSON.stringify(d.settings)}`,
    "}"
  ].join("\n");
}

// src/selectors.ts
function bump(map, id, name, color, icon, amount, countDelta = 1) {
  const cur = map.get(id);
  if (cur) {
    cur.amount += amount;
    cur.count += countDelta;
  } else {
    map.set(id, { id, name, color, icon, amount, count: countDelta });
  }
}
function toSorted(map) {
  return [...map.values()].sort((a, b) => b.amount - a.amount);
}
function netOf(e) {
  if (e.kind !== "expense" || !e.temp) return e.amount;
  const back = typeof e.resale === "number" && e.resale > 0 ? e.resale : 0;
  return Math.round((e.amount - back) * 100) / 100;
}
function spreadOccurrences(e) {
  const s = e.spread;
  const total = netOf(e);
  if (!s || e.kind !== "expense" || e.precision !== "day" || s.count < 2) {
    return [{ date: e.date, month: e.month || monthKeyOf(e.date), amount: total, index: 1 }];
  }
  const totalCents = Math.round(total * 100);
  const eachCents = Math.round(totalCents / s.count);
  let left = totalCents;
  const out = [];
  for (let i = 0; i < s.count; i++) {
    const date = spreadDate(s.from, i, s.freq);
    const cents = i === s.count - 1 ? left : eachCents;
    left -= cents;
    out.push({ date, month: monthKeyOf(date), amount: cents / 100, index: i + 1 });
  }
  return out;
}
function occurrencesOf(e) {
  const single = { date: e.date, month: e.month || monthKeyOf(e.date), amount: netOf(e), index: 1 };
  if (e.kind !== "expense" || e.precision !== "day") return [single];
  if (e.spread && e.spread.count >= 2) return spreadOccurrences(e);
  return itemDayGroups(e) || [single];
}
function itemDayGroups(e) {
  const items = e.items;
  if (!(items == null ? void 0 : items.length) || !items.some((it) => it.date)) return null;
  if (e.temp) return null;
  const map = /* @__PURE__ */ new Map();
  for (const it of items) {
    const d = it.date || e.date;
    map.set(d, (map.get(d) || 0) + it.amount);
  }
  if (map.size < 2) return null;
  const total = Math.round([...map.values()].reduce((s, v) => s + v, 0) * 100) / 100;
  if (Math.abs(total - netOf(e)) > 5e-3) return null;
  return [...map.keys()].sort().map((d, i) => ({
    date: d,
    month: monthKeyOf(d),
    amount: Math.round(map.get(d) * 100) / 100,
    index: i + 1
  }));
}
function spreadInMonth(e, key) {
  let sum = 0;
  for (const o of occurrencesOf(e)) if (o.month === key) sum += o.amount;
  return Math.round(sum * 100) / 100;
}
function entryShares(data) {
  const out = [];
  for (const e of data.entries) {
    const occ2 = occurrencesOf(e);
    if (occ2.length === 1) {
      out.push({ entry: e, month: occ2[0].month, amount: occ2[0].amount, occurrences: occ2 });
      continue;
    }
    const byMonth = /* @__PURE__ */ new Map();
    for (const o of occ2) {
      const list = byMonth.get(o.month);
      if (list) list.push(o);
      else byMonth.set(o.month, [o]);
    }
    for (const [month, list] of byMonth) {
      const amount = list.reduce((s, o) => s + o.amount, 0);
      out.push({ entry: e, month, amount: Math.round(amount * 100) / 100, occurrences: list });
    }
  }
  return out;
}
function monthAgg(data, key) {
  const { year, month } = parseKey(key);
  const days = {};
  const cats = /* @__PURE__ */ new Map();
  const incCats = /* @__PURE__ */ new Map();
  const catById = new Map(data.categories.map((c) => [c.id, c]));
  let expense = 0;
  let income = 0;
  let count = 0;
  let expenseCount = 0;
  let maxExpense = 0;
  for (const sh of entryShares(data)) {
    if (sh.month !== key) continue;
    const e = sh.entry;
    count++;
    const cat = catById.get(e.categoryId);
    if (e.kind === "expense") {
      expenseCount++;
      expense += sh.amount;
      maxExpense = Math.max(maxExpense, sh.amount);
      bump(cats, e.categoryId, (cat == null ? void 0 : cat.name) || "\u672A\u5206\u7C7B", (cat == null ? void 0 : cat.color) || "#9AA0A6", cat == null ? void 0 : cat.icon, sh.amount);
      if (e.precision === "day") {
        for (const o of sh.occurrences) {
          const day = days[o.date] = days[o.date] || { date: o.date, expense: 0, income: 0, count: 0 };
          day.expense += o.amount;
          day.count += 1;
        }
      }
    } else {
      income += sh.amount;
      bump(incCats, e.categoryId, (cat == null ? void 0 : cat.name) || "\u672A\u5206\u7C7B", (cat == null ? void 0 : cat.color) || "#3FA37A", cat == null ? void 0 : cat.icon, sh.amount);
      if (e.precision === "day") {
        const day = days[e.date] = days[e.date] || { date: e.date, expense: 0, income: 0, count: 0 };
        day.income += sh.amount;
        day.count += 1;
      }
    }
  }
  const budget = typeof data.budgets[key] === "number" ? data.budgets[key] : data.settings.defaultBudget || 0;
  return {
    key,
    year,
    month,
    expense: round2(expense),
    income: round2(income),
    net: round2(income - expense),
    count,
    days,
    byCategory: toSorted(cats),
    incomeByCategory: toSorted(incCats),
    budget,
    activeDays: Object.keys(days).length,
    expenseCount,
    maxExpense
  };
}
function yearAgg(data, year) {
  const months = [];
  for (let m = 0; m < 12; m++) months.push(monthAgg(data, keyOf(year, m)));
  const cats = /* @__PURE__ */ new Map();
  const catById = new Map(data.categories.map((c) => [c.id, c]));
  const seen = /* @__PURE__ */ new Set();
  let expense = 0;
  let income = 0;
  let count = 0;
  let expenseCount = 0;
  let maxExpense = 0;
  const days = /* @__PURE__ */ new Set();
  const prefix = String(year);
  for (const sh of entryShares(data)) {
    if (!sh.month.startsWith(prefix)) continue;
    const e = sh.entry;
    const first = !seen.has(e.id);
    if (first) {
      seen.add(e.id);
      count++;
    }
    const cat = catById.get(e.categoryId);
    if (e.kind === "expense") {
      if (first) expenseCount++;
      expense += sh.amount;
      maxExpense = Math.max(maxExpense, sh.amount);
      bump(cats, e.categoryId, (cat == null ? void 0 : cat.name) || "\u672A\u5206\u7C7B", (cat == null ? void 0 : cat.color) || "#9AA0A6", cat == null ? void 0 : cat.icon, sh.amount, first ? 1 : 0);
      if (e.precision === "day") for (const o of sh.occurrences) days.add(o.date);
    } else {
      income += sh.amount;
    }
  }
  return {
    year,
    expense: round2(expense),
    income: round2(income),
    net: round2(income - expense),
    months,
    byCategory: toSorted(cats),
    count,
    expenseCount,
    activeDays: days.size,
    maxExpense
  };
}
function dayItemsMap(data) {
  const map = /* @__PURE__ */ new Map();
  const put = (date, item) => {
    const list = map.get(date);
    if (list) list.push(item);
    else map.set(date, [item]);
  };
  for (const e of data.entries) {
    if (e.precision !== "day") continue;
    const occ2 = occurrencesOf(e);
    const s = e.spread;
    for (const o of occ2) {
      if (!o.date) continue;
      const item = { entry: e, amount: o.amount, createdAt: e.createdAt };
      if (s && occ2.length > 1) {
        item.index = o.index;
        item.count = s.count;
      } else if (occ2.length > 1) {
        item.items = (e.items || []).filter((it) => (it.date || e.date) === o.date);
      }
      put(o.date, item);
    }
  }
  for (const list of map.values()) list.sort((a, b) => b.createdAt - a.createdAt);
  return map;
}
function round2(n) {
  return Math.round(n * 100) / 100;
}

// test/spread-test.ts
var fail = [];
var ok = (cond, msg) => {
  console.log(`${cond ? "ok  " : "FAIL"}  ${msg}`);
  if (!cond) fail.push(msg);
};
var near = (a, b) => Math.abs(a - b) < 5e-3;
var store = new LedgerStore({}, { settings: { dataPath: "x.md" } });
store.data = createDefaultData();
store.hydrated = true;
var tennis = store.upsertEntry({
  kind: "expense",
  amount: 2560,
  date: "2026-08-05",
  categoryId: "c-fun",
  note: "\u7F51\u7403\u73ED",
  mark: "bad",
  spread: { count: 16, freq: "week", from: "2026-08-05" }
});
ok(!!tennis.spread, "\u5206\u6B21\u5199\u8FDB\u53BB\u4E86");
ok(tennis.spread.count === 16, "\u6B21\u6570 16");
ok(tennis.spread.until === "2026-11-18", `\u7ED3\u675F\u65E5\u671F\u81EA\u52A8\u7B97\u6210 2026-11-18\uFF08\u5B9E\u9645 ${tennis.spread.until}\uFF09`);
var occ = spreadOccurrences(tennis);
ok(occ.length === 16, "\u644A\u51FA 16 \u6B21");
ok(near(occ.reduce((s, o) => s + o.amount, 0), 2560), "16 \u6B21\u52A0\u8D77\u6765\u521A\u597D 2560\uFF0C\u4E00\u5206\u4E0D\u5DEE");
ok(occ.every((o) => near(o.amount, 160)), "\u6BCF\u6B21 160");
ok(occ[0].date === "2026-08-05" && occ[1].date === "2026-08-12", "\u6BCF\u9694 7 \u5929\u4E00\u6B21");
ok(occ[15].date === "2026-11-18", "\u6700\u540E\u4E00\u6B21\u843D\u5728 11-18");
var odd = store.upsertEntry({
  kind: "expense",
  amount: 1e3,
  date: "2026-08-01",
  categoryId: "c-fun",
  note: "\u5C3E\u5DEE\u6D4B\u8BD5",
  spread: { count: 3, freq: "month", from: "2026-08-01" }
});
var oddOcc = spreadOccurrences(odd);
ok(near(oddOcc.reduce((s, o) => s + o.amount, 0), 1e3), "\u9664\u4E0D\u5C3D\u65F6\u5408\u8BA1\u4ECD\u7136\u7B49\u4E8E\u603B\u989D");
ok(near(oddOcc[2].amount, 333.34), `\u6700\u540E\u4E00\u7B14\u8865\u5C3E\u5DEE 333.34\uFF08\u5B9E\u9645 ${oddOcc[2].amount}\uFF09`);
ok(oddOcc[2].date === "2026-10-01", "\u6309\u6708\u63A8\uFF1A8-01 \u2192 10-01");
var aug = monthAgg(store.data, "2026-08");
ok(near(spreadInMonth(tennis, "2026-08"), 640), `8 \u6708\u644A\u5230 640\uFF08\u5B9E\u9645 ${spreadInMonth(tennis, "2026-08")}\uFF09`);
ok(near(spreadInMonth(tennis, "2026-09"), 800), `9 \u6708\u644A\u5230 800\uFF089 \u6708\u6709 5 \u6B21\uFF1A9/2 9/9 9/16 9/23 9/30\uFF09`);
ok(near(spreadInMonth(tennis, "2026-11"), 480), "11 \u6708\u644A\u5230 480\uFF083 \u6B21\uFF09");
ok(aug.expense >= 640, "8 \u6708\u652F\u51FA\u5305\u542B\u644A\u8FDB\u6765\u7684 640");
var byDay = dayItemsMap(store.data);
var augDays = [...byDay.entries()].filter(([d]) => d.startsWith("2026-08"));
var daySum = augDays.reduce((s, [, items]) => s + items.filter((i) => i.entry.kind === "expense").reduce((a, b) => a + b.amount, 0), 0);
ok(near(daySum, aug.expense), `8 \u6708\u5404\u5929\u52A0\u8D77\u6765 ${daySum.toFixed(2)} = \u6708\u652F\u51FA ${aug.expense.toFixed(2)}`);
ok((byDay.get("2026-08-12") || []).some((i) => i.entry.id === tennis.id), "8/12 \u8FD9\u5929\u6709\u7F51\u7403\u73ED");
ok(!(byDay.get("2026-08-06") || []).some((i) => i.entry.id === tennis.id), "8/6 \u6CA1\u6709\uFF08\u4E0D\u662F\u5929\u5929\u6709\uFF09");
var y = yearAgg(store.data, 2026);
var tennisShare = entryShares(store.data).filter((s) => s.entry.id === tennis.id).reduce((s, x) => s + x.amount, 0);
ok(near(tennisShare, 2560), "\u8DE8\u5230 2026 \u5E74\u7684\u90E8\u5206\u52A0\u8D77\u6765\u8FD8\u662F 2560");
ok(entryShares(store.data).filter((s) => s.entry.id === tennis.id).length === 4, "\u644A\u5230\u4E86 4 \u4E2A\u6708 \u2192 4 \u6761 share");
ok(y.expenseCount >= 2, "\u5E74\u5EA6\u7B14\u6570\u6309\u8BB0\u5F55\u6570\u7B97\uFF0C\u4E0D\u6309\u6B21\u6570\u7B97");
var copy = store.duplicateEntry(tennis.id, "week");
ok(copy.date === "2026-08-12", "\u590D\u5236\u51FA\u6765\u7684\u65E5\u671F\u662F\u4E0B\u5468\u540C\u4E00\u5929");
var _a;
ok(((_a = copy.spread) == null ? void 0 : _a.from) === "2026-08-12", "\u5206\u6B21\u7684\u8D77\u70B9\u4E5F\u8DDF\u7740\u632A\u5230 08-12");
ok(copy.amount === 2560 && copy.mark === "bad", "\u91D1\u989D\u548C\u8BB0\u53F7\u4E00\u8D77\u590D\u5236");
store.deleteEntry(copy.id);
var made = [];
for (let i = 0; i < 16; i++) {
  const d = new Date(2026, 7, 5 + i * 7);
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  made.push(store.upsertEntry({ kind: "expense", amount: 160, date: iso, categoryId: "c-fun", note: "\u7F51\u7403\u8BFE" }).id);
}
var before = store.data.entries.length;
var merged = store.mergeIntoSpread(made, { count: 16, freq: "week", from: "2026-08-05" });
ok(!!merged && merged.amount === 2560, `\u5408\u5E76\u540E\u6574\u7B14 2560\uFF08\u5B9E\u9645 ${merged == null ? void 0 : merged.amount}\uFF09`);
ok(store.data.entries.length === before - 15, "16 \u6761\u53D8\u6210 1 \u6761");
var _a2, _b;
ok(((_a2 = merged.spread) == null ? void 0 : _a2.count) === 16 && ((_b = merged.spread) == null ? void 0 : _b.from) === "2026-08-05", "\u6B21\u6570\u548C\u8D77\u70B9\u5BF9");
ok(near(spreadInMonth(merged, "2026-08"), 640), "\u5408\u5E76\u540E 8 \u6708\u8FD8\u662F\u644A 640\uFF0C\u8D26\u9762\u6CA1\u53D8");
var un = store.unmergeSpread(merged.id);
ok(un === 16, `\u62C6\u56DE 16 \u6761\uFF08\u5B9E\u9645 ${un}\uFF09`);
var flat = store.data.entries.filter((e) => e.note === "\u7F51\u7403\u8BFE");
ok(flat.length === 16, "16 \u6761\u90FD\u5728");
ok(near(flat.reduce((s, e) => s + e.amount, 0), 2560), "\u62C6\u5F00\u540E\u5408\u8BA1\u4ECD\u662F 2560");
ok(flat.every((e) => !e.spread), "\u62C6\u5F00\u540E\u4E0D\u518D\u662F\u5206\u6B21");
var data2 = store.migrate({
  version: 4,
  entries: [
    { id: "s1", kind: "expense", amount: 300, date: "2026-08-01", precision: "day", categoryId: "c-fun", note: "\u5408\u6CD5", spread: { count: 6, freq: "week", from: "2026-08-01" } },
    { id: "s2", kind: "expense", amount: 300, date: "2026-08-01", precision: "day", categoryId: "c-fun", note: "\u6B21\u65701", spread: { count: 1, freq: "week", from: "2026-08-01" } },
    { id: "s3", kind: "expense", amount: 300, date: "2026-08-01", precision: "day", categoryId: "c-fun", note: "\u6B21\u6570\u79BB\u8C31", spread: { count: 9999, freq: "week", from: "2026-08-01" } },
    { id: "s4", kind: "income", amount: 300, date: "2026-08", precision: "month", categoryId: "i-other", note: "\u6536\u5165\u4E0D\u8BE5\u6709", spread: { count: 6, freq: "week", from: "2026-08-01" } },
    { id: "s5", kind: "expense", amount: 300, date: "2026-08-01", precision: "day", categoryId: "c-fun", note: "\u8282\u594F\u4E71\u5199", spread: { count: 4, freq: "hourly", from: "2026-08-01" } }
  ],
  categories: createDefaultData().categories,
  budgets: {},
  services: [],
  settings: createDefaultData().settings
});
var byId = (id) => data2.entries.find((e) => e.id === id);
var _a3;
ok(!!((_a3 = byId("s1")) == null ? void 0 : _a3.spread), "\u5408\u6CD5\u7684\u5206\u6B21\u8BFB\u76D8\u540E\u8FD8\u5728");
var _a4, _b2;
ok(((_b2 = (_a4 = byId("s1")) == null ? void 0 : _a4.spread) == null ? void 0 : _b2.until) === "2026-09-05", "until \u8BFB\u76D8\u65F6\u6309\u6B21\u6570\u91CD\u7B97");
var _a5;
ok(((_a5 = byId("s2")) == null ? void 0 : _a5.spread) === void 0, "1 \u6B21\u7684\u5F53\u6210\u666E\u901A\u8BB0\u5F55");
var _a6;
ok(((_a6 = byId("s3")) == null ? void 0 : _a6.spread) === void 0, "\u6B21\u6570\u8D85\u8303\u56F4\u88AB\u4E22\u6389");
var _a7;
ok(((_a7 = byId("s4")) == null ? void 0 : _a7.spread) === void 0, "\u6536\u5165\u4E0D\u63A5\u53D7\u5206\u6B21");
var _a8, _b3;
ok(((_b3 = (_a8 = byId("s5")) == null ? void 0 : _a8.spread) == null ? void 0 : _b3.freq) === "week", "\u8282\u594F\u5199\u574F\u4E86\u515C\u5E95\u6210\u6BCF\u5468");
console.log(fail.length ? `
${fail.length} \u9879\u5931\u8D25` : "\n\u5168\u90E8\u901A\u8FC7");
process.exit(fail.length ? 1 : 0);
