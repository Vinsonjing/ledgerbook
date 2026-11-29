import { searchEntries } from "../src/search";
import type { LedgerData } from "../src/types";

const data: LedgerData = {
	version: 2,
	settings: { currency: "¥", weekStart: 1, defaultBudget: 3000, decimal: 2, showIncomeInCalendar: true, dailyBudgetHint: true },
	budgets: {},
	services: [],
	categories: [
		{ id: "c-food", name: "餐饮", kind: "expense", color: "#E8836B" },
		{ id: "c-transport", name: "交通", kind: "expense", color: "#5B9BD5" },
		{ id: "i-salary", name: "工资", kind: "income", color: "#3FA37A" }
	],
	accounts: [
		{ id: "a-wechat", name: "微信" },
		{ id: "a-alipay", name: "支付宝" }
	],
	entries: [
		{ id: "e1", kind: "expense", amount: 28, date: "2026-11-05", month: "2026-11", precision: "day", categoryId: "c-food", accountId: "a-wechat", note: "午饭", createdAt: 1, updatedAt: 1 },
		{ id: "e2", kind: "expense", amount: 9, date: "2026-11-05", month: "2026-11", precision: "day", categoryId: "c-transport", accountId: "a-alipay", note: "地铁", createdAt: 2, updatedAt: 2 },
		{ id: "e3", kind: "expense", amount: 26, date: "2026-08-17", month: "2026-08", precision: "day", categoryId: "c-food", accountId: "a-wechat", note: "午饭", createdAt: 3, updatedAt: 3 },
		{ id: "e4", kind: "expense", amount: 120, date: "2026-11-01", month: "2026-11", precision: "day", categoryId: "c-transport", accountId: "a-wechat", note: "打车回家", createdAt: 4, updatedAt: 4 },
		{ id: "e5", kind: "income", amount: 12000, date: "2026-11", month: "2026-11", precision: "month", categoryId: "i-salary", accountId: "a-wechat", note: "11月工资", createdAt: 5, updatedAt: 5 }
	]
};

function show(q: string): void {
	const hits = searchEntries(data, q, 10);
	console.log(
		`搜「${q}」→ ${hits.length} 条：`,
		hits.map((h) => `${h.entry.note}(${h.entry.date},${h.score},${h.field})`).join(" · ") || "（空）"
	);
}

["午饭", "地铁", "交通", "28", "¥28", "微信", "2026-11", "11", "回家", "工资", "zzz", ""].forEach(show);
