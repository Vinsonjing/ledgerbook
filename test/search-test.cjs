// src/utils.ts
function fmtNumber(n, decimal = 2) {
  const abs = Math.abs(n);
  const fixed = abs.toFixed(decimal);
  const [int, frac] = fixed.split(".");
  const withSep = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const body = frac ? `${withSep}.${frac}` : withSep;
  return n < 0 ? `-${body}` : body;
}
function fmtMoney(n, currency = "\xA5", decimal = 2) {
  const isInt = Math.abs(n - Math.round(n)) < 5e-3;
  const body = fmtNumber(n, isInt ? 0 : decimal);
  return `${n < 0 ? "-" : ""}${currency}${body.replace(/^-/, "")}`;
}

// src/search.ts
function scoreText(hay, q) {
  if (!hay) return 0;
  const h = hay.toLowerCase();
  if (h === q) return 100;
  const i = h.indexOf(q);
  if (i === 0) return 84;
  if (i > 0) return 66 - Math.min(12, i);
  let pos = -1;
  let gaps = 0;
  for (const ch of q) {
    const next = h.indexOf(ch, pos + 1);
    if (next < 0) return 0;
    gaps += next - pos - 1;
    pos = next;
  }
  return Math.max(10, 42 - gaps * 3);
}
var byDateDesc = (a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt;
function searchEntries(data2, query, limit = 40) {
  const q = query.trim().toLowerCase();
  if (!q) {
    return data2.entries.slice().sort(byDateDesc).slice(0, limit).map((entry) => ({ entry, score: 0, field: "note" }));
  }
  const catName = new Map(data2.categories.map((c) => [c.id, c.name]));
  const isAmountQuery = /^[¥￥]?\d+(\.\d+)?$/.test(q);
  const amountQuery = q.replace(/^[¥￥]/, "");
  const isDateQuery = /^\d{4}(-\d{1,2})?(-\d{1,2})?$/.test(q) || /^\d{1,2}\/\d{1,2}$/.test(q);
  const hits = [];
  for (const entry of data2.entries) {
    let best = 0;
    let field = "note";
    const consider = (v, f) => {
      if (v > best) {
        best = v;
        field = f;
      }
    };
    consider(scoreText(entry.note || "", q), "note");
    consider(scoreText(entry.memo || "", q) - 6, "memo");
    consider(scoreText(catName.get(entry.categoryId) || "", q), "category");
    if (isAmountQuery) {
      const plain = String(entry.amount);
      const pretty = fmtMoney(entry.amount, "", data2.settings.decimal);
      if (plain === amountQuery || pretty === amountQuery) consider(112, "amount");
      else if (plain.startsWith(amountQuery)) consider(92, "amount");
    }
    if (isDateQuery) consider(scoreText(entry.date, q), "date");
    if (best > 0) hits.push({ entry, score: best, field });
  }
  hits.sort((a, b) => b.score - a.score || byDateDesc(a.entry, b.entry));
  return hits.slice(0, limit);
}

// test/search-test.ts
var data = {
  version: 2,
  settings: { currency: "\xA5", weekStart: 1, defaultBudget: 3e3, decimal: 2, showIncomeInCalendar: true, dailyBudgetHint: true },
  budgets: {},
  services: [],
  categories: [
    { id: "c-food", name: "\u9910\u996E", kind: "expense", color: "#E8836B" },
    { id: "c-transport", name: "\u4EA4\u901A", kind: "expense", color: "#5B9BD5" },
    { id: "i-salary", name: "\u5DE5\u8D44", kind: "income", color: "#3FA37A" }
  ],
  accounts: [
    { id: "a-wechat", name: "\u5FAE\u4FE1" },
    { id: "a-alipay", name: "\u652F\u4ED8\u5B9D" }
  ],
  entries: [
    { id: "e1", kind: "expense", amount: 28, date: "2026-11-05", month: "2026-11", precision: "day", categoryId: "c-food", accountId: "a-wechat", note: "\u5348\u996D", createdAt: 1, updatedAt: 1 },
    { id: "e2", kind: "expense", amount: 9, date: "2026-11-05", month: "2026-11", precision: "day", categoryId: "c-transport", accountId: "a-alipay", note: "\u5730\u94C1", createdAt: 2, updatedAt: 2 },
    { id: "e3", kind: "expense", amount: 26, date: "2026-08-17", month: "2026-08", precision: "day", categoryId: "c-food", accountId: "a-wechat", note: "\u5348\u996D", createdAt: 3, updatedAt: 3 },
    { id: "e4", kind: "expense", amount: 120, date: "2026-11-01", month: "2026-11", precision: "day", categoryId: "c-transport", accountId: "a-wechat", note: "\u6253\u8F66\u56DE\u5BB6", createdAt: 4, updatedAt: 4 },
    { id: "e5", kind: "income", amount: 12e3, date: "2026-11", month: "2026-11", precision: "month", categoryId: "i-salary", accountId: "a-wechat", note: "11\u6708\u5DE5\u8D44", createdAt: 5, updatedAt: 5 }
  ]
};
function show(q) {
  const hits = searchEntries(data, q, 10);
  console.log(
    `\u641C\u300C${q}\u300D\u2192 ${hits.length} \u6761\uFF1A`,
    hits.map((h) => `${h.entry.note}(${h.entry.date},${h.score},${h.field})`).join(" \xB7 ") || "\uFF08\u7A7A\uFF09"
  );
}
["\u5348\u996D", "\u5730\u94C1", "\u4EA4\u901A", "28", "\xA528", "\u5FAE\u4FE1", "2026-11", "11", "\u56DE\u5BB6", "\u5DE5\u8D44", "zzz", ""].forEach(show);
