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
  proto.setText = function(text3) {
    this.textContent = text3;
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
  return external ?? data.workouts;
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
var DEFAULT_ACCOUNTS = [
  { id: "a-boc", name: "\u4E2D\u884C", icon: "\u{1F3E6}" },
  { id: "a-alipay", name: "\u652F\u4ED8\u5B9D", icon: "\u{1F499}" },
  { id: "a-tmall", name: "\u5929\u732B", icon: "\u{1F6CD}\uFE0F" },
  { id: "a-other", name: "\u5176\u4ED6", icon: "\u2728" },
  { id: "a-gold-fund", name: "\u9EC4\u91D1\u57FA\u91D1", icon: "\u{1F947}", invest: true },
  { id: "a-alipay-gold", name: "\u652F\u4ED8\u5B9D\u79EF\u5B58", icon: "\u{1FA99}", invest: true },
  { id: "a-jd-gold", name: "\u4EAC\u4E1C\u79EF\u5B58\u91D1", icon: "\u{1F4E6}", invest: true },
  { id: "a-fund", name: "\u57FA\u91D1", icon: "\u{1F4C8}", invest: true }
];
var DEFAULT_SETTINGS = {
  currency: "\xA5",
  weekStart: 1,
  defaultBudget: 0,
  decimal: 2,
  showIncomeInCalendar: true,
  dailyBudgetHint: true,
  travelPerDay: 180,
  goals: {}
};
var DATA_VERSION = 12;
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
    projects: [],
    trips: [],
    activities: DEFAULT_ACTIVITIES.map((a) => ({ ...a })),
    workouts: [],
    attributableEntryIds: [],
    cards: [],
    accounts: DEFAULT_ACCOUNTS.map((a) => ({ ...a, createdAt: Date.now() })),
    savings: [],
    goods: [],
    goodsCategories: [],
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
  const [y, m3] = key.split("-");
  return { year: Number(y), month: Math.max(0, Number(m3) - 1) };
}
function shiftMonth(key, delta) {
  const { year, month } = parseKey(key);
  const d = new Date(year, month + delta, 1);
  return keyOf(d.getFullYear(), d.getMonth());
}
function isTravelCostCategoryName(name) {
  return /住房|住宿|酒店|宾馆|旅馆|民宿|交通|出行|打车|出租|网约车|机票|火车|高铁|动车|地铁|公交|大巴|客车|加油|停车|过路|差旅|旅行/.test(
    name || ""
  );
}
function isHomeOverheadNote(note) {
  return /房租|水电|电费|水费|物业|燃气|宽带|取暖|有线/.test(note || "");
}
function timestampLabel(d = /* @__PURE__ */ new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function netOfItems(items) {
  let sum2 = 0;
  for (const it of items || []) sum2 += Number(it?.amount) || 0;
  return Math.round(sum2 * 100) / 100;
}
function hasCreditItem(items) {
  return (items || []).some((it) => Number(it?.amount) < -5e-3);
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
function parseItemDate(raw2, base2) {
  const s = (raw2 || "").trim();
  if (!s) return void 0;
  const baseMonth = (base2 || todayISO()).slice(0, 7);
  const baseYear = baseMonth.slice(0, 4);
  const fit = (y, m4, d) => {
    const year = Number(y);
    const month = Number(m4);
    const day = Number(d);
    if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null;
    const iso = `${String(year).padStart(4, "0")}-${pad2(month)}-${pad2(day)}`;
    const probe = /* @__PURE__ */ new Date(iso + "T00:00:00");
    if (!Number.isFinite(probe.getTime()) || todayISO(probe) !== iso) return null;
    return iso;
  };
  let m3 = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (m3) return fit(m3[1], m3[2], m3[3]);
  m3 = /^(\d{1,2})[-/.](\d{1,2})$/.exec(s);
  if (m3) {
    const hit = fit(baseYear, m3[1], m3[2]);
    if (hit && hit.slice(0, 7) > baseMonth) return fit(String(Number(baseYear) - 1), m3[1], m3[2]);
    return hit;
  }
  m3 = /^(\d{1,2})$/.exec(s);
  if (m3) return fit(baseYear, baseMonth.slice(5, 7), m3[1]);
  return null;
}
function gapDays(a, b) {
  const x = (/* @__PURE__ */ new Date(a + "T00:00:00")).getTime();
  const y = (/* @__PURE__ */ new Date(b + "T00:00:00")).getTime();
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 0;
  return Math.round((y - x) / 864e5);
}

// src/store.ts
var FENCE = "```";
var BACKUP_PREFIX = "\u8D26\u672C\u5907\u4EFD-";
var BASIS_KINDS = ["calendar", "active", "count"];
var ACTIVITY_KINDS = ["strength", "cardio", "ball", "other"];
var isDate = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
function normalizeProject(raw2) {
  const refund = Math.round(Number(raw2.refund) * 100) / 100;
  return {
    id: raw2.id,
    name: (raw2.name || "").trim() || "\u672A\u547D\u540D\u4E8B\u9879",
    entryIds: Array.isArray(raw2.entryIds) ? raw2.entryIds.filter((x) => typeof x === "string") : [],
    refund: Number.isFinite(refund) && refund > 0 ? refund : void 0,
    refundDate: isDate(raw2.refundDate) ? raw2.refundDate : void 0,
    note: raw2.note || void 0,
    createdAt: Number(raw2.createdAt) || Date.now()
  };
}
function normalizeTrip(raw2) {
  const legs = Array.isArray(raw2.legs) ? raw2.legs.filter((l) => l && isDate(l.from) && isDate(l.to)).map((l) => {
    const perDay = Math.round(Number(l.perDay) * 100) / 100;
    const days = Math.round(Number(l.days));
    return {
      from: l.from,
      to: l.to < l.from ? l.from : l.to,
      perDay: Number.isFinite(perDay) && perDay >= 0 ? perDay : void 0,
      days: Number.isFinite(days) && days > 0 ? days : void 0,
      place: String(l.place || "").trim() || void 0
    };
  }).sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : 0) : [];
  return {
    id: raw2.id,
    name: (raw2.name || "").trim() || "\u672A\u547D\u540D\u51FA\u5DEE",
    legs,
    entryIds: Array.isArray(raw2.entryIds) ? raw2.entryIds.filter((x) => typeof x === "string") : [],
    incomeEntryIds: Array.isArray(raw2.incomeEntryIds) ? raw2.incomeEntryIds.filter((x) => typeof x === "string") : [],
    note: raw2.note || void 0,
    createdAt: Number(raw2.createdAt) || Date.now()
  };
}
function normalizeService(raw2) {
  const basis = BASIS_KINDS.includes(raw2.basis) ? raw2.basis : "calendar";
  const periods = Array.isArray(raw2.periods) ? raw2.periods.filter((p) => p && isDate(p.from)).map((p) => isDate(p.to) ? { from: p.from, to: p.to } : { from: p.from }).sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : 0) : [];
  return {
    entryId: raw2.entryId,
    basis,
    periods,
    totalCount: typeof raw2.totalCount === "number" && raw2.totalCount > 0 ? Math.round(raw2.totalCount) : void 0,
    target: typeof raw2.target === "number" && raw2.target > 0 ? raw2.target : void 0,
    retiredAt: isDate(raw2.retiredAt) ? raw2.retiredAt : void 0,
    soldPrice: typeof raw2.soldPrice === "number" && raw2.soldPrice > 0 ? raw2.soldPrice : void 0,
    extraEntryIds: Array.isArray(raw2.extraEntryIds) ? raw2.extraEntryIds.filter((x) => typeof x === "string") : void 0,
    createdAt: raw2.createdAt || Date.now()
  };
}
function migrateServices(raw2, entries) {
  const byId = new Map(entries.map((e) => [e.id, e]));
  return raw2.filter((s) => s && typeof s.entryId === "string").map((s) => {
    const item = normalizeService(s);
    const entry = byId.get(s.entryId);
    if (!BASIS_KINDS.includes(s.basis) && entry?.spread && entry.spread.count > 1) {
      item.basis = "count";
      item.totalCount = entry.spread.count;
    }
    return item;
  });
}
function normalizeSpread(raw2, baseDate) {
  if (!raw2) return void 0;
  const count = Math.floor(Number(raw2.count));
  if (!Number.isFinite(count) || count < 2 || count > 999) return void 0;
  const freq = raw2.freq === "day" || raw2.freq === "biweek" || raw2.freq === "month" ? raw2.freq : "week";
  const from = /^\d{4}-\d{2}-\d{2}$/.test(raw2.from || "") ? raw2.from : baseDate.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) return void 0;
  return { count, freq, from, until: spreadDate(from, count - 1, freq) };
}
var ZERO = 5e-3;
function normalizeNetEntry(input) {
  const items = input.items;
  if (!items?.length || !hasCreditItem(items)) return input;
  const sum2 = netOfItems(items);
  if (Math.abs(sum2) < ZERO) return input;
  return { ...input, kind: sum2 > 0 ? "expense" : "income", amount: Math.abs(sum2) };
}
function autoNoteOf(items) {
  const named = items.filter((it) => (it.note || "").trim());
  if (named.length === 1) return named[0].note.trim();
  if (named.length > 1) return `${named[0].note.trim()} \u7B49 ${named.length} \u9879`;
  return `${items.length} \u9879\u96F6\u788E`;
}
function itemsFromRecords(list) {
  const out = [];
  const days = new Set(list.map((e) => e.precision === "day" ? e.date : ""));
  const keepDay = days.size > 1;
  for (const e of list) {
    if (e.items?.length) {
      for (const it of e.items) {
        const one2 = { note: it.note, amount: it.amount };
        const d = it.date || (keepDay && e.precision === "day" ? e.date : void 0);
        if (d) one2.date = d;
        out.push(one2);
      }
      continue;
    }
    const net = e.temp && e.resale && e.resale > 0 ? Math.round((e.amount - e.resale) * 100) / 100 : e.amount;
    const one = { note: e.note, amount: Math.round((e.kind === "income" ? -net : net) * 100) / 100 };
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
    const raw2 = await this.readRaw();
    this.hydrated = true;
    if (raw2 == null) {
      this.data = createDefaultData();
      this.notify();
      return;
    }
    const parsed2 = this.parseContent(raw2);
    if (parsed2) {
      const migrated = this.migrate(parsed2);
      this.data = migrated;
      if ((parsed2.version || 0) !== DATA_VERSION) {
        await this.backup("\u5347\u7EA7\u524D");
        await this.writeNow();
      }
    } else if (raw2.trim().length > 0) {
      await this.backup("\u65E0\u6CD5\u89E3\u6790");
      new Notice("\u8D26\u672C\u6587\u4EF6\u8BFB\u4E0D\u51FA\u6765\uFF0C\u5DF2\u53E6\u5B58\u4E3A\u300C\u8D26\u672C\u5907\u4EFD-\u65E0\u6CD5\u89E3\u6790\u300D\uFF0C\u539F\u6587\u4EF6\u4FDD\u6301\u4E0D\u52A8\u3002", 12e3);
      this.data = createDefaultData();
    } else {
      this.data = createDefaultData();
    }
    this.notify();
  }
  parseContent(raw2) {
    const fence = raw2.match(/```(?:json)?\s*\r?\n([\s\S]*?)\r?\n```/);
    const candidates = [fence ? fence[1] : "", raw2.trim().startsWith("{") ? raw2.trim() : ""];
    for (const c of candidates) {
      if (!c) continue;
      try {
        const parsed2 = JSON.parse(c);
        if (parsed2 && typeof parsed2 === "object" && Array.isArray(parsed2.entries)) return parsed2;
      } catch {
      }
    }
    return null;
  }
  migrate(raw2) {
    const data = {
      version: DATA_VERSION,
      entries: Array.isArray(raw2.entries) ? raw2.entries : [],
      categories: Array.isArray(raw2.categories) && raw2.categories.length ? raw2.categories : createDefaultData().categories,
      budgets: raw2.budgets && typeof raw2.budgets === "object" ? raw2.budgets : {},
      // 超支原因：老账本没有这一层，空着就行。下面会按超支与否清一遍
      budgetNotes: raw2.budgetNotes && typeof raw2.budgetNotes === "object" ? raw2.budgetNotes : {},
      // 已经跳过结算的月份，老账本没有这一层
      budgetSkip: raw2.budgetSkip && typeof raw2.budgetSkip === "object" ? raw2.budgetSkip : {},
      services: Array.isArray(raw2.services) ? migrateServices(raw2.services, raw2.entries || []) : [],
      // 事项：老账本没有这一层。指向已删记录的成员引用在下面统一清
      projects: Array.isArray(raw2.projects) ? raw2.projects.filter((p) => p && typeof p.id === "string").map((p) => normalizeProject(p)) : [],
      // 出差报销单：老账本没有这一层，空表。垫付 / 到账的引用同样在下面清
      trips: Array.isArray(raw2.trips) ? raw2.trips.filter((t) => t && typeof t.id === "string").map((t) => normalizeTrip(t)) : [],
      // 字段不存在 = 老数据，给一套默认；字段在但是空的 = 你自己删光了，别给塞回来
      activities: Array.isArray(raw2.activities) ? raw2.activities.filter((a) => a && a.id && a.name).map((a) => ({ ...a, kind: ACTIVITY_KINDS.includes(a.kind) ? a.kind : "other" })) : DEFAULT_ACTIVITIES.map((a) => ({ ...a })),
      workouts: Array.isArray(raw2.workouts) ? raw2.workouts.filter((w) => w && w.date && typeof w.minutes === "number" && w.activityId).map((w) => ({ ...w, month: w.month || monthKeyOf(w.date), minutes: Math.max(0, Math.round(w.minutes)), createdAt: w.createdAt || Date.now() })) : [],
      habits: Array.isArray(raw2.habits) ? raw2.habits.filter((h) => h && h.id && h.name) : DEFAULT_HABITS.map((h) => ({ ...h })),
      habitLogs: Array.isArray(raw2.habitLogs) ? raw2.habitLogs.filter((l) => l && l.date && Array.isArray(l.habitIds)).map((l) => ({ date: l.date, habitIds: l.habitIds })) : [],
      daily: Array.isArray(raw2.daily) ? raw2.daily.filter((d) => d && d.date).map((d) => ({ date: d.date, focus: Array.isArray(d.focus) ? d.focus.slice(0, 3) : [], line: d.line || void 0 })) : [],
      // 字段不存在 = 老账本，下面按已有打卡推断；存在但空 = 你自己清空了，别塞回来
      attributableEntryIds: Array.isArray(raw2.attributableEntryIds) ? raw2.attributableEntryIds.filter((x) => typeof x === "string") : [],
      // 储值卡：老账本没有这一层，走空数组（真正的清洗在 readData 里做，那儿能拿到今天）
      cards: Array.isArray(raw2.cards) ? raw2.cards : [],
      // 放钱的地方：字段不存在 = 老账本，给一套默认（中行/支付宝/天猫/其他 + 几个投资）；
      // 存在但是空的 = 你自己删光了，别给塞回来
      accounts: Array.isArray(raw2.accounts) ? raw2.accounts.filter((a) => a && a.id && a.name).map((a) => ({
        id: a.id,
        name: String(a.name).trim(),
        icon: a.icon || void 0,
        // 投资标记：漏了这一行，重载一次就变成「普通卡」，总储蓄凭空多出一笔
        invest: a.invest === true ? true : void 0,
        archived: a.archived === true ? true : void 0,
        createdAt: Number(a.createdAt) || Date.now()
      })) : DEFAULT_ACCOUNTS.map((a) => ({ ...a, createdAt: Date.now() })),
      // 储蓄快照：老账本没有这一层，空着就行
      savings: Array.isArray(raw2.savings) ? raw2.savings : [],
      // 物品：老账本没有这一层，空着就行（真正的清洗在下面逐字段重建）
      goods: Array.isArray(raw2.goods) ? raw2.goods : [],
      // 物品分类：和收支分类一样是独立对象，改名靠 id 同步；老账本先给空表
      goodsCategories: Array.isArray(raw2.goodsCategories) ? raw2.goodsCategories : [],
      settings: Object.assign({}, DEFAULT_SETTINGS, raw2.settings || {})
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
    data.goodsCategories = data.goodsCategories.filter((c) => c && typeof c === "object").map((c) => {
      const src = c;
      return {
        id: src.id || uid("gc"),
        name: String(src.name || "").trim(),
        color: src.color || "#9AA0A6",
        icon: src.icon || void 0,
        // 单位：分类定单位，记录跟着走
        unit: String(src.unit || "").trim() || void 0,
        archived: src.archived === true ? true : void 0
      };
    }).filter((c) => !!c.name);
    const goodsCatIds = new Set(data.goodsCategories.map((c) => c.id));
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
          note: typeof it?.note === "string" ? it.note.trim() : "",
          amount: Math.round(Number(it?.amount) * 100) / 100
        };
        const day = precision === "day" ? parseItemDate(String(it?.date || ""), date) : void 0;
        if (typeof day === "string" && day !== date) one.date = day;
        return one;
      }).filter((it) => Number.isFinite(it.amount) && Math.abs(it.amount) >= ZERO) : void 0;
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
        // 出差待报销：漏了这行，重载一次垫付又变回支出，当月账单凭空多一截
        pendingReimb: kind === "expense" && e.pendingReimb === true ? true : void 0,
        createdAt: e.createdAt || Date.now(),
        updatedAt: e.updatedAt || e.createdAt || Date.now()
      };
    });
    const alive = new Set(data.entries.map((e) => e.id));
    const entryById = new Map(data.entries.map((e) => [e.id, e]));
    data.services = data.services.filter((s) => alive.has(s.entryId));
    const claimed = /* @__PURE__ */ new Set();
    data.projects = data.projects.map((p) => {
      const ids = p.entryIds.filter((id) => alive.has(id) && !claimed.has(id));
      ids.forEach((id) => claimed.add(id));
      return { ...p, entryIds: ids };
    });
    const claimedAdvance = /* @__PURE__ */ new Set();
    const claimedIncome = /* @__PURE__ */ new Set();
    data.trips = data.trips.map((t) => {
      const costs = t.entryIds.filter((id) => {
        const e = entryById.get(id);
        return !!e && e.kind === "expense" && !claimedAdvance.has(id);
      });
      costs.forEach((id) => claimedAdvance.add(id));
      const incomes = t.incomeEntryIds.filter((id) => {
        const e = entryById.get(id);
        return !!e && e.kind === "income" && !claimedIncome.has(id);
      });
      incomes.forEach((id) => claimedIncome.add(id));
      return { ...t, entryIds: costs, incomeEntryIds: incomes };
    });
    if (!Array.isArray(raw2.attributableEntryIds)) {
      const seeded = /* @__PURE__ */ new Set();
      for (const w of data.workouts) if (w.serviceEntryId && alive.has(w.serviceEntryId)) seeded.add(w.serviceEntryId);
      data.attributableEntryIds = [...seeded];
      for (const s of data.services) {
        if (seeded.has(s.entryId) && s.basis === "calendar") s.basis = "active";
      }
    }
    data.attributableEntryIds = data.attributableEntryIds.filter((id) => alive.has(id));
    data.cards = (Array.isArray(raw2.cards) ? raw2.cards : []).map((c) => {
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
    const accountIds = new Set(data.accounts.map((a) => a.id));
    data.savings = (Array.isArray(raw2.savings) ? raw2.savings : []).map((s) => {
      const src = s || {};
      const date = isDate(src.date) ? src.date : "";
      const lines = Array.isArray(src.lines) ? src.lines.filter((l) => l && accountIds.has(l.accountId)).map((l) => ({ accountId: l.accountId, amount: Math.round(Number(l.amount) * 100) / 100 })).filter((l) => Number.isFinite(l.amount)) : [];
      const investIn = Math.round(Number(src.investIn) * 100) / 100;
      return {
        id: src.id || uid("sv"),
        date,
        month: monthKeyOf(date),
        lines,
        investIn: Number.isFinite(investIn) && investIn !== 0 ? investIn : void 0,
        note: (src.note || "").replace(/[\r\n]+/g, " ").trim() || void 0,
        createdAt: Number(src.createdAt) || Date.now(),
        updatedAt: Number(src.updatedAt) || Number(src.createdAt) || Date.now()
      };
    }).filter((s) => !!s.date).sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
    data.goods = (Array.isArray(raw2.goods) ? raw2.goods : []).map((g2) => {
      const src = g2 || {};
      const amount = Math.round(Number(src.amount) * 1e3) / 1e3;
      const price = Math.round(Number(src.price) * 100) / 100;
      const name = String(src.name || "").trim();
      const unit = String(src.unit || "").trim();
      const entryId = typeof src.entryId === "string" && alive.has(src.entryId) ? src.entryId : void 0;
      const items = entryId ? entryById.get(entryId)?.items : void 0;
      const itemIndex = items && typeof src.itemIndex === "number" && Number.isInteger(src.itemIndex) && src.itemIndex >= 0 && src.itemIndex < items.length ? src.itemIndex : void 0;
      return {
        id: src.id || uid("g"),
        name,
        amount: Number.isFinite(amount) && amount > 0 ? amount : 0,
        // 单位没写就记成「份」：比价靠它分组，空着等于每次都是新物品
        unit: unit || "\u4EFD",
        price: Number.isFinite(price) && price >= 0 ? price : 0,
        date: isDate(src.date) ? src.date : "",
        entryId,
        itemIndex,
        // 分类被删了就当未分类 —— 比留一个查不到的 id 强（界面会显示成空白）
        categoryId: typeof src.categoryId === "string" && goodsCatIds.has(src.categoryId) ? src.categoryId : void 0,
        icon: src.icon || void 0,
        note: (src.note || "").replace(/[\r\n]+/g, " ").trim() || void 0,
        createdAt: Number(src.createdAt) || Date.now(),
        updatedAt: Number(src.updatedAt) || Number(src.createdAt) || Date.now()
      };
    }).filter((g2) => !!g2.name && !!g2.date && g2.amount > 0).sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
    for (const cat of data.goodsCategories) {
      if (cat.unit) continue;
      const list = data.goods.filter((g2) => g2.categoryId === cat.id);
      const latest = list[list.length - 1];
      if (latest) cat.unit = latest.unit;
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
      const text3 = typeof v === "string" ? v.replace(/[\r\n]+/g, " ").trim() : "";
      if (text3) budgetNotes[k] = text3.slice(0, 200);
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
        } catch {
        }
      }
    }
  }
  /** 外部修改（比如同步）后重新载入 */
  async reloadFromDisk() {
    const raw2 = await this.readRaw();
    if (raw2 == null) return;
    const parsed2 = this.parseContent(raw2);
    if (parsed2) {
      this.data = this.migrate(parsed2);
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
    let raw2 = await attempt();
    if (raw2 == null) {
      await new Promise((r) => window.setTimeout(r, 150));
      raw2 = await attempt();
    }
    return raw2;
  }
  shouldReload(path) {
    return !this.writing && this.saveTimer === null && normalizePath(path) === this.path;
  }
  /* ---------------- 备份 ---------------- */
  async backup(tag = "\u624B\u52A8") {
    const raw2 = await this.readRaw();
    if (!raw2 || !raw2.trim()) return null;
    const dataFolder = this.path.split("/").slice(0, -1).join("/");
    const folder = (this.plugin.settings.backupFolder || "").trim() || dataFolder;
    const d = /* @__PURE__ */ new Date();
    const p22 = (n) => String(n).padStart(2, "0");
    const stamp = `${d.getFullYear()}-${p22(d.getMonth() + 1)}-${p22(d.getDate())}-${p22(d.getHours())}-${p22(d.getMinutes())}-${p22(d.getSeconds())}`;
    const base2 = `${BACKUP_PREFIX}${tag}-${stamp}`;
    const folderPath = normalizePath(folder);
    try {
      let full = normalizePath(`${folder ? folderPath + "/" : ""}${base2}.md`);
      for (let i = 2; await this.app.vault.adapter.exists(full) && i < 100; i++) {
        full = normalizePath(`${folder ? folderPath + "/" : ""}${base2}-${i}.md`);
      }
      await this.app.vault.create(full, raw2);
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
  /** 外部模块（食物开销联动）改完 data 之后调一下，落盘 + 重绘 */
  markChanged() {
    this.touch();
  }
  /* ---------------- 记录 ---------------- */
  upsertEntry(raw2, opts = {}) {
    const now = Date.now();
    const input = normalizeNetEntry(raw2);
    const precision = input.kind === "income" ? input.date.length === 7 ? "month" : "day" : "day";
    const date = precision === "month" ? input.date.slice(0, 7) : input.date.length >= 10 ? input.date.slice(0, 10) : input.date.slice(0, 7) + "-01";
    const icon = (input.icon || "").trim();
    const memo = (input.memo || "").replace(/[\r\n]+/g, " ").trim();
    const markInput = input.mark;
    const markOf = () => {
      if (markInput === "bad") return input.kind === "expense" ? "bad" : void 0;
      if (markInput === "lucky") return input.kind === "income" ? "lucky" : void 0;
      return void 0;
    };
    const existing = input.id ? this.data.entries.find((e) => e.id === input.id) : void 0;
    const categoryId = input.categoryId ? this.categoryForKind(input.categoryId, input.kind) : input.categoryId;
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
    const pendingOf = (prev) => {
      if (input.kind !== "expense") return void 0;
      if (input.pendingReimb === void 0) return prev;
      return input.pendingReimb === true ? true : void 0;
    };
    const resaleOf = (prev, temp) => {
      if (input.kind !== "expense" || !temp) return void 0;
      const raw3 = input.resale === void 0 ? prev : input.resale;
      const v = Math.round(Number(raw3 ?? 0) * 100) / 100;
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
      const raw3 = input.cardBonus === void 0 ? keep : input.cardBonus;
      const v = Math.round(Number(raw3) * 100) / 100;
      return v > 0 ? v : void 0;
    };
    const itemsOf = (prev) => {
      if (input.items === void 0) return prev;
      const list = [];
      for (const it of input.items) {
        const v = Math.round(Number(it?.amount) * 100) / 100;
        if (!Number.isFinite(v) || Math.abs(v) < ZERO) continue;
        const one = { note: (it?.note || "").trim(), amount: v };
        const day = precision === "day" ? parseItemDate(String(it?.date || ""), date) : void 0;
        if (typeof day === "string" && day !== date) one.date = day;
        list.push(one);
      }
      return list.length ? list : void 0;
    };
    const spreadOf = (prev) => {
      if (input.kind !== "expense" || precision !== "day") return void 0;
      if (input.spread !== void 0) return normalizeSpread(input.spread, date);
      if (!prev) return void 0;
      const followDate = prev.from === (existing?.date || "").slice(0, 10);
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
        categoryId,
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
        pendingReimb: pendingOf(existing.pendingReimb),
        updatedAt: now
      });
      this.pruneGoodsOfEntry(existing);
      this.reconcileTrips(existing);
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
      categoryId,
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
      pendingReimb: pendingOf(void 0),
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
   * 标 / 取消「出差待报销」。
   *
   * 只动这一个字段，所以不走 upsertEntry —— 那条路会把没传的字段（名称、备注、记号）
   * 一并重写，右键点一下就把备注抹了。
   */
  setPendingReimb(id, on) {
    const e = this.data.entries.find((x) => x.id === id);
    if (!e || e.kind !== "expense") return false;
    const next = on ? true : void 0;
    if (e.pendingReimb === next) return false;
    e.pendingReimb = next;
    e.updatedAt = Date.now();
    this.touch();
    return true;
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
    if (!delta || !e.items?.length) return;
    e.items = e.items.map((it) => it.date ? { ...it, date: addDays(it.date, delta) } : it);
  }
  deleteEntry(id) {
    const idx = this.data.entries.findIndex((e) => e.id === id);
    if (idx >= 0) {
      this.data.entries.splice(idx, 1);
      this.data.services = this.data.services.filter((s) => s.entryId !== id);
      this.detachFromProjects([id]);
      this.detachFromTrips([id]);
      this.touch();
    }
  }
  /** 明细改短之后，物品里指向越界下标的那几格清掉（线还留着，退回对整笔） */
  pruneGoodsOfEntry(entry) {
    const n = entry.items?.length || 0;
    for (const g2 of this.data.goods) {
      if (g2.entryId !== entry.id || g2.itemIndex === void 0) continue;
      if (!(g2.itemIndex >= 0 && g2.itemIndex < n)) g2.itemIndex = void 0;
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
        const raw2 = patch.date.length === 7 ? `${patch.date}-01` : patch.date.slice(0, 10);
        const date = e.kind === "income" ? raw2.slice(0, 7) : raw2;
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
      const base2 = e.date.length === 7 ? `${e.date}-01` : e.date;
      const d = /* @__PURE__ */ new Date(`${base2}T00:00:00`);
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
    const set = new Set(ids);
    const [y, m3] = month.split("-").map(Number);
    if (!y || !m3) return 0;
    const lastDay = new Date(y, m3, 0).getDate();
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
        if (e.items?.length) {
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
    const before = this.data.entries.length;
    this.data.entries = this.data.entries.filter((e) => !set.has(e.id));
    const gone = before - this.data.entries.length;
    if (gone) {
      this.data.services = this.data.services.filter((s) => !set.has(s.entryId));
      this.detachFromProjects(set);
      this.detachFromTrips(set);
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
    const itemShift = src.precision === "day" ? gapDays(src.date.slice(0, 10), nextDate) : 0;
    const copy = {
      id: uid("e"),
      kind: src.kind,
      amount: src.amount,
      date: src.precision === "month" ? src.date : nextDate,
      month: monthKeyOf(src.precision === "month" ? src.date : nextDate),
      precision: src.precision,
      categoryId: src.categoryId,
      note: src.note,
      // 明细跟着走：复制一笔「早饭+奶茶」的账，明细当然也是这几项
      items: src.items ? src.items.map((it) => it.date && itemShift ? { ...it, date: addDays(it.date, itemShift) } : { ...it }) : void 0,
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
      // 下个月再垫一笔同样的：还是待报销，别因为复制就变回普通支出
      pendingReimb: src.pendingReimb,
      createdAt: now,
      updatedAt: now
    };
    this.data.entries.push(copy);
    this.touch();
    return copy;
  }
  /* ---------------- 放钱的地方 / 储蓄快照 ---------------- */
  account(id) {
    return this.data.accounts.find((a) => a.id === id);
  }
  addAccount(input) {
    const account = {
      id: uid("acc"),
      name: (input.name || "").trim() || "\u65B0\u8D26\u6237",
      icon: (input.icon || "").trim() || void 0,
      invest: input.invest ? true : void 0,
      createdAt: Date.now()
    };
    this.data.accounts.push(account);
    this.touch();
    return account;
  }
  updateAccount(id, patch) {
    const a = this.data.accounts.find((x) => x.id === id);
    if (!a) return;
    if (patch.name !== void 0) a.name = patch.name.trim() || a.name;
    if (patch.icon !== void 0) a.icon = patch.icon.trim() || void 0;
    if (patch.invest !== void 0) a.invest = patch.invest ? true : void 0;
    if (patch.archived !== void 0) a.archived = patch.archived ? true : void 0;
    this.touch();
  }
  /**
   * 删账户：历史快照里它的那一行也一起删掉（否则那笔钱永远算在总储蓄里，又没名字可看）。
   * 只是不想再填它、但历史要留住的话，用 archived。
   */
  deleteAccount(id) {
    this.data.accounts = this.data.accounts.filter((a) => a.id !== id);
    for (const s of this.data.savings) {
      const before = s.lines.length;
      s.lines = s.lines.filter((l) => l.accountId !== id);
      if (s.lines.length !== before) s.updatedAt = Date.now();
    }
    this.touch();
  }
  snapshot(id) {
    return this.data.savings.find((s) => s.id === id);
  }
  /** 上一次快照（按日期）。新建一次时用它预填余额 */
  lastSnapshot(before) {
    const list = this.data.savings.slice().sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
    const pool3 = before ? list.filter((s) => s.date < before) : list;
    return pool3[pool3.length - 1];
  }
  /**
   * 记一次储蓄（或改某一次）。
   *
   * 这里**不动 entries**：储蓄快照记的是「那天一共有多少钱」，和流水是两回事。
   * 把工资再记一遍只会让收入翻倍，所以只在两处各记各的。
   */
  upsertSnapshot(input) {
    const now = Date.now();
    const date = isDate(input.date) ? input.date : todayISO();
    const lines = input.lines.map((l) => ({ accountId: l.accountId, amount: Math.round(Number(l.amount) * 100) / 100 })).filter((l) => l.accountId && Number.isFinite(l.amount));
    const investIn = Math.round(Number(input.investIn) * 100) / 100;
    const patch = {
      date,
      month: monthKeyOf(date),
      lines,
      investIn: Number.isFinite(investIn) && investIn !== 0 ? investIn : void 0,
      note: (input.note || "").replace(/[\r\n]+/g, " ").trim() || void 0,
      updatedAt: now
    };
    const existing = input.id ? this.data.savings.find((s) => s.id === input.id) : void 0;
    if (existing) {
      Object.assign(existing, patch);
      this.touch();
      return existing;
    }
    const snap = { id: uid("sv"), ...patch, createdAt: now };
    this.data.savings.push(snap);
    this.data.savings.sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
    this.touch();
    return snap;
  }
  deleteSnapshot(id) {
    this.data.savings = this.data.savings.filter((s) => s.id !== id);
    this.touch();
  }
  /* ---------------- 物品（比单价） ---------------- */
  goodsById(id) {
    return this.data.goods.find((g2) => g2.id === id);
  }
  /** 整笔支出对应的物品记录（分项记的那些不算 —— 它们各管一项） */
  goodsOfEntry(entryId) {
    return this.data.goods.find((g2) => g2.entryId === entryId && g2.itemIndex === void 0);
  }
  /** 这条支出的某一项明细对应的物品记录 */
  goodsOfEntryItem(entryId, itemIndex) {
    if (!Number.isInteger(itemIndex) || itemIndex < 0) return void 0;
    return this.data.goods.find((g2) => g2.entryId === entryId && g2.itemIndex === itemIndex);
  }
  /** 这条支出已经记过的各项：key 是明细下标 */
  goodsOfEntryItems(entryId) {
    const map = /* @__PURE__ */ new Map();
    for (const g2 of this.data.goods) {
      if (g2.entryId === entryId && g2.itemIndex !== void 0) map.set(g2.itemIndex, g2);
    }
    return map;
  }
  /**
   * 同一个物品、同一个单位的上一次购买（日期早于 before）。
   *
   * 比价只和「单位一样」的那几次比：450ml 和 0.45L 在账本里是两串数，
   * 硬换算只会把人的记法改掉，不如分串记 —— 界面上说清楚「单位不同就不比」。
   */
  lastGoods(name, unit, before, excludeId) {
    const n = name.trim();
    const u = unit.trim();
    if (!n || !u) return void 0;
    const pool3 = this.data.goods.filter((g2) => g2.name === n && g2.unit === u && g2.id !== excludeId).filter((g2) => !before || g2.date < before).sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
    return pool3[pool3.length - 1];
  }
  /** 同一分类里上一次同单位 —— 单价按类比，换个牌子也还比得了 */
  lastGoodsOfCategory(categoryId, unit, before, excludeId) {
    const u = unit.trim();
    if (!categoryId || !u) return void 0;
    const pool3 = this.data.goods.filter((g2) => g2.categoryId === categoryId && g2.unit === u && g2.id !== excludeId).filter((g2) => !before || g2.date < before).sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
    return pool3[pool3.length - 1];
  }
  /** 名称输入框的建议：记过的东西 + 它最近一次用的单位，最近买过的排前面 */
  goodsNames() {
    const map = /* @__PURE__ */ new Map();
    for (const g2 of this.data.goods) {
      const one = map.get(g2.name);
      if (!one) map.set(g2.name, { name: g2.name, unit: g2.unit, count: 1, last: g2.date });
      else {
        one.count++;
        if (g2.date >= one.last) {
          one.unit = g2.unit;
          one.last = g2.date;
        }
      }
    }
    return [...map.values()].sort((a, b) => a.last === b.last ? b.count - a.count : a.last < b.last ? 1 : -1);
  }
  /**
   * 记一次物品（或改某一次）。
   *
   * 只写 goods，**不动 entries** —— 从支出收编过来的那条支出还在，这边只是多留一对
   * 「容量 / 价格」，用来算单价。容量算不出来（0 或负数）就不存，返回 null 让弹窗提示。
   */
  upsertGoods(input) {
    const now = Date.now();
    const name = (input.name || "").trim();
    let unit = (input.unit || "").trim() || "\u4EFD";
    const amount = Math.round(Number(input.amount) * 1e3) / 1e3;
    const price = Math.round(Number(input.price) * 100) / 100;
    if (!name) return null;
    if (!(Number.isFinite(amount) && amount > 0)) return null;
    if (!(Number.isFinite(price) && price >= 0)) return null;
    const date = isDate(input.date) ? input.date : todayISO();
    const existing = input.id ? this.data.goods.find((g2) => g2.id === input.id) : void 0;
    const entryId = input.entryId === null ? void 0 : input.entryId !== void 0 ? input.entryId : existing?.entryId;
    const wantedCategory = input.categoryId === null ? void 0 : input.categoryId !== void 0 ? input.categoryId : existing?.categoryId;
    const category = wantedCategory ? this.data.goodsCategories.find((c) => c.id === wantedCategory) : void 0;
    if (category) {
      if (!category.unit) category.unit = unit;
      else if (!existing || existing.unit === category.unit || existing.categoryId !== category.id) unit = category.unit;
    }
    const linkedEntry = entryId ? this.data.entries.find((e) => e.id === entryId) : void 0;
    const rawItem = input.itemIndex === null ? void 0 : input.itemIndex !== void 0 ? input.itemIndex : existing?.itemIndex;
    const itemIndex = rawItem !== void 0 && linkedEntry?.items && Number.isInteger(rawItem) && rawItem >= 0 && rawItem < linkedEntry.items.length ? rawItem : void 0;
    const patch = {
      name,
      amount,
      unit,
      price,
      date,
      // 线断了，明细下标也跟着没意义
      entryId: linkedEntry ? linkedEntry.id : void 0,
      itemIndex,
      categoryId: category?.id,
      icon: (input.icon || "").trim() || void 0,
      note: (input.note || "").replace(/[\r\n]+/g, " ").trim() || void 0,
      updatedAt: now
    };
    if (patch.entryId) {
      for (const g2 of this.data.goods) {
        if (g2.id !== existing?.id && g2.entryId === patch.entryId && g2.itemIndex === patch.itemIndex) {
          g2.entryId = void 0;
          g2.itemIndex = void 0;
        }
      }
    }
    if (existing) {
      Object.assign(existing, patch);
      this.touch();
      return existing;
    }
    const one = { id: uid("g"), ...patch, createdAt: now };
    this.data.goods.push(one);
    this.data.goods.sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
    this.touch();
    return one;
  }
  /** 删一次物品记录。挂着的支出不动 —— 那是账本里的钱，和比价是两件事 */
  deleteGoods(id) {
    this.data.goods = this.data.goods.filter((g2) => g2.id !== id);
    this.touch();
  }
  /* ---------------- 物品分类 ---------------- */
  goodsCategory(id) {
    return this.data.goodsCategories.find((c) => c.id === id);
  }
  goodsCategoriesOf(includeArchived = false) {
    return this.data.goodsCategories.filter((c) => includeArchived || !c.archived);
  }
  addGoodsCategory(name, color = "#8FA6C0", icon = "\u2728", unit = "") {
    const cat = { id: uid("gc"), name: name.trim() || "\u65B0\u5206\u7C7B", color, icon };
    const u = unit.trim();
    if (u) cat.unit = u;
    this.data.goodsCategories.push(cat);
    this.touch();
    return cat;
  }
  /** 改名 / 换色 / 换图标 / 归档。记录挂的是 id，改名自动同步 */
  updateGoodsCategory(id, patch) {
    const cat = this.goodsCategory(id);
    if (!cat) return;
    Object.assign(cat, patch);
    this.touch();
  }
  /** 这一类下面记了几次（不是几种物品） */
  countGoodsOfCategory(id) {
    return this.data.goods.filter((g2) => g2.categoryId === id).length;
  }
  /**
   * 删一个物品分类。下面的记录不删，只变回「未分类」——
   * 物品页本来就是价格档案，不该为了删一个分类把历史价格也删掉。
   * 返回有多少条记录被放回未分类。
   */
  deleteGoodsCategory(id) {
    let n = 0;
    for (const g2 of this.data.goods) {
      if (g2.categoryId === id) {
        g2.categoryId = void 0;
        g2.updatedAt = Date.now();
        n++;
      }
    }
    const idx = this.data.goodsCategories.findIndex((c) => c.id === id);
    if (idx >= 0) this.data.goodsCategories.splice(idx, 1);
    this.touch();
    return n;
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
    this.absorbProjects(keep.id, gone);
    this.absorbTrips(keep.id, gone);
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
    if (items.some((it) => Math.abs(it.amount) < ZERO)) return null;
    const total = netOfItems(items);
    const signed = hasCreditItem(items);
    const nextKind = signed ? total > 0 ? "expense" : "income" : kind;
    if (nextKind !== kind) return null;
    const amount = signed ? Math.abs(total) : total;
    picked.sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
    const keep = picked[0];
    const rest = picked.slice(1);
    const rawDate = patch.date && patch.date.length >= 7 ? patch.date : picked[picked.length - 1].date;
    const precision = signed ? "day" : kind === "income" ? "month" : "day";
    const date = precision === "month" ? rawDate.slice(0, 7) : rawDate.slice(0, 10);
    keep.amount = amount;
    keep.date = date;
    keep.month = monthKeyOf(date);
    keep.precision = precision;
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
    this.absorbProjects(keep.id, gone);
    this.absorbTrips(keep.id, gone);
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
    const owner = this.projectOfEntry(id);
    if (owner) {
      owner.entryIds.splice(owner.entryIds.indexOf(id), 1, ...made2.map((m3) => m3.id));
    }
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
  /* ---------------- 事项（跨天的一串支出 + 报销） ---------------- */
  /** 这笔记录归在哪个事项里。一笔最多一个 */
  projectOfEntry(entryId) {
    return this.data.projects.find((p) => p.entryIds.includes(entryId));
  }
  /** 从所有事项里摘掉这些记录（删记录、并账、拆账之后调用） */
  detachFromProjects(ids) {
    const gone = new Set(ids);
    for (const p of this.data.projects) {
      if (p.entryIds.some((id) => gone.has(id))) p.entryIds = p.entryIds.filter((id) => !gone.has(id));
    }
  }
  /**
   * 几条并成一条之后，事项的归属跟着并过去：
   * 载体本来就在某个事项里就不动；不在的话，被并掉的几笔如果同属一个事项，就把它归进去。
   * 分属多个事项时不猜 —— 只把已经删掉的成员摘掉，免得一条记录同时挂在两件事上。
   */
  absorbProjects(keepId, goneIds) {
    const gone = new Set(goneIds);
    const owners = /* @__PURE__ */ new Set();
    for (const p of this.data.projects) {
      if (p.entryIds.some((id) => gone.has(id))) owners.add(p.id);
    }
    this.detachFromProjects(gone);
    if (owners.size !== 1 || this.projectOfEntry(keepId)) return;
    this.data.projects.find((p) => owners.has(p.id))?.entryIds.push(keepId);
  }
  addProject(input) {
    const project = {
      id: uid("pj"),
      name: (input.name || "").trim() || "\u672A\u547D\u540D\u4E8B\u9879",
      entryIds: [],
      refund: typeof input.refund === "number" && input.refund > 0 ? Math.round(input.refund * 100) / 100 : void 0,
      refundDate: isDate(input.refundDate) ? input.refundDate : void 0,
      note: (input.note || "").trim() || void 0,
      createdAt: Date.now()
    };
    this.data.projects.push(project);
    this.setProjectEntries(project.id, input.entryIds || [], { silent: true });
    this.touch();
    return project;
  }
  /** 保存事项本身。成员单独用 setProjectEntries，免得一次改备注把挑好的记录冲掉 */
  updateProject(id, patch) {
    const p = this.data.projects.find((x) => x.id === id);
    if (!p) return void 0;
    p.name = (patch.name || "").trim() || p.name;
    p.refund = typeof patch.refund === "number" && patch.refund > 0 ? Math.round(patch.refund * 100) / 100 : void 0;
    p.refundDate = isDate(patch.refundDate) ? patch.refundDate : void 0;
    p.note = (patch.note || "").trim() || void 0;
    this.touch();
    return p;
  }
  /**
   * 整份替换成员。一笔记录只归一个事项 —— 挑中了别的事项里的记录就挪过来，不复制。
   * 不存在的记录直接丢掉，顺序按传进来的来。
   */
  setProjectEntries(projectId, entryIds, opts = {}) {
    const p = this.data.projects.find((x) => x.id === projectId);
    if (!p) return 0;
    const alive = new Set(this.data.entries.map((e) => e.id));
    const kept = [...new Set(entryIds)].filter((id) => alive.has(id));
    for (const other of this.data.projects) {
      if (other.id !== projectId) other.entryIds = other.entryIds.filter((id) => !kept.includes(id));
    }
    p.entryIds = kept;
    if (!opts.silent) this.touch();
    return kept.length;
  }
  deleteProject(id) {
    const before = this.data.projects.length;
    this.data.projects = this.data.projects.filter((p) => p.id !== id);
    if (this.data.projects.length !== before) this.touch();
  }
  /** 把一笔记录从它所在的事项里摘出来（记录本身留着） */
  removeFromProject(entryId) {
    if (!this.projectOfEntry(entryId)) return;
    this.detachFromProjects([entryId]);
    this.touch();
  }
  /* ---------------- 出差报销单（垫付 + 补贴 + 到账） ---------------- */
  /** 这笔记录挂在哪张出差单上（垫付或到账都算） */
  tripOfEntry(entryId) {
    return this.data.trips.find((t) => t.entryIds.includes(entryId) || t.incomeEntryIds.includes(entryId));
  }
  /** 从所有出差单里摘掉这些记录（删记录、并账之后调用） */
  detachFromTrips(ids) {
    const gone = new Set(ids);
    for (const t of this.data.trips) {
      if (t.entryIds.some((id) => gone.has(id))) t.entryIds = t.entryIds.filter((id) => !gone.has(id));
      if (t.incomeEntryIds.some((id) => gone.has(id))) t.incomeEntryIds = t.incomeEntryIds.filter((id) => !gone.has(id));
    }
  }
  /** 一笔记录换了方向：支出不能再当垫付、收入不能再当到账，直接摘掉 */
  reconcileTrips(e) {
    for (const t of this.data.trips) {
      if (e.kind !== "expense") t.entryIds = t.entryIds.filter((id) => id !== e.id);
      if (e.kind !== "income") t.incomeEntryIds = t.incomeEntryIds.filter((id) => id !== e.id);
    }
  }
  /** 并账：载体本来就在单子上就不动；不在的话，被并掉的几笔同属一张单子就把它接过去 */
  absorbTrips(keepId, goneIds) {
    const gone = new Set(goneIds);
    const owners = /* @__PURE__ */ new Set();
    for (const t2 of this.data.trips) {
      if (t2.entryIds.some((id) => gone.has(id)) || t2.incomeEntryIds.some((id) => gone.has(id))) owners.add(t2.id);
    }
    this.detachFromTrips(gone);
    if (owners.size !== 1 || this.tripOfEntry(keepId)) return;
    const t = this.data.trips.find((x) => owners.has(x.id));
    if (t) t.entryIds.push(keepId);
  }
  addTrip(input) {
    const trip = {
      id: uid("tp"),
      name: (input.name || "").trim() || "\u672A\u547D\u540D\u51FA\u5DEE",
      legs: (input.legs || []).map((l) => ({ ...l })),
      entryIds: [],
      incomeEntryIds: [],
      note: (input.note || "").trim() || void 0,
      createdAt: Date.now()
    };
    this.data.trips.push(trip);
    this.setTripEntries(trip.id, input.entryIds || [], { silent: true });
    this.setTripIncomes(trip.id, input.incomeEntryIds || [], { silent: true });
    this.touch();
    return trip;
  }
  /** 保存单子本身（名称、行程、备注）。成员单独用 setTripEntries / setTripIncomes */
  updateTrip(id, patch) {
    const t = this.data.trips.find((x) => x.id === id);
    if (!t) return void 0;
    t.name = (patch.name || "").trim() || t.name;
    t.legs = (patch.legs || []).map((l) => ({ ...l })).sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : 0);
    t.note = (patch.note || "").trim() || void 0;
    this.touch();
    return t;
  }
  /**
   * 整份替换垫付。一笔支出只挂一张单子 —— 挂两张就会被核销两次，支出少算一倍。
   * 收入记录顺手从垫付里摘掉（两边都挂的话，同一个 id 既是成本又是到账）。
   */
  setTripEntries(tripId, entryIds, opts = {}) {
    const t = this.data.trips.find((x) => x.id === tripId);
    if (!t) return 0;
    const byId = new Map(this.data.entries.map((e) => [e.id, e]));
    const kept = [...new Set(entryIds)].filter((id) => byId.get(id)?.kind === "expense");
    for (const other of this.data.trips) {
      if (other.id !== tripId) other.entryIds = other.entryIds.filter((id) => !kept.includes(id));
    }
    t.entryIds = kept;
    t.incomeEntryIds = t.incomeEntryIds.filter((id) => !kept.includes(id));
    if (!opts.silent) this.touch();
    return kept.length;
  }
  /** 整份替换到账。一笔收入只挂一张单子，理由同上（会被算两次净收入） */
  setTripIncomes(tripId, entryIds, opts = {}) {
    const t = this.data.trips.find((x) => x.id === tripId);
    if (!t) return 0;
    const byId = new Map(this.data.entries.map((e) => [e.id, e]));
    const kept = [...new Set(entryIds)].filter((id) => byId.get(id)?.kind === "income");
    for (const other of this.data.trips) {
      if (other.id !== tripId) other.incomeEntryIds = other.incomeEntryIds.filter((id) => !kept.includes(id));
    }
    t.incomeEntryIds = kept;
    t.entryIds = t.entryIds.filter((id) => !kept.includes(id));
    if (!opts.silent) this.touch();
    return kept.length;
  }
  deleteTrip(id) {
    const before = this.data.trips.length;
    this.data.trips = this.data.trips.filter((t) => t.id !== id);
    if (this.data.trips.length !== before) this.touch();
  }
  /** 把一笔记录从它所在的出差单里摘出来（记录本身留着） */
  removeFromTrip(entryId) {
    if (!this.tripOfEntry(entryId)) return;
    this.detachFromTrips([entryId]);
    this.touch();
  }
  /* ---------------- 可归属的支出 ---------------- */
  /** 打训练卡时能选的归属范围，按记录日期倒序（最近买的排前面） */
  attributableEntries() {
    const byId = new Map(this.data.entries.map((e) => [e.id, e]));
    return this.data.attributableEntryIds.map((id) => byId.get(id)).filter((e) => !!e && e.kind === "expense").sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : 0);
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
    const before = new Set(this.data.attributableEntryIds);
    const clean = ids.filter((id, i) => typeof id === "string" && ids.indexOf(id) === i);
    const added2 = clean.filter((id) => !before.has(id));
    const madeService = [];
    const switched = [];
    for (const id of added2) {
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
    return { added: added2.map((id) => this.getEntry(id)).filter((e) => !!e), madeService, switched };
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
    const before = this.data.services.length;
    this.data.services = this.data.services.filter((s) => s.entryId !== entryId);
    if (this.data.services.length !== before) this.touch();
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
    const before = this.data.workouts.length;
    this.data.workouts = this.data.workouts.filter((w) => w.id !== id);
    if (this.data.workouts.length !== before) this.touch();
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
    if (!clean.length && !exists?.line) {
      this.data.daily = this.data.daily.filter((d) => d.date !== date);
      this.touch();
      return;
    }
    this.dailyFor(date).focus = clean;
    this.touch();
  }
  setLine(date, line) {
    const text3 = line.replace(/[\r\n]+/g, " ").trim();
    const exists = this.dailyOf(date);
    if (!text3 && !exists?.focus.length) {
      this.data.daily = this.data.daily.filter((d) => d.date !== date);
      this.touch();
      return;
    }
    this.dailyFor(date).line = text3 || void 0;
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
  /**
   * 把一条记录的分类挪到另一个方向去，返回那个方向下的分类 id。
   *
   * 支出分类和收入分类是两套 id —— 净额账（打牌赢了）从支出翻成收入时，
   * 直接挂着原来的支出分类 id，重载一次读盘就校验不过、整条变「未分类」。
   *
   * 先找**同名**的那一个，没有就照原样建一个：用户既然有「麻将」这个支出分类，
   * 收入那边有一个「麻将」是他迟早要的，不该逼他为了记一场赢牌先去设置里加分类。
   *
   * 注意这里不 touch：调用方紧接着会写记录，那次落盘顺带把新分类带上。
   */
  categoryForKind(id, kind) {
    const from = this.category(id);
    if (from?.kind === kind) return id;
    if (from) {
      const same = this.categoriesOf(kind, true).find((c) => c.name.trim() === from.name.trim());
      if (same) return same.id;
      const cat = { id: uid("c"), name: from.name, kind, color: from.color, icon: from.icon };
      this.data.categories.push(cat);
      return cat.id;
    }
    return this.categoriesOf(kind)[0]?.id || "";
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
    return this.data.budgetNotes?.[monthKey] || "";
  }
  setBudgetNote(monthKey, text3) {
    const note = (text3 || "").replace(/[\r\n]+/g, " ").trim();
    if (!note) delete this.data.budgetNotes[monthKey];
    else this.data.budgetNotes[monthKey] = note.slice(0, 200);
    this.touch();
  }
  /**
   * 预算表格一次性落库。逐月 setBudget 会写 12 次盘，也会触发 12 次重绘，
   * 所以整张表一起改、只 touch 一次。
   * amount 为 0 表示「这一格清空」→ 回落到设置里的默认预算。
   */
  setBudgetsBulk(rows2) {
    if (!this.data.budgetNotes) this.data.budgetNotes = {};
    if (!this.data.budgetSkip) this.data.budgetSkip = {};
    for (const row of rows2) {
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
  setGoal(year, text3) {
    if (!this.data.settings.goals || typeof this.data.settings.goals !== "object") this.data.settings.goals = {};
    const key = String(year);
    const v = text3.trim();
    if (v) this.data.settings.goals[key] = v;
    else delete this.data.settings.goals[key];
    this.touch();
  }
  goal(year) {
    return this.data.settings.goals?.[String(year)] || "";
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
    // 事项：漏了这一行，记完事项重载就变成空表
    `  "projects": ${list(d.projects || [])},`,
    // 出差单：漏了就是「记完报销、重载变空」，而且统计口径会跟着变回去
    `  "trips": ${list(d.trips || [])},`,
    `  "activities": ${list(d.activities)},`,
    `  "workouts": ${list(d.workouts)},`,
    // 一行就够，别用 list() 撑成多行
    `  "attributableEntryIds": ${JSON.stringify(d.attributableEntryIds || [])},`,
    // 储值卡：买卡不是支出，所以卡不在 entries 里，得单独存一份，不然重载就没了
    `  "cards": ${list(d.cards || [])},`,
    // 放钱的地方 + 储蓄快照：同样得单独存，漏了这两行就是「记完一次、重载就没了」
    `  "accounts": ${list(d.accounts || [])},`,
    `  "savings": ${list(d.savings || [])},`,
    // 物品：漏了这一行，记一次、重载就没了 —— 而且页面上只是变空，看不出是丢了
    `  "goods": ${list(d.goods || [])},`,
    // 物品分类：和 goods 一样，漏写就是「分类页签空了」
    `  "goodsCategories": ${list(d.goodsCategories || [])},`,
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
  const back3 = typeof e.resale === "number" && e.resale > 0 ? e.resale : 0;
  return Math.round((e.amount - back3) * 100) / 100;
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
  if (e.precision !== "day") return [single];
  if (e.spread && e.spread.count >= 2) return spreadOccurrences(e);
  return [single];
}
function daysInclusive(from, to) {
  if (!from || !to) return 0;
  const n = gapDays(from, to) + 1;
  return n > 0 ? n : 1;
}
function tripLegRows(trip, fallbackPerDay) {
  return trip.legs.map((l) => {
    const perDay = typeof l.perDay === "number" && l.perDay >= 0 ? l.perDay : fallbackPerDay;
    const days = typeof l.days === "number" && l.days > 0 ? Math.round(l.days) : daysInclusive(l.from, l.to);
    return { from: l.from, to: l.to, place: l.place, days, perDay, allowance: round2(days * perDay) };
  }).sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : 0);
}
function tripRows(data) {
  const byId = new Map(data.entries.map((e) => [e.id, e]));
  const fallback = data.settings.travelPerDay > 0 ? data.settings.travelPerDay : 180;
  const rows2 = (data.trips || []).map((trip) => {
    const entries = trip.entryIds.map((id) => byId.get(id)).filter((e) => !!e && e.kind === "expense");
    const incomes = trip.incomeEntryIds.map((id) => byId.get(id)).filter((e) => !!e && e.kind === "income");
    const legs = tripLegRows(trip, fallback);
    const cost = round2(entries.reduce((s, e) => s + netOf(e), 0));
    const allowance = round2(legs.reduce((s, l) => s + l.allowance, 0));
    const received = round2(incomes.reduce((s, e) => s + e.amount, 0));
    const days = legs.reduce((s, l) => s + l.days, 0);
    return {
      trip,
      legs,
      entries: entries.slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0),
      incomes,
      cost,
      days,
      allowance,
      expected: round2(cost + allowance),
      received,
      netIncome: round2(received - cost),
      diff: round2(received - cost - allowance),
      settled: received > 0 && received >= cost,
      from: legs[0]?.from,
      to: legs[legs.length - 1]?.to
    };
  });
  return rows2.sort((a, b) => {
    const ad = a.to || "";
    const bd = b.to || "";
    if (ad !== bd) return ad < bd ? 1 : -1;
    return b.trip.createdAt - a.trip.createdAt;
  });
}
function tripSummary(rows2) {
  const s = { count: rows2.length, cost: 0, received: 0, netIncome: 0, allowance: 0, pending: 0, pendingCount: 0, diff: 0 };
  for (const r of rows2) {
    s.cost = round2(s.cost + r.cost);
    s.received = round2(s.received + r.received);
    s.allowance = round2(s.allowance + r.allowance);
    if (r.settled) {
      s.netIncome = round2(s.netIncome + r.netIncome);
      s.diff = round2(s.diff + r.diff);
    } else {
      s.pending = round2(s.pending + Math.max(0, r.expected - r.received));
      s.pendingCount++;
    }
  }
  return s;
}
function tripAccounting(data) {
  const advanced = /* @__PURE__ */ new Set();
  const incomeNet = /* @__PURE__ */ new Map();
  if (!data.trips?.length) return { advanced, incomeNet };
  const byId = new Map(data.entries.map((e) => [e.id, e]));
  for (const trip of data.trips) {
    const expenses = trip.entryIds.map((id) => byId.get(id)).filter((e) => !!e && e.kind === "expense");
    const incomes = trip.incomeEntryIds.map((id) => byId.get(id)).filter((e) => !!e && e.kind === "income");
    const cost = round2(expenses.reduce((s, e) => s + netOf(e), 0));
    const received = round2(incomes.reduce((s, e) => s + e.amount, 0));
    if (!incomes.length || cost <= 0 || received < cost) continue;
    for (const e of expenses) advanced.add(e.id);
    const net = round2(received - cost);
    let assigned = 0;
    incomes.forEach((e, i) => {
      const target = i === incomes.length - 1 ? round2(net - assigned) : round2(net * (e.amount / received));
      assigned = round2(assigned + target);
      incomeNet.set(e.id, target);
    });
  }
  return { advanced, incomeNet };
}
function pendingReimb(data, month) {
  const acct = tripAccounting(data);
  let total = 0;
  let count = 0;
  for (const e of data.entries) {
    if (e.kind !== "expense" || e.pendingReimb !== true) continue;
    if (acct.advanced.has(e.id)) continue;
    if (month && e.month !== month) continue;
    total = round2(total + netOf(e));
    count++;
  }
  return { total, count };
}
function scaleOccurrences(occ, total) {
  if (occ.length === 1) return [{ ...occ[0], amount: total }];
  const sum2 = occ.reduce((s, o) => s + o.amount, 0);
  if (!sum2) return occ.map((o) => ({ ...o, amount: 0 }));
  let assigned = 0;
  return occ.map((o, i) => {
    const amount = i === occ.length - 1 ? round2(total - assigned) : round2(total * (o.amount / sum2));
    assigned = round2(assigned + amount);
    return { ...o, amount };
  });
}
function entryShares(data) {
  const out = [];
  const acct = tripAccounting(data);
  for (const e of data.entries) {
    if (e.kind === "expense" && (acct.advanced.has(e.id) || e.pendingReimb === true)) continue;
    let occ = occurrencesOf(e);
    if (e.kind === "income") {
      const net = acct.incomeNet.get(e.id);
      if (net !== void 0) occ = scaleOccurrences(occ, net);
    }
    if (occ.length === 1) {
      out.push({ entry: e, month: occ[0].month, amount: occ[0].amount, occurrences: occ });
      continue;
    }
    const byMonth = /* @__PURE__ */ new Map();
    for (const o of occ) {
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
      bump(cats, e.categoryId, cat?.name || "\u672A\u5206\u7C7B", cat?.color || "#9AA0A6", cat?.icon, sh.amount);
      if (e.precision === "day") {
        for (const o of sh.occurrences) {
          const day = days[o.date] = days[o.date] || { date: o.date, expense: 0, income: 0, count: 0 };
          day.expense += o.amount;
          day.count += 1;
        }
      }
    } else {
      income += sh.amount;
      bump(incCats, e.categoryId, cat?.name || "\u672A\u5206\u7C7B", cat?.color || "#3FA37A", cat?.icon, sh.amount);
      if (e.precision === "day") {
        for (const o of sh.occurrences) {
          const day = days[o.date] = days[o.date] || { date: o.date, expense: 0, income: 0, count: 0 };
          day.income += o.amount;
          day.count += 1;
        }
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
  for (let m3 = 0; m3 < 12; m3++) months.push(monthAgg(data, keyOf(year, m3)));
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
      bump(cats, e.categoryId, cat?.name || "\u672A\u5206\u7C7B", cat?.color || "#9AA0A6", cat?.icon, sh.amount, first ? 1 : 0);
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
  const acct = tripAccounting(data);
  const put = (date, item) => {
    const list = map.get(date);
    if (list) list.push(item);
    else map.set(date, [item]);
  };
  for (const e of data.entries) {
    if (e.precision !== "day") continue;
    let occ = occurrencesOf(e);
    if (e.kind === "income") {
      const net = acct.incomeNet.get(e.id);
      if (net !== void 0) occ = scaleOccurrences(occ, net);
    }
    const advanced = e.kind === "expense" && acct.advanced.has(e.id);
    const pending2 = e.kind === "expense" && e.pendingReimb === true && !advanced;
    const s = e.spread;
    for (const o of occ) {
      if (!o.date) continue;
      const item = { entry: e, amount: o.amount, createdAt: e.createdAt };
      if (advanced) item.advanced = true;
      if (pending2) item.pending = true;
      if (s && occ.length > 1) {
        item.index = o.index;
        item.count = s.count;
      } else if (e.items?.length) {
        item.items = e.items;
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
function stepCycle(date, cycle, n) {
  const d = /* @__PURE__ */ new Date(`${date.slice(0, 10)}T00:00:00`);
  if (!Number.isFinite(d.getTime())) return date;
  if (cycle === "month") d.setMonth(d.getMonth() + n);
  else d.setFullYear(d.getFullYear() + n);
  return todayISO(d);
}
function daysApart(from, to) {
  const a = /* @__PURE__ */ new Date(`${from.slice(0, 10)}T00:00:00`);
  const b = /* @__PURE__ */ new Date(`${to.slice(0, 10)}T00:00:00`);
  if (!Number.isFinite(a.getTime()) || !Number.isFinite(b.getTime())) return 0;
  return Math.round((b.getTime() - a.getTime()) / 864e5);
}
function cycleSpan(cycle) {
  return cycle === "month" ? 31 : 366;
}
function subscriptionBoard(data) {
  const today = todayISO();
  const latest = /* @__PURE__ */ new Map();
  const history = /* @__PURE__ */ new Map();
  for (const e of data.entries) {
    if (e.kind !== "expense" || !e.sub) continue;
    const name = (e.note || "").trim();
    const key = (name || "\u672A\u547D\u540D\u8BA2\u9605").toLowerCase();
    const list = history.get(key);
    if (list) list.push(e);
    else history.set(key, [e]);
    const prev = latest.get(key);
    if (!prev || e.date.slice(0, 10) > prev.date.slice(0, 10) || e.date.slice(0, 10) === prev.date.slice(0, 10) && e.createdAt > prev.createdAt) {
      latest.set(key, e);
    }
  }
  const items = [];
  for (const [key, e] of latest) {
    const cycle = e.sub;
    const lastDate = e.date.slice(0, 10);
    const nextDate = stepCycle(lastDate, cycle, 1);
    const daysLeft = daysApart(today, nextDate);
    const all = history.get(key) || [e];
    const periods = new Set(
      all.map((h) => {
        const c = h.sub || cycle;
        return c === "year" ? h.date.slice(0, 4) : h.date.slice(0, 7);
      })
    ).size;
    const firstDate = all.reduce((min, h) => h.date.slice(0, 10) < min ? h.date.slice(0, 10) : min, lastDate);
    items.push({
      name: (e.note || "").trim() || "\u672A\u547D\u540D\u8BA2\u9605",
      entry: e,
      cycle,
      amount: e.amount,
      lastDate,
      nextDate,
      daysLeft,
      stale: daysLeft < -cycleSpan(cycle),
      periods,
      firstDate
    });
  }
  items.sort((a, b) => {
    if (a.stale !== b.stale) return a.stale ? 1 : -1;
    if (a.nextDate !== b.nextDate) return a.nextDate < b.nextDate ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  const alive = items.filter((i) => !i.stale);
  const monthlyTotal = alive.reduce((s, i) => s + (i.cycle === "month" ? i.amount : i.amount / 12), 0);
  const yearlyTotal = alive.reduce((s, i) => s + (i.cycle === "month" ? i.amount * 12 : i.amount), 0);
  const statOf = (key) => {
    const seen = /* @__PURE__ */ new Map();
    let total = 0;
    for (const e of data.entries) {
      if (e.kind !== "expense" || !e.sub) continue;
      if (e.date.slice(0, 7) !== key) continue;
      const name = (e.note || "").trim() || "\u672A\u547D\u540D\u8BA2\u9605";
      const dedupeKey = name.toLowerCase();
      if (seen.has(dedupeKey)) continue;
      seen.set(dedupeKey, name);
      total += e.amount;
    }
    return { label: `${Number(key.slice(5, 7))}\u6708`, count: seen.size, total, names: [...seen.values()] };
  };
  const thisKey = today.slice(0, 7);
  return {
    items,
    monthlyTotal,
    yearlyTotal,
    lastMonth: statOf(shiftMonth(thisKey, -1)),
    thisMonth: statOf(thisKey)
  };
}
function tempRows(data) {
  const rows2 = [];
  for (const e of data.entries) {
    if (e.kind !== "expense" || !e.temp) continue;
    const resale = typeof e.resale === "number" && e.resale > 0 ? e.resale : 0;
    if (resale > 0) continue;
    rows2.push({ entry: e, amount: e.amount, resale, net: netOf(e) });
  }
  return rows2.sort((a, b) => a.entry.date === b.entry.date ? b.entry.createdAt - a.entry.createdAt : a.entry.date < b.entry.date ? 1 : -1);
}
function cardRows(data) {
  const today = todayISO();
  const usedOf = /* @__PURE__ */ new Map();
  for (const e of data.entries) {
    if (e.kind !== "expense" || !e.cardId) continue;
    const acc = usedOf.get(e.cardId);
    const bonus = e.cardBonus && e.cardBonus > 0 ? e.cardBonus : 0;
    if (acc) {
      acc.sum += e.amount;
      acc.bonus += bonus;
      acc.count += 1;
    } else {
      usedOf.set(e.cardId, { sum: e.amount, bonus, count: 1 });
    }
  }
  const rows2 = data.cards.map((card) => {
    const principal = card.amount;
    const bonus = card.bonus || 0;
    const total = Math.round((principal + bonus) * 100) / 100;
    const u = usedOf.get(card.id) || { sum: 0, bonus: 0, count: 0 };
    const used = Math.round(u.sum * 100) / 100;
    const bonusUsed = Math.round(u.bonus * 100) / 100;
    const consumed = Math.round((used + bonusUsed) * 100) / 100;
    const remaining = Math.round((total - consumed) * 100) / 100;
    const daysLeft = card.expiresAt ? daysApart(today, card.expiresAt) : null;
    return {
      card,
      total,
      principal,
      bonus,
      used,
      bonusUsed,
      consumed,
      remaining,
      // 两本账分开算：赠金花光了不代表本金也没有，反过来也一样
      principalLeft: Math.round((principal - used) * 100) / 100,
      bonusLeft: Math.round((bonus - bonusUsed) * 100) / 100,
      ratio: total > 0 ? Math.min(1, Math.max(0, consumed / total)) : 0,
      daysLeft,
      expired: daysLeft !== null && daysLeft < 0,
      soon: daysLeft !== null && daysLeft >= 0 && daysLeft <= 30,
      low: total > 0 && remaining <= total * 0.1,
      usedCount: u.count
    };
  });
  rows2.sort((a, b) => {
    if (a.expired !== b.expired) return a.expired ? 1 : -1;
    const da = a.daysLeft ?? Number.MAX_SAFE_INTEGER;
    const db = b.daysLeft ?? Number.MAX_SAFE_INTEGER;
    if (da !== db) return da - db;
    return b.remaining - a.remaining;
  });
  return rows2;
}
function budgetPool(data, year) {
  const today = todayISO();
  const curYear = Number(today.slice(0, 4));
  const curMonth = Number(today.slice(5, 7)) - 1;
  const state = year < curYear ? "past" : year > curYear ? "future" : "current";
  const lastMonth = state === "past" ? 11 : state === "current" ? curMonth : -1;
  const spent = /* @__PURE__ */ new Map();
  const prefix = String(year);
  for (const sh of entryShares(data)) {
    if (sh.entry.kind !== "expense" || !sh.month.startsWith(prefix)) continue;
    spent.set(sh.month, (spent.get(sh.month) || 0) + sh.amount);
  }
  const fallbackBudget = data.settings.defaultBudget || 0;
  const poolCats = new Set(data.categories.filter((c) => c.kind === "income" && c.extra === true).map((c) => c.id));
  const extraByMonth = /* @__PURE__ */ new Map();
  for (const e of data.entries) {
    if (e.kind !== "income" || !poolCats.has(e.categoryId)) continue;
    const k = e.month || monthKeyOf(e.date);
    if (!k.startsWith(prefix)) continue;
    extraByMonth.set(k, (extraByMonth.get(k) || 0) + e.amount);
  }
  const rows2 = [];
  for (let m3 = 0; m3 < 12; m3++) {
    const key = keyOf(year, m3);
    const monthBudget = typeof data.budgets[key] === "number" ? data.budgets[key] : fallbackBudget;
    const expense2 = round2(spent.get(key) || 0);
    const budget2 = round2(monthBudget);
    const extra2 = round2(extraByMonth.get(key) || 0);
    const future = m3 > lastMonth;
    const skip = data.budgetSkip?.[key] === true;
    const diff = round2(budget2 - expense2);
    rows2.push({
      key,
      month: m3,
      budget: budget2,
      expense: expense2,
      extra: extra2,
      diff,
      // 超没超还是看纯支出：兼职补回来的是「钱」，不是「这个月没花超」。
      // 想让它抵，池子里会抵 —— 但超支原因该写还是得写
      over: !skip && budget2 > 0 && expense2 > budget2,
      future,
      counted: !future && !skip && budget2 > 0,
      skip,
      note: data.budgetNotes?.[key] || ""
    });
  }
  const counted = rows2.filter((r) => r.counted);
  const budget = round2(counted.reduce((s, r) => s + r.budget, 0));
  const expense = round2(counted.reduce((s, r) => s + r.expense, 0));
  const extra = round2(rows2.filter((r) => !r.future && !r.skip).reduce((s, r) => s + r.extra, 0));
  const saved2 = round2(counted.reduce((s, r) => s + Math.max(0, r.diff), 0));
  const over = round2(counted.reduce((s, r) => s + Math.max(0, -r.diff), 0));
  return {
    year,
    state,
    rows: rows2,
    budget,
    expense,
    extra,
    balance: round2(budget - expense + extra),
    grossBalance: round2(budget - expense),
    saved: saved2,
    over,
    setCount: counted.length,
    leftMonths: state === "current" ? 11 - curMonth : state === "future" ? 12 : 0,
    leftBudgetMonths: rows2.filter((r) => r.future && r.budget > 0).length,
    skipped: rows2.filter((r) => r.skip).length
  };
}
function sortSnapshots(list) {
  return list.slice().sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
}
function monthGap(from, to) {
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  return Math.max(1, (ty - fy) * 12 + (tm - fm));
}
function savingPoints(data) {
  const byId = new Map(data.accounts.map((a) => [a.id, a]));
  const out = [];
  let prev;
  for (const snapshot of sortSnapshots(data.savings || [])) {
    let total = 0;
    let invest = 0;
    for (const line of snapshot.lines || []) {
      const acc = byId.get(line.accountId);
      const amount = Number(line.amount) || 0;
      if (acc?.invest) invest += amount;
      else total += amount;
    }
    total = round2(total);
    invest = round2(invest);
    const point = {
      snapshot,
      date: snapshot.date,
      month: snapshot.month || snapshot.date.slice(0, 7),
      total,
      invest,
      cash: round2(total - invest),
      investIn: round2(Number(snapshot.investIn) || 0),
      gap: prev ? monthGap(prev.date, snapshot.date) : 0
    };
    if (prev) {
      point.delta = round2(total - prev.total);
      point.investDelta = round2(invest - prev.invest - point.investIn);
    }
    out.push(point);
    prev = point;
  }
  return out;
}
function savingSummary(data) {
  const points = savingPoints(data);
  const latest = points[points.length - 1];
  const first = points[0];
  const withDelta = points.filter((p) => p.delta !== void 0);
  const pl = round2(withDelta.reduce((s, p) => s + (p.investDelta || 0), 0));
  const sortedByPL = withDelta.slice().sort((a, b) => (a.investDelta || 0) - (b.investDelta || 0));
  const total = latest?.total || 0;
  const gapSum = points.slice(1).reduce((s, p) => s + p.gap, 0);
  return {
    points,
    latest,
    total,
    invest: latest?.invest || 0,
    cash: latest?.cash || 0,
    delta: latest?.delta,
    investDelta: latest?.investDelta,
    growth: first && latest ? round2(latest.total - first.total) : 0,
    growthPct: first && latest && first.total > 0 ? (latest.total - first.total) / first.total : void 0,
    pl,
    plBest: sortedByPL[sortedByPL.length - 1],
    plWorst: sortedByPL[0],
    investRatio: total > 0 ? Math.max(0, Math.min(1, (latest?.invest || 0) / total)) : 0,
    avgGap: withDelta.length ? Math.round(gapSum / points.length * 10) / 10 : 0
  };
}
var round4 = (n) => Math.round(n * 1e4) / 1e4;
function goodsRows(data) {
  const byKey = /* @__PURE__ */ new Map();
  for (const g2 of data.goods || []) {
    if (!g2 || !(g2.amount > 0)) continue;
    const key = g2.categoryId ? `c\0${g2.categoryId}\0${g2.unit}` : `n\0${g2.name}\0${g2.unit}`;
    const list = byKey.get(key);
    if (list) list.push(g2);
    else byKey.set(key, [g2]);
  }
  const out = [];
  for (const list of byKey.values()) {
    list.sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
    list.forEach((g2, i) => {
      const unitPrice = round4(g2.price / g2.amount);
      const prev = i > 0 ? list[i - 1] : void 0;
      const prevUnitPrice = prev ? round4(prev.price / prev.amount) : void 0;
      const diff = prevUnitPrice !== void 0 ? round4(unitPrice - prevUnitPrice) : void 0;
      const row = { goods: g2, unitPrice, prevUnitPrice, prevDate: prev?.date, diff, nth: i + 1 };
      if (prevUnitPrice && diff !== void 0) row.pct = diff / prevUnitPrice;
      out.push(row);
    });
  }
  return out.sort((a, b) => a.goods.date === b.goods.date ? a.goods.createdAt - b.goods.createdAt : a.goods.date < b.goods.date ? -1 : 1);
}
function goodsGroups(data) {
  const catById = new Map((data.goodsCategories || []).map((c) => [c.id, c]));
  const map = /* @__PURE__ */ new Map();
  for (const r of goodsRows(data)) {
    const key = r.goods.categoryId ? `c\0${r.goods.categoryId}` : `n\0${r.goods.name}`;
    const list = map.get(key);
    if (list) list.push(r);
    else map.set(key, [r]);
  }
  const groups = [];
  for (const list of map.values()) {
    const rows2 = list.slice().sort((a, b) => a.goods.date === b.goods.date ? b.goods.createdAt - a.goods.createdAt : a.goods.date < b.goods.date ? 1 : -1);
    const latestAll = rows2[0];
    const cat = latestAll.goods.categoryId ? catById.get(latestAll.goods.categoryId) : void 0;
    const units = [];
    for (const r of list) if (!units.includes(r.goods.unit)) units.push(r.goods.unit);
    const unit = cat?.unit || latestAll.goods.unit;
    const same = list.filter((r) => r.goods.unit === unit);
    const latest = same.length ? same[same.length - 1] : latestAll;
    const pool3 = same.length ? same : list.filter((r) => r.goods.unit === latest.goods.unit);
    const sortedByPrice = pool3.slice().sort((a, b) => a.unitPrice - b.unitPrice);
    groups.push({
      name: cat ? cat.name : latest.goods.name,
      productName: latest.goods.name,
      categoryId: cat?.id,
      unit,
      units,
      firstDate: list[0].goods.date,
      latest,
      rows: rows2,
      diff: latest.diff,
      pct: latest.pct,
      count: list.length,
      low: sortedByPrice[0],
      high: sortedByPrice[sortedByPrice.length - 1]
    });
  }
  return groups.sort(
    (a, b) => a.latest.goods.date === b.latest.goods.date ? a.name.localeCompare(b.name, "zh") : a.latest.goods.date < b.latest.goods.date ? 1 : -1
  );
}
function goodsSummary(data, month = todayISO().slice(0, 7)) {
  const groups = goodsGroups(data);
  const rows2 = groups.flatMap((g2) => g2.rows);
  let monthSpend = 0;
  let monthCount = 0;
  let spend = 0;
  for (const r of rows2) {
    spend += r.goods.price;
    if (r.goods.date.slice(0, 7) === month) {
      monthSpend += r.goods.price;
      monthCount++;
    }
  }
  const compared = groups.filter((g2) => g2.diff !== void 0 && g2.diff !== 0);
  const pricier = groups.filter((g2) => (g2.diff || 0) > 0);
  const worst = pricier.slice().sort((a, b) => (b.pct || 0) - (a.pct || 0))[0];
  return {
    count: groups.length,
    records: rows2.length,
    monthSpend: round2(monthSpend),
    monthCount,
    latest: rows2.slice().sort((a, b) => a.goods.date === b.goods.date ? a.goods.createdAt - b.goods.createdAt : a.goods.date < b.goods.date ? -1 : 1).pop(),
    cheaper: compared.filter((g2) => (g2.diff || 0) < 0).length,
    pricier: pricier.length,
    worst,
    spend: round2(spend)
  };
}
function projectRows(data) {
  const byId = new Map(data.entries.map((e) => [e.id, e]));
  const rows2 = (data.projects || []).map((project) => {
    const entries = project.entryIds.map((id) => byId.get(id)).filter((e) => !!e).sort((a, b) => a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1);
    let expenseTotal = 0;
    let incomeTotal = 0;
    for (const e of entries) {
      if (e.kind === "income") incomeTotal += e.amount;
      else expenseTotal += netOf(e);
    }
    expenseTotal = round2(expenseTotal);
    incomeTotal = round2(incomeTotal);
    const refund = project.refund || 0;
    const recovered = round2(incomeTotal + refund);
    return {
      project,
      entries,
      expenseTotal,
      incomeTotal,
      refund,
      recovered,
      net: round2(expenseTotal - recovered),
      from: entries[0]?.date,
      to: entries[entries.length - 1]?.date,
      count: entries.length
    };
  });
  return rows2.sort((a, b) => {
    const ad = a.to || "";
    const bd = b.to || "";
    if (ad !== bd) return ad < bd ? 1 : -1;
    return b.project.createdAt - a.project.createdAt;
  });
}

// test/roundtrip.ts
var store = new LedgerStore({}, {});
var base = createDefaultData();
var raw = {
  ...base,
  cards: [{ id: "card-1", name: "\u5929\u732B\u8D85\u5E02\u5361", purchasedAt: "2026-10-02", amount: 1500, bonus: 100, expiresAt: "2027-03-31", createdAt: 1, updatedAt: 1 }],
  budgets: { "2026-01": 5e3, "2026-02": 3e3, "2026-02x": 999 },
  budgetNotes: { "2026-02": "\u8FC7\u5E74\u6DA8\u4E86\u4E00\u622A", "bad-key": "\u8BE5\u4E22\u6389" },
  // 只有 true 才算跳过；歪键、非 true 的值都该被洗掉
  budgetSkip: { "2026-03": true, "bad-key": true, "2026-04": "yes" },
  categories: [
    ...base.categories,
    // 歪值：不是布尔就当没设过
    { id: "i-side", name: "\u79C1\u6D3B", kind: "income", color: "#8FA6C0", extra: "yes" },
    // 标在支出分类上：没这回事，读盘清掉
    { id: "c-bad", name: "\u4E71\u6807", kind: "expense", color: "#8FA6C0", extra: true },
    // 明确关掉的：重载不能又给打开
    { id: "i-nopool", name: "\u5956\u91D1\u4E8C\u53F7", kind: "income", color: "#8FA6C0", extra: false }
  ],
  entries: [
    { id: "e1", kind: "expense", amount: 888, date: "2026-01-20", month: "2026-01", precision: "day", categoryId: base.categories[0].id, note: "88VIP", sub: "year", createdAt: 1, updatedAt: 1 },
    { id: "e2", kind: "expense", amount: 268.5, date: "2026-10-12", month: "2026-10", precision: "day", categoryId: base.categories[0].id, note: "\u536B\u751F\u7EB8", cardId: "card-1", createdAt: 2, updatedAt: 2 },
    // 用赠金抵了一部分的：amount 只有本金，赠金单独记
    { id: "e4", kind: "expense", amount: 189.9, date: "2026-10-20", month: "2026-10", precision: "day", categoryId: base.categories[0].id, note: "\u725B\u5976", cardId: "card-1", cardBonus: 21.6, createdAt: 4, updatedAt: 4 },
    // 没有卡的赠金：没有意义，读盘时该清掉
    { id: "e5", kind: "expense", amount: 5, date: "2026-10-21", month: "2026-10", precision: "day", categoryId: base.categories[0].id, note: "\u7A7A\u8D60\u91D1", cardBonus: 9, createdAt: 5, updatedAt: 5 },
    // 指向不存在的卡：应该被断掉
    { id: "e3", kind: "expense", amount: 10, date: "2026-10-13", month: "2026-10", precision: "day", categoryId: base.categories[0].id, note: "\u5E7D\u7075\u5361", cardId: "card-404", createdAt: 3, updatedAt: 3 },
    // 会出掉：买价 + 回收价
    { id: "e6", kind: "expense", amount: 320, date: "2026-09-12", month: "2026-09", precision: "day", categoryId: base.categories[0].id, note: "\u5361\u5E26", temp: true, resale: 260, createdAt: 6, updatedAt: 6 },
    // temp 不是 true：resale 就成了孤儿，两个都得丢
    { id: "e7", kind: "expense", amount: 100, date: "2026-09-13", month: "2026-09", precision: "day", categoryId: base.categories[0].id, note: "\u6B6A\u6807\u8BB0", temp: "yes", resale: 60, createdAt: 7, updatedAt: 7 },
    // 回收价 0：等于还没卖，temp 留着、resale 清掉
    { id: "e8", kind: "expense", amount: 50, date: "2026-09-14", month: "2026-09", precision: "day", categoryId: base.categories[0].id, note: "\u96F6\u56DE\u6536", temp: true, resale: 0, createdAt: 8, updatedAt: 8 },
    // temp 和 sub 写在一起：会出掉优先，订阅让位
    { id: "e9", kind: "expense", amount: 80, date: "2026-09-15", month: "2026-09", precision: "day", categoryId: base.categories[0].id, note: "\u4E24\u4E2A\u90FD\u5199", temp: true, resale: 30, sub: "month", createdAt: 9, updatedAt: 9 },
    // 兼职：进「兼职」分类就算进池子，不用在每一笔上做标记
    { id: "x1", kind: "income", amount: 1800, date: "2026-10", month: "2026-10", precision: "month", categoryId: "i-parttime", note: "\u5E2E\u4EBA\u5199\u5C0F\u7A0B\u5E8F", createdAt: 10, updatedAt: 10 },
    // 工资：不进池子
    { id: "x2", kind: "income", amount: 900, date: "2026-10", month: "2026-10", precision: "month", categoryId: "i-salary", note: "\u5DE5\u8D44", createdAt: 11, updatedAt: 11 },
    // 明细：一串零碎并成的一笔。金额是几项之和，明细读盘、落盘都得活着
    {
      id: "e10",
      kind: "expense",
      amount: 58,
      date: "2026-10-22",
      month: "2026-10",
      precision: "day",
      categoryId: base.categories[0].id,
      note: "\u65E9\u996D\u7B49 4 \u9879",
      items: [
        { note: "\u65E9\u996D", amount: 8 },
        { note: "\u5976\u8336", amount: 12 },
        { note: "\u6C34\u679C", amount: 15 },
        { note: "\u6253\u8F66", amount: 23 }
      ],
      createdAt: 12,
      updatedAt: 12
    },
    // 歪明细：算不出来的金额、0 元都该被丢掉，只剩「瓶子」
    {
      id: "e11",
      kind: "expense",
      amount: 9,
      date: "2026-10-23",
      month: "2026-10",
      precision: "day",
      categoryId: base.categories[0].id,
      note: "\u6B6A\u660E\u7EC6",
      items: [
        { note: "\u74F6\u5B50", amount: "9" },
        { note: "\u96F6\u5143", amount: 0 },
        { note: "\u4E71\u5199", amount: "abc" }
      ],
      createdAt: 13,
      updatedAt: 13
    }
  ]
};
var m = store.migrate(raw);
store.data = m;
var e1 = m.entries.find((e) => e.id === "e1");
var e2 = m.entries.find((e) => e.id === "e2");
var e3 = m.entries.find((e) => e.id === "e3");
console.log("\u8BA2\u9605\u6807\u8BB0:", e1.sub === "year" ? "ok" : `\u4E22\u4E86 (${e1.sub})`);
console.log("\u5361\u7247\u5173\u8054:", e2.cardId === "card-1" ? "ok" : `\u4E22\u4E86 (${e2.cardId})`);
console.log("\u5E7D\u7075\u5361\u5DF2\u65AD:", e3.cardId === void 0 ? "ok" : `\u6CA1\u65AD (${e3.cardId})`);
console.log(
  "\u8D60\u91D1\u62B5\u6D88:",
  m.entries.find((e) => e.id === "e4").cardBonus === 21.6 ? "ok" : `\u4E22\u4E86 (${m.entries.find((e) => e.id === "e4").cardBonus})`,
  "\xB7 \u6CA1\u5361\u7684\u8D60\u91D1\u5DF2\u6E05:",
  m.entries.find((e) => e.id === "e5").cardBonus === void 0 ? "ok" : "\u8FD8\u5728"
);
console.log("\u5361\u6570\u91CF:", m.cards.length);
var it1 = m.entries.find((e) => e.id === "e10");
var it2 = m.entries.find((e) => e.id === "e11");
console.log(
  "\u660E\u7EC6:",
  it1.items?.length === 4 && it1.items[3].note === "\u6253\u8F66" && it1.items[3].amount === 23 ? "ok" : `\u4E22\u4E86 (${JSON.stringify(it1.items)})`,
  "\xB7 \u6B6A\u9879\u5DF2\u6E05:",
  it2.items?.length === 1 && it2.items[0].note === "\u74F6\u5B50" && it2.items[0].amount === 9 ? "ok" : `\u5F02\u5E38 (${JSON.stringify(it2.items)})`,
  "\xB7 \u91D1\u989D\u4ECD\u662F\u603B\u989D:",
  it1.amount === 58 ? "ok" : `\u5F02\u5E38 (${it1.amount})`
);
var catOf = (id) => m.categories.find((c) => c.id === id);
console.log(
  "\u5206\u7C7B\u6807\u8BB0:",
  catOf("i-parttime").extra === true ? "\u517C\u804C ok" : "\u517C\u804C\u4E22\u4E86",
  "\xB7 \u6B6A\u503C\u5DF2\u6E05:",
  catOf("i-side").extra === void 0 ? "ok" : `\u8FD8\u5728 (${catOf("i-side").extra})`,
  "\xB7 \u652F\u51FA\u4E0A\u5DF2\u6E05:",
  catOf("c-bad").extra === void 0 ? "ok" : "\u8FD8\u5728",
  "\xB7 \u660E\u786E\u5173\u6389\u7684\u4E0D\u590D\u6D3B:",
  catOf("i-nopool").extra === false ? "ok" : `\u5F02\u5E38 (${catOf("i-nopool").extra})`
);
var x1 = m.entries.find((e) => e.id === "x1");
var x2 = m.entries.find((e) => e.id === "x2");
console.log("\u8BFB\u5B8C\u76D8 \xB7 \u517C\u804C\u8BB0\u5F55\u8FD8\u5728:", x1.categoryId === "i-parttime" && x1.amount === 1800 ? "ok" : "\u4E22\u4E86", "\xB7 \u5DE5\u8D44\u5728\u522B\u7684\u5206\u7C7B:", x2.categoryId === "i-salary" ? "ok" : "\u6B6A\u4E86");
var rows = cardRows(m);
console.log(
  "\u5361\u4F59\u989D:",
  rows.map(
    (r) => `${r.card.name} \u5269 ${r.remaining}\uFF08\u5171 ${r.total}\uFF0C\u672C\u91D1\u6263 ${r.used} + \u8D60\u91D1\u62B5 ${r.bonusUsed} = \u5C11\u4E86 ${r.consumed} / ${r.usedCount} \u7B14\uFF1B\u672C\u91D1\u5269 ${r.principalLeft} \u8D60\u91D1\u5269 ${r.bonusLeft}\uFF09`
  ).join("\uFF1B")
);
var text = store.serialize();
var parsed = store.parseContent(text);
var m2 = store.migrate(parsed);
var e1b = m2.entries.find((e) => e.id === "e1");
var e2b = m2.entries.find((e) => e.id === "e2");
console.log("\u843D\u76D8\u540E\u518D\u8BFB \xB7 \u8BA2\u9605:", e1b.sub === "year" ? "ok" : "\u4E22\u4E86");
console.log("\u843D\u76D8\u540E\u518D\u8BFB \xB7 \u5361\u5173\u8054:", e2b.cardId === "card-1" ? "ok" : "\u4E22\u4E86");
console.log(
  "\u843D\u76D8\u540E\u518D\u8BFB \xB7 \u8D60\u91D1\u62B5\u6D88:",
  m2.entries.find((e) => e.id === "e4").cardBonus === 21.6 ? "ok" : `\u4E22\u4E86 (${m2.entries.find((e) => e.id === "e4").cardBonus})`
);
console.log("\u843D\u76D8\u540E\u518D\u8BFB \xB7 \u5361:", m2.cards.length === 1 ? "ok" : `\u5F02\u5E38 (${m2.cards.length})`);
console.log(
  "\u843D\u76D8\u540E\u518D\u8BFB \xB7 \u5206\u7C7B\u6807\u8BB0:",
  m2.categories.find((c) => c.id === "i-parttime").extra === true ? "ok" : "\u4E22\u4E86",
  "\xB7 \u5173\u6389\u7684\u6CA1\u590D\u6D3B:",
  m2.categories.find((c) => c.id === "i-nopool").extra === false ? "ok" : "\u590D\u6D3B\u4E86"
);
console.log("\u9884\u7B97:", m2.budgets["2026-01"] === 5e3 ? "ok" : `\u5F02\u5E38 (${m2.budgets["2026-01"]})`, "\xB7 \u6B6A\u952E\u5DF2\u6E05:", m2.budgets["2026-02x"] === void 0 ? "ok" : "\u8FD8\u5728");
console.log("\u8D85\u652F\u539F\u56E0:", m2.budgetNotes["2026-02"] === "\u8FC7\u5E74\u6DA8\u4E86\u4E00\u622A" ? "ok" : `\u4E22\u4E86 (${m2.budgetNotes["2026-02"]})`, "\xB7 \u6B6A\u952E\u5DF2\u6E05:", m2.budgetNotes["bad-key"] === void 0 ? "ok" : "\u8FD8\u5728");
console.log(
  "\u8DF3\u8FC7\u7ED3\u7B97:",
  m2.budgetSkip["2026-03"] === true ? "ok" : "\u4E22\u4E86",
  "\xB7 \u6B6A\u952E\u5DF2\u6E05:",
  m2.budgetSkip["bad-key"] === void 0 ? "ok" : "\u8FD8\u5728",
  "\xB7 \u975E true \u5DF2\u6E05:",
  m2.budgetSkip["2026-04"] === void 0 ? "ok" : "\u8FD8\u5728"
);
store.touch = () => {
};
var sd = store.data;
store.setBudgetsBulk([
  { key: "2026-01", amount: 4800, note: "" },
  { key: "2026-02", amount: 0, note: "" },
  { key: "2026-03", amount: 2500, note: "\u4E09\u6708\u8D85\u4E86", skip: true },
  { key: "2026-04", amount: 2500, skip: false },
  { key: "bad-key", amount: 999 }
]);
console.log(
  "\u6279\u91CF\u4FDD\u5B58:",
  sd.budgets["2026-01"] === 4800 ? "ok" : `\u5F02\u5E38 (${sd.budgets["2026-01"]})`,
  sd.budgets["2026-02"] === void 0 ? "\xB7 \u6E05\u96F6\u5DF2\u5220" : "\xB7 \u6E05\u96F6\u6CA1\u5220",
  sd.budgets["bad-key"] === void 0 ? "\xB7 \u6B6A\u952E\u5DF2\u4E22" : "\xB7 \u6B6A\u952E\u8FDB\u6765\u4E86"
);
console.log("\u6279\u91CF\u539F\u56E0:", sd.budgetNotes["2026-03"] === "\u4E09\u6708\u8D85\u4E86" ? "ok" : "\u4E22\u4E86", "\xB7 \u7A7A\u539F\u56E0\u5DF2\u6E05:", sd.budgetNotes["2026-02"] === void 0 ? "ok" : "\u8FD8\u5728");
console.log(
  "\u6279\u91CF\u8DF3\u8FC7:",
  sd.budgetSkip["2026-03"] === true ? "ok" : "\u6CA1\u8FDB\u53BB",
  "\xB7 \u53D6\u6D88\u52FE\u9009\u5DF2\u5220:",
  sd.budgetSkip["2026-04"] === void 0 ? "ok" : "\u8FD8\u5728"
);
var pool = budgetPool(m2, 2026);
console.log(
  "\u6C60\u5B50:",
  `\u5DF2\u7ED3 ${pool.setCount} \u4E2A\u6708 \xB7 \u9884\u7B97 ${pool.budget} \xB7 \u652F\u51FA ${pool.expense} \xB7 \u4F59\u989D ${pool.balance} \xB7 \u672A\u6765 ${pool.leftMonths} \u4E2A\u6708 \xB7 \u8DF3\u8FC7 ${pool.skipped} \u4E2A\u6708`
);
console.log(
  "\u6C60\u5B50 \xB7 \u62B5\u6D88\u524D:",
  pool.grossBalance === Math.round((pool.budget - pool.expense) * 100) / 100 ? `ok\uFF08${pool.grossBalance}\uFF09` : `\u5F02\u5E38 (${pool.grossBalance})`,
  "\xB7 \u52A0\u4E0A\u517C\u804C:",
  Math.abs(pool.balance - (pool.grossBalance + pool.extra)) < 5e-3 ? `ok\uFF08${pool.grossBalance} + ${pool.extra} = ${pool.balance}\uFF09` : "\u5BF9\u4E0D\u4E0A"
);
var t6 = m2.entries.find((e) => e.id === "e6");
var t7 = m2.entries.find((e) => e.id === "e7");
var t8 = m2.entries.find((e) => e.id === "e8");
var t9 = m2.entries.find((e) => e.id === "e9");
console.log(
  "\u843D\u76D8\u540E\u518D\u8BFB \xB7 \u4F1A\u51FA\u6389:",
  t6.temp === true && t6.resale === 260 ? "ok" : `\u4E22\u4E86 (temp=${t6.temp} resale=${t6.resale})`,
  "\xB7 \u6B6A\u6807\u8BB0\u5DF2\u6E05:",
  t7.temp === void 0 && t7.resale === void 0 ? "ok" : "\u8FD8\u5728",
  "\xB7 \u56DE\u6536\u4EF7 0 \u5DF2\u6E05:",
  t8.temp === true && t8.resale === void 0 ? "ok" : `\u5F02\u5E38 (${t8.resale})`,
  "\xB7 \u4E0E\u8BA2\u9605\u4E92\u65A5:",
  t9.temp === true && t9.sub === void 0 ? "ok" : `\u5F02\u5E38 (sub=${t9.sub})`
);
var it3 = m2.entries.find((e) => e.id === "e10");
console.log("\u843D\u76D8\u540E\u518D\u8BFB \xB7 \u660E\u7EC6:", it3.items?.length === 4 && it3.items[1].amount === 12 ? "ok" : `\u4E22\u4E86 (${JSON.stringify(it3.items)})`);
var saved = store.upsertEntry({ id: "e6", kind: "expense", amount: 320, date: "2026-09-12", categoryId: base.categories[0].id, temp: false });
console.log("\u53D6\u6D88\u4F1A\u51FA\u6389:", saved.temp === void 0 && saved.resale === void 0 ? "ok" : `\u6CA1\u6E05\u5E72\u51C0 (temp=${saved.temp} resale=${saved.resale})`);
store.upsertEntry({ id: "e6", kind: "expense", amount: 320, date: "2026-09-12", categoryId: base.categories[0].id, sub: "year", temp: true, resale: 250 });
var back = store.getEntry("e6");
console.log("\u6807\u56DE\u4F1A\u51FA\u6389:", back.temp === true && back.resale === 250 && back.sub === void 0 ? "ok" : `\u5F02\u5E38 (sub=${back.sub} resale=${back.resale})`);
store.touch = () => {
};
var beforeCount = store.data.entries.length;
var made = store.addEntries([
  { kind: "expense", amount: 8, date: "2026-10-22", categoryId: "c-food", note: "\u65E9\u996D" },
  { kind: "expense", amount: 12, date: "2026-10-22", categoryId: "c-food", note: "\u5976\u8336" },
  { kind: "expense", amount: 15, date: "2026-10-22", categoryId: "c-food", note: "\u6C34\u679C" },
  { kind: "income", amount: 500, date: "2026-11", categoryId: "i-parttime", note: "\u5E2E\u4EBA\u4FEE\u56FE" }
]);
var added = store.data.entries.slice(beforeCount);
console.log(
  "\u6279\u91CF\u8BB0:",
  made.length === 4 && added.length === 4 ? "ok" : `\u5F02\u5E38 (\u8FD4\u56DE ${made.length} / \u843D\u5E93 ${added.length})`,
  "\xB7 \u6708\u4EFD:",
  added.every((e) => e.month === e.date.slice(0, 7)) ? "ok" : "\u6B6A\u4E86",
  "\xB7 \u6536\u5165\u6309\u6708:",
  added[3].precision === "month" && added[3].date === "2026-11" ? "ok" : `\u5F02\u5E38 (${added[3].date})`,
  "\xB7 \u5408\u8BA1:",
  added.slice(0, 3).reduce((s, e) => s + e.amount, 0) === 35 ? "35 ok" : "\u4E0D\u5BF9"
);
var pool2 = budgetPool(store.data, 2026);
console.log("\u6C60\u5B50\u8BA4\u517C\u804C:", pool2.extra === 2300 ? "ok (1800 + 500)" : `\u5F02\u5E38 (${pool2.extra})`);
var trio = added.slice(0, 3).map((e) => e.id);
var n0 = store.data.entries.length;
var merged = store.mergeIntoItems(trio, { note: "", date: "", categoryId: "" });
var left3 = store.data.entries.filter((e) => trio.includes(e.id));
console.log(
  "\u5E76\u6210\u4E00\u6761:",
  left3.length === 1 && store.data.entries.length === n0 - 2 ? "ok" : `\u6761\u6570\u4E0D\u5BF9 (${left3.length})`,
  "\xB7 \u5408\u8BA1:",
  merged.amount === 35 ? "35 ok" : `\u5F02\u5E38 (${merged.amount})`,
  "\xB7 \u660E\u7EC6:",
  merged.items?.length === 3 && merged.items[0].note === "\u65E9\u996D" ? "ok" : `\u5F02\u5E38 (${JSON.stringify(merged.items)})`,
  "\xB7 \u540D\u79F0\u81EA\u52A8:",
  merged.note === "\u65E9\u996D \u7B49 3 \u9879" ? "ok" : `\u5F02\u5E38 (${merged.note})`,
  "\xB7 \u65E5\u671F\u53D6\u6700\u8FD1:",
  merged.date === "2026-10-22" ? "ok" : `\u5F02\u5E38 (${merged.date})`
);
var mixed = store.mergeIntoItems([merged.id, added[3].id], {});
console.log("\u6DF7\u7740\u5E76\u4E0D\u884C:", mixed === null ? "ok" : "\u5C45\u7136\u5E76\u4E86");
var tempId = store.upsertEntry({ kind: "expense", amount: 1200, date: "2026-10-26", categoryId: "c-food", note: "\u5361\u5E26", temp: true, resale: 900 }).id;
var plainId = store.upsertEntry({ kind: "expense", amount: 50, date: "2026-10-27", categoryId: "c-food", note: "\u8FD0\u8D39" }).id;
var mx = store.mergeIntoItems([tempId, plainId], {});
console.log(
  "\u4F1A\u51FA\u6389\u6309\u51C0\u989D\u5E76:",
  mx.amount === 350 ? "ok (300 + 50)" : `\u5F02\u5E38 (${mx.amount})`,
  "\xB7 \u6807\u8BB0\u5DF2\u6E05:",
  mx.temp === void 0 && mx.resale === void 0 ? "ok" : `\u8FD8\u5728 (temp=${mx.temp})`
);
var e10b = store.getEntry("e10");
var extraId = store.upsertEntry({ kind: "expense", amount: 20, date: "2026-10-25", categoryId: "c-food", note: "\u77FF\u6CC9\u6C34" }).id;
var withItems = store.mergeIntoItems(["e10", extraId], {});
console.log(
  "\u5E26\u660E\u7EC6\u7684\u518D\u5E76:",
  withItems.items?.length === 5 ? "ok (4 + 1)" : `\u5F02\u5E38 (${withItems.items?.length})`,
  "\xB7 \u5408\u8BA1:",
  withItems.amount === 78 ? "78 ok" : `\u5F02\u5E38 (${withItems.amount})`,
  "\xB7 \u8F7D\u4F53\u8FD8\u662F e10:",
  withItems.id === "e10" && e10b.id === "e10" ? "ok" : "\u6362\u4E86\u4E00\u6761"
);
var dayOne = store.upsertEntry({
  kind: "expense",
  amount: 63,
  date: "2026-11-12",
  categoryId: base.categories[0].id,
  note: "\u96F6\u788E\u51E0\u5929",
  items: [
    { note: "\u65E9\u996D", amount: 8, date: "11-11" },
    { note: "\u5976\u8336", amount: 12 },
    { note: "\u6C34\u679C", amount: 15, date: "2026-11-10" },
    { note: "\u6253\u8F66", amount: 23, date: "13" },
    { note: "\u6B6A\u65E5\u671F", amount: 5, date: "13-45" }
  ]
});
var dayItems = dayOne.items || [];
console.log(
  "\u884C\u65E5\u671F\u5F52\u4E00:",
  dayItems.length === 5 ? "ok" : `\u6761\u6570\u4E0D\u5BF9 (${dayItems.length})`,
  "\xB7 11-11 \u8865\u9F50\u5E74\u4EFD:",
  dayItems[0].date === "2026-11-11" ? "ok" : `\u5F02\u5E38 (${dayItems[0].date})`,
  "\xB7 \u7559\u7A7A\u4E0D\u5B58:",
  dayItems[1].date === void 0 ? "ok" : `\u5F02\u5E38 (${dayItems[1].date})`,
  "\xB7 \u5B8C\u6574\u65E5\u671F:",
  dayItems[2].date === "2026-11-10" ? "ok" : `\u5F02\u5E38 (${dayItems[2].date})`,
  "\xB7 \u53EA\u5199\u65E5:",
  dayItems[3].date === "2026-11-13" ? "ok" : `\u5F02\u5E38 (${dayItems[3].date})`,
  "\xB7 \u6B6A\u65E5\u671F\u5F53\u6CA1\u586B:",
  dayItems[4].date === void 0 ? "ok" : `\u5F02\u5E38 (${dayItems[4].date})`
);
var dayMap = dayItemsMap(store.data);
var at = (d) => (dayMap.get(d) || []).find((it) => it.entry.id === dayOne.id);
var aggDay = monthAgg(store.data, "2026-11");
console.log(
  "\u591A\u7B14\u4E0D\u62C6 \xB7 \u843D\u4E00\u683C:",
  at("2026-11-12")?.amount === 63 ? "12 \u53F7 63 ok" : `\u5F02\u5E38 (${JSON.stringify(at("2026-11-12"))})`,
  "\xB7 10/11/13 \u53F7\u90FD\u6CA1\u6709\u5B83:",
  !at("2026-11-10") && !at("2026-11-11") && !at("2026-11-13") ? "ok" : "\u8FD8\u662F\u62C6\u4E86",
  "\xB7 \u6574\u6761\u5E26\u4E0A\u660E\u7EC6:",
  at("2026-11-12")?.items?.length === 5 ? "ok" : `\u6CA1\u5E26 (${at("2026-11-12")?.items?.length})`,
  "\xB7 \u6708\u5EA6\u4E00\u6761 63:",
  aggDay.days["2026-11-12"]?.expense === 63 ? "ok" : `\u5F02\u5E38 (${aggDay.days["2026-11-12"]?.expense})`,
  "\xB7 \u522B\u7684\u65E5\u5B50\u6CA1\u6CBE:",
  !aggDay.days["2026-11-10"] && !aggDay.days["2026-11-11"] && !aggDay.days["2026-11-13"] ? "ok" : "\u6F0F\u5230\u522B\u7684\u5929\u4E86"
);
var text2 = store.serialize();
var back2 = store.migrate(store.parseContent(text2)).entries.find((e) => e.id === dayOne.id);
console.log(
  "\u843D\u76D8\u540E\u518D\u8BFB \xB7 \u884C\u65E5\u671F:",
  back2.items?.[0]?.date === "2026-11-11" && back2.items?.[3]?.date === "2026-11-13" ? "ok" : `\u4E22\u4E86 (${JSON.stringify(back2.items)})`
);
store.moveEntryToDate(dayOne.id, "2026-11-14");
var moved = store.data.entries.find((e) => e.id === dayOne.id);
console.log(
  "\u6574\u4F53\u632A\u4E24\u5929:",
  moved.date === "2026-11-14" ? "\u6574\u6761 ok" : `\u5F02\u5E38 (${moved.date})`,
  "\xB7 10 \u53F7 \u2192 12 \u53F7:",
  moved.items.find((it) => it.note === "\u6C34\u679C")?.date === "2026-11-12" ? "ok" : "\u6CA1\u52A8",
  "\xB7 \u7559\u7A7A\u7684\u4ECD\u7559\u7A7A:",
  moved.items.find((it) => it.note === "\u5976\u8336")?.date === void 0 ? "ok" : "\u88AB\u5199\u6B7B\u4E86"
);
var savingRaw = {
  ...base,
  accounts: [
    { id: "a1", name: "\u4E2D\u884C", icon: "\u{1F3E6}", createdAt: 1 },
    { id: "a2", name: "\u652F\u4ED8\u5B9D", createdAt: 2 },
    { id: "a3", name: "\u9EC4\u91D1\u57FA\u91D1", invest: true, createdAt: 3 },
    // 歪值：不是 true 就当普通账户（真钱不能因为写错就消失）
    { id: "a4", name: "\u6B6A\u8D26\u6237", invest: "yes", createdAt: 4 }
  ],
  savings: [
    {
      id: "s1",
      date: "2026-09-18",
      lines: [
        { accountId: "a1", amount: 1e4 },
        { accountId: "a2", amount: 2e3 },
        { accountId: "a3", amount: 3e3 }
      ],
      createdAt: 1,
      updatedAt: 1
    },
    {
      id: "s2",
      date: "2026-10-18",
      lines: [
        { accountId: "a1", amount: 11e3 },
        { accountId: "a2", amount: 2500 },
        { accountId: "a3", amount: 3200 }
      ],
      investIn: 300,
      note: "  \u8865\u4E86 300  ",
      createdAt: 2,
      updatedAt: 2
    },
    // 没日期：留着也没法画，丢掉
    { id: "s3", date: "", lines: [{ accountId: "a1", amount: 1 }], createdAt: 3 },
    // 指向不存在的账户：那一行丢掉，别的行照算
    {
      id: "s4",
      date: "2026-10-19",
      lines: [
        { accountId: "a404", amount: 999 },
        { accountId: "a1", amount: 12e3 }
      ],
      createdAt: 4,
      updatedAt: 4
    }
  ]
};
var sm = store.migrate(savingRaw);
store.data = sm;
console.log(
  "\u8D26\u6237:",
  sm.accounts.length === 4 ? "ok" : `\u6761\u6570\u4E0D\u5BF9 (${sm.accounts.length})`,
  "\xB7 \u6295\u8D44\u6807\u8BB0:",
  sm.accounts.find((a) => a.id === "a3").invest === true ? "ok" : "\u4E22\u4E86",
  "\xB7 \u6B6A\u6807\u8BB0\u5F53\u666E\u901A:",
  sm.accounts.find((a) => a.id === "a4").invest === void 0 ? "ok" : "\u88AB\u5F53\u6210\u6295\u8D44\u4E86"
);
console.log(
  "\u5FEB\u7167:",
  sm.savings.length === 3 ? "ok (\u6CA1\u65E5\u671F\u7684\u4E22\u4E86)" : `\u6761\u6570\u4E0D\u5BF9 (${sm.savings.length})`,
  "\xB7 \u6708\u4EFD:",
  sm.savings[0].month === "2026-09" ? "ok" : `\u5F02\u5E38 (${sm.savings[0].month})`,
  "\xB7 \u65B0\u6295\u8FDB\u53BB:",
  sm.savings[1].investIn === 300 ? "ok" : `\u4E22\u4E86 (${sm.savings[1].investIn})`,
  "\xB7 \u5907\u6CE8\u53BB\u7A7A\u683C:",
  sm.savings[1].note === "\u8865\u4E86 300" ? "ok" : `\u5F02\u5E38 (${sm.savings[1].note})`,
  "\xB7 \u5E7D\u7075\u8D26\u6237\u884C\u4E22\u6389:",
  sm.savings[2].lines.length === 1 && sm.savings[2].lines[0].amount === 12e3 ? "ok" : `\u5F02\u5E38 (${JSON.stringify(sm.savings[2].lines)})`
);
var pts = savingPoints(sm);
var p1 = pts[0];
var p2 = pts[1];
console.log(
  "\u50A8\u84C4\u53E3\u5F84:",
  p1.total === 12e3 ? "\u603B\u50A8\u84C4\u53EA\u52A0\u5361\u91CC\u90A3\u7EC4 ok" : `\u5F02\u5E38 (${p1.total})`,
  "\xB7 \u5176\u4E2D\u6295\u8D44:",
  p1.invest === 3e3 ? "ok" : `\u5F02\u5E38 (${p1.invest})`,
  "\xB7 \u73B0\u91D1:",
  p1.cash === 9e3 ? "ok" : `\u5F02\u5E38 (${p1.cash})`,
  "\xB7 \u8F83\u4E0A\u6B21:",
  p2.delta === 1500 ? "+1500 ok" : `\u5F02\u5E38 (${p2.delta})`,
  "\xB7 \u6295\u8D44\u6DA8\u8DCC\u6263\u6389\u65B0\u6295\u5165:",
  p2.investDelta === -100 ? "-100 ok" : `\u5F02\u5E38 (${p2.investDelta})`
);
var sum = savingSummary(sm);
console.log(
  "\u6C47\u603B:",
  sum.latest.id === void 0 && sum.latest.date === "2026-10-19" ? "\u6700\u8FD1\u4E00\u6B21 ok" : `\u5F02\u5E38 (${sum.latest?.date})`,
  "\xB7 \u6DA8\u8DCC\u7D2F\u8BA1:",
  sum.pl === -3300 ? "-3300 ok" : `\u5F02\u5E38 (${sum.pl})`,
  "\xB7 \u6295\u8D44\u5360\u6BD4:",
  Math.round(sum.investRatio * 100) === 0 ? "0% ok\uFF08\u6700\u540E\u4E00\u6B21\u6CA1\u586B\u6295\u8D44\uFF09" : `\u5F02\u5E38 (${Math.round(sum.investRatio * 100)}%)`
);
var st = store.serialize();
var sm2 = store.migrate(store.parseContent(st));
var pts2 = savingPoints(sm2);
console.log(
  "\u843D\u76D8\u540E\u518D\u8BFB \xB7 \u8D26\u6237:",
  sm2.accounts.length === 4 && sm2.accounts.find((a) => a.id === "a3").invest === true ? "ok" : `\u4E22\u4E86 (${sm2.accounts.length})`,
  "\xB7 \u5FEB\u7167:",
  pts2.length === 3 ? "ok" : `\u4E22\u4E86 (${pts2.length})`,
  "\xB7 \u884C\u8FD8\u5728:",
  pts2[0].lines === void 0 && pts2[0].snapshot.lines.length === 3 ? "ok" : "\u5F02\u5E38",
  "\xB7 \u65B0\u6295\u8FDB\u53BB:",
  pts2[1].investIn === 300 ? "ok" : "\u4E22\u4E86"
);
store.data = sm2;
var addedSnap = store.upsertSnapshot({
  date: "2026-11-01",
  lines: [
    { accountId: "a1", amount: 13e3 },
    { accountId: "a3", amount: 3300 }
  ],
  investIn: 0,
  note: "\u5341\u4E00\u6708"
});
console.log(
  "\u65B0\u5EFA\u5FEB\u7167:",
  addedSnap.month === "2026-11" && addedSnap.lines.length === 2 ? "ok" : "\u5F02\u5E38",
  "\xB7 \u6392\u5230\u6700\u540E:",
  sm2.savings[sm2.savings.length - 1].id === addedSnap.id ? "ok" : "\u6CA1\u6392\u5E8F",
  "\xB7 \u603B\u6295\u8D44:",
  savingPoints(sm2).pop().invest === 3300 ? "ok" : "\u5F02\u5E38"
);
var edited = store.upsertSnapshot({ id: addedSnap.id, date: "2026-11-01", lines: [{ accountId: "a1", amount: 13500 }] });
console.log(
  "\u6539\u5FEB\u7167:",
  edited.lines.length === 1 && savingPoints(sm2).pop().total === 13500 ? "ok" : "\u5F02\u5E38",
  "\xB7 \u6761\u6570\u6CA1\u53D8:",
  sm2.savings.length === 4 ? "ok" : `\u5F02\u5E38 (${sm2.savings.length})`
);
store.deleteAccount("a3");
console.log(
  "\u5220\u8D26\u6237:",
  sm2.accounts.some((a) => a.id === "a3") ? "\u8FD8\u5728" : "\u8D26\u6237\u6CA1\u4E86",
  "\xB7 \u5386\u53F2\u4E0A\u7684\u884C\u4E5F\u6E05\u6389:",
  sm2.savings.every((s) => !s.lines.some((l) => l.accountId === "a3")) ? "ok" : "\u8FD8\u6709\u6B8B\u7559",
  "\xB7 \u522B\u7684\u884C\u6CA1\u52A8:",
  savingPoints(sm2)[0].snapshot.lines.length === 2 ? "ok" : "\u5C11\u4E86"
);
var legacy = { ...base };
delete legacy.accounts;
delete legacy.savings;
var lm = store.migrate(legacy);
console.log(
  "\u8001\u8D26\u672C \xB7 \u81EA\u52A8\u5EFA\u8D26\u6237:",
  lm.accounts.length === 8 && lm.accounts.filter((a) => a.invest).length === 4 ? "ok\uFF084 \u5F20\u5361 + 4 \u4E2A\u6295\u8D44\uFF09" : `\u5F02\u5E38 (${lm.accounts.length})`,
  "\xB7 \u5FEB\u7167\u4E3A\u7A7A:",
  lm.savings.length === 0 ? "ok" : `\u591A\u4E86 (${lm.savings.length})`
);
var emptied = store.migrate({ ...base, accounts: [], savings: [] });
console.log("\u5220\u5149\u4E86\u4E0D\u590D\u6D3B:", emptied.accounts.length === 0 ? "ok" : `\u53C8\u585E\u56DE\u6765\u4E86 (${emptied.accounts.length})`);
var netRaw = {
  ...base,
  entries: [
    {
      id: "n1",
      kind: "expense",
      amount: 44,
      date: "2026-09-29",
      month: "2026-09",
      precision: "day",
      categoryId: "c-fun",
      note: "\u9EBB\u5C06",
      items: [
        { note: "9.29", amount: 58, date: "2026-09-29" },
        { note: "9.26", amount: -86, date: "2026-09-26" },
        { note: "9.25", amount: 32, date: "2026-09-25" },
        { note: "9.18", amount: 40, date: "2026-09-18" }
      ],
      createdAt: 1,
      updatedAt: 1
    },
    {
      // 净赢的那条：明细和是负的，所以整条是收入，但日期仍然按天
      id: "n2",
      kind: "income",
      amount: 128,
      date: "2026-09-28",
      month: "2026-09",
      precision: "day",
      categoryId: "i-other",
      note: "\u9EBB\u5C06\u8D62\u4E86",
      items: [
        { note: "9.28", amount: 58, date: "2026-09-28" },
        { note: "9.27", amount: -186, date: "2026-09-27" }
      ],
      createdAt: 2,
      updatedAt: 2
    }
  ]
};
var nm = store.migrate(netRaw);
store.data = nm;
var n1 = nm.entries.find((e) => e.id === "n1");
var n2 = nm.entries.find((e) => e.id === "n2");
console.log(
  "\u51C0\u989D\u8D26 \xB7 \u8BFB\u76D8\u4E0D\u4E22\u8D1F\u53F7:",
  n1.items?.length === 4 && n1.items[1].amount === -86 ? "ok" : `\u4E22\u4E86 (${JSON.stringify(n1.items)})`,
  "\xB7 \u51C0\u8D62\u90A3\u6761\u4ECD\u662F\u6309\u5929:",
  n2.precision === "day" && n2.items?.[1].date === "2026-09-27" ? "ok" : `\u5F02\u5E38 (${n2.precision}/${n2.items?.[1]?.date})`
);
var aggNet = monthAgg(nm, "2026-09");
console.log(
  "\u51C0\u989D\u8D26 \xB7 \u6708\u5EA6:",
  aggNet.expense === 44 ? "\u652F\u51FA 44 ok (58+32+40-86)" : `\u5F02\u5E38 (${aggNet.expense})`,
  "\xB7 \u6536\u5165:",
  aggNet.income === 128 ? "128 ok (186-58)" : `\u5F02\u5E38 (${aggNet.income})`
);
var netMap = dayItemsMap(nm);
var atN = (d) => (netMap.get(d) || []).find((it) => it.entry.id === "n1" || it.entry.id === "n2");
console.log(
  "\u51C0\u989D\u8D26 \xB7 \u591A\u7B14\u4E0D\u62C6:",
  atN("2026-09-29")?.amount === 44 ? "9.29 \u6574\u6761 44 ok" : `\u5F02\u5E38 (${atN("2026-09-29")?.amount})`,
  "\xB7 9.26 \u6CA1\u6709\u5B83:",
  atN("2026-09-26") === void 0 ? "ok" : "\u8FD8\u662F\u62C6\u4E86",
  "\xB7 9.18 \u4E5F\u6CA1\u6709:",
  atN("2026-09-18") === void 0 ? "ok" : "\u8FD8\u662F\u62C6\u4E86",
  "\xB7 \u8D62\u7684\u90A3\u6761 9.28:",
  atN("2026-09-28")?.amount === 128 ? "128 ok" : `\u5F02\u5E38 (${atN("2026-09-28")?.amount})`
);
var nt = store.serialize();
var nm2 = store.migrate(store.parseContent(nt));
var n1b = nm2.entries.find((e) => e.id === "n1");
var n2b = nm2.entries.find((e) => e.id === "n2");
console.log(
  "\u843D\u76D8\u540E\u518D\u8BFB \xB7 \u8D1F\u53F7:",
  n1b.items?.length === 4 && n1b.items[1].amount === -86 ? "ok" : `\u4E22\u4E86 (${JSON.stringify(n1b.items)})`,
  "\xB7 \u51C0\u8D62\u90A3\u6761\u8FD8\u5728\u6536\u5165:",
  n2b.kind === "income" && n2b.amount === 128 ? "ok" : `\u5F02\u5E38 (${n2b.kind}/${n2b.amount})`
);
store.data = nm2;
var beforeCats = nm2.categories.length;
var flipped = store.upsertEntry({
  kind: "expense",
  amount: 58,
  date: "2026-09-29",
  categoryId: "c-fun",
  note: "\u9EBB\u5C06\uFF08\u51C0\u8D62\uFF09",
  items: [
    { note: "9.29", amount: 58, date: "2026-09-29" },
    { note: "9.26", amount: -186, date: "2026-09-26" }
  ]
});
var flippedCat = store.category(flipped.categoryId);
console.log(
  "\u51C0\u8D62\u81EA\u52A8\u7FFB\u6210\u6536\u5165:",
  flipped.kind === "income" && flipped.amount === 128 ? "ok (128)" : `\u5F02\u5E38 (${flipped.kind}/${flipped.amount})`,
  "\xB7 \u5206\u7C7B\u4E5F\u6362\u4E86\u8FB9:",
  flippedCat?.kind === "income" ? "ok" : `\u5F02\u5E38 (${flippedCat?.kind})`,
  "\xB7 \u540C\u540D\u6536\u5165\u5206\u7C7B\u81EA\u52A8\u5EFA:",
  flippedCat?.name === "\u5A31\u4E50" ? "ok" : `\u5F02\u5E38 (${flippedCat?.name})`
);
store.upsertEntry({
  kind: "expense",
  amount: 30,
  date: "2026-09-30",
  categoryId: "c-fun",
  note: "\u9EBB\u5C06\uFF08\u53C8\u8D62\uFF09",
  items: [{ note: "\u8D62", amount: -30, date: "2026-09-30" }]
});
console.log(
  "\u540C\u540D\u5206\u7C7B\u4E0D\u91CD\u590D\u5EFA:",
  nm2.categories.filter((c) => c.name === "\u5A31\u4E50").length === 2 ? "ok\uFF08\u652F\u51FA 1 + \u6536\u5165 1\uFF09" : `\u5F02\u5E38 (${nm2.categories.filter((c) => c.name === "\u5A31\u4E50").length})`,
  "\xB7 \u5206\u7C7B\u603B\u6570 +1:",
  nm2.categories.length === beforeCats + 1 ? "ok" : `\u5F02\u5E38 (+${nm2.categories.length - beforeCats})`
);
var even = store.upsertEntry({
  kind: "expense",
  amount: 0,
  date: "2026-09-30",
  categoryId: "c-fun",
  note: "\u62B5\u5E73",
  items: [
    { note: "\u8F93", amount: 50 },
    { note: "\u8D62", amount: -50 }
  ]
});
console.log("\u62B5\u5E73\u4E0D\u778E\u7FFB:", even.kind === "expense" ? "ok" : `\u5F02\u5E38 (${even.kind})`);
store.deleteEntry(even.id);
var mA = store.upsertEntry({ kind: "expense", amount: 58, date: "2026-10-02", categoryId: "c-fun", note: "10.2 \u8F93", items: [{ note: "\u8F93", amount: 58, date: "2026-10-02" }] });
var mB = store.upsertEntry({ kind: "expense", amount: 66, date: "2026-10-05", categoryId: "c-fun", note: "10.5 \u8F93", items: [{ note: "\u8F93", amount: 66, date: "2026-10-05" }] });
var mC = store.upsertEntry({ kind: "expense", amount: 20, date: "2026-10-06", categoryId: "c-fun", note: "10.6 \u8F93", items: [{ note: "\u8F93", amount: 20, date: "2026-10-06" }] });
var mergedNet = store.mergeIntoItems([mA.id, mB.id, mC.id], {});
console.log(
  "\u51C0\u989D\u51E0\u6761\u5E76\u8D77\u6765:",
  mergedNet?.items?.length === 3 && mergedNet.amount === 144 ? "ok (144)" : `\u5F02\u5E38 (${mergedNet?.amount}/${mergedNet?.items?.length})`,
  "\xB7 \u660E\u7EC6\u90FD\u662F\u6B63\u7684:",
  (mergedNet?.items || []).every((it) => it.amount > 0) ? "ok" : "\u6DF7\u8FDB\u4E86\u8D1F\u53F7"
);
var negSaving = {
  ...base,
  accounts: [
    { id: "nc", name: "\u4E2D\u884C", createdAt: 1 },
    { id: "ni", name: "\u57FA\u91D1", invest: true, createdAt: 2 }
  ],
  savings: [
    {
      id: "ns1",
      date: "2026-10-20",
      lines: [
        { accountId: "nc", amount: 5e3 },
        { accountId: "ni", amount: -1200 }
      ],
      createdAt: 1,
      updatedAt: 1
    }
  ]
};
var ng = store.migrate(negSaving);
store.data = ng;
var ngP = savingPoints(ng)[0];
console.log(
  "\u8D1F\u4F59\u989D \xB7 \u8BFB\u76D8:",
  ngP.snapshot.lines.find((l) => l.accountId === "ni")?.amount === -1200 ? "ok (-1200)" : `\u4E22\u4E86 (${JSON.stringify(ngP.snapshot.lines)})`,
  "\xB7 \u603B\u50A8\u84C4:",
  ngP.total === 5e3 ? "5000 ok\uFF08\u53EA\u52A0\u5361\u91CC\u90A3\u7EC4\uFF09" : `\u5F02\u5E38 (${ngP.total})`,
  "\xB7 \u6295\u8D44:",
  ngP.invest === -1200 ? "ok" : `\u5F02\u5E38 (${ngP.invest})`,
  "\xB7 \u73B0\u91D1:",
  ngP.cash === 6200 ? "6200 ok\uFF085000 \u2212 (\u22121200)\uFF09" : `\u5F02\u5E38 (${ngP.cash})`
);
var ngSaved = store.upsertSnapshot({
  date: "2026-11-20",
  lines: [
    { accountId: "nc", amount: 4800 },
    { accountId: "ni", amount: -1700 }
  ],
  investIn: -500
});
console.log(
  "\u8D1F\u4F59\u989D \xB7 \u5B58\u8FDB\u53BB:",
  ngSaved.lines.find((l) => l.accountId === "ni")?.amount === -1700 ? "ok" : `\u4E22\u4E86 (${JSON.stringify(ngSaved.lines)})`,
  "\xB7 \u8D1F\u7684\u65B0\u6295\u5165\u7559\u7740:",
  ngSaved.investIn === -500 ? "ok" : `\u4E22\u4E86 (${ngSaved.investIn})`
);
var ngPts = savingPoints(ng);
console.log(
  "\u8D1F\u4F59\u989D \xB7 \u53D6\u94B1\u4E0D\u7B97\u4E8F:",
  ngPts[1].investDelta === 0 ? "0 ok" : `\u5F02\u5E38 (${ngPts[1].investDelta})`
);
var ngText = store.serialize();
var ng2 = store.migrate(store.parseContent(ngText));
var ng2Last = savingPoints(ng2).pop();
console.log(
  "\u8D1F\u4F59\u989D \xB7 \u843D\u76D8\u540E\u518D\u8BFB:",
  ng2Last.snapshot.lines.find((l) => l.accountId === "ni")?.amount === -1700 ? "ok" : `\u4E22\u4E86 (${JSON.stringify(ng2Last.snapshot.lines)})`,
  "\xB7 \u8D1F\u7684\u65B0\u6295\u5165:",
  ng2Last.investIn === -500 ? "ok" : `\u4E22\u4E86 (${ng2Last.investIn})`
);
var goodsRaw = {
  ...base,
  entries: [
    { id: "e-cat", kind: "expense", amount: 220, date: "2026-09-15", month: "2026-09", precision: "day", categoryId: "c-daily", note: "\u732B\u7CAE", createdAt: 1, updatedAt: 1 },
    { id: "e-milk", kind: "expense", amount: 268, date: "2026-09-30", month: "2026-09", precision: "day", categoryId: "c-daily", note: "\u6C34\u4E73", createdAt: 2, updatedAt: 2 }
  ],
  goodsCategories: [
    { id: "gc-pet", name: "\u5BA0\u7269", color: "#C08A2E", icon: "\u{1F43E}" },
    { id: "gc-skin", name: "\u62A4\u80A4", color: "#D98BA0", icon: "\u{1F9F4}" },
    // 歪数据：没名字的丢掉
    { id: "gc-bad", name: "  ", color: "#000" }
  ],
  goods: [
    { id: "g1", name: "\u732B\u7CAE", amount: 10, unit: "\u65A4", price: 180, date: "2026-05-12", categoryId: "gc-pet", createdAt: 1, updatedAt: 1 },
    { id: "g2", name: "\u732B\u7CAE", amount: 10, unit: "\u65A4", price: 200, date: "2026-07-20", categoryId: "gc-pet", createdAt: 2, updatedAt: 2 },
    // 从支出收编的：entryId 得留住
    { id: "g3", name: "\u732B\u7CAE", amount: 10, unit: "\u65A4", price: 220, date: "2026-09-15", entryId: "e-cat", note: "\u6362\u724C\u5B50", categoryId: "gc-pet", createdAt: 3, updatedAt: 3 },
    // 单位换了的：另起一串数，不能和「斤」比
    { id: "g4", name: "\u732B\u7CAE", amount: 5, unit: "kg", price: 130, date: "2026-10-01", categoryId: "gc-pet", createdAt: 4, updatedAt: 4 },
    { id: "g5", name: "\u6C34\u4E73", amount: 120, unit: "ml", price: 260, date: "2026-06-02", categoryId: "gc-skin", createdAt: 5, updatedAt: 5 },
    { id: "g6", name: "\u6C34\u4E73", amount: 150, unit: "ml", price: 268, date: "2026-09-30", entryId: "e-milk", categoryId: "gc-skin", createdAt: 6, updatedAt: 6 },
    // 脏数据：容量 0 除不出单价、没名字、没日期 —— 都该丢掉
    { id: "g7", name: "\u70C2\u6570\u636E", amount: 0, unit: "\u4E2A", price: 10, date: "2026-10-02", createdAt: 7, updatedAt: 7 },
    { id: "g8", name: "", amount: 3, unit: "\u4E2A", price: 10, date: "2026-10-02", createdAt: 8, updatedAt: 8 },
    { id: "g9", name: "\u6CA1\u65E5\u671F", amount: 3, unit: "\u4E2A", price: 10, date: "", createdAt: 9, updatedAt: 9 },
    // 单位没写：读盘记成「份」，不然每次都是新物品
    { id: "g10", name: "\u7EB8\u5DFE", amount: 24, unit: "", price: 60, date: "2026-10-03", createdAt: 10, updatedAt: 10 },
    // 指向不存在的支出和分类：线断掉，价格留着
    { id: "g11", name: "\u7EB8\u5DFE", amount: 24, unit: "\u5305", price: 50, date: "2026-10-04", entryId: "e-404", categoryId: "gc-404", createdAt: 11, updatedAt: 11 }
  ]
};
var gd = store.migrate(goodsRaw);
store.data = gd;
console.log(
  "\u7269\u54C1 \xB7 \u8BFB\u76D8:",
  gd.goods.length === 8 ? "ok\uFF083 \u6761\u810F\u6570\u636E\u4E22\u6389\uFF09" : `\u5F02\u5E38 (${gd.goods.length})`,
  "\xB7 \u6536\u5230\u7684\u7EBF:",
  gd.goods.find((g2) => g2.id === "g3")?.entryId === "e-cat" ? "ok" : "\u4E22\u4E86",
  "\xB7 \u65AD\u6389\u7684\u7EBF:",
  gd.goods.find((g2) => g2.id === "g11")?.entryId === void 0 ? "ok" : "\u8FD8\u6302\u7740",
  "\xB7 \u7A7A\u5355\u4F4D:",
  gd.goods.find((g2) => g2.id === "g10")?.unit === "\u4EFD" ? "ok\uFF08\u8BB0\u6210\u4EFD\uFF09" : `\u5F02\u5E38 (${gd.goods.find((g2) => g2.id === "g10")?.unit})`,
  "\xB7 \u5206\u7C7B:",
  gd.goods.find((g2) => g2.id === "g4")?.categoryId === "gc-pet" ? "ok\uFF08\u5BA0\u7269\uFF09" : "\u4E22\u4E86",
  "\xB7 \u6B6A\u5206\u7C7B:",
  gd.goods.find((g2) => g2.id === "g11")?.categoryId === void 0 ? "ok\uFF08\u53D8\u672A\u5206\u7C7B\uFF09" : "\u7559\u4E86\u4E2A\u67E5\u4E0D\u5230\u7684 id",
  "\xB7 \u7A7A\u540D\u5B57\u5206\u7C7B:",
  gd.goodsCategories.length === 2 ? "ok\uFF08\u4E22\u6389 1 \u4E2A\uFF09" : `\u5F02\u5E38 (${gd.goodsCategories.length})`,
  "\xB7 \u5206\u7C7B\u5355\u4F4D:",
  gd.goodsCategories.find((c) => c.id === "gc-pet")?.unit === "kg" && gd.goodsCategories.find((c) => c.id === "gc-skin")?.unit === "ml" ? "ok\uFF08\u8001\u8D26\u672C\u6309\u6700\u8FD1\u4E00\u6B21\u8865\uFF1Akg / ml\uFF09" : `\u5F02\u5E38 (${gd.goodsCategories.find((c) => c.id === "gc-pet")?.unit} / ${gd.goodsCategories.find((c) => c.id === "gc-skin")?.unit})`
);
var gRows = goodsRows(gd);
var gBy = (id) => gRows.find((r) => r.goods.id === id);
console.log(
  "\u7269\u54C1 \xB7 \u5355\u4EF7:",
  gBy("g1").unitPrice === 18 && gBy("g3").unitPrice === 22 ? "ok\uFF0818 / 22\uFF09" : `\u5F02\u5E38 (${gBy("g1").unitPrice} / ${gBy("g3").unitPrice})`,
  "\xB7 \u8D35\u4E86:",
  gBy("g3").diff === 2 && gBy("g3").pct !== void 0 && Math.abs(gBy("g3").pct - 0.1) < 1e-9 ? "ok\uFF08+2 / +10%\uFF09" : `\u5F02\u5E38 (${gBy("g3").diff} / ${gBy("g3").pct})`,
  "\xB7 \u7B2C\u4E00\u6B21:",
  gBy("g1").diff === void 0 ? "ok" : "\u4E0D\u8BE5\u6709\u5BF9\u6BD4"
);
console.log(
  "\u7269\u54C1 \xB7 \u6362\u5355\u4F4D:",
  gBy("g4").diff === void 0 ? "ok\uFF08kg \u81EA\u5DF1\u4E00\u4E32\uFF09" : `\u5F02\u5E38 (${gBy("g4").diff})`,
  "\xB7 \u6C34\u4E73\u6DA8\u4EF7:",
  (() => {
    const d = gBy("g6").diff;
    return Math.abs(d - (268 / 150 - 260 / 120)) < 2e-4 ? `ok (${d.toFixed(3)})` : `\u5F02\u5E38 (${d})`;
  })()
);
var gGroups = goodsGroups(gd);
var catGroup = gGroups.find((g2) => g2.name === "\u5BA0\u7269");
var skinGroup = gGroups.find((g2) => g2.name === "\u62A4\u80A4");
console.log(
  "\u7269\u54C1 \xB7 \u5206\u7EC4:",
  catGroup.rows.length === 4 && catGroup.units.length === 2 ? "ok\uFF08\u5BA0\u7269 4 \u6B21 / 2 \u4E2A\u5355\u4F4D\uFF09" : `\u5F02\u5E38 (${catGroup.rows.length}/${catGroup.units.length})`,
  "\xB7 \u6700\u65B0\u4E00\u6761:",
  catGroup.latest.goods.id === "g4" ? "ok\uFF08kg \u90A3\u6761\uFF09" : `\u5F02\u5E38 (${catGroup.latest.goods.id})`,
  "\xB7 \u7EC4\u5934\u662F\u5206\u7C7B:",
  catGroup.categoryId === "gc-pet" && skinGroup?.categoryId === "gc-skin" ? "ok\uFF08\u5BA0\u7269 / \u62A4\u80A4\uFF09" : "\u7EC4\u5934\u8FD8\u662F\u7269\u54C1\u540D",
  "\xB7 \u54C1\u724C\u5728\u884C\u91CC:",
  catGroup.rows.some((r) => r.goods.name === "\u732B\u7CAE") ? "ok" : "\u5177\u4F53\u7269\u54C1\u4E22\u4E86",
  "\xB7 \u6392\u5E8F:",
  gGroups[0].name === "\u7EB8\u5DFE" ? "ok\uFF08\u6700\u8FD1\u4E70\u8FC7\u7684\u6392\u524D\u9762\uFF09" : `\u5F02\u5E38 (${gGroups[0].name})`
);
var gSum = goodsSummary(gd, "2026-09");
console.log(
  "\u7269\u54C1 \xB7 \u6C47\u603B:",
  gSum.count === 3 ? "3 \u7C7B ok" : `\u5F02\u5E38 (${gSum.count})`,
  "\xB7 \u6BD4\u4E0A\u6B21\u8D35:",
  gSum.pricier === 0 ? "0 \u7C7B ok\uFF08\u6700\u65B0\u90A3\u6B21\u90FD\u6362\u4E86\u5355\u4F4D/\u66F4\u4FBF\u5B9C\uFF09" : `\u5F02\u5E38 (${gSum.pricier})`,
  "\xB7 \u6BD4\u4E0A\u6B21\u4FBF\u5B9C:",
  gSum.cheaper === 1 ? "1 \u7C7B ok\uFF08\u62A4\u80A4\uFF09" : `\u5F02\u5E38 (${gSum.cheaper})`,
  "\xB7 9 \u6708\u4E70\u5165:",
  gSum.monthSpend === 488 && gSum.monthCount === 2 ? "ok\uFF08220+268\uFF09" : `\u5F02\u5E38 (${gSum.monthSpend}/${gSum.monthCount})`,
  "\xB7 \u6700\u8FD1\u4E00\u6B21:",
  gSum.latest?.goods.id === "g11" ? "ok" : `\u5F02\u5E38 (${gSum.latest?.goods.id})`
);
var gText = store.serialize();
var gd2 = store.migrate(store.parseContent(gText));
console.log(
  "\u7269\u54C1 \xB7 \u843D\u76D8\u540E\u518D\u8BFB:",
  gd2.goods.length === gd.goods.length ? `ok\uFF08${gd2.goods.length} \u6761\uFF09` : `\u4E22\u4E86 (${gd2.goods.length} / ${gd.goods.length})`,
  "\xB7 \u5355\u503C\u8FD8\u5728:",
  gd2.goods.find((g2) => g2.id === "g3")?.amount === 10 && gd2.goods.find((g2) => g2.id === "g3")?.unit === "\u65A4" ? "ok" : "\u5BB9\u91CF\u6216\u5355\u4F4D\u4E22\u4E86",
  "\xB7 \u5206\u7C7B\u8FD8\u5728:",
  gd2.goodsCategories.length === 2 && gd2.goods.find((g2) => g2.id === "g4")?.categoryId === "gc-pet" ? "ok" : `\u4E22\u4E86 (${gd2.goodsCategories.length} / ${gd2.goods.find((g2) => g2.id === "g4")?.categoryId})`
);
store.data = gd2;
var gAdded = store.upsertGoods({ name: "\u732B\u7802", amount: 4, unit: "\u5305", price: 120, date: "2026-10-08" });
console.log(
  "\u7269\u54C1 \xB7 \u65B0\u5EFA:",
  gAdded && gAdded.unit === "\u5305" && gAdded.amount === 4 ? "ok" : "\u5931\u8D25",
  "\xB7 \u5BB9\u91CF 0 \u62D2\u6536:",
  store.upsertGoods({ name: "\u7A7A", amount: 0, unit: "\u4E2A", price: 10, date: "2026-10-09" }) === null ? "ok" : "\u4E0D\u8BE5\u6536",
  "\xB7 \u6CA1\u540D\u5B57\u62D2\u6536:",
  store.upsertGoods({ name: "  ", amount: 1, unit: "\u4E2A", price: 10, date: "2026-10-09" }) === null ? "ok" : "\u4E0D\u8BE5\u6536"
);
var gEdited = store.upsertGoods({ id: gAdded.id, name: "\u732B\u7802", amount: 5, unit: "\u5305", price: 120, date: "2026-10-08" });
console.log("\u7269\u54C1 \xB7 \u6539\u5BB9\u91CF:", gEdited.amount === 5 ? "ok\uFF08\u5355\u4EF7\u4ECE 30 \u53D8 24\uFF09" : `\u5F02\u5E38 (${gEdited.amount})`);
var linked = store.upsertGoods({ name: "\u725B\u5976", amount: 12, unit: "\u76D2", price: 60, date: "2026-10-10", entryId: "e-cat" });
console.log(
  "\u7269\u54C1 \xB7 \u6536\u7F16\u652F\u51FA:",
  linked?.entryId === "e-cat" ? "ok" : "\u6CA1\u6302\u4E0A",
  "\xB7 \u53CD\u67E5\u5F97\u5230:",
  store.goodsOfEntry("e-cat")?.id === linked?.id ? "ok" : "\u67E5\u4E0D\u5230",
  "\xB7 \u4E00\u652F\u51FA\u4E00\u4EF6:",
  gd2.goods.filter((g2) => g2.entryId === "e-cat").length === 1 ? "ok\uFF08\u539F\u6765\u90A3\u6761\u677E\u624B\u4E86\uFF09" : "\u6302\u4E86\u4E24\u6761"
);
store.upsertGoods({ id: linked.id, name: "\u725B\u5976", amount: 12, unit: "\u76D2", price: 60, date: "2026-10-10", entryId: null });
console.log("\u7269\u54C1 \xB7 \u65AD\u5F00\u652F\u51FA:", store.goodsById(linked.id)?.entryId === void 0 ? "ok" : "\u8FD8\u6302\u7740");
store.upsertGoods({ id: "g3", name: "\u732B\u7CAE", amount: 10, unit: "\u65A4", price: 220, date: "2026-09-15", entryId: "e-cat" });
store.deleteEntry("e-cat");
var afterDel = store.migrate(store.parseContent(store.serialize()));
console.log(
  "\u7269\u54C1 \xB7 \u652F\u51FA\u5220\u4E86:",
  afterDel.goods.find((g2) => g2.id === "g3")?.entryId === void 0 ? "ok\uFF08\u7EBF\u65AD\u4E86\uFF09" : "\u7EBF\u8FD8\u6302\u7740",
  "\xB7 \u4EF7\u683C\u8FD8\u5728:",
  afterDel.goods.find((g2) => g2.id === "g3")?.price === 220 ? "ok" : "\u4EF7\u683C\u4E5F\u6CA1\u4E86"
);
var gcFood = store.addGoodsCategory("\u98DF\u54C1", "#E8836B", "\u{1F35A}", "\u5305");
var gForce = store.upsertGoods({ id: gAdded.id, name: "\u732B\u7802", amount: 5, unit: "\u888B", price: 120, date: "2026-10-08", categoryId: gcFood.id });
var gcToy = store.addGoodsCategory("\u73A9\u5177", "#7FB069");
var gSeed = store.upsertGoods({ name: "\u9017\u732B\u68D2", amount: 1, unit: "\u6839", price: 15, date: "2026-10-11", categoryId: gcToy.id });
store.updateGoodsCategory(gcFood.id, { name: "\u5403\u7684" });
var gcNow = store.goodsCategory(gcFood.id);
console.log(
  "\u7269\u54C1\u5206\u7C7B \xB7 \u65B0\u5EFA:",
  store.data.goodsCategories.some((c) => c.id === gcFood.id) ? "ok" : "\u6CA1\u5EFA\u51FA\u6765",
  "\xB7 \u6302\u4E0A:",
  store.goodsById(gAdded.id)?.categoryId === gcFood.id ? "ok" : "\u6CA1\u6302\u4E0A",
  "\xB7 \u6539\u540D\u540C\u6B65:",
  gcNow.name === "\u5403\u7684" ? "ok" : `\u5F02\u5E38 (${gcNow.name})`,
  "\xB7 \u8BA1\u6570:",
  store.countGoodsOfCategory(gcFood.id) === 1 ? "ok\uFF081 \u6B21\uFF09" : `\u5F02\u5E38 (${store.countGoodsOfCategory(gcFood.id)})`,
  "\xB7 \u5355\u4F4D\u8DDF\u5206\u7C7B\u8D70:",
  gForce.unit === "\u5305" ? "ok\uFF08\u5206\u7C7B\u7684\u300C\u5305\u300D\u538B\u8FC7\u4F20\u8FDB\u6765\u7684\u300C\u888B\u300D\uFF09" : `\u5F02\u5E38 (${gForce.unit})`,
  "\xB7 \u6CA1\u5B9A\u5355\u4F4D\u65F6:",
  store.goodsCategory(gcToy.id)?.unit === "\u6839" && gSeed.unit === "\u6839" ? "ok\uFF08\u7B2C\u4E00\u6B21\u8BB0\u7684\u5B9A\u4E0B\u6765\uFF09" : `\u5F02\u5E38 (${store.goodsCategory(gcToy.id)?.unit})`,
  "\xB7 \u540C\u7C7B\u4E0A\u6B21:",
  store.lastGoodsOfCategory("gc-pet", "\u65A4", "2026-10-01")?.id === "g3" ? "ok\uFF08\u6309\u7C7B\u627E\u5F97\u5230\uFF09" : "\u6CA1\u627E\u5230"
);
var uncategorized = store.deleteGoodsCategory(gcFood.id);
console.log(
  "\u7269\u54C1\u5206\u7C7B \xB7 \u5220\u9664:",
  uncategorized === 1 && !store.goodsCategory(gcFood.id) ? "ok\uFF08\u8BB0\u5F55\u4FDD\u7559\uFF09" : `\u5F02\u5E38 (${uncategorized})`,
  "\xB7 \u53D8\u672A\u5206\u7C7B:",
  store.goodsById(gAdded.id)?.categoryId === void 0 ? "ok" : "\u8FD8\u6302\u7740",
  "\xB7 \u7269\u54C1\u8FD8\u5728:",
  !!store.goodsById(gAdded.id) ? "ok" : "\u628A\u7269\u54C1\u4E5F\u5220\u4E86"
);
store.deleteGoods(gAdded.id);
console.log("\u7269\u54C1 \xB7 \u5220\u4E00\u6761:", !store.data.goods.some((g2) => g2.id === gAdded.id) ? "ok" : "\u6CA1\u5220\u6389");
var itemData = {
  ...base,
  entries: [
    {
      id: "e-set",
      kind: "expense",
      amount: 1115.72,
      date: "2024-05-20",
      month: "2024-05",
      precision: "day",
      categoryId: base.categories[0].id,
      note: "\u6B27\u83B1\u96C5\u6C34\u4E73",
      items: [
        { note: "\u590D\u989C\u5988\u5988", amount: 250.91 },
        { note: "\u73BB\u8272\u56E02", amount: 267.69 },
        { note: "\u73BB\u8272\u56E0", amount: 253.34, date: "2024-05-18" },
        { note: "\u80F6\u539F\u6C34", amount: 156.07 },
        { note: "\u9632\u6652", amount: 187.71, date: "2024-05-13" }
      ],
      createdAt: 1,
      updatedAt: 1
    }
  ],
  goods: [
    // 挂在第 2 项上：下标得留住
    { id: "gi1", name: "\u73BB\u8272\u56E02", amount: 30, unit: "ml", price: 267.69, date: "2024-05-20", entryId: "e-set", itemIndex: 1, createdAt: 1, updatedAt: 1 },
    // 越界：明细只有 5 项，退回「对整笔」，支出那条线还留着
    { id: "gi2", name: "\u9632\u6652", amount: 50, unit: "ml", price: 187.71, date: "2024-05-13", entryId: "e-set", itemIndex: 9, createdAt: 2, updatedAt: 2 },
    // 对整笔的老记录：语义不变
    { id: "gi3", name: "\u6B27\u83B1\u96C5\u6C34\u4E73", amount: 1, unit: "\u5957", price: 1115.72, date: "2024-05-20", entryId: "e-set", createdAt: 3, updatedAt: 3 },
    // 没挂支出却写着下标：没意义，清掉
    { id: "gi4", name: "\u9632\u6652", amount: 50, unit: "ml", price: 187.71, date: "2024-05-13", itemIndex: 1, createdAt: 4, updatedAt: 4 }
  ]
};
var id1 = store.migrate(itemData);
store.data = id1;
var iBy = (id) => id1.goods.find((g2) => g2.id === id);
console.log(
  "\u7269\u54C1 \xB7 \u5206\u9879\u8BFB\u76D8:",
  iBy("gi1").itemIndex === 1 && iBy("gi1").entryId === "e-set" ? "ok\uFF08\u7B2C 2 \u9879\uFF09" : `\u4E22\u4E86 (${iBy("gi1").itemIndex})`,
  "\xB7 \u8D8A\u754C\u9000\u56DE\u6574\u7B14:",
  iBy("gi2").itemIndex === void 0 && iBy("gi2").entryId === "e-set" ? "ok" : `\u5F02\u5E38 (${iBy("gi2").itemIndex}/${iBy("gi2").entryId})`,
  "\xB7 \u6574\u7B14\u4E0D\u53D7\u5F71\u54CD:",
  iBy("gi3").itemIndex === void 0 ? "ok" : "\u591A\u51FA\u4E86\u4E0B\u6807",
  "\xB7 \u6CA1\u6302\u652F\u51FA:",
  iBy("gi4").itemIndex === void 0 ? "ok\uFF08\u4E0B\u6807\u6E05\u6389\uFF09" : "\u7559\u4E86\u4E2A\u5B64\u4E0B\u6807",
  "\xB7 \u53CD\u67E5:",
  store.goodsOfEntryItem("e-set", 1)?.id === "gi1" ? "ok" : "\u67E5\u4E0D\u5230",
  "\xB7 \u6574\u7B14\u53CD\u67E5:",
  store.goodsOfEntry("e-set")?.itemIndex === void 0 ? "ok\uFF08\u4E0D\u7B97\u5206\u9879\uFF09" : "\u628A\u5206\u9879\u5F53\u6210\u6574\u7B14\u4E86"
);
store.upsertGoods({ name: "\u80F6\u539F\u6C34", amount: 200, unit: "ml", price: 156.07, date: "2024-05-20", entryId: "e-set", itemIndex: 3 });
store.upsertGoods({ name: "\u9632\u6652", amount: 50, unit: "ml", price: 187.71, date: "2024-05-13", entryId: "e-set", itemIndex: 4 });
console.log(
  "\u7269\u54C1 \xB7 \u5206\u9879\u5404\u8BB0\u5404\u7684:",
  store.goodsOfEntryItem("e-set", 3)?.name === "\u80F6\u539F\u6C34" && store.goodsOfEntryItem("e-set", 4)?.name === "\u9632\u6652" ? "ok" : "\u4E22\u4E86\u4E00\u9879",
  "\xB7 \u6574\u7B14\u8FD8\u5728:",
  iBy("gi3").entryId === "e-set" ? "ok" : "\u88AB\u6324\u6389\u4E86"
);
var dup = store.upsertGoods({ name: "\u73BB\u8272\u56E02", amount: 30, unit: "ml", price: 300, date: "2024-05-21", entryId: "e-set", itemIndex: 1 });
console.log(
  "\u7269\u54C1 \xB7 \u540C\u4E00\u9879\u53EA\u8BA4\u4E00\u6761:",
  iBy("gi1").entryId === void 0 && store.goodsOfEntryItem("e-set", 1)?.id === dup.id ? "ok" : "\u6302\u4E86\u4E24\u6761"
);
var iText = store.serialize();
var id2 = store.migrate(store.parseContent(iText));
store.data = id2;
console.log(
  "\u7269\u54C1 \xB7 \u5206\u9879\u843D\u76D8:",
  id2.goods.find((g2) => g2.id === dup.id)?.itemIndex === 1 ? "ok" : "\u4E0B\u6807\u4E22\u4E86",
  "\xB7 \u8D8A\u754C\u90A3\u6761\u4ECD\u7136\u5BF9\u6574\u7B14:",
  id2.goods.find((g2) => g2.id === "gi2")?.itemIndex === void 0 ? "ok" : "\u4E0B\u6807\u53C8\u5192\u51FA\u6765\u4E86"
);
store.upsertEntry({
  id: "e-set",
  kind: "expense",
  amount: 1115.72,
  date: "2024-05-20",
  categoryId: base.categories[0].id,
  note: "\u6B27\u83B1\u96C5\u6C34\u4E73",
  items: [
    { note: "\u590D\u989C\u5988\u5988", amount: 250.91 },
    { note: "\u73BB\u8272\u56E02", amount: 267.69 }
  ]
});
console.log(
  "\u7269\u54C1 \xB7 \u660E\u7EC6\u5220\u77ED:",
  store.data.goods.filter((g2) => g2.entryId === "e-set").every((g2) => g2.itemIndex === void 0 || g2.itemIndex < 2) ? "ok\uFF083/4 \u9879\u9000\u56DE\u6574\u7B14\uFF09" : "\u8FD8\u6307\u7740\u4E0D\u5B58\u5728\u7684\u9879",
  "\xB7 \u7B2C 2 \u9879\u8FD8\u5728:",
  store.goodsOfEntryItem("e-set", 1)?.id === dup.id ? "ok" : "\u88AB\u8BEF\u6E05\u4E86"
);
var badItem = store.upsertGoods({ name: "\u4E71\u6307", amount: 1, unit: "\u4E2A", price: 1, date: "2024-05-20", entryId: "e-set", itemIndex: 7 });
console.log("\u7269\u54C1 \xB7 \u6B6A\u4E0B\u6807:", badItem.itemIndex === void 0 && badItem.entryId === "e-set" ? "ok\uFF08\u6309\u6574\u7B14\u8BB0\uFF09" : `\u5F02\u5E38 (${badItem.itemIndex})`);
var subData = {
  ...base,
  entries: [
    { id: "s1", kind: "expense", amount: 99, date: "2022-09-03", month: "2022-09", precision: "day", categoryId: base.categories[0].id, note: "\u8BDD\u8D39", sub: "year", createdAt: 1, updatedAt: 1 },
    { id: "s2", kind: "expense", amount: 99, date: "2023-09-13", month: "2023-09", precision: "day", categoryId: base.categories[0].id, note: "\u8BDD\u8D39", sub: "year", createdAt: 2, updatedAt: 2 },
    { id: "s3", kind: "expense", amount: 89, date: "2025-09-06", month: "2025-09", precision: "day", categoryId: base.categories[0].id, note: "\u8BDD\u8D39", sub: "year", createdAt: 3, updatedAt: 3 },
    { id: "s4", kind: "expense", amount: 99, date: "2026-09-01", month: "2026-09", precision: "day", categoryId: base.categories[0].id, note: "\u8BDD\u8D39", sub: "year", createdAt: 4, updatedAt: 4 },
    // 同年又记了一笔：同一个周期只算一期，不能变成「今年续了两年」
    { id: "s5", kind: "expense", amount: 99, date: "2026-08-01", month: "2026-08", precision: "day", categoryId: base.categories[0].id, note: "\u8BDD\u8D39", sub: "year", createdAt: 5, updatedAt: 5 },
    { id: "m1", kind: "expense", amount: 25, date: "2026-09-01", month: "2026-09", precision: "day", categoryId: base.categories[0].id, note: "\u89C6\u9891\u4F1A\u5458", sub: "month", createdAt: 6, updatedAt: 6 },
    { id: "m2", kind: "expense", amount: 25, date: "2026-10-08", month: "2026-10", precision: "day", categoryId: base.categories[0].id, note: "\u89C6\u9891\u4F1A\u5458", sub: "month", createdAt: 7, updatedAt: 7 },
    { id: "m3", kind: "expense", amount: 25, date: "2026-11-01", month: "2026-11", precision: "day", categoryId: base.categories[0].id, note: "\u89C6\u9891\u4F1A\u5458", sub: "month", createdAt: 8, updatedAt: 8 }
  ]
};
var sb = subscriptionBoard(subData);
var phone = sb.items.find((i) => i.name === "\u8BDD\u8D39");
var video = sb.items.find((i) => i.name === "\u89C6\u9891\u4F1A\u5458");
console.log(
  "\u8BA2\u9605 \xB7 \u5E74\u4ED8\u5386\u53F2:",
  phone.periods === 4 ? "ok\uFF084 \u5E74\uFF09" : `\u5F02\u5E38 (${phone.periods})`,
  "\xB7 \u6700\u65E9\u4E00\u671F:",
  phone.firstDate === "2022-09-03" ? "ok" : `\u5F02\u5E38 (${phone.firstDate})`,
  "\xB7 \u6700\u8FD1\u4E00\u671F:",
  phone.lastDate === "2026-09-01" ? "ok" : `\u5F02\u5E38 (${phone.lastDate})`,
  "\xB7 \u540C\u5E74\u53BB\u91CD:",
  phone.periods === 4 ? "ok" : "\u628A\u540C\u4E00\u5E74\u7B97\u6210\u4E24\u671F\u4E86"
);
console.log(
  "\u8BA2\u9605 \xB7 \u6708\u4ED8\u5386\u53F2:",
  video.periods === 3 ? "ok\uFF083 \u671F\uFF09" : `\u5F02\u5E38 (${video.periods})`,
  "\xB7 \u6700\u65E9\u4E00\u671F:",
  video.firstDate === "2026-09-01" ? "ok" : `\u5F02\u5E38 (${video.firstDate})`
);
var tempData = {
  ...base,
  entries: [
    { id: "t1", kind: "expense", amount: 320, date: "2026-09-12", month: "2026-09", precision: "day", categoryId: base.categories[0].id, note: "\u585E\u5C14\u8FBE\u5361\u5E26", temp: true, resale: 260, createdAt: 1, updatedAt: 1 },
    { id: "t2", kind: "expense", amount: 680, date: "2026-11-05", month: "2026-11", precision: "day", categoryId: base.categories[0].id, note: "\u6F14\u5531\u4F1A\u7968", temp: true, createdAt: 2, updatedAt: 2 },
    { id: "t3", kind: "expense", amount: 50, date: "2026-09-14", month: "2026-09", precision: "day", categoryId: base.categories[0].id, note: "\u96F6\u56DE\u6536", temp: true, resale: 0, createdAt: 3, updatedAt: 3 }
  ]
};
var tr = tempRows(tempData);
console.log(
  "\u4F1A\u51FA\u6389 \xB7 \u53EA\u5217\u5F85\u56DE\u6536:",
  tr.length === 2 ? "ok\uFF082 \u7B14\uFF09" : `\u5F02\u5E38 (${tr.length})`,
  "\xB7 \u5DF2\u56DE\u6536\u7684\u85CF\u8D77\u6765:",
  !tr.some((r) => r.entry.id === "t1") ? "ok" : "\u8FD8\u5728",
  "\xB7 \u6CA1\u586B\u56DE\u6536\u4EF7\u7684\u7559\u7740:",
  tr.some((r) => r.entry.id === "t2" && r.resale === 0) ? "ok" : "\u4E22\u4E86"
);
var projectRaw = {
  ...base,
  entries: [
    { id: "p1", kind: "expense", amount: 200, date: "2026-03-02", month: "2026-03", precision: "day", categoryId: base.categories[0].id, note: "\u62CD\u7247", createdAt: 1, updatedAt: 1 },
    { id: "p2", kind: "expense", amount: 800, date: "2026-03-20", month: "2026-03", precision: "day", categoryId: base.categories[0].id, note: "\u62D4\u5DE6\u7259", createdAt: 2, updatedAt: 2 },
    { id: "p3", kind: "expense", amount: 900, date: "2026-04-03", month: "2026-04", precision: "day", categoryId: base.categories[0].id, note: "\u62D4\u53F3\u7259", createdAt: 3, updatedAt: 3 },
    { id: "p4", kind: "income", amount: 300, date: "2026-05", month: "2026-05", precision: "month", categoryId: "i-other", note: "\u5355\u4F4D\u62A5\u9500", createdAt: 4, updatedAt: 4 }
  ],
  projects: [
    { id: "pj1", name: "\u62D4\u667A\u9F7F", entryIds: ["p1", "p2", "p3", "p4", "ghost"], refund: 500, refundDate: "2026-05-08", note: "\u5355\u4F4D\u62A5\u4E00\u534A", createdAt: 1 },
    // 同一笔又写进第二件事：读盘时该以先出现的为准
    { id: "pj2", name: "\u91CD\u590D", entryIds: ["p2"], createdAt: 2 },
    // 歪金额：负数当没填
    { id: "pj3", name: "\u6B6A\u7684", entryIds: [], refund: -30, createdAt: 3 },
    { id: "pj4", name: "", entryIds: [], createdAt: 4 }
  ]
};
var pm = store.migrate(projectRaw);
store.data = pm;
var prow = projectRows(pm).find((r) => r.project.id === "pj1");
console.log(
  "\u4E8B\u9879 \xB7 \u8FC1\u79FB:",
  prow.count === 4 ? "ok\uFF084 \u7B14\uFF09" : `\u5F02\u5E38 (${prow.count})`,
  "\xB7 \u5E7D\u7075\u6210\u5458\u4E22\u6389:",
  !prow.project.entryIds.includes("ghost") ? "ok" : "\u8FD8\u5728",
  "\xB7 \u4E00\u7B14\u53EA\u5F52\u4E00\u4E2A:",
  (pm.projects.find((p) => p.id === "pj2")?.entryIds.length || 0) === 0 ? "ok" : "\u4E24\u5904\u90FD\u6709",
  "\xB7 \u8D1F\u6570\u62A5\u9500\u5F53\u6CA1\u586B:",
  pm.projects.find((p) => p.id === "pj3")?.refund === void 0 ? "ok" : "\u7559\u4E0B\u4E86",
  "\xB7 \u7A7A\u540D\u5B57\u515C\u5E95:",
  pm.projects.find((p) => p.id === "pj4")?.name === "\u672A\u547D\u540D\u4E8B\u9879" ? "ok" : "\u7A7A\u4E86"
);
console.log(
  "\u4E8B\u9879 \xB7 \u5408\u8D26:",
  prow.expenseTotal === 1900 ? "ok\uFF08\u652F\u51FA 1900\uFF09" : `\u5F02\u5E38 (${prow.expenseTotal})`,
  "\xB7 \u56DE\u6536 = \u62A5\u9500 + \u6536\u5165:",
  prow.recovered === 800 ? "ok\uFF08800\uFF09" : `\u5F02\u5E38 (${prow.recovered})`,
  "\xB7 \u51C0\u652F\u51FA:",
  prow.net === 1100 ? "ok\uFF081100\uFF09" : `\u5F02\u5E38 (${prow.net})`,
  "\xB7 \u65E5\u671F\u8303\u56F4:",
  prow.from === "2026-03-02" && prow.to === "2026-05" ? "ok" : `\u5F02\u5E38 (${prow.from}~${prow.to})`
);
var pText = store.serialize();
var pm2 = store.migrate(store.parseContent(pText));
var prow2 = projectRows(pm2).find((r) => r.project.id === "pj1");
console.log(
  "\u4E8B\u9879 \xB7 \u843D\u76D8\u518D\u8BFB:",
  pm2.projects.length === 4 ? "ok\uFF084 \u4EF6\uFF09" : `\u5F02\u5E38 (${pm2.projects.length})`,
  "\xB7 \u6210\u5458\u8FD8\u5728:",
  prow2.count === 4 ? "ok" : `\u5F02\u5E38 (${prow2.count})`,
  "\xB7 \u62A5\u9500\u8FD8\u5728:",
  prow2.project.refund === 500 ? "ok" : `\u5F02\u5E38 (${prow2.project.refund})`,
  "\xB7 \u51C0\u652F\u51FA\u4E0D\u53D8:",
  prow2.net === 1100 ? "ok" : `\u5F02\u5E38 (${prow2.net})`
);
store.data = pm2;
store.deleteEntry("p1");
console.log("\u4E8B\u9879 \xB7 \u5220\u8BB0\u5F55:", projectRows(store.data).find((r) => r.project.id === "pj1").count === 3 ? "ok\uFF08\u8DDF\u7740\u6458\u6389\uFF09" : "\u8FD8\u7559\u7740");
store.upsertEntry({ id: "sp1", kind: "expense", amount: 300, date: "2026-06-01", categoryId: base.categories[0].id, note: "\u5206\u671F", spread: { count: 3, freq: "month", from: "2026-06-01" } });
var spId = store.data.entries[store.data.entries.length - 1].id;
store.addProject({ name: "\u62C6\u5F00\u6D4B\u8BD5", entryIds: [spId] });
var spPj = store.projectOfEntry(spId);
store.unmergeSpread(spId);
console.log(
  "\u4E8B\u9879 \xB7 \u62C6\u5206\u6B21:",
  (store.data.projects.find((p) => p.id === spPj.id)?.entryIds.length || 0) === 3 ? "ok\uFF08\u8DDF\u7740\u62C6\u5F00\uFF09" : "\u4E8B\u9879\u88AB\u6E05\u7A7A\u4E86"
);
var tripBase = {
  ...base,
  entries: [
    { id: "t-hotel", kind: "expense", amount: 174.52, date: "2026-08-29", month: "2026-08", precision: "day", categoryId: "c-transport", note: "\u5317\u4EAC\u9152\u5E97", createdAt: 1, updatedAt: 1 },
    { id: "t-train", kind: "expense", amount: 497.74, date: "2026-08-29", month: "2026-08", precision: "day", categoryId: "c-transport", note: "\u9A6C\u978D\u5C71-\u5317\u4EAC", createdAt: 2, updatedAt: 2 },
    { id: "t-taxi", kind: "expense", amount: 45.6, date: "2026-08-30", month: "2026-08", precision: "day", categoryId: "c-transport", note: "\u6253\u8F66", createdAt: 3, updatedAt: 3 },
    { id: "t-other", kind: "expense", amount: 100, date: "2026-08-15", month: "2026-08", precision: "day", categoryId: "c-food", note: "\u5403\u996D", createdAt: 4, updatedAt: 4 },
    { id: "t-income", kind: "income", amount: 5874, date: "2026-11", month: "2026-11", precision: "month", categoryId: "i-salary", note: "\u51FA\u5DEE\u62A5\u9500", createdAt: 5, updatedAt: 5 }
  ]
};
var tripRaw = {
  ...tripBase,
  trips: [
    {
      id: "tp1",
      name: "8 \u6708\u5317\u4EAC\u51FA\u5DEE",
      legs: [{ from: "2026-08-01", to: "2026-08-31", perDay: 180 }],
      entryIds: ["t-hotel", "t-train", "t-taxi"],
      incomeEntryIds: ["t-income"],
      createdAt: 1
    }
  ]
};
var td = store.migrate(tripRaw);
store.data = td;
var trow = tripRows(td)[0];
console.log(
  "\u51FA\u5DEE \xB7 \u884C\u7A0B:",
  daysInclusive("2026-08-29", "2026-08-31") === 3 ? "ok\uFF0829\u219231 = 3 \u5929\uFF09" : "\u7B97\u9519",
  "\xB7 \u81EA\u52A8\u5929\u6570:",
  trow.days === 31 ? "ok\uFF0831 \u5929\uFF09" : `\u5F02\u5E38 (${trow.days})`,
  "\xB7 \u8865\u8D34:",
  trow.allowance === 5580 ? "ok\uFF0831 \xD7 180\uFF09" : `\u5F02\u5E38 (${trow.allowance})`,
  "\xB7 \u57AB\u4ED8:",
  trow.cost === 717.86 ? "ok\uFF08717.86\uFF09" : `\u5F02\u5E38 (${trow.cost})`,
  "\xB7 \u5E94\u62A5:",
  trow.expected === 6297.86 ? "ok\uFF086297.86\uFF09" : `\u5F02\u5E38 (${trow.expected})`,
  "\xB7 \u51C0\u6536\u5165:",
  trow.netIncome === 5156.14 ? "ok\uFF085874 \u2212 717.86\uFF09" : `\u5F02\u5E38 (${trow.netIncome})`,
  "\xB7 \u5C11\u62A5:",
  trow.diff === -423.86 ? "ok\uFF08\u2212423.86\uFF09" : `\u5F02\u5E38 (${trow.diff})`,
  "\xB7 \u5DF2\u6838\u9500:",
  trow.settled ? "ok" : "\u6CA1\u6838\u9500"
);
var aug = monthAgg(td, "2026-08");
var nov = monthAgg(td, "2026-11");
var y26 = yearAgg(td, 2026);
console.log(
  "\u51FA\u5DEE \xB7 \u7EDF\u8BA1\u53E3\u5F84:",
  aug.expense === 100 ? "ok\uFF088 \u6708\u53EA\u7B97 100 \u5403\u996D\uFF09" : `\u5F02\u5E38 (${aug.expense})`,
  "\xB7 11 \u6708\u6536\u5165:",
  nov.income === 5156.14 ? "ok\uFF08\u53EA\u7B97\u51C0\u6536\u5165\uFF09" : `\u5F02\u5E38 (${nov.income})`,
  "\xB7 \u5E74\u5EA6\u51C0\u989D:",
  y26.income - y26.expense === 5056.14 ? "ok\uFF085056.14\uFF0C\u548C\u6CA1\u6838\u9500\u65F6\u4E00\u4E2A\u6570\uFF09" : `\u5F02\u5E38 (${y26.income - y26.expense})`
);
var d29 = dayItemsMap(td).get("2026-08-29") || [];
console.log(
  "\u51FA\u5DEE \xB7 \u65E5\u5386:",
  d29.length === 2 && d29.every((it) => it.advanced) ? "ok\uFF08\u4E24\u7B14\u90FD\u6807\u4E86\u57AB\u4ED8\uFF09" : `\u5F02\u5E38 (${d29.length})`,
  "\xB7 8/15 \u4E0D\u662F\u57AB\u4ED8:",
  (dayItemsMap(td).get("2026-08-15") || []).every((it) => !it.advanced) ? "ok" : "\u6807\u9519\u4E86"
);
var partial = store.migrate({
  ...tripBase,
  entries: tripBase.entries.map((e) => e.id === "t-income" ? { ...e, amount: 500 } : e),
  trips: [{ ...tripRaw.trips[0] }]
});
var pAug = monthAgg(partial, "2026-08");
var pRow = tripRows(partial)[0];
console.log(
  "\u51FA\u5DEE \xB7 \u90E8\u5206\u5230\u8D26:",
  pAug.expense === 817.86 ? "ok\uFF08\u57AB\u4ED8\u7167\u5E38\u7B97\u652F\u51FA\uFF09" : `\u5F02\u5E38 (${pAug.expense})`,
  "\xB7 \u6CA1\u6838\u9500:",
  !pRow.settled ? "ok" : "\u63D0\u524D\u6838\u9500\u4E86",
  "\xB7 \u5F85\u62A5:",
  tripSummary([pRow]).pending === 5797.86 ? "ok\uFF08\u5E94\u62A5 \u2212 \u5DF2\u5230\u8D26\uFF09" : `\u5F02\u5E38 (${tripSummary([pRow]).pending})`
);
var pending = store.migrate({
  ...tripBase,
  entries: tripBase.entries.filter((e) => e.id !== "t-income"),
  trips: [{ ...tripRaw.trips[0], incomeEntryIds: [] }]
});
console.log(
  "\u51FA\u5DEE \xB7 \u5F85\u62A5\u9500:",
  monthAgg(pending, "2026-08").expense === 817.86 && !tripRows(pending)[0].settled ? "ok\uFF08\u652F\u51FA\u7167\u7B97\u3001\u5F85\u62A5 6297.86\uFF09" : "\u5F02\u5E38"
);
var multi = store.migrate({
  ...tripBase,
  trips: [
    {
      ...tripRaw.trips[0],
      legs: [
        { from: "2026-08-01", to: "2026-08-03", perDay: 180, place: "\u5317\u4EAC" },
        { from: "2026-08-10", to: "2026-08-12", perDay: 200, days: 2, place: "\u4E0A\u6D77" }
      ]
    }
  ]
});
var mrow = tripRows(multi)[0];
console.log(
  "\u51FA\u5DEE \xB7 \u591A\u6BB5:",
  mrow.legs.length === 2 && mrow.days === 5 ? "ok\uFF083 + 2 \u5929\uFF09" : `\u5F02\u5E38 (${mrow.legs.length} \u6BB5 / ${mrow.days} \u5929)`,
  "\xB7 \u5206\u6BB5\u6807\u51C6:",
  mrow.allowance === 940 ? "ok\uFF083\xD7180 + 2\xD7200\uFF09" : `\u5F02\u5E38 (${mrow.allowance})`
);
var tText = store.serialize();
var td2 = store.migrate(store.parseContent(tText));
var trow2 = tripRows(td2)[0];
console.log(
  "\u51FA\u5DEE \xB7 \u843D\u76D8\u518D\u8BFB:",
  td2.trips.length === 1 ? "ok" : "\u4E22\u4E86",
  "\xB7 \u57AB\u4ED8:",
  trow2.entries.length === 3 ? "ok\uFF083 \u7B14\uFF09" : `\u5F02\u5E38 (${trow2.entries.length})`,
  "\xB7 \u5230\u8D26:",
  trow2.incomes.length === 1 ? "ok" : `\u5F02\u5E38 (${trow2.incomes.length})`,
  "\xB7 \u51C0\u6536\u5165\u4E0D\u53D8:",
  trow2.netIncome === 5156.14 ? "ok" : `\u5F02\u5E38 (${trow2.netIncome})`
);
var dupTrip = store.migrate({
  ...tripBase,
  trips: [
    { ...tripRaw.trips[0] },
    { id: "tp2", name: "\u62A2\u540C\u4E00\u7B14", legs: [{ from: "2026-08-01", to: "2026-08-02" }], entryIds: ["t-other"], incomeEntryIds: ["t-income"], createdAt: 2 }
  ]
});
console.log(
  "\u51FA\u5DEE \xB7 \u4E00\u7B14\u53EA\u6302\u4E00\u5355:",
  dupTrip.trips[1].incomeEntryIds.length === 0 && dupTrip.trips[1].entryIds.length === 1 ? "ok\uFF08\u5230\u8D26\u88AB\u5148\u6765\u7684\u5360\u4F4F\uFF09" : "\u4E24\u8FB9\u90FD\u6302\u4E86"
);
store.data = store.migrate(tripRaw);
store.deleteEntry("t-hotel");
console.log("\u51FA\u5DEE \xB7 \u5220\u8BB0\u5F55:", store.data.trips[0].entryIds.includes("t-hotel") ? "\u8FD8\u6302\u7740" : "ok\uFF08\u8DDF\u7740\u6458\u6389\uFF09");
store.data = store.migrate(tripRaw);
var mergedTrip = store.mergeIntoItems(["t-hotel", "t-train"], { note: "\u5317\u4EAC\u90A3\u8D9F", date: "2026-08-29" });
console.log("\u51FA\u5DEE \xB7 \u5E76\u8D26:", mergedTrip && store.data.trips[0].entryIds.includes(mergedTrip.id) ? "ok\uFF08\u8F7D\u4F53\u63A5\u4F4F\uFF09" : "\u5355\u5B50\u88AB\u6E05\u7A7A");
var costHit = ["\u4F4F\u623F", "\u4F4F\u5BBF", "\u4EA4\u901A", "\u6253\u8F66", "\u9AD8\u94C1", "\u5982\u5BB6\u9152\u5E97"].map((n) => isTravelCostCategoryName(n)).every(Boolean);
var costMiss = ["\u9910\u996E", "\u65E5\u7528", "\u8D2D\u7269", "\u5A31\u4E50", "\u533B\u7597"].map((n) => isTravelCostCategoryName(n)).some(Boolean);
console.log(
  "\u51FA\u5DEE \xB7 \u5019\u9009\u5206\u7C7B:",
  costHit && !costMiss ? "ok\uFF08\u4F4F\u623F / \u4EA4\u901A\u547D\u4E2D\uFF0C\u65E5\u7528\u8D2D\u7269\u4E0D\u547D\u4E2D\uFF09" : `\u9519\u4E86\uFF08hit=${costHit} miss=${costMiss}\uFF09`
);
console.log(
  "\u51FA\u5DEE \xB7 \u623F\u79DF\u6C34\u7535:",
  isHomeOverheadNote("\u623F\u79DF") && isHomeOverheadNote("\u6C34\u7535\u8D39") && !isHomeOverheadNote("\u5982\u5BB6\u9152\u5E97") ? "ok\uFF08\u623F\u79DF\u6C34\u7535\u8DF3\u8FC7\uFF0C\u9152\u5E97\u4E0D\u7B97\uFF09" : "\u9519\u4E86"
);
var pendRaw = {
  ...tripBase,
  entries: [
    ...tripBase.entries.map(
      (e) => ["t-hotel", "t-train", "t-taxi"].includes(e.id) ? { ...e, pendingReimb: true } : e
    ),
    { id: "t-adv", kind: "expense", amount: 300, date: "2026-11-12", month: "2026-11", precision: "day", categoryId: "c-transport", note: "\u4E0A\u6D77\u9152\u5E97", pendingReimb: true, createdAt: 6, updatedAt: 6 }
  ],
  // 连报销单都不建：光靠标记就该生效
  trips: []
};
var pendData = store.migrate(pendRaw);
store.data = pendData;
var pendAug = monthAgg(pendData, "2026-08");
var pendAll = pendingReimb(pendData);
var pendNov = pendingReimb(pendData, "2026-11");
console.log(
  "\u51FA\u5DEE \xB7 \u5F85\u62A5\u9500\u6807\u8BB0:",
  pendAug.expense === 100 ? "ok\uFF08717.86 \u57AB\u4ED8\u5148\u4E0D\u7B97\uFF09" : `\u5F02\u5E38 (${pendAug.expense})`,
  "\xB7 \u5F85\u62A5\u5408\u8BA1:",
  pendAll.total === 1017.86 && pendAll.count === 4 ? "ok\uFF081017.86 / 4 \u7B14\uFF09" : `\u5F02\u5E38 (${pendAll.total}/${pendAll.count})`,
  "\xB7 \u6309\u6708:",
  pendNov.total === 300 && pendNov.count === 1 ? "ok\uFF0811 \u6708\u53EA\u770B\u90A3\u7B14 300\uFF09" : `\u5F02\u5E38 (${pendNov.total}/${pendNov.count})`
);
var pendDays = dayItemsMap(pendData).get("2026-08-29") || [];
console.log(
  "\u51FA\u5DEE \xB7 \u5F85\u62A5\u65E5\u5386:",
  pendDays.length === 2 && pendDays.every((it) => it.pending && !it.advanced) ? "ok\uFF08\u4E24\u7B14\u90FD\u6807\u4E86\u5F85\u62A5\uFF09" : `\u5F02\u5E38 (${JSON.stringify(pendDays.map((d) => !!d.pending))})`,
  "\xB7 8/15 \u4E0D\u7B97:",
  (dayItemsMap(pendData).get("2026-08-15") || []).every((it) => !it.pending) ? "ok" : "\u6807\u9519\u4E86"
);
var pendText = store.serialize();
var pendData2 = store.migrate(store.parseContent(pendText));
console.log(
  "\u51FA\u5DEE \xB7 \u5F85\u62A5\u843D\u76D8:",
  pendingReimb(pendData2).total === 1017.86 ? "ok" : `\u4E22\u4E86 (${pendingReimb(pendData2).total})`,
  "\xB7 \u652F\u51FA\u53E3\u5F84:",
  monthAgg(pendData2, "2026-08").expense === 100 ? "ok\uFF08\u8FD8\u662F 100\uFF09" : `\u5F02\u5E38 (${monthAgg(pendData2, "2026-08").expense})`
);
store.data = store.migrate(pendRaw);
store.setPendingReimb("t-hotel", false);
console.log(
  "\u51FA\u5DEE \xB7 \u53D6\u6D88\u5F85\u62A5:",
  monthAgg(store.data, "2026-08").expense === 274.52 ? "ok\uFF08100 + 174.52 \u56DE\u6765\u4E86\uFF09" : `\u5F02\u5E38 (${monthAgg(store.data, "2026-08").expense})`,
  "\xB7 \u5F85\u62A5:",
  pendingReimb(store.data).total === 843.34 ? "ok\uFF08\u5C11\u4E86 174.52\uFF09" : `\u5F02\u5E38 (${pendingReimb(store.data).total})`
);
var pendSettled = store.migrate({
  ...pendRaw,
  trips: [
    {
      id: "tp2",
      name: "8 \u6708\u5317\u4EAC\u51FA\u5DEE",
      legs: [{ from: "2026-08-29", to: "2026-08-31", perDay: 180 }],
      entryIds: ["t-hotel", "t-train", "t-taxi"],
      incomeEntryIds: ["t-income"],
      createdAt: 1
    }
  ]
});
console.log(
  "\u51FA\u5DEE \xB7 \u6838\u9500\u540E\u4E0D\u518D\u5F85\u62A5:",
  pendingReimb(pendSettled).total === 300 ? "ok\uFF08\u53EA\u5269 11 \u6708\u90A3\u7B14 300\uFF09" : `\u5F02\u5E38 (${pendingReimb(pendSettled).total})`,
  "\xB7 8 \u6708\u652F\u51FA:",
  monthAgg(pendSettled, "2026-08").expense === 100 ? "ok\uFF08\u8FD8\u662F\u53EA\u6709 100\uFF09" : `\u5F02\u5E38 (${monthAgg(pendSettled, "2026-08").expense})`
);
store.data = store.migrate(tripBase);
var pendIncome = store.upsertEntry({ kind: "income", amount: 100, date: "2026-11", categoryId: "i-salary", note: "\u5DE5\u8D44", pendingReimb: true });
console.log("\u51FA\u5DEE \xB7 \u6536\u5165\u4E0D\u7559\u6807\u8BB0:", pendIncome.pendingReimb ? "\u9519\u4E86\uFF08\u6536\u5165\u4E5F\u6807\u4E0A\u4E86\uFF09" : "ok");
