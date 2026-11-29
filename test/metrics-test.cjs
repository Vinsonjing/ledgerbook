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
  { id: "i-parttime", name: "\u517C\u804C", color: "#7AA6C2", icon: "\u{1F9E9}" },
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
var ACTIVITY_KIND_LABEL = {
  strength: "\u65E0\u6C27",
  cardio: "\u6709\u6C27",
  ball: "\u7403\u7C7B",
  other: "\u5176\u4ED6"
};
var ACTIVITY_KIND_COLOR = {
  strength: "#A8563A",
  cardio: "#3E7F6B",
  ball: "#C08A2E",
  other: "#7F8C9B"
};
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
    services: [],
    activities: DEFAULT_ACTIVITIES.map((a) => ({ ...a })),
    workouts: [],
    attributableEntryIds: [],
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
function goalTargetOf(text) {
  const re = /(\d+(?:\.\d+)?)\s*(万|w|W|千|k|K)?/g;
  let withUnit = 0;
  let bare = 0;
  let m;
  while (m = re.exec(text || "")) {
    const n = parseFloat(m[1]);
    if (!isFinite(n) || n <= 0) continue;
    const unit = m[2];
    const val = unit === "\u4E07" || unit === "w" || unit === "W" ? n * 1e4 : unit === "\u5343" || unit === "k" || unit === "K" ? n * 1e3 : n;
    if (unit && !withUnit) withUnit = Math.round(val);
    else if (!unit && val >= 1e3) bare = Math.max(bare, Math.round(val));
  }
  return withUnit || bare;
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
  const byId = new Map(entries.map((e) => [e.id, e]));
  return raw.filter((s) => s && typeof s.entryId === "string").map((s) => {
    const item = normalizeService(s);
    const entry = byId.get(s.entryId);
    if (!BASIS_KINDS.includes(s.basis) && entry?.spread && entry.spread.count > 1) {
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
    const data = {
      version: DATA_VERSION,
      entries: Array.isArray(raw.entries) ? raw.entries : [],
      categories: Array.isArray(raw.categories) && raw.categories.length ? raw.categories : createDefaultData().categories,
      budgets: raw.budgets && typeof raw.budgets === "object" ? raw.budgets : {},
      services: Array.isArray(raw.services) ? migrateServices(raw.services, raw.entries || []) : [],
      // 字段不存在 = 老数据，给一套默认；字段在但是空的 = 你自己删光了，别给塞回来
      activities: Array.isArray(raw.activities) ? raw.activities.filter((a) => a && a.id && a.name).map((a) => ({ ...a, kind: ACTIVITY_KINDS.includes(a.kind) ? a.kind : "other" })) : DEFAULT_ACTIVITIES.map((a) => ({ ...a })),
      workouts: Array.isArray(raw.workouts) ? raw.workouts.filter((w) => w && w.date && typeof w.minutes === "number" && w.activityId).map((w) => ({ ...w, month: w.month || monthKeyOf(w.date), minutes: Math.max(0, Math.round(w.minutes)), createdAt: w.createdAt || Date.now() })) : [],
      habits: Array.isArray(raw.habits) ? raw.habits.filter((h) => h && h.id && h.name) : DEFAULT_HABITS.map((h) => ({ ...h })),
      habitLogs: Array.isArray(raw.habitLogs) ? raw.habitLogs.filter((l) => l && l.date && Array.isArray(l.habitIds)).map((l) => ({ date: l.date, habitIds: l.habitIds })) : [],
      daily: Array.isArray(raw.daily) ? raw.daily.filter((d) => d && d.date).map((d) => ({ date: d.date, focus: Array.isArray(d.focus) ? d.focus.slice(0, 3) : [], line: d.line || void 0 })) : [],
      // 字段不存在 = 老账本，下面按已有打卡推断；存在但空 = 你自己清空了，别塞回来
      attributableEntryIds: Array.isArray(raw.attributableEntryIds) ? raw.attributableEntryIds.filter((x) => typeof x === "string") : [],
      settings: Object.assign({}, DEFAULT_SETTINGS, raw.settings || {})
    };
    if (!data.settings.goals || typeof data.settings.goals !== "object") data.settings.goals = {};
    delete data.settings.foodSync;
    for (const c of data.categories) {
      if (!c.id) c.id = uid("c");
      if (c.kind !== "income") c.kind = "expense";
      if (!c.color) c.color = "#9AA0A6";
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
      const spread = kind === "expense" && precision === "day" ? normalizeSpread(e.spread, date) : void 0;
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
        memo: e.memo || void 0,
        icon: e.icon || void 0,
        mark,
        spread,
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
  upsertEntry(input) {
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
    const spreadOf = (prev) => {
      if (input.kind !== "expense" || precision !== "day") return void 0;
      if (input.spread !== void 0) return normalizeSpread(input.spread, date);
      if (!prev) return void 0;
      const followDate = prev.from === (existing?.date || "").slice(0, 10);
      return normalizeSpread({ ...prev, from: followDate ? date : prev.from }, date);
    };
    if (existing) {
      Object.assign(existing, {
        kind: input.kind,
        amount: Math.round(input.amount * 100) / 100,
        date,
        month: monthKeyOf(date),
        precision,
        categoryId: input.categoryId,
        note: input.note || "",
        // 和 icon 一样的规矩：没传 memo 就保留原来的
        memo: input.memo === void 0 ? existing.memo : memo || void 0,
        // 没传 icon 就保留原来的，别让「只改个金额」把图标抹掉
        icon: input.icon === void 0 ? existing.icon : icon || void 0,
        mark: markInput === void 0 ? existing.mark : markOf(),
        spread: spreadOf(existing.spread),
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
      memo: memo || void 0,
      icon: icon || void 0,
      mark: markOf(),
      spread: spreadOf(void 0),
      createdAt: now,
      updatedAt: now
    };
    this.data.entries.push(entry);
    this.touch();
    return entry;
  }
  /**
   * 把一笔记录挪到另一天（日历里拖着走）。
   * 只改日期和月份，其它字段一律不动 —— 特别是 icon 和金额，不能被一次拖动弄丢。
   */
  moveEntryToDate(id, date) {
    const e = this.data.entries.find((x) => x.id === id);
    if (!e) return false;
    const next = e.precision === "month" ? date.slice(0, 7) : date.slice(0, 10);
    if (next === e.date) return false;
    e.date = next;
    e.month = monthKeyOf(next);
    e.updatedAt = Date.now();
    this.touch();
    return true;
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
      const base = e.date.length === 7 ? `${e.date}-01` : e.date;
      const d = /* @__PURE__ */ new Date(`${base}T00:00:00`);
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
  duplicateEntry(id, shift = "same") {
    const src = this.getEntry(id);
    if (!src) return void 0;
    const now = Date.now();
    const nextDate = shift === "same" || src.precision === "month" ? src.date : spreadDate(src.date.slice(0, 10), 1, shift === "week" ? "week" : shift === "month" ? "month" : "day");
    const copy = {
      id: uid("e"),
      kind: src.kind,
      amount: src.amount,
      date: src.precision === "month" ? src.date : nextDate,
      month: monthKeyOf(src.precision === "month" ? src.date : nextDate),
      precision: src.precision,
      categoryId: src.categoryId,
      note: src.note,
      memo: src.memo,
      icon: src.icon,
      mark: src.mark,
      spread: src.spread ? normalizeSpread({ ...src.spread, from: nextDate }, nextDate) : void 0,
      createdAt: now,
      updatedAt: now
    };
    this.data.entries.push(copy);
    this.touch();
    return copy;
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
  /** 拆开：把一笔分次还原成 N 条真实记录（想回到「一条一条」的老样子时用） */
  unmergeSpread(id) {
    const e = this.getEntry(id);
    if (!e || !e.spread) return 0;
    const spread = e.spread;
    const each = Math.round(e.amount / spread.count * 100) / 100;
    const now = Date.now();
    const made = [];
    let left = Math.round(e.amount * 100);
    for (let i = 0; i < spread.count; i++) {
      const date = spreadDate(spread.from, i, spread.freq);
      const cents = i === spread.count - 1 ? left : Math.round(each * 100);
      left -= cents;
      made.push({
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
    this.data.entries.splice(idx, 1, ...made);
    this.data.services = this.data.services.filter((s) => s.entryId !== id);
    this.touch();
    return made.length;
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
    if (!clean.length && !exists?.line) {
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
    if (!text && !exists?.focus.length) {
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
    `  "services": ${list(d.services)},`,
    `  "activities": ${list(d.activities)},`,
    `  "workouts": ${list(d.workouts)},`,
    // 一行就够，别用 list() 撑成多行
    `  "attributableEntryIds": ${JSON.stringify(d.attributableEntryIds || [])},`,
    `  "habits": ${list(d.habits)},`,
    `  "habitLogs": ${list(d.habitLogs)},`,
    `  "daily": ${list(d.daily)},`,
    `  "settings": ${JSON.stringify(d.settings)}`,
    "}"
  ].join("\n");
}

// src/selectors.ts
function spreadOccurrences(e) {
  const s = e.spread;
  if (!s || e.kind !== "expense" || e.precision !== "day" || s.count < 2) {
    return [{ date: e.date, month: e.month || monthKeyOf(e.date), amount: e.amount, index: 1 }];
  }
  const totalCents = Math.round(e.amount * 100);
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
function spreadEndDate(entry) {
  if (!entry.spread || entry.spread.count < 2) return void 0;
  const until = entry.spread.until?.slice(0, 10);
  if (until) return until;
  const occ = spreadOccurrences(entry);
  return occ.length ? occ[occ.length - 1].date : void 0;
}
function round2(n) {
  return Math.round(n * 100) / 100;
}
function daysBetween(start, end) {
  const a = (/* @__PURE__ */ new Date(start + "T00:00:00")).getTime();
  const b = (/* @__PURE__ */ new Date(end + "T00:00:00")).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 1;
  return Math.floor((b - a) / 864e5);
}
function effectivePeriods(item, entry, today = todayISO()) {
  const from = entry.date.slice(0, 10);
  if (item.periods && item.periods.length) return item.periods;
  const spreadEnd = spreadEndDate(entry);
  const ends = [item.retiredAt, spreadEnd].filter((d) => !!d && d < today).sort();
  return [{ from, to: ends[0] }];
}
function serviceEndedAt(item, entry, today = todayISO()) {
  const end = spreadEndDate(entry);
  const autoAt = end && end < today ? end : void 0;
  if (item.retiredAt) {
    return { at: autoAt && autoAt < item.retiredAt ? autoAt : item.retiredAt, auto: false };
  }
  if (autoAt) return { at: autoAt, auto: true };
  return { auto: false };
}
function periodDays(periods, today = todayISO()) {
  if (!periods.length) return 0;
  const spans = periods.map((p) => ({ from: p.from, to: p.to && p.to < today ? p.to : today })).filter((p) => p.to >= p.from).sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : 0);
  let total = 0;
  let curFrom = "";
  let curTo = "";
  for (const s of spans) {
    if (!curFrom) {
      curFrom = s.from;
      curTo = s.to;
      continue;
    }
    if (s.from <= curTo) {
      if (s.to > curTo) curTo = s.to;
    } else {
      total += daysBetween(curFrom, curTo) + 1;
      curFrom = s.from;
      curTo = s.to;
    }
  }
  if (curFrom) total += daysBetween(curFrom, curTo) + 1;
  return Math.max(0, total);
}
function spreadUsedCount(entry, today) {
  if (!entry.spread || entry.spread.count < 2) return 0;
  return spreadOccurrences(entry).filter((o) => o.date <= today).length;
}
function lastUseDate(data, item, entry, today) {
  let last;
  if (entry.spread) {
    const past = spreadOccurrences(entry).filter((o) => o.date <= today);
    if (past.length) last = past[past.length - 1].date;
  }
  for (const w of allWorkouts(data)) {
    if (w.serviceEntryId !== entry.id) continue;
    if (!last || w.date > last) last = w.date;
  }
  return last;
}
function distinctWorkoutDays(data, entryId) {
  const days = /* @__PURE__ */ new Set();
  for (const w of allWorkouts(data)) if (w.serviceEntryId === entryId) days.add(w.date);
  return days.size;
}
function serviceRows(data) {
  const byId = new Map(data.entries.map((e) => [e.id, e]));
  const today = todayISO();
  const rows2 = [];
  for (const item of data.services) {
    const entry = byId.get(item.entryId);
    if (!entry || entry.kind !== "expense") continue;
    let netCost = entry.amount;
    for (const id of item.extraEntryIds || []) {
      const extra = byId.get(id);
      if (extra && extra.kind === "expense") netCost += extra.amount;
    }
    if (item.soldPrice) netCost -= item.soldPrice;
    netCost = Math.max(0, round2(netCost));
    const periods = effectivePeriods(item, entry, today);
    const startDate = periods[0]?.from || entry.date.slice(0, 10);
    const workoutDayCount = distinctWorkoutDays(data, entry.id);
    const spreadDayCount = entry.spread ? new Set(spreadOccurrences(entry).filter((o) => o.date <= today).map((o) => o.date)).size : 0;
    const dayCount = workoutDayCount || spreadDayCount;
    const basis = item.basis === "count" && dayCount > 0 ? "active" : item.basis;
    const lastUse = lastUseDate(data, item, entry, today);
    const ended = serviceEndedAt(item, entry, today);
    let units;
    let unitLabel;
    let countTotal;
    let usedCount;
    if (item.basis === "count") countTotal = item.totalCount || entry.spread?.count || 0;
    if (basis === "count") {
      usedCount = entry.spread ? spreadUsedCount(entry, today) : 0;
      units = usedCount > 0 ? usedCount : countTotal || 0;
      unitLabel = "\u6B21";
    } else if (basis === "active") {
      usedCount = dayCount;
      units = dayCount;
      unitLabel = "\u5929";
    } else {
      units = periodDays(periods, today);
      unitLabel = "\u5929";
    }
    const per = units > 0 ? round2(netCost / units) : 0;
    const idleBase = basis === "active" ? lastUse || startDate : basis === "count" ? lastUse || void 0 : void 0;
    const idleDays = idleBase ? Math.max(0, daysBetween(idleBase, today)) : 0;
    let progress = 0;
    let toTarget;
    let reached = false;
    let wontReach = false;
    if (item.target && item.target > 0) {
      const need = netCost / item.target;
      if (units >= need) {
        reached = true;
        progress = 1;
        toTarget = 0;
      } else {
        progress = units / need;
        toTarget = Math.ceil(need - units);
        if (countTotal && need > countTotal) {
          wontReach = true;
          toTarget = void 0;
          progress = units / countTotal;
        }
      }
    }
    rows2.push({
      item,
      entry,
      startDate,
      retiredAt: ended.at,
      autoEnded: ended.auto,
      basis,
      netCost,
      units,
      unitLabel,
      per,
      idleDays,
      active: !ended.at && !periods[periods.length - 1]?.to,
      progress,
      toTarget,
      reached,
      wontReach,
      countTotal,
      usedCount
    });
  }
  return rows2;
}
function serviceSummary(rows2) {
  const active = rows2.filter((r) => r.active);
  const owned = rows2.filter((r) => !r.retiredAt);
  const total = rows2.reduce((s, r) => s + r.netCost, 0);
  const activeTotal = active.reduce((s, r) => s + r.netCost, 0);
  const ownedTotal = owned.reduce((s, r) => s + r.netCost, 0);
  const dailyTotal = active.filter((r) => r.basis !== "count").reduce((s, r) => s + r.per, 0);
  const idle = rows2.filter((r) => r.active && r.idleDays >= IDLE_DAYS).sort((a, b) => b.idleDays - a.idleDays);
  const priciest = active.slice().sort((a, b) => b.per - a.per)[0];
  const longest = rows2.slice().sort((a, b) => a.startDate < b.startDate ? -1 : a.startDate > b.startDate ? 1 : 0)[0];
  return {
    count: rows2.length,
    activeCount: active.length,
    ownedCount: owned.length,
    total: round2(total),
    activeTotal: round2(activeTotal),
    ownedTotal: round2(ownedTotal),
    dailyTotal: round2(dailyTotal),
    idle,
    reachedCount: rows2.filter((r) => r.reached).length,
    longest,
    priciest
  };
}
var IDLE_DAYS = 60;
function workoutStats(data, monthKey) {
  const rows2 = allWorkouts(data).filter((w) => w.month === monthKey);
  const days = new Set(rows2.map((w) => w.date)).size;
  const minutes = rows2.reduce((s, w) => s + w.minutes, 0);
  const actById = new Map(data.activities.map((a) => [a.id, a]));
  const kindMap = /* @__PURE__ */ new Map();
  const actMap = /* @__PURE__ */ new Map();
  for (const w of rows2) {
    const act = actById.get(w.activityId);
    const kind = act?.kind || "other";
    const k = kindMap.get(kind) || { count: 0, minutes: 0 };
    k.count++;
    k.minutes += w.minutes;
    kindMap.set(kind, k);
    const a = actMap.get(w.activityId) || { count: 0, minutes: 0 };
    a.count++;
    a.minutes += w.minutes;
    actMap.set(w.activityId, a);
  }
  return {
    key: monthKey,
    days,
    minutes,
    count: rows2.length,
    byKind: Object.keys(ACTIVITY_KIND_LABEL).map((kind) => ({ kind, label: ACTIVITY_KIND_LABEL[kind], color: ACTIVITY_KIND_COLOR[kind], ...kindMap.get(kind) || { count: 0, minutes: 0 } })).filter((x) => x.count > 0),
    byActivity: [...actMap.entries()].map(([id, v]) => {
      const act = actById.get(id);
      return { activityId: id, name: act?.name || "\u672A\u77E5", icon: act?.icon, kind: act?.kind || "other", ...v };
    }).sort((a, b) => b.minutes - a.minutes)
  };
}
function workoutsBetween(data, from, to) {
  const rows2 = allWorkouts(data).filter((w) => w.date >= from && w.date <= to);
  return {
    days: new Set(rows2.map((w) => w.date)).size,
    minutes: rows2.reduce((s, w) => s + w.minutes, 0),
    count: rows2.length
  };
}
function habitStats(data, monthKey) {
  const logs = new Map(data.habitLogs.map((l) => [l.date, l.habitIds]));
  return data.habits.filter((h) => !h.archived).map((habit) => {
    let days = 0;
    let lastDate;
    for (const [date, ids] of logs) {
      if (!date.startsWith(monthKey)) continue;
      if (!ids.includes(habit.id)) continue;
      days++;
      if (!lastDate || date > lastDate) lastDate = date;
    }
    return { habit, days, lastDate };
  });
}

// test/metrics-test.ts
var fail = [];
var ok = (cond, msg) => {
  console.log(`${cond ? "ok  " : "FAIL"}  ${msg}`);
  if (!cond) fail.push(msg);
};
var near = (a, b) => Math.abs(a - b) < 5e-3;
var dayGap = (a, b) => Math.round(((/* @__PURE__ */ new Date(b + "T00:00:00")).getTime() - (/* @__PURE__ */ new Date(a + "T00:00:00")).getTime()) / 864e5);
function freshStore() {
  const fakePlugin = {
    settings: { dataPath: "x.md" },
    app: { vault: { getAbstractFileByPath: () => null, adapter: { exists: async () => false, read: async () => "", write: async () => {
    } } } }
  };
  const store2 = new LedgerStore({}, fakePlugin);
  store2.data = createDefaultData();
  store2.hydrated = true;
  return store2;
}
ok(periodDays([{ from: "2026-01-01", to: "2026-01-31" }], "2026-06-01") === 31, "\u5355\u6BB5 1/1\u20131/31 = 31 \u5929");
ok(periodDays([{ from: "2026-01-01", to: "2026-01-10" }, { from: "2026-02-01", to: "2026-02-10" }], "2026-06-01") === 20, "\u65AD\u5F00\u4E24\u6BB5 = 20 \u5929\uFF08\u4E2D\u95F4\u7684\u6401\u7F6E\u4E0D\u7B97\uFF09");
ok(periodDays([{ from: "2026-01-01", to: "2026-01-15" }, { from: "2026-01-10", to: "2026-01-20" }], "2026-06-01") === 20, "\u91CD\u53E0\u4E24\u6BB5\u53EA\u7B97\u4E00\u6B21 = 20 \u5929");
ok(periodDays([{ from: "2026-01-01", to: "2026-12-31" }], "2026-03-01") === 60, "\u7ED3\u675F\u70B9\u5199\u5728\u672A\u6765 \u2192 \u53EA\u7B97\u5230\u4ECA\u5929\uFF081/1\u20133/1 = 60 \u5929\uFF09");
ok(periodDays([{ from: "2026-05-01" }], "2026-05-11") === 11, "\u5F00\u653E\u6BB5\u7B97\u5230\u4ECA\u5929");
ok(periodDays([], "2026-05-11") === 0, "\u6CA1\u6709\u533A\u95F4 = 0 \u5929\uFF0C\u4E0D\u4F1A\u9664\u51FA Infinity");
var store = freshStore();
var lamp = store.upsertEntry({ kind: "expense", amount: 3100, date: "2026-01-01", categoryId: "c-shopping", note: "\u53F0\u706F" });
store.addServices([lamp.id]);
ok(store.service(lamp.id)?.basis === "calendar", "\u666E\u901A\u4E1C\u897F\u9ED8\u8BA4\u6309\u5929");
store.updateService(lamp.id, { periods: [{ from: "2026-01-01", to: "2026-01-31" }] });
var gym = store.upsertEntry({ kind: "expense", amount: 2400, date: "2026-03-01", categoryId: "c-fun", note: "\u5065\u8EAB\u623F\u5E74\u5361" });
store.addServices([gym.id]);
store.updateService(gym.id, { basis: "active", periods: [{ from: "2026-03-01" }] });
for (const d of ["2026-11-02", "2026-11-04", "2026-11-04", "2026-11-07"]) {
  store.addWorkout({ date: d, activityId: "w-strength", minutes: 60, serviceEntryId: gym.id });
}
ok(store.data.workouts.filter((w) => w.serviceEntryId === gym.id).length === 4, "4 \u6761\u6253\u5361\u8BB0\u5F55\uFF08\u5176\u4E2D\u4E24\u6761\u540C\u4E00\u5929\uFF09");
var tennis = store.upsertEntry({
  kind: "expense",
  amount: 2560,
  date: "2026-08-05",
  categoryId: "c-fun",
  note: "\u7F51\u7403\u73ED",
  spread: { count: 16, freq: "week", from: "2026-08-05" }
});
store.addServices([tennis.id]);
ok(store.service(tennis.id)?.basis === "count", "\u5206\u6B21\u8BB0\u5F55\u6536\u7F16\u8FDB\u5927\u7269\u65F6\u81EA\u52A8\u843D\u5230\u6309\u6B21\u57FA\u51C6");
var rows = serviceRows(store.data);
var byNote = (n) => rows.find((r) => r.entry.note === n);
var rLamp = byNote("\u53F0\u706F");
ok(rLamp.units === 31 && rLamp.unitLabel === "\u5929", `\u6309\u5929\uFF1A31 \u5929\uFF08\u5B9E\u9645 ${rLamp.units}\uFF09`);
ok(near(rLamp.per, 100), `\u6309\u5929\uFF1A3100/31 = 100\uFF08\u5B9E\u9645 ${rLamp.per}\uFF09`);
var rGym = byNote("\u5065\u8EAB\u623F\u5E74\u5361");
ok(rGym.basis === "active" && rGym.units === 3, `\u6309\u6D3B\u8DC3\u5929\uFF1A4 \u6761\u8BB0\u5F55\u53EA\u7B97 3 \u5929\uFF08\u5B9E\u9645 ${rGym.units}\uFF09`);
ok(near(rGym.per, 800), `\u6309\u6D3B\u8DC3\u5929\uFF1A2400/3 = 800\uFF08\u5B9E\u9645 ${rGym.per}\uFF09`);
var rTennis = byNote("\u7F51\u7403\u73ED");
var tennisDays = new Set(
  spreadOccurrences(store.getEntry(tennis.id)).filter((o) => o.date <= todayISO()).map((o) => o.date)
).size;
ok(rTennis.basis === "active" && rTennis.units === tennisDays && rTennis.unitLabel === "\u5929", `\u5206\u6B21\u8BFE\u4E5F\u6309\u5929\uFF1A\u5DF2\u4E0A ${tennisDays} \u5929\uFF08\u5B9E\u9645 ${rTennis.basis} ${rTennis.units} ${rTennis.unitLabel}\uFF09`);
ok(near(rTennis.per, Math.round(2560 / tennisDays * 100) / 100), `\u6309\u5929\uFF1A2560/${tennisDays} = ${rTennis.per}`);
var doubleS = freshStore();
var klass2 = doubleS.upsertEntry({
  kind: "expense",
  amount: 2400,
  date: "2026-11-01",
  categoryId: "c-fun",
  note: "\u79C1\u6559\uFF08\u4E00\u5929\u4E24\u8282\uFF09"
});
doubleS.addServices([klass2.id]);
doubleS.updateService(klass2.id, { basis: "active" });
for (const d of ["2026-11-02", "2026-11-02", "2026-11-09"]) {
  doubleS.addWorkout({ date: d, activityId: "w-strength", minutes: 60, serviceEntryId: klass2.id });
}
var rDouble = serviceRows(doubleS.data)[0];
ok(rDouble.units === 2 && near(rDouble.per, 1200), `\u4E00\u5929\u4E24\u7EC3 = 1 \u5929\uFF1A2400/2 \u5929 = 1200\uFF08\u5B9E\u9645 ${rDouble.units} \u5929 ${rDouble.per}\uFF09`);
var seen = freshStore();
var cam = seen.upsertEntry({ kind: "expense", amount: 2e3, date: "2026-01-01", categoryId: "c-shopping", note: "\u76F8\u673A" });
seen.addServices([cam.id]);
seen.updateService(cam.id, { periods: [{ from: "2026-01-01", to: "2026-01-31" }] });
var before = serviceRows(seen.data)[0].per;
seen.updateService(cam.id, { periods: [{ from: "2026-01-01", to: "2026-01-31" }, { from: "2026-06-01", to: "2026-06-10" }] });
var after = serviceRows(seen.data)[0].per;
ok(near(before, 2e3 / 31), "\u95F2\u7F6E\u524D\uFF1A2000/31");
ok(after < before && near(after, 2e3 / 41), `\u8865\u4E0A\u4E00\u6BB5\u95F2\u7F6E\u540E\u53C8\u7528 10 \u5929\uFF0C\u53EA\u6309 41 \u5929\u644A\uFF08${before} \u2192 ${after}\uFF09`);
var nr = freshStore();
var pc = nr.upsertEntry({ kind: "expense", amount: 8e3, date: "2026-01-01", categoryId: "c-shopping", note: "\u7B14\u8BB0\u672C" });
var ssd = nr.upsertEntry({ kind: "expense", amount: 600, date: "2026-02-01", categoryId: "c-shopping", note: "\u52A0\u88C5\u786C\u76D8" });
nr.addServices([pc.id]);
nr.updateService(pc.id, {
  periods: [{ from: "2026-01-01", to: "2026-01-31" }],
  extraEntryIds: [ssd.id],
  soldPrice: 5e3,
  target: 30
});
var rPc = serviceRows(nr.data)[0];
ok(near(rPc.netCost, 3600), `\u51C0\u6210\u672C = 8000 + 600 \u2212 5000 = 3600\uFF08\u5B9E\u9645 ${rPc.netCost}\uFF09`);
ok(near(rPc.per, 3600 / 31), "\u5747\u4EF7\u6309\u51C0\u6210\u672C\u644A");
ok(rPc.reached === false && rPc.toTarget === 89, `\u6CA1\u56DE\u672C\uFF0C\u8FD8\u5DEE 89 \u5929\uFF08\u5B9E\u9645 ${rPc.toTarget}\uFF09`);
var doneS = freshStore();
var phone = doneS.upsertEntry({ kind: "expense", amount: 300, date: "2026-01-01", categoryId: "c-shopping", note: "\u65E7\u624B\u673A" });
doneS.addServices([phone.id]);
doneS.updateService(phone.id, { periods: [{ from: "2026-01-01", to: "2026-01-20" }], target: 20 });
var rPhone = serviceRows(doneS.data)[0];
ok(rPhone.reached && rPhone.progress === 1 && rPhone.toTarget === 0, "300/20 \u5929 = 15/\u5929\uFF0C\u4F4E\u4E8E\u76EE\u6807 20 \u2192 \u5DF2\u56DE\u672C");
var cant = freshStore();
var ball = cant.upsertEntry({
  kind: "expense",
  amount: 2560,
  date: "2026-08-05",
  categoryId: "c-fun",
  note: "\u7F51\u7403\u73ED",
  spread: { count: 16, freq: "week", from: "2026-08-05" }
});
cant.addServices([ball.id]);
cant.updateService(ball.id, { basis: "count", totalCount: 16, target: 100 });
var rBall = serviceRows(cant.data)[0];
ok(rBall.wontReach === true, "\u4E00\u5171\u53EA\u6709 16 \u6B21\uFF0C2560/16=160 \u6C38\u8FDC\u644A\u4E0D\u5230 100 \u2192 \u6807\u8BB0\u300C\u5230\u4E0D\u4E86\u300D");
ok(rBall.toTarget === void 0, "\u5230\u4E0D\u4E86\u7684\u65F6\u5019\u4E0D\u518D\u7ED9\u300C\u8FD8\u5DEE\u51E0\u6B21\u300D");
var idleS = freshStore();
var bike = idleS.upsertEntry({ kind: "expense", amount: 1200, date: "2026-01-01", categoryId: "c-shopping", note: "\u5355\u8F66" });
idleS.addServices([bike.id]);
idleS.updateService(bike.id, { basis: "active", periods: [{ from: "2026-01-01" }] });
idleS.addWorkout({ date: "2026-01-05", activityId: "w-treadmill", minutes: 40, serviceEntryId: bike.id });
var rBike = serviceRows(idleS.data)[0];
var gap = dayGap("2026-01-05", todayISO());
ok(rBike.idleDays === gap, `\u95F2\u7F6E\u5929\u6570\u4ECE\u6700\u540E\u4E00\u6B21\u6253\u5361\u7B97\u8D77\uFF08${rBike.idleDays}\uFF09`);
ok(serviceSummary(serviceRows(idleS.data)).idle.length === 1 === gap >= IDLE_DAYS, `\u8D85\u8FC7 ${IDLE_DAYS} \u5929\u624D\u8FDB\u300C\u7591\u4F3C\u95F2\u7F6E\u300D`);
var plain = freshStore();
var pillow = plain.upsertEntry({ kind: "expense", amount: 100, date: "2026-01-01", categoryId: "c-daily", note: "\u6795\u5934" });
plain.addServices([pillow.id]);
ok(serviceRows(plain.data)[0].idleDays === 0, "\u6309\u5929\u57FA\u51C6\u4E0D\u5224\u95F2\u7F6E\uFF08\u6CA1\u6709\u4F7F\u7528\u4FE1\u53F7\uFF09");
var sum = serviceSummary(serviceRows(store.data));
ok(near(sum.dailyTotal, 800 + rTennis.per), `\u6BCF\u5929\u5408\u8BA1 = \u5065\u8EAB\u5361 800 + \u7F51\u7403\u73ED ${rTennis.per}\uFF08\u5B9E\u9645 ${sum.dailyTotal}\uFF09`);
ok(sum.count === 3 && sum.activeCount === 2, `3 \u4EF6\u91CC 2 \u4EF6\u5728\u5F79\uFF08\u53F0\u706F\u7684\u6BB5\u5DF2\u5173 = \u6682\u505C\uFF09`);
var tr = freshStore();
tr.addWorkout({ date: "2026-11-02", activityId: "w-strength", minutes: 60 });
tr.addWorkout({ date: "2026-11-02", activityId: "w-treadmill", minutes: 30 });
tr.addWorkout({ date: "2026-11-05", activityId: "w-treadmill", minutes: 45 });
var st = workoutStats(tr.data, "2026-11");
ok(st.days === 2 && st.count === 3, `2 \u5929 3 \u6B21\uFF08\u5B9E\u9645 ${st.days} \u5929 ${st.count} \u6B21\uFF09`);
ok(st.minutes === 135, `\u603B\u65F6\u957F 135 \u5206\u949F\uFF08\u5B9E\u9645 ${st.minutes}\uFF09`);
ok(st.byKind.length === 2, "\u6309\u7C7B\u578B\u5206\u6210 2 \u7EC4");
ok(st.byKind.find((k) => k.kind === "cardio").minutes === 75, "\u6709\u6C27\u5408\u8BA1 75 \u5206\u949F");
ok(st.byActivity[0].minutes === 75, "\u6309\u9879\u76EE\u6392\u5E8F\uFF0C\u5206\u949F\u591A\u7684\u5728\u524D");
var wk = workoutsBetween(tr.data, "2026-11-01", "2026-11-03");
ok(wk.days === 1 && wk.count === 2 && wk.minutes === 90, "\u533A\u95F4\u7EDF\u8BA1\uFF1A11/1\u201311/3 \u662F 1 \u5929 2 \u6B21 90 \u5206\u949F");
var hb = freshStore();
var hid = hb.data.habits[0].id;
hb.toggleHabit("2026-11-02", hid);
hb.toggleHabit("2026-11-03", hid);
hb.toggleHabit("2026-11-03", hid);
ok(hb.habitLog("2026-11-03") === void 0, "\u518D\u70B9\u4E00\u6B21\u662F\u53D6\u6D88\uFF0C\u7A7A\u8BB0\u5F55\u6574\u6761\u5220\u6389");
var hs = habitStats(hb.data, "2026-11").find((s) => s.habit.id === hid);
ok(hs.days === 1 && hs.lastDate === "2026-11-02", `\u4E60\u60EF\u672C\u6708 1 \u5929\uFF08\u5B9E\u9645 ${hs.days}\uFF09\uFF0C\u6700\u540E\u4E00\u6B21 ${hs.lastDate}`);
ok(goalTargetOf("\u5B58\u4E0B 3 \u4E07\n\u628A\u76F8\u673A\u4E70\u4E86") === 3e4, "\u300C\u5B58\u4E0B 3 \u4E07\u300D\u2192 30000");
ok(goalTargetOf("\u6512 35000") === 35e3, "\u300C\u6512 35000\u300D\u2192 35000");
ok(goalTargetOf("\u4ECA\u5E74\u5B58 4.5w") === 45e3, "\u300C4.5w\u300D\u2192 45000");
ok(goalTargetOf("2026 \u5E74\u5B58 3 \u4E07") === 3e4, "\u5E74\u4EFD\u4E0D\u5E72\u6270\uFF1A\u4F18\u5148\u53D6\u5E26\u5355\u4F4D\u7684");
ok(goalTargetOf("\u591A\u8BFB\u4E66\uFF0C\u5C11\u71AC\u591C") === 0, "\u6CA1\u6709\u91D1\u989D \u2192 0\uFF08\u9000\u56DE\u50A8\u84C4\u7387\uFF09");
ok(goalTargetOf("\u6BCF\u6708\u8BFB 3 \u672C\u4E66") === 0, "\u91CF\u8BCD\u4E0D\u7B97\u91D1\u989D");
console.log(fail.length ? `
${fail.length} \u9879\u6CA1\u8FC7` : "\n\u5168\u90E8\u901A\u8FC7");
if (fail.length) process.exit(1);
