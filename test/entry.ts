import type { LedgerData } from "../src/types";
import { demoBundle } from "../src/demo";
import { MonthView } from "../src/ui/month-view";
import { YearView } from "../src/ui/year-view";
import { StatsView } from "../src/ui/stats-view";
import { ServiceView } from "../src/ui/service-view";
import { ListView } from "../src/ui/list-view";
import { SavingView } from "../src/ui/saving-view";
import { GoodsView } from "../src/ui/goods-view";
import { TripView } from "../src/ui/trip-view";
import { TripModal } from "../src/ui/trip-modal";
import { GoodsModal } from "../src/ui/goods-modal";
import { openEntryMenu } from "../src/ui/entry-menu";
import { closeMenu } from "../src/ui/menu";
import { isPaidModule, moduleOn } from "../src/modules";
import { accessState, moduleUnlocked } from "../src/license";
import { AccountsModal, SavingModal } from "../src/ui/saving-modal";
import { BatchEditModal } from "../src/ui/batch-modal";
import { ConfirmModal, CsvPasteModal, EntryModal } from "../src/ui/modals";
import { BudgetTableModal } from "../src/ui/budget-table";
import { CardDetailModal } from "../src/ui/card-detail";
import { CardModal } from "../src/ui/card-modal";
import { ServicePickerModal } from "../src/ui/service-picker";
import { ServiceConfigModal } from "../src/ui/service-config";
import { AttributablePickerModal } from "../src/ui/attributable-modal";
import { budgetPool, dayItemsMap, monthAgg, netOf, savingSummary, serviceRows } from "../src/selectors";
import { SkippedRowsModal } from "../src/ui/skipped-modal";
import { SearchModal } from "../src/ui/search-modal";
import { MigrateCategoryModal } from "../src/ui/migrate-modal";
import { GoalModal } from "../src/ui/goal-modal";
import { MergeSpreadModal } from "../src/ui/merge-spread-modal";
import { MergeItemsModal } from "../src/ui/merge-items-modal";
import { ProjectModal, ProjectPickerModal } from "../src/ui/project-modal";
import { LedgerSettingTab } from "../src/ui/settings-tab";
import type { SkippedRow } from "../src/csv";

function demoSkipped(): SkippedRow[] {
	const raw: [number, string, string, string, string, string][] = [
		[42, "日期读不出", "2025/13/45", "CN¥1,650.-", "Switch", "Switch │ 2025/13/45 │ CN¥1,650.- │ Entertainment (...)"],
		[87, "金额读不出", "2025/5/29", "待定", "耳机", "耳机 │ 2025/5/29 │ 待定 │ Electronics (...)"],
		[103, "日期和金额都读不出", "—", "", "搬家", "搬家 │ — │  │ Rent (...)"],
		[156, "金额读不出", "2026/1/8", "¥-", "体检", "体检 │ 2026/1/8 │ ¥- │ Health (...)"],
		[189, "日期读不出", "2026.2.30", "CN¥399.-", "键盘", "键盘 │ 2026.2.30 │ CN¥399.- │ Electronic (...)"],
		[204, "金额读不出", "2026/3/2", "未知", "宠物粮", "宠物粮 │ 2026/3/2 │ 未知 │ Pet (...)"],
		[233, "日期读不出", "2026/04", "CN¥88.00", "月卡", "月卡 │ 2026/04 │ CN¥88.00 │ Subscription (...)"],
		[241, "金额读不出", "2026/4/9", "", "球拍", "球拍 │ 2026/4/9 │  │ Sports (...)"],
		[268, "日期和金额都读不出", "", "", "旧记录", "旧记录 │  │  │ Failure (...)"],
		[295, "金额读不出", "2026/5/30", "CN¥0.0.0", "订阅续费", "订阅续费 │ 2026/5/30 │ CN¥0.0.0 │ Subscription (...)"]
	];
	return raw.map(([line, reason, date, amount, note, r]) => ({ line, reason, date, amount, note, raw: r }));
}

const data: LedgerData = {
	version: 1,
	settings: {
		currency: "¥",
		weekStart: 1,
		defaultBudget: 3000,
		decimal: 2,
		showIncomeInCalendar: true,
		dailyBudgetHint: true,
		travelPerDay: 180,
		goals: { "2026": "存下 3 万\n把相机买了，别再犹豫" }
		, marks: [ { id: "bad", name: "不值得支出", icon: "💸", kind: "expense", pinned: true, builtin: true }, { id: "lucky", name: "意外收入", icon: "🎁", kind: "income", pinned: true, builtin: true } ] as any
	},
	budgets: {},
	services: [],
	// 自定义属性：演示三种类型 —— 下拉、文本、勾选
	customFields: [
		{ id: "cf-1", name: "支付方式", type: "select", options: ["现金", "花呗", "公司卡"], createdAt: 1 },
		{ id: "cf-2", name: "报销人", type: "text", scope: "expense", createdAt: 2 },
		{ id: "cf-3", name: "能退", type: "checkbox", scope: "expense", createdAt: 3 }
	] as any,
	projects: [],
	accounts: [
		{ id: "a-boc", name: "中行", icon: "🏦", createdAt: 1 },
		{ id: "a-alipay", name: "支付宝", icon: "💙", createdAt: 2 },
		{ id: "a-tmall", name: "天猫", icon: "🛍️", createdAt: 3 },
		{ id: "a-other", name: "其他", icon: "✨", createdAt: 4 },
		{ id: "a-gold-fund", name: "黄金基金", icon: "🥇", invest: true, createdAt: 5 },
		{ id: "a-alipay-gold", name: "支付宝积存", icon: "🪙", invest: true, createdAt: 6 },
		{ id: "a-jd-gold", name: "京东积存金", icon: "📦", invest: true, createdAt: 7 },
		{ id: "a-fund", name: "基金", icon: "📈", invest: true, createdAt: 8 }
	],
	// 储蓄快照：总储蓄一路上涨，但投资那部分一路在亏 —— 就是「这几个月亏惨了」的样子
	savings: [
		{
			id: "sv-06",
			date: "2026-06-18",
			month: "2026-06",
			lines: [
				{ accountId: "a-boc", amount: 12000 },
				{ accountId: "a-alipay", amount: 8000 },
				{ accountId: "a-tmall", amount: 500 },
				{ accountId: "a-other", amount: 1200 },
				{ accountId: "a-gold-fund", amount: 3000 },
				{ accountId: "a-alipay-gold", amount: 2000 },
				{ accountId: "a-jd-gold", amount: 1500 },
				{ accountId: "a-fund", amount: 4000 }
			],
			note: "第一次抄，手忙脚乱",
			createdAt: 1,
			updatedAt: 1
		},
		{
			id: "sv-07",
			date: "2026-07-18",
			month: "2026-07",
			lines: [
				{ accountId: "a-boc", amount: 13500 },
				{ accountId: "a-alipay", amount: 7300 },
				{ accountId: "a-tmall", amount: 600 },
				{ accountId: "a-other", amount: 1200 },
				{ accountId: "a-gold-fund", amount: 3100 },
				{ accountId: "a-alipay-gold", amount: 2000 },
				{ accountId: "a-jd-gold", amount: 1600 },
				{ accountId: "a-fund", amount: 3900 }
			],
			createdAt: 2,
			updatedAt: 2
		},
		{
			id: "sv-08",
			date: "2026-08-18",
			month: "2026-08",
			lines: [
				{ accountId: "a-boc", amount: 14200 },
				{ accountId: "a-alipay", amount: 6900 },
				{ accountId: "a-tmall", amount: 700 },
				{ accountId: "a-other", amount: 1300 },
				{ accountId: "a-gold-fund", amount: 2900 },
				{ accountId: "a-alipay-gold", amount: 2000 },
				{ accountId: "a-jd-gold", amount: 1500 },
				{ accountId: "a-fund", amount: 3500 }
			],
			createdAt: 3,
			updatedAt: 3
		},
		{
			id: "sv-09",
			date: "2026-09-18",
			month: "2026-09",
			lines: [
				{ accountId: "a-boc", amount: 15000 },
				{ accountId: "a-alipay", amount: 6100 },
				{ accountId: "a-tmall", amount: 800 },
				{ accountId: "a-other", amount: 1400 },
				{ accountId: "a-gold-fund", amount: 2700 },
				{ accountId: "a-alipay-gold", amount: 2000 },
				{ accountId: "a-jd-gold", amount: 1400 },
				{ accountId: "a-fund", amount: 3000 }
			],
			investIn: 500,
			note: "又补了 500 进去，还是绿的",
			createdAt: 4,
			updatedAt: 4
		},
		{
			id: "sv-10",
			date: "2026-10-18",
			month: "2026-10",
			lines: [
				{ accountId: "a-boc", amount: 16200 },
				{ accountId: "a-alipay", amount: 6500 },
				{ accountId: "a-tmall", amount: 900 },
				{ accountId: "a-other", amount: 1500 },
				{ accountId: "a-gold-fund", amount: 2600 },
				{ accountId: "a-alipay-gold", amount: 2000 },
				{ accountId: "a-jd-gold", amount: 1300 },
				{ accountId: "a-fund", amount: 2800 }
			],
			createdAt: 5,
			updatedAt: 5
		},
		{
			id: "sv-11",
			date: "2026-11-01",
			month: "2026-11",
			lines: [
				{ accountId: "a-boc", amount: 17800 },
				{ accountId: "a-alipay", amount: 7200 },
				{ accountId: "a-tmall", amount: 950 },
				{ accountId: "a-other", amount: 1600 },
				{ accountId: "a-gold-fund", amount: 2500 },
				{ accountId: "a-alipay-gold", amount: 2000 },
				{ accountId: "a-jd-gold", amount: 1200 },
				{ accountId: "a-fund", amount: 2600 }
			],
			investIn: 300,
			note: "定投 300，跌没了",
			createdAt: 6,
			updatedAt: 6
		}
	],
	categories: [
		{ id: "c-food", name: "餐饮", kind: "expense", color: "#E8836B", icon: "🍜" },
		{ id: "c-transport", name: "交通", kind: "expense", color: "#5B9BD5", icon: "🚌" },
		{ id: "c-shopping", name: "购物", kind: "expense", color: "#C77DBB", icon: "🛍️" },
		{ id: "c-daily", name: "日用", kind: "expense", color: "#E0B44A", icon: "🧻" },
		{ id: "c-house", name: "住房", kind: "expense", color: "#8E7CC3", icon: "🏠" },
		{ id: "c-fun", name: "娱乐", kind: "expense", color: "#4FB3A8", icon: "🎮" },
		{ id: "c-health", name: "医疗", kind: "expense", color: "#E06C75", icon: "💊" },
		{ id: "c-other", name: "其他", kind: "expense", color: "#9AA0A6", icon: "✨" },
		{ id: "c-digital", name: "数码", kind: "expense", color: "#5B9BD5", icon: "🎧" },
		{ id: "c-sport", name: "运动", kind: "expense", color: "#52A675", icon: "🏸" },
		{ id: "c-grocery", name: "食物", kind: "expense", color: "#C9A227", icon: "🥬" },
		{ id: "c-study", name: "学习", kind: "expense", color: "#6C8CD5", icon: "📚" },
		{ id: "c-gift", name: "人情", kind: "expense", color: "#D98BA0", icon: "🎁" },
		{ id: "c-travel", name: "旅行", kind: "expense", color: "#4E9A9A", icon: "✈️" },
		{ id: "c-phone", name: "通讯", kind: "expense", color: "#7F9AA8", icon: "📱" },
		{ id: "c-sub", name: "订阅", kind: "expense", color: "#9B8BD0", icon: "🔔" },
		{ id: "c-device", name: "电子设备", kind: "expense", color: "#6B7B8C", icon: "📷" },
		{ id: "c-pet", name: "宠物", kind: "expense", color: "#C08A2E", icon: "🐾" },
		{ id: "i-salary", name: "工资", kind: "income", color: "#3FA37A", icon: "💰" },
		{ id: "i-bonus", name: "奖金", kind: "income", color: "#56B98C", icon: "🎯" },
		{ id: "i-invest", name: "理财", kind: "income", color: "#4E9A9A", icon: "📈" },
		// 默认「算进池子」的分类：这个分类的收入会补进年度结余池
		{ id: "i-parttime", name: "兼职", kind: "income", color: "#7AA6C2", icon: "🧩", extra: true },
		// 出差补贴：买了出差模块的人点它直接变报销单
		{ id: "i-trip", name: "出差", kind: "income", color: "#8A7FD6", icon: "🧳" },
		{ id: "i-gift", name: "红包", kind: "income", color: "#D98BA0", icon: "🧧" },
		{ id: "i-other", name: "其他收入", kind: "income", color: "#9AA0A6", icon: "✨" }
	],
	entries: [],
	goods: [],
	goodsCategories: [],
	trips: []
};

const seed: [string, string, number, string, string][] = [
	["2026-08-01", "c-house", 1800, "房租", "a-bank"],
	["2026-08-03", "c-transport", 6, "地铁", "a-alipay"],
	["2026-08-05", "c-food", 18, "咖啡", "a-wechat"],
	["2026-08-08", "c-shopping", 156.4, "超市采购", "a-alipay"],
	["2026-08-11", "c-fun", 45, "电影票", "a-wechat"],
	["2026-08-13", "c-food", 14.75, "话梅", "a-wechat"],
	["2026-08-14", "c-food", 73.9, "冰淇淋", "a-wechat"],
	["2026-08-17", "c-food", 26, "午饭", "a-alipay"],
	["2026-08-18", "c-daily", 14.81, "猫砂", "a-alipay"],
	["2026-08-19", "c-daily", 28.97, "卫生巾", "a-wechat"],
	["2026-08-20", "c-house", 210, "水电费", "a-bank"],
	["2026-08-22", "c-shopping", 68, "书店", "a-wechat"],
	["2026-08-25", "c-shopping", 18.6, "头盔", "a-alipay"],
	["2026-08-26", "c-health", 122, "体检", "a-bank"],
	["2026-08-26", "c-food", 14.09, "饭", "a-wechat"],
	["2026-08-28", "c-transport", 23.5, "打车", "a-wechat"],
	["2026-07-12", "c-food", 88, "聚餐", "a-wechat"],
	["2026-07-20", "c-shopping", 320, "鞋子", "a-alipay"],
	["2026-09-02", "c-food", 32, "黄焖鸡", "a-wechat"],
	["2026-06-18", "c-house", 1800, "房租", "a-bank"],
	["2026-11-02", "c-food", 68, "买菜", "a-wechat"],
	["2026-11-03", "c-food", 22, "咖啡", "a-alipay"],
	["2026-11-05", "c-food", 28, "午饭", "a-wechat"],
	["2026-11-05", "c-transport", 9, "地铁", "a-alipay"],
	["2026-11-04", "c-fun", 0, "旷野之息", "a-wechat"],
	["2026-11-06", "c-house", 0, "门卡押金", "a-bank"],
	["2025-12-24", "c-gift" as string, 200, "圣诞礼物", "a-wechat"],
	// 早年数据：让「统计」的跨年视图有东西看
	["2023-03-12", "c-food", 420, "火锅", "a-wechat"],
	["2023-05-20", "c-shopping", 880, "球鞋", "a-alipay"],
	["2023-07-08", "c-travel", 3200, "去青岛", "a-bank"],
	["2023-09-15", "c-fun", 268, "演唱会", "a-alipay"],
	["2023-11-11", "c-shopping", 1560, "双十一", "a-alipay"],
	["2024-02-10", "c-gift", 600, "过年红包", "a-wechat"],
	["2024-04-18", "c-study", 799, "网课", "a-alipay"],
	["2024-06-30", "c-food", 310, "烧烤", "a-wechat"],
	["2024-08-22", "c-travel", 2600, "去成都", "a-bank"],
	["2024-10-05", "c-fun", 899, "Switch 游戏", "a-alipay"],
	["2024-12-20", "c-house", 1800, "房租", "a-bank"],
	["2025-01-15", "c-food", 260, "聚餐", "a-wechat"],
	["2025-03-08", "c-shopping", 640, "春装", "a-alipay"],
	["2025-06-18", "c-travel", 4100, "去日本", "a-bank"],
	["2025-08-09", "c-health", 380, "体检", "a-bank"],
	["2025-10-01", "c-fun", 520, "音乐节", "a-alipay"]
];


/* 物品：长期要买的东西。猫粮一路涨、水乳换了规格反而便宜、猫砂单位不同各比各的 */
data.goods = [
	{ id: "g-catfood-1", name: "猫粮", amount: 10, unit: "斤", price: 180, date: "2026-05-12", icon: "🥫", createdAt: 1, updatedAt: 1 },
	{ id: "g-catfood-2", name: "猫粮", amount: 10, unit: "斤", price: 200, date: "2026-07-20", icon: "🥫", createdAt: 2, updatedAt: 2 },
	{ id: "g-catfood-3", name: "猫粮", amount: 10, unit: "斤", price: 220, date: "2026-09-15", icon: "🥫", note: "换了个牌子，贵了", createdAt: 3, updatedAt: 3 },
	{ id: "g-lotion-1", name: "水乳", amount: 120, unit: "ml", price: 260, date: "2026-06-02", icon: "🧴", createdAt: 4, updatedAt: 4 },
	{ id: "g-lotion-2", name: "水乳", amount: 150, unit: "ml", price: 268, date: "2026-09-30", icon: "🧴", note: "换大瓶，折下来更便宜", createdAt: 5, updatedAt: 5 },
	{ id: "g-litter-1", name: "猫砂", amount: 4, unit: "包", price: 120, date: "2026-08-08", icon: "🪣", createdAt: 6, updatedAt: 6 },
	{ id: "g-litter-2", name: "猫砂", amount: 20, unit: "斤", price: 99, date: "2026-10-05", icon: "🪣", createdAt: 7, updatedAt: 7 },
	{ id: "g-tissue-1", name: "抽纸", amount: 24, unit: "包", price: 59.9, date: "2026-07-01", icon: "🧻", createdAt: 8, updatedAt: 8 },
	{ id: "g-tissue-2", name: "抽纸", amount: 24, unit: "包", price: 49.9, date: "2026-10-02", icon: "🧻", note: "趁活动囤了一箱", createdAt: 9, updatedAt: 9 }
];

/* 这两笔支出对应上面的物品：从「支出里选」能直接挑到，已经挂上的会显示「改物品记录」 */
data.entries.push({
	id: "e-catfood",
	kind: "expense",
	amount: 220,
	date: "2026-09-15",
	month: "2026-09",
	precision: "day",
	categoryId: "c-daily",
	note: "弗列加特猫粮",
	createdAt: 2001,
	updatedAt: 2001
});
data.entries.push({
	id: "e-lotion",
	kind: "expense",
	amount: 268,
	date: "2026-09-30",
	month: "2026-09",
	precision: "day",
	categoryId: "c-daily",
	note: "芙丽芳丝水乳",
	createdAt: 2002,
	updatedAt: 2002
});
(data.goods as any[]).find((g) => g.id === "g-catfood-3")!.entryId = "e-catfood";
(data.goods as any[]).find((g) => g.id === "g-lotion-2")!.entryId = "e-lotion";

/* 拆了明细的一笔：五样东西并成一条支出，物品里能一项一项记 */
data.entries.push({
	id: "e-lotion-set",
	kind: "expense",
	amount: 1115.72,
	date: "2024-05-20",
	month: "2024-05",
	precision: "day",
	categoryId: "c-daily",
	note: "欧莱雅水乳",
	items: [
		{ note: "复颜妈妈", amount: 250.91 },
		{ note: "玻色因2", amount: 267.69 },
		{ note: "玻色因", amount: 253.34, date: "2024-05-18" },
		{ note: "胶原水", amount: 156.07 },
		{ note: "防晒", amount: 187.71, date: "2024-05-13" }
	],
	createdAt: 2003,
	updatedAt: 2003
} as any);
// 其中两项已经记过了：弹窗里该标「已记」，物品页里该显示那一项的名字
data.goods.push(
	{ id: "g-set-2", name: "玻色因2", amount: 30, unit: "ml", price: 267.69, date: "2024-05-20", icon: "🧴", categoryId: "gc-skin", entryId: "e-lotion-set", itemIndex: 1, createdAt: 2010, updatedAt: 2010 } as any,
	{ id: "g-set-4", name: "胶原水", amount: 200, unit: "ml", price: 156.07, date: "2024-05-20", icon: "🧴", categoryId: "gc-skin", entryId: "e-lotion-set", itemIndex: 3, createdAt: 2011, updatedAt: 2011 } as any
);

/* 物品分类就是「买的是什么」：猫粮按斤、水乳按 ml。猫砂/抽纸故意不分类（看「未分类」那枚筛选） */
data.goodsCategories = [
	{ id: "gc-pet", name: "猫粮", color: "#C08A2E", icon: "🐾", unit: "斤" },
	{ id: "gc-skin", name: "水乳", color: "#D98BA0", icon: "🧴", unit: "ml" }
];
for (const g of data.goods as any[]) {
	if (g.name === "猫粮") g.categoryId = "gc-pet";
	else if (g.name === "水乳") g.categoryId = "gc-skin";
}

seed.forEach(([date, categoryId, amount, note, accountId], i) => {
	data.entries.push({
		id: `e-${i}`,
		kind: "expense",
		amount,
		date,
		month: date.slice(0, 7),
		precision: "day",
		categoryId: data.categories.some((c) => c.id === categoryId) ? categoryId : "c-other",
		accountId,
		note,
		createdAt: 1000 + i,
		updatedAt: 1000 + i
	});
});

/* 多项种子：一条记录里攒了几笔小钱 —— 明细里只有一行，点开才看得见里面几项 */
data.entries.push({
	id: "e-multi",
	kind: "expense",
	amount: 58,
	date: "2026-11-08",
	month: "2026-11",
	precision: "day",
	categoryId: "c-food",
	note: "早饭等 4 项",
	items: [
		{ note: "早饭", amount: 8 },
		{ note: "奶茶", amount: 12, date: "2026-11-06" },
		{ note: "水果", amount: 15 },
		{ note: "打车", amount: 23 }
	],
	createdAt: 9000,
	updatedAt: 9000
} as any);

[
	["2026-08", "i-salary", 12000, "8月工资"],
	["2026-08", "i-bonus", 2000, "季度奖金"],
	["2026-07", "i-salary", 12000, "7月工资"],
	["2026-06", "i-salary", 12000, "6月工资"],
	["2026-09", "i-salary", 12000, "9月工资"],
	["2026-11", "i-salary", 12000, "11月工资"],
	["2025-11", "i-salary", 10500, "11月工资"],
	["2025-06", "i-salary", 10500, "6月工资"],
	["2024-11", "i-salary", 9800, "11月工资"],
	["2024-06", "i-salary", 9800, "6月工资"],
	["2023-11", "i-salary", 8600, "11月工资"],
	["2023-06", "i-salary", 8600, "6月工资"]
].forEach(([month, categoryId, amount, note], i) => {
	data.entries.push({
		id: `inc-${i}`,
		kind: "income",
		amount: Number(amount),
		date: String(month),
		month: String(month),
		precision: "month",
		categoryId: String(categoryId),
		accountId: "a-bank",
		note: String(note),
		createdAt: 5000 + i,
		updatedAt: 5000 + i
	});
});

/* 记号种子：顶部「糟糕的支出 / 好运多多」两张卡片要有东西看 */
["e-6", "e-12", "e-4"].forEach((id) => {
	const e = data.entries.find((x) => x.id === id);
	if (e) e.mark = "bad";
});
/* 糟糕的原因种子：卡片里跟在名称下面的一行小字要有东西看 */
const badReasons: Record<string, string> = {
	"e-tennis": "报了 16 次，只去了 5 次",
	"e-6": "挑晚了，临时买溢价礼盒",
	"e-12": "给不熟的亲戚，纯人情支出",
	"e-4": "卡带买回来玩三天就吃灰"
};
Object.entries(badReasons).forEach(([id, reason]) => {
	const e = data.entries.find((x) => x.id === id);
	if (e) (e as any).badReason = reason;
});
["inc-1"].forEach((id) => {
	const e = data.entries.find((x) => x.id === id);
	if (e) e.mark = "lucky";
});

/* 兼职种子：工资以外挣的那几笔。记在「兼职」分类里，那个分类默认「算进池子」 */
[
	["2026-07", 1800, "帮人做的小程序"],
	["2026-09", 900, "周末代两节课"]
].forEach(([month, amount, note], i) => {
	data.entries.push({
		id: `inc-extra-${i}`,
		kind: "income",
		amount: Number(amount),
		date: String(month),
		month: String(month),
		precision: "month",
		categoryId: "i-parttime",
		note: String(note),
		createdAt: 6000 + i,
		updatedAt: 6000 + i
	} as any);
});

/* 订阅种子：年付一笔、月付两笔 —— 顶部「订阅」卡片要能看出折算 */
const subSeed: [string, number, "month" | "year", string, string][] = [
	["2026-01-20", 888, "year", "88VIP", "c-fun"],
	["2026-10-08", 25, "month", "视频会员", "c-fun"],
	["2026-09-01", 18, "month", "音乐会员", "c-fun"],
	["2026-10-15", 168, "year", "域名续费", "c-digital"],
	// 话费：同名年付记了 4 期，面板上要能看出「已续 4 年」
	["2022-09-03", 99, "year", "话费", "c-daily"],
	["2023-09-13", 99, "year", "话费", "c-daily"],
	["2025-09-06", 89, "year", "话费", "c-daily"],
	["2026-09-01", 99, "year", "话费", "c-daily"]
];
subSeed.forEach(([date, amount, sub, note, categoryId], i) => {
	data.entries.push({
		id: `sub-${i}`,
		kind: "expense",
		amount,
		date,
		month: date.slice(0, 7),
		precision: "day",
		categoryId,
		accountId: "a-alipay",
		note,
		sub,
		createdAt: 6000 + i,
		updatedAt: 6000 + i
	} as any);
});

/* 会出掉种子：买了还会二手卖的临时支出 —— 一笔小赚、一笔倒赚、一笔还没卖 */
const tempSeed: [string, number, number | null, string, string, string][] = [
	["2026-09-12", 320, 260, "塞尔达卡带", "c-fun", "🎮"],
	["2026-10-20", 1800, 2000, "相机镜头", "c-digital", "📷"],
	["2026-11-05", 680, null, "演唱会票", "c-fun", "🎫"]
];
tempSeed.forEach(([date, amount, resale, note, categoryId, icon], i) => {
	data.entries.push({
		id: `temp-${i}`,
		kind: "expense",
		amount,
		date,
		month: date.slice(0, 7),
		precision: "day",
		categoryId,
		accountId: "a-alipay",
		note,
		icon,
		temp: true,
		...(resale == null ? {} : { resale }),
		createdAt: 6500 + i,
		updatedAt: 6500 + i
	} as any);
});

/* 储值卡种子：一张大额（天猫超市，有赠金），一张快到期（星巴克），一张已过期（旧油卡）。
   买卡本身不是支出记录 —— 卡就在 data.cards 里，刷卡消费才是 entries 里那些带 cardId 的 */
data.cards = [
	{
		id: "card-1",
		name: "天猫超市卡",
		icon: "🛒",
		purchasedAt: "2026-10-02",
		amount: 1500,
		bonus: 100,
		expiresAt: "2027-03-31",
		note: "充 1500 送 100",
		createdAt: 1,
		updatedAt: 1
	},
	{
		id: "card-2",
		name: "星巴克卡",
		icon: "☕",
		purchasedAt: "2026-06-10",
		amount: 500,
		expiresAt: "2026-12-05",
		createdAt: 2,
		updatedAt: 2
	},
	{
		id: "card-3",
		name: "中石化加油卡",
		icon: "⛽",
		purchasedAt: "2025-11-20",
		amount: 1000,
		expiresAt: "2026-10-30",
		createdAt: 3,
		updatedAt: 3
	}
];
/* 刷卡消费：从卡里出的钱，照样算支出，只是挂了个 cardId。
   最后一列是「这笔用赠金抵了多少」—— 金额只写本金，赠金单独记，两边都从余额里扣 */
([
	["2026-10-12", 268.5, "card-1", "卫生纸 + 洗衣液", "c-daily", 0],
	["2026-10-20", 189.9, "card-1", "两箱牛奶", "c-food", 21.6],
	["2026-11-08", 42, "card-2", "拿铁两杯", "c-fun", 0],
	["2026-10-26", 300, "card-3", "加满一箱", "c-transport", 0]
] as [string, number, string, string, string, number][]).forEach(([date, amount, cardId, note, categoryId, cardBonus], i) => {
	data.entries.push({
		id: `card-e-${i}`,
		kind: "expense",
		amount,
		date,
		month: date.slice(0, 7),
		precision: "day",
		categoryId,
		accountId: "a-alipay",
		note,
		cardId,
		...(cardBonus ? { cardBonus } : {}),
		createdAt: 7000 + i,
		updatedAt: 7000 + i
	} as any);
});

/* 预算种子：年视图「月度明细」要能看出每月留了多少、用掉几成。
   故意只设一半月份，另外一半走「未设预算」那条分支 */
data.budgets = {
	"2026-01": 5000,
	"2026-02": 6000,
	"2026-03": 5000,
	"2026-05": 7000,
	"2026-08": 2000,
	"2026-09": 4000
};

/* 勾了「这个月不算预算」：9 月超了一大截但当时不算，12 月还没到 */
data.budgetSkip = { "2026-09": true, "2026-12": true };

/* 超支原因：只有真超了的月份才有意义，8 月预算 2000 明显兜不住 */
data.budgetNotes = {
	"2026-08": "网球班加了两节课，还换了副球拍"
};

/* 再补一笔去年的坑：卡片现在不分月份，往年那笔也得算进累计 */
data.entries.push({
	id: "e-old-bad",
	kind: "expense",
	amount: 1280,
	date: "2025-12-19",
	month: "2025-12",
	precision: "day",
	categoryId: "c-shopping",
	accountId: "a-bank",
	note: "去年的冲动消费",
	mark: "bad",
	badReason: "一年只穿了一次",
	createdAt: 1,
	updatedAt: 1
} as any);

/* 分次种子：网球班一共 2560，分 16 次，每周三晚上去一次 —— 账本里就这一条 */
data.entries.push({
	id: "e-tennis",
	kind: "expense",
	amount: 2560,
	date: "2026-08-05",
	month: "2026-08",
	precision: "day",
	categoryId: "c-fun",
	accountId: "a-bank",
	note: "网球班",
	icon: "🎾",
	mark: "bad",
	badReason: "报了 16 次，只去了 5 次",
	createdAt: 2,
	updatedAt: 2,
	spread: { count: 16, freq: "week", from: "2026-08-05", until: "2026-11-18" }
} as any);

/* 单笔图标种子：几笔「值得单独记住」的 */
const withIcon: Record<string, string> = {
	电影票: "🎬",
	体检: "💊",
	房租: "🏠",
	"Switch 游戏": "🎮",
	去日本: "✈️",
	咖啡: "☕",
	"手机 iPhone 14": "📱",
	羽毛球拍: "🏸"
};
data.entries.forEach((e) => {
	const ic = withIcon[e.note];
	if (ic) e.icon = ic;
});

/* 备注种子：几笔「把一堆小钱汇总记成一笔」的 */
const withMemo: Record<string, string> = {
	咖啡: "早上一杯 12 + 下午一杯 15",
	电影票: "两张 45，爆米花 28",
	午饭: "食堂 18 + 酸奶 6"
};
data.entries.forEach((e) => {
	const m = withMemo[e.note];
	if (m) e.memo = m;
});

/* 老伙计种子：耐用品。basis 决定分母是什么 —— 新模型最想看的地方 */
const gear: { date: string; cat: string; amount: number; note: string; acc: string; retiredAt?: string; basis?: string; target?: number }[] = [
	{ date: "2023-06-01", cat: "c-digital", amount: 6499, note: "手机 iPhone 14", acc: "a-bank", target: 6 },
	{ date: "2024-03-15", cat: "c-digital", amount: 247.43, note: "耳机", acc: "a-wechat", target: 1 },
	{ date: "2024-11-11", cat: "c-fun", amount: 2099, note: "Switch", acc: "a-alipay", target: 3 },
	{ date: "2025-01-20", cat: "c-digital", amount: 1199, note: "投影仪", acc: "a-alipay", target: 4 },
	{ date: "2023-09-09", cat: "c-house", amount: 1299, note: "空气净化器", acc: "a-bank", target: 2 },
	{ date: "2026-05-01", cat: "c-sport", amount: 899, note: "羽毛球拍", acc: "a-wechat", basis: "active", target: 30 },
	{ date: "2023-02-02", cat: "c-digital", amount: 3999, note: "旧手机", acc: "a-bank", retiredAt: "2025-03-01" }
];
data.services = gear.map((g, i) => {
	const id = `g-${i}`;
	data.entries.push({
		id,
		kind: "expense",
		amount: g.amount,
		date: g.date,
		month: g.date.slice(0, 7),
		precision: "day",
		categoryId: g.cat,
		accountId: g.acc,
		note: g.note,
		createdAt: 9000 + i,
		updatedAt: 9000 + i
	} as any);
	const item: any = { entryId: id, basis: g.basis || "calendar", periods: [{ from: g.date }], target: g.target, createdAt: 9000 + i };
	if (g.retiredAt) {
		item.retiredAt = g.retiredAt;
		item.periods[0].to = g.retiredAt;
		item.soldPrice = 800;
	}
	return item;
});

/* 投影仪 2026-09-15 起停用了：卡片要看得出「已暂停」而不是「已退役」 */
const proj = data.services.find((s: any) => data.entries.find((e) => e.id === s.entryId)?.note === "投影仪");
if (proj) proj.periods = [{ from: "2025-01-20", to: "2026-09-15" }];

/* Switch 中间搁置过大半年：先玩到 2025-08，2026-02 又捡起来 —— 这就是「用了又停再接着用」 */
const sw = data.services.find((s: any) => s.entryId === "g-2");
if (sw) sw.periods = [{ from: "2024-11-11", to: "2025-08-31" }, { from: "2026-02-01" }];

/* 健身房年卡：分母只能来自训练打卡，这是「按活跃天」 */
data.entries.push({
	id: "e-gym",
	kind: "expense",
	amount: 2400,
	date: "2026-03-01",
	month: "2026-03",
	precision: "day",
	categoryId: "c-sport",
	accountId: "a-bank",
	note: "健身房年卡",
	icon: "🏋️",
	createdAt: 9200,
	updatedAt: 9200
} as any);
data.services.push({ entryId: "e-gym", basis: "active", periods: [{ from: "2026-03-01" }], target: 8, createdAt: 9200 } as any);

/* 网球班也收编进来：分次记录自动按次计价，顺便验证它现在能进大物了 */
data.services.push({ entryId: "e-tennis", basis: "count", periods: [{ from: "2026-08-05" }], target: 120, createdAt: 9201 } as any);

/* 运动项目字典 */
data.activities = [
	{ id: "a-strength", name: "力量训练", kind: "strength", icon: "🏋️" },
	{ id: "a-dumbbell", name: "哑铃课", kind: "strength", icon: "💪" },
	{ id: "a-tread", name: "爬坡", kind: "cardio", icon: "🏃" },
	{ id: "a-swim", name: "游泳", kind: "cardio", icon: "🏊" },
	{ id: "a-tennis", name: "网球", kind: "ball", icon: "🎾" },
	{ id: "a-badminton", name: "羽毛球", kind: "ball", icon: "🏸" }
] as any;

/* 训练打卡：健身房卡和羽毛球拍各有归属，还有一次没归属的游泳 */
const gymDays = ["2026-08-03", "2026-08-07", "2026-08-11", "2026-08-15", "2026-08-19", "2026-08-24", "2026-08-28", "2026-11-02", "2026-11-05", "2026-11-09"];
const racketDays = ["2026-08-22", "2026-11-06"];
const acts = ["a-strength", "a-tread", "a-dumbbell"];
const mins = [60, 45, 75, 50];
data.workouts = [] as any;
gymDays.forEach((d, i) => {
	data.workouts.push({
		id: `wk-${i}`,
		date: d,
		month: d.slice(0, 7),
		activityId: acts[i % 3],
		minutes: mins[i % 4],
		serviceEntryId: "e-gym",
		createdAt: 9300 + i
	} as any);
});
racketDays.forEach((d, i) => {
	data.workouts.push({ id: `wr-${i}`, date: d, month: d.slice(0, 7), activityId: "a-badminton", minutes: 90, serviceEntryId: "g-5", createdAt: 9400 + i } as any);
});
data.workouts.push({ id: "wf-1", date: "2026-11-03", month: "2026-11", activityId: "a-swim", minutes: 40, createdAt: 9500 } as any);

/* 可归属的支出：健身房卡、网球班、羽毛球拍 —— 记训练时只能从这里选 */
data.attributableEntryIds = ["e-gym", "e-tennis", "g-5"];

/* 习惯与今日：工作台右下角要有东西可点 */
const nowD = new Date();
const pad = (n: number) => String(n).padStart(2, "0");
const isoOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayIso = isoOf(nowD);
const monday = new Date(nowD);
monday.setDate(nowD.getDate() - ((nowD.getDay() + 6) % 7));
data.habits = [
	{ id: "h-water", name: "喝够水", icon: "💧" },
	{ id: "h-sleep", name: "早点睡", icon: "🌙" },
	{ id: "h-read", name: "看书", icon: "📖" }
] as any;
data.habitLogs = [] as any;
for (let i = 0; i < 4; i++) {
	const d = new Date(monday);
	d.setDate(monday.getDate() + i);
	const ids = ["h-water"];
	if (i < 2) ids.push("h-sleep");
	if (i === 1 || i === 3) ids.push("h-read");
	data.habitLogs.push({ date: isoOf(d), habitIds: ids });
}
data.daily = [{ date: todayIso, focus: ["把工作台的骨架搭出来", "去练一次"], line: "开始给生活做一张自己的表" }] as any;

const subs = new Set<() => void>();
const store: any = {	data,
	subscribe: (fn: () => void) => {
		subs.add(fn);
		return () => subs.delete(fn);
	},
	notify: () => subs.forEach((fn) => fn()),
	duplicateEntry: (id: string, shift: string = "same") => {
		const src = data.entries.find((e) => e.id === id);
		if (!src) return undefined;
		const date = shift === "today" ? todayIso : src.date;
		const copy = {
			...src,
			id: `dup-${data.entries.length}`,
			date,
			month: date.slice(0, 7),
			createdAt: Date.now(),
			updatedAt: Date.now()
		};
		data.entries.push(copy);
		store.notify();
		return copy;
	},
	category: (id: string) => data.categories.find((c) => c.id === id),
	/* 出差单：预览里只需要够用的那几招 */
	tripOfEntry: (entryId: string) =>
		(data.trips || []).find((t: any) => t.entryIds.includes(entryId) || t.incomeEntryIds.includes(entryId)),
	addTrip: (input: any) => {
		const trip = { id: `tp-${(data.trips || []).length + 1}`, entryIds: [], incomeEntryIds: [], createdAt: Date.now(), ...input };
		(data.trips = data.trips || []).push(trip);
		store.notify();
		return trip;
	},
	updateTrip: (id: string, patch: any) => {
		const t = (data.trips || []).find((x: any) => x.id === id);
		if (t) {
			Object.assign(t, patch);
			store.notify();
		}
		return t;
	},
	setTripEntries: (id: string, ids: string[]) => {
		const t = (data.trips || []).find((x: any) => x.id === id);
		if (t) {
			t.entryIds = ids;
			store.notify();
		}
		return ids.length;
	},
	setTripIncomes: (id: string, ids: string[]) => {
		const t = (data.trips || []).find((x: any) => x.id === id);
		if (t) {
			t.incomeEntryIds = ids;
			store.notify();
		}
		return ids.length;
	},
	deleteTrip: (id: string) => {
		data.trips = (data.trips || []).filter((t: any) => t.id !== id);
		store.notify();
	},
	removeFromTrip: (entryId: string) => {
		for (const t of data.trips || []) {
			t.entryIds = t.entryIds.filter((x: string) => x !== entryId);
			t.incomeEntryIds = t.incomeEntryIds.filter((x: string) => x !== entryId);
		}
		store.notify();
	},
	activeDaysOf: (entryId: string) =>
		[...new Set((data.workouts || []).filter((w: any) => w.serviceEntryId === entryId).map((w: any) => w.date))].sort(),
	account: (id: string) => data.accounts.find((a) => a.id === id),
	categoriesOf: (kind: string) => data.categories.filter((c) => c.kind === kind),
	accounts: () => data.accounts,
	budgetOf: (k: string) => data.budgets[k] ?? data.settings.defaultBudget,
	budgetNoteOf: (k: string) => data.budgetNotes?.[k] || "",
	setBudgetNote: (k: string, text: string) => {
		data.budgetNotes = data.budgetNotes || {};
		if (text.trim()) data.budgetNotes[k] = text.trim();
		else delete data.budgetNotes[k];
	},
	setBudgetsBulk: (rows: { key: string; amount: number; note?: string; skip?: boolean }[]) => {
		data.budgetNotes = data.budgetNotes || {};
		data.budgetSkip = data.budgetSkip || {};
		for (const r of rows) {
			if (r.amount > 0) data.budgets[r.key] = r.amount;
			else delete data.budgets[r.key];
			if (r.note) data.budgetNotes[r.key] = r.note;
			else delete data.budgetNotes[r.key];
			if (r.skip) data.budgetSkip[r.key] = true;
			else delete data.budgetSkip[r.key];
		}
		store.notify();
	},
	// 记下最后一次提交的内容，probe 用来检查弹窗到底传了什么出去
	upsertEntry: (input: any) => {
		(window as any).lastEntryInput = JSON.parse(JSON.stringify(input));
		// 真的落回内存数据：不然「打记号」「改备注」这类演示走完界面毫无变化
		if (input && input.id) {
			const hit = data.entries.find((e: any) => e.id === input.id);
			if (hit) Object.assign(hit, input);
			if (data.entries.some((e: any) => e.id === input.id)) store.notify();
			return { id: input.id };
		}
		const made = { id: `e-new-${data.entries.length + 1}`, month: String(input?.date || "").slice(0, 7), precision: "day", createdAt: Date.now(), updatedAt: Date.now(), ...input };
		data.entries.push(made as any);
		store.notify();
		return made;
	},
	// 多项录入：整批提交，一条也不许漏
	addEntries: (inputs: any[]) => {
		(window as any).lastBatch = JSON.parse(JSON.stringify(inputs));
		return inputs.map((inp, i) => ({ id: `batch-${i}`, ...inp }));
	},
	// 并成一条：记下调用参数，顺手把结果塞回内存数据，好让截图里的列表真的变了
	mergeIntoItems: (ids: string[], patch: any) => {
		(window as any).lastMerge = { ids, patch: JSON.parse(JSON.stringify(patch)) };
		const picked = data.entries.filter((e: any) => ids.includes(e.id));
		if (picked.length < 2) return null;
		const items: { note: string; amount: number }[] = [];
		for (const e of picked as any[]) {
			if (e.items?.length) for (const it of e.items) items.push({ ...it });
			else items.push({ note: e.note, amount: e.amount });
		}
		const total = Math.round(items.reduce((s, it) => s + it.amount, 0) * 100) / 100;
		const keep = picked[0] as any;
		keep.amount = total;
		keep.items = items;
		keep.note = (patch.note || "").trim() || `${items[0].note} 等 ${items.length} 项`;
		if (patch.date) {
			keep.date = patch.date;
			keep.month = patch.date.slice(0, 7);
		}
		if (patch.categoryId) keep.categoryId = patch.categoryId;
		const gone = new Set((picked.slice(1) as any[]).map((e) => e.id));
		data.entries = data.entries.filter((e: any) => !gone.has(e.id));
		store.notify();
		return keep;
	},
	deleteEntry: () => {},
	// 记号：设置页的开关/改名真的写回内存，截图里状态才会变
	addMark: (kind: string, name: string, icon: string) => {
		const def = { id: `m-${Date.now()}`, name, icon, kind, pinned: false };
		(data.settings as any).marks = [...((data.settings as any).marks || []), def];
		store.notify();
		return def;
	},
	updateMark: (id: string, patch: any) => {
		const list = ((data.settings as any).marks || []) as any[];
		const hit = list.find((m) => m.id === id);
		if (hit) Object.assign(hit, patch);
		store.notify();
	},
	removeMark: (id: string) => {
		(data.settings as any).marks = ((data.settings as any).marks || []).filter((m: any) => m.id !== id);
		store.notify();
	},
	addCategory: () => ({ id: "c-new", name: "新分类", kind: "expense", color: "#999" }),
	updateCategory: (id: string, patch: any) => {
		const c = data.categories.find((x) => x.id === id);
		if (c) Object.assign(c, patch);
	},
	moveEntryToDate: (id: string, date: string) => {
		const e = data.entries.find((x) => x.id === id);
		if (!e) return false;
		e.date = date;
		e.month = date.slice(0, 7);
		return true;
	},
	setBudget: () => {},
	goal: (y: number) => data.settings.goals[String(y)] || "",
	setGoal: (y: number, text: string) => {
		const k = String(y);
		if (text.trim()) data.settings.goals[k] = text.trim();
		else delete data.settings.goals[k];
	},
	countEntriesOfCategory: (id: string) => data.entries.filter((e) => e.categoryId === id).length,
	markChanged: () => {},
	migrateCategory: () => 0,
	deleteCategory: () => true,
	isService: (id: string) => data.services.some((s) => s.entryId === id),
	service: (id: string) => data.services.find((s) => s.entryId === id),
	updateService: (id: string, patch: any) => {
		const it = data.services.find((s) => s.entryId === id);
		if (it) Object.assign(it, patch);
	},
	setPeriods: (id: string, periods: any[]) => {
		const it = data.services.find((s) => s.entryId === id);
		if (it) it.periods = periods;
	},
	pauseService: (id: string, date?: string) => {
		const it = data.services.find((s) => s.entryId === id);
		if (!it) return;
		if (!it.periods.length) {
			const e = data.entries.find((x) => x.id === id);
			it.periods = [{ from: e ? e.date : "2026-01-01" }];
		}
		const last = it.periods[it.periods.length - 1];
		if (last && !last.to) last.to = date || "2026-11-10";
	},
	resumeService: (id: string, date?: string) => {
		const it = data.services.find((s) => s.entryId === id);
		if (!it) return;
		const last = it.periods[it.periods.length - 1];
		if (last && !last.to) return;
		it.periods.push({ from: date || "2026-11-10" });
	},
	isAttributable: (id: string) => data.attributableEntryIds.includes(id),
	attributableEntries: () =>
		data.attributableEntryIds
			.map((id) => data.entries.find((e) => e.id === id))
			.filter(Boolean)
			.sort((a: any, b: any) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
	setAttributable: (ids: string[]) => {
		data.attributableEntryIds = ids;
		return { added: [], madeService: [], switched: [] };
	},
	dailyOf: (d: string) => data.daily.find((x) => x.date === d),
	habitLog: (d: string) => data.habitLogs.find((x) => x.date === d),
	toggleHabit: () => true,
	setFocus: () => {},
	setLine: () => {},
	activity: (id: string) => data.activities.find((a) => a.id === id),
	activitiesOf: () => data.activities.filter((a) => !a.archived),
	workoutsOf: (d: string) => data.workouts.filter((w) => w.date === d),
	countWorkoutsOfActivity: (id: string) => data.workouts.filter((w) => w.activityId === id).length,
	getEntry: (id: string) => data.entries.find((e) => e.id === id),
	card: (id: string) => data.cards.find((c: any) => c.id === id),
	upsertCard: (input: any) => {
		if (input.id) {
			const c = data.cards.find((x: any) => x.id === input.id);
			if (c) Object.assign(c, input);
			store.notify();
			return c;
		}
		const card = { ...input, id: `card-new-${data.cards.length}`, createdAt: Date.now(), updatedAt: Date.now() };
		data.cards.push(card);
		store.notify();
		return card;
	},
	deleteCard: (id: string) => {
		data.cards = data.cards.filter((c: any) => c.id !== id);
		for (const e of data.entries) if ((e as any).cardId === id) (e as any).cardId = undefined;
		store.notify();
	},
	/* 储蓄：账户 + 快照 */
	addAccount: (input: any) => {
		const acc = {
			id: `acc-new-${data.accounts.length}`,
			name: (input.name || "").trim() || "新账户",
			icon: input.icon || undefined,
			invest: input.invest ? true : undefined,
			createdAt: Date.now()
		};
		data.accounts.push(acc as any);
		store.notify();
		return acc;
	},
	updateAccount: (id: string, patch: any) => {
		const a: any = data.accounts.find((x: any) => x.id === id);
		if (!a) return;
		if (patch.name !== undefined) a.name = String(patch.name).trim() || a.name;
		if (patch.icon !== undefined) a.icon = String(patch.icon).trim() || undefined;
		if (patch.invest !== undefined) a.invest = patch.invest ? true : undefined;
		if (patch.archived !== undefined) a.archived = patch.archived ? true : undefined;
		store.notify();
	},
	deleteAccount: (id: string) => {
		data.accounts = data.accounts.filter((a: any) => a.id !== id);
		for (const s of data.savings) s.lines = s.lines.filter((l: any) => l.accountId !== id);
		store.notify();
	},
	snapshot: (id: string) => data.savings.find((s: any) => s.id === id),
	lastSnapshot: (before?: string) => {
		const list = data.savings.slice().sort((a: any, b: any) => (a.date < b.date ? -1 : 1));
		const pool = before ? list.filter((s: any) => s.date < before) : list;
		return pool[pool.length - 1];
	},
	upsertSnapshot: (input: any) => {
		(window as any).lastSnapshotInput = JSON.parse(JSON.stringify(input));
		const patch = {
			date: input.date,
			month: input.date.slice(0, 7),
			lines: input.lines,
			investIn: input.investIn,
			note: input.note || undefined,
			updatedAt: Date.now()
		};
		if (input.id) {
			const s: any = data.savings.find((x: any) => x.id === input.id);
			if (s) Object.assign(s, patch);
			store.notify();
			return s;
		}
		const snap = { id: `sv-new-${data.savings.length}`, ...patch, createdAt: Date.now() };
		data.savings.push(snap as any);
		store.notify();
		return snap;
	},
	deleteSnapshot: (id: string) => {
		data.savings = data.savings.filter((s: any) => s.id !== id);
		store.notify();
	},
	goodsById: (id: string) => data.goods.find((g: any) => g.id === id),
	goodsOfEntry: (entryId: string) => data.goods.find((g: any) => g.entryId === entryId && g.itemIndex === undefined),
	goodsOfEntryItem: (entryId: string, itemIndex: number) =>
		data.goods.find((g: any) => g.entryId === entryId && g.itemIndex === itemIndex),
	goodsOfEntryItems: (entryId: string) => {
		const map = new Map<number, any>();
		for (const g of data.goods as any[]) {
			if (g.entryId === entryId && g.itemIndex !== undefined) map.set(g.itemIndex, g);
		}
		return map;
	},
	lastGoods: (name: string, unit: string, before?: string, excludeId?: string) => {
		const pool = data.goods
			.filter((g: any) => g.name === name.trim() && g.unit === unit.trim() && g.id !== excludeId)
			.filter((g: any) => !before || g.date < before)
			.sort((a: any, b: any) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
		return pool[pool.length - 1];
	},
	lastGoodsOfCategory: (categoryId: string, unit: string, before?: string, excludeId?: string) => {
		const pool = (data.goods as any[])
			.filter((g) => g.categoryId === categoryId && g.unit === unit.trim() && g.id !== excludeId)
			.filter((g) => !before || g.date < before)
			.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
		return pool[pool.length - 1];
	},
	goodsNames: () => {
		const map = new Map<string, any>();
		for (const g of data.goods as any[]) {
			const one = map.get(g.name);
			if (!one) map.set(g.name, { name: g.name, unit: g.unit, count: 1, last: g.date });
			else {
				one.count++;
				if (g.date >= one.last) {
					one.unit = g.unit;
					one.last = g.date;
				}
			}
		}
		return [...map.values()].sort((a: any, b: any) => (a.last < b.last ? 1 : -1));
	},
	upsertGoods: (input: any) => {
		(window as any).lastGoodsInput = JSON.parse(JSON.stringify(input));
		// 批量保存要核对「一次存了几条」，所以每次落库都留一份
		(window as any).goodsCalls = ((window as any).goodsCalls || []).concat([JSON.parse(JSON.stringify(input))]);
		const existing = input.id ? (data.goods as any[]).find((x) => x.id === input.id) : undefined;
		const categoryId = input.categoryId === null ? undefined : input.categoryId !== undefined ? input.categoryId : existing?.categoryId;
		const category = categoryId ? data.goodsCategories.find((c: any) => c.id === categoryId) : undefined;
		let unit = String(input.unit || "").trim() || "份";
		if (category) {
			if (!category.unit) category.unit = unit;
			else if (!existing || existing.unit === category.unit || existing.categoryId !== category.id) unit = category.unit;
		}
		const entryId = input.entryId === null ? undefined : input.entryId !== undefined ? input.entryId : existing?.entryId;
		const linkedEntry = entryId ? data.entries.find((e: any) => e.id === entryId) : undefined;
		const rawItem = input.itemIndex === null ? undefined : input.itemIndex !== undefined ? input.itemIndex : existing?.itemIndex;
		const itemIndex =
			rawItem !== undefined && linkedEntry?.items && rawItem >= 0 && rawItem < linkedEntry.items.length ? rawItem : undefined;
		const patch = {
			name: String(input.name || "").trim(),
			amount: Math.round(Number(input.amount) * 1000) / 1000,
			unit,
			price: Math.round(Number(input.price) * 100) / 100,
			date: input.date,
			entryId: linkedEntry ? linkedEntry.id : undefined,
			itemIndex,
			categoryId: category?.id,
			note: input.note || undefined,
			updatedAt: Date.now()
		};
		// 同一笔支出的同一项只认一条
		if (patch.entryId) {
			for (const g of data.goods as any[]) {
				if (g.id !== existing?.id && g.entryId === patch.entryId && g.itemIndex === patch.itemIndex) {
					g.entryId = undefined;
					g.itemIndex = undefined;
				}
			}
		}
		if (input.id) {
			const g: any = (data.goods as any[]).find((x) => x.id === input.id);
			if (g) Object.assign(g, patch);
			store.notify();
			return g;
		}
		const one = { id: `g-new-${data.goods.length}`, ...patch, createdAt: Date.now() };
		(data.goods as any[]).push(one);
		store.notify();
		return one;
	},
	deleteGoods: (id: string) => {
		data.goods = (data.goods as any[]).filter((g: any) => g.id !== id);
		store.notify();
	},
	goodsCategory: (id: string) => data.goodsCategories.find((c) => c.id === id),
	goodsCategoriesOf: (includeArchived = false) => data.goodsCategories.filter((c) => includeArchived || !c.archived),
	addGoodsCategory: (name: string, color = "#8FA6C0", icon = "✨", unit = "") => {
		const cat: any = { id: `gc-new-${data.goodsCategories.length}`, name: name.trim() || "新分类", color, icon };
		if (unit.trim()) cat.unit = unit.trim();
		data.goodsCategories.push(cat);
		store.notify();
		return cat;
	},
	updateGoodsCategory: (id: string, patch: any) => {
		const cat = data.goodsCategories.find((c) => c.id === id);
		if (cat) Object.assign(cat, patch);
		store.notify();
	},
	countGoodsOfCategory: (id: string) => data.goods.filter((g: any) => g.categoryId === id).length,
	deleteGoodsCategory: (id: string) => {
		let n = 0;
		for (const g of data.goods as any[]) {
			if (g.categoryId === id) {
				g.categoryId = undefined;
				n++;
			}
		}
		data.goodsCategories = data.goodsCategories.filter((c) => c.id !== id);
		store.notify();
		return n;
	},
	updateActivity: () => {},
	removeActivity: () => true,
	addActivity: (n: string) => ({ id: "w-new", name: n, kind: "other" }),
	updateHabit: () => {},
	addHabit: () => ({}),
	addServices: () => 0,
	removeService: () => {},
	retireService: () => {},
	restoreService: () => {},
	setMonthMany: (ids: string[], month: string) => {		let n = 0;
		for (const e of data.entries) if (ids.includes(e.id)) { e.month = month; if (e.kind === "income") e.date = month; else e.date = month + "-" + e.date.slice(8, 10); n++; }
		return n;
	},
	updateMany: (ids: string[], patch: any) => {
		let n = 0;
		for (const e of data.entries) if (ids.includes(e.id)) { Object.assign(e, patch); n++; }
		return n;
	},
	shiftMany: (ids: string[], days: number) => {
		let n = 0;
		for (const e of data.entries) {
			if (!ids.includes(e.id)) continue;
			const d = new Date(e.date.length === 7 ? e.date + "-01" : e.date);
			d.setDate(d.getDate() + days);
			const next = d.toISOString().slice(0, 10);
			e.date = e.kind === "income" ? next.slice(0, 7) : next;
			e.month = e.date.slice(0, 7);
			n++;
		}
		return n;
	},
	deleteMany: (ids: string[]) => {
		const before = data.entries.length;
		data.entries = data.entries.filter((e) => !ids.includes(e.id));
		return before - data.entries.length;
	},
	projectOfEntry: (entryId: string) => (data.projects || []).find((p: any) => p.entryIds.includes(entryId)),
	setProjectEntries: (projectId: string, ids: string[]) => {
		const p = (data.projects || []).find((x: any) => x.id === projectId);
		if (!p) return 0;
		const alive = new Set(data.entries.map((e) => e.id));
		p.entryIds = [...new Set(ids)].filter((id) => alive.has(id));
		for (const other of data.projects || []) {
			if (other.id !== projectId) other.entryIds = other.entryIds.filter((id: string) => !p.entryIds.includes(id));
		}
		store.notify();
		return p.entryIds.length;
	},
	addProject: (o: any) => {
		const p: any = {
			id: `pj-${(data.projects || []).length + 1}`,
			name: o.name || "未命名事项",
			entryIds: [],
			refund: o.refund,
			refundDate: o.refundDate,
			note: o.note,
			createdAt: Date.now()
		};
		data.projects = data.projects || [];
		data.projects.push(p);
		store.setProjectEntries(p.id, o.entryIds || []);
		return p;
	},
	updateProject: (id: string, patch: any) => {
		const p = (data.projects || []).find((x: any) => x.id === id);
		if (!p) return undefined;
		p.name = patch.name || p.name;
		p.refund = patch.refund;
		p.refundDate = patch.refundDate;
		p.note = patch.note;
		store.notify();
		return p;
	},
	deleteProject: (id: string) => {
		data.projects = (data.projects || []).filter((p: any) => p.id !== id);
		store.notify();
	},
	removeFromProject: (entryId: string) => {
		for (const p of data.projects || []) p.entryIds = p.entryIds.filter((id: string) => id !== entryId);
		store.notify();
	},
	// 自定义属性的四个方法：定义和值分开存，预览里只做最小的读写
	customFieldsOf: (kind: string) => (data.customFields || []).filter((f: any) => !f.scope || f.scope === kind),
	addCustomField: (name: string, type: string, opts: any = {}) => {
		data.customFields = data.customFields || [];
		const f: any = {
			id: `cf-${data.customFields.length + 1}`,
			name,
			type,
			options: opts.options,
			scope: opts.scope,
			createdAt: Date.now()
		};
		data.customFields.push(f);
		store.notify();
		return f;
	},
	updateCustomField: (id: string, patch: any) => {
		const f = (data.customFields || []).find((x: any) => x.id === id);
		if (!f) return;
		Object.assign(f, patch);
		store.notify();
	},
	deleteCustomField: (id: string) => {
		data.customFields = (data.customFields || []).filter((f: any) => f.id !== id);
		store.notify();
	}
};

let currentView: any = null;

const plugin: any = {
	store,
	// 设置页要用：数据文件路径
	settings: { dataPath: "Life/记账/账本.md" } as any,
	ui: { month: "2026-08", year: 2026, list: undefined as any },
	switchView: async (_leaf: any, type: string) => { await (window as any).__lgOpenView?.(type); },
	// 模块开关：预览里默认全开；?off=goods,service 可以看关掉之后的样子
	// 授权判定照抄 main.ts 的 moduleOn —— 不然 ?trial=/?lic= 只是摆设，
	// 预览里永远全解锁，跟真机对不上（写测试的时候踩过这个坑）
	access: () => accessState((plugin.settings as any).licenseKey, (plugin.settings as any).trialStart),
	moduleOn: (id: string) => {
		if (isPaidModule(id) && !moduleUnlocked(plugin.access(), id)) return false;
		return moduleOn((plugin.settings.modules || {}) as Record<string, boolean>, id);
	},
	activateView: async (type: string) => { await (window as any).__lgOpenView?.(type); },
	// 预览只有一个视图，重画就是重跑一遍 render —— 设置页里点「激活」后能当场看到解锁
	refreshAllViews: () => {
		// 预览壳只挂一个视图，重画交给调用方；缺了这句，记号置顶开关会抛错
		try {
			(window as any).__renderPreview?.();
		} catch {}
	},
	openEntry: (o: any) => {
		// 和 main.ts 一样：已挂单的出差收入点开就是那张报销单
		const entry = o?.entry;
		if (entry && entry.kind === "income" && !o.kind) {
			const trip = store.tripOfEntry(entry.id);
			if (trip) return openTrip(trip, entry);
		}
		if (o?.entry || o?.date) new EntryModal({} as any, plugin, o).open();
	},
	openSearch: () => {},
	openProject: (p?: any) => new ProjectModal({} as any, plugin, p).open(),
	openProjectPicker: (e: any) => {
		if (!store.projectOfEntry(e.id) && !(data.projects || []).length) {
			new ProjectModal({} as any, plugin, undefined, e).open();
			return;
		}
		new ProjectPickerModal({} as any, plugin, e).open();
	},
	openGoods: (o: any = {}) => {
		if (o.entry && !o.goods && !o.entry.items?.length) {
			const existing = (data.goods as any[]).find((g) => g.entryId === o.entry.id && g.itemIndex === undefined);
			if (existing) {
				new GoodsModal({} as any, plugin, { goods: existing }).open();
				return;
			}
		}
		new GoodsModal({} as any, plugin, o).open();
	},
	revealEntry: async (e: any) => {
		plugin.ui.month = e.month;
		currentView?.render?.();
		currentView?.focusEntry?.(e.id);
	},
	openSettings: () => {}
};

/** 出差弹窗：预览入口用 */
const openTrip = (trip?: any, seed?: any) => new TripModal({} as any, plugin, trip, seed).open();
const openTripDraft = (draft: any) => new TripModal({} as any, plugin, undefined, undefined, undefined, draft).open();
plugin.openTrip = openTrip;
plugin.openTripDraft = openTripDraft;
plugin.openTripForEntry = (entry: any) => {
	const trip = store.tripOfEntry(entry.id);
	if (trip) return openTrip(trip);
	openTrip(undefined, entry);
};

const params = new URLSearchParams(location.search);

/** 点分类芯片：按名字找，省得记它排第几 */
function clickCatChip(name: string): void {
	const chips = [...document.querySelectorAll<HTMLElement>(".lg-cat-chip")];
	const hit = chips.find((c) => (c.querySelector(".lg-cat-name")?.textContent || "").trim() === name);
	hit?.click();
}

/** 多项录入：不够就先点「加一行」，再一行一行填 */
function fillMultiRows(rows: [string, string, string?][]): void {
	const addBtn = () => document.querySelector<HTMLElement>(".lg-multi-foot .lg-link-btn");
	while (document.querySelectorAll(".lg-multi-row").length < rows.length && addBtn()) addBtn()!.click();
	rows.forEach(([name, amount, date], i) => {
		const n = document.querySelectorAll<HTMLInputElement>(".lg-multi-name")[i];
		const a = document.querySelectorAll<HTMLInputElement>(".lg-multi-amt")[i];
		const d = document.querySelectorAll<HTMLInputElement>(".lg-multi-date")[i];
		if (n) {
			n.value = name;
			n.dispatchEvent(new Event("input"));
		}
		if (a) {
			a.value = amount;
			a.dispatchEvent(new Event("input"));
		}
		if (d && date !== undefined) {
			d.value = date;
			d.dispatchEvent(new Event("input"));
		}
	});
}

if (params.get("empty") === "1") data.services = [];
// 一条订阅都没有、只剩「会出掉」的时候，订阅页签不能把人劝走
if (params.get("nosub") === "1") data.entries = data.entries.filter((e: any) => !e.sub);
if (params.get("nomark") === "1") data.entries.forEach((e) => delete (e as any).mark);
// 一次都没记过的储蓄页 / 只剩两个账户的情况
if (params.get("nosnap") === "1") data.savings = [];
if (params.get("nogoods") === "1") data.goods = [];
// 事项：拍片 → 拔左牙 → 拔右牙 → 报销。三笔支出归成一件，报销 400 抵在净支出里
if (params.get("projectdata") === "1") {
	data.entries.push(
		{ id: "e-tooth-1", kind: "expense", amount: 280, date: "2026-09-08", month: "2026-09", precision: "day", categoryId: "c-health", note: "牙科拍片", createdAt: Date.now(), updatedAt: Date.now() } as any,
		{ id: "e-tooth-2", kind: "expense", amount: 860, date: "2026-09-29", month: "2026-09", precision: "day", categoryId: "c-health", note: "拔左智齿", createdAt: Date.now(), updatedAt: Date.now() } as any,
		{ id: "e-tooth-3", kind: "expense", amount: 920, date: "2026-10-14", month: "2026-10", precision: "day", categoryId: "c-health", note: "拔右智齿", createdAt: Date.now(), updatedAt: Date.now() } as any
	);
	data.projects = [
		{
			id: "pj-tooth",
			name: "拔智齿",
			entryIds: ["e-tooth-1", "e-tooth-2", "e-tooth-3"],
			refund: 400,
			refundDate: "2026-11-08",
			note: "单位补充医疗报了一部分",
			createdAt: Date.now()
		}
	];
}
// 负余额的样子：把最近一次的投资行改成负的，看储蓄页的卡片和快照表能不能扛住
if (params.get("negdata") === "1") {
	const last = data.savings[data.savings.length - 1];
	if (last) {
		const inv = last.lines.find((l) => (data.accounts.find((a: any) => a.id === l.accountId) as any)?.invest);
		if (inv) inv.amount = -1200;
	}
}
// 净额账的样子：一条净输（支出）、一条净赢（收入），明细里都有正有负
if (params.get("netdata") === "1") {
	data.entries.push(
		{
			id: "e-net-loss",
			kind: "expense",
			amount: 44,
			date: "2026-09-29",
			month: "2026-09",
			precision: "day",
			categoryId: "c-fun",
			note: "麻将",
			items: [
				{ note: "9.29", amount: 58, date: "2026-09-29" },
				{ note: "9.26", amount: -86, date: "2026-09-26" },
				{ note: "9.25", amount: 32, date: "2026-09-25" },
				{ note: "9.18", amount: 40, date: "2026-09-18" }
			],
			createdAt: Date.now(),
			updatedAt: Date.now()
		} as any,
		{
			id: "e-net-win",
			kind: "income",
			amount: 128,
			date: "2026-09-28",
			month: "2026-09",
			precision: "day",
			categoryId: "i-gift",
			note: "麻将（赢了）",
			items: [
				{ note: "9.28", amount: 58, date: "2026-09-28" },
				{ note: "9.27", amount: -186, date: "2026-09-27" }
			],
			createdAt: Date.now() - 1000,
			updatedAt: Date.now() - 1000
		} as any
	);
}
// 让网球班「已经上完」，看自动到期的卡片长什么样
if (params.get("ended") === "1") {
	const tennis = data.entries.find((e) => e.id === "e-tennis");
	if (tennis?.spread) tennis.spread.until = "2026-11-04";
}
const viewName = params.get("view") || "month";
plugin.ui.month = params.get("month") || "2026-08";
// 池子为负的样子：预算砍到三成，看「要抠搜一点」那条
if (params.get("pool") === "over") {
	data.settings.defaultBudget = 800;
	Object.keys(data.budgets).forEach((k) => (data.budgets[k] = Math.round(data.budgets[k] * 0.2)));
	data.budgetNotes = { "2026-02": "过年涨了一截", "2026-08": "网球班加课 + 换了球拍" };
}
// 一个预算都没设的时候，年视图该老实写「未设预算」，而不是留白
if (params.get("nobudget") === "1") {
	data.settings.defaultBudget = 0;
	data.budgets = {};
}
// 出差演示：8 月北京那趟（已到账、已核销）+ 11 月上海那趟（还没报）
if (params.get("tripdata") === "1") {
	if (!data.categories.some((c) => c.id === "i-trip")) {
		data.categories.push({ id: "i-trip", name: "出差", kind: "income", color: "#4E9A9A", icon: "✈️" });
	}
	data.entries.push(
		{ id: "e-trip-hotel", kind: "expense", amount: 174.52, date: "2026-08-29", month: "2026-08", precision: "day", categoryId: "c-transport", note: "北京酒店", createdAt: 3001, updatedAt: 3001 },
		{ id: "e-trip-train", kind: "expense", amount: 497.74, date: "2026-08-29", month: "2026-08", precision: "day", categoryId: "c-transport", note: "马鞍山-北京", createdAt: 3002, updatedAt: 3002 },
		{ id: "e-trip-taxi", kind: "expense", amount: 33.2, date: "2026-08-30", month: "2026-08", precision: "day", categoryId: "c-transport", note: "打车", createdAt: 3003, updatedAt: 3003 },
		{ id: "e-trip-income", kind: "income", amount: 5874, date: "2026-11", month: "2026-11", precision: "month", categoryId: "i-trip", note: "出差报销", createdAt: 3004, updatedAt: 3004 },
		// 11 月这趟还没报回来（要等下个月月底），先标「出差待报销」—— 支出里不先算
		{ id: "e-trip2-hotel", kind: "expense", amount: 268, date: "2026-11-12", month: "2026-11", precision: "day", categoryId: "c-transport", note: "上海酒店", pendingReimb: true, createdAt: 3005, updatedAt: 3005 },
		{ id: "e-trip2-train", kind: "expense", amount: 420, date: "2026-11-12", month: "2026-11", precision: "day", categoryId: "c-transport", note: "上海-马鞍山", pendingReimb: true, createdAt: 3006, updatedAt: 3006 }
	);
	data.trips = [
		{
			id: "tp-beijing",
			name: "8 月北京出差",
			legs: [{ from: "2026-08-01", to: "2026-08-31", perDay: 180, place: "北京" }],
			entryIds: ["e-trip-hotel", "e-trip-train", "e-trip-taxi"],
			incomeEntryIds: ["e-trip-income"],
			note: "住了一个月，公司按月报",
			createdAt: 1
		},
		{
			id: "tp-shanghai",
			name: "11 月上海出差",
			legs: [
				{ from: "2026-11-10", to: "2026-11-13", perDay: 180, place: "上海" },
				{ from: "2026-11-18", to: "2026-11-19", perDay: 180, place: "杭州" }
			],
			entryIds: ["e-trip2-hotel", "e-trip2-train"],
			incomeEntryIds: [],
			createdAt: 2
		}
	];
}

// ?off=goods,service：把这几个模块关掉，看界面收起来之后的样子
if (params.get("off")) {
	plugin.settings.modules = {};
	for (const id of params.get("off")!.split(",")) plugin.settings.modules[id] = false;
}

// 授权/试用：?trial=8 假装八天前装的（看锁住的卡），?trial=2 看还剩五天，
// ?lic=<授权码> 塞一串码进去看「已激活」。配合把 license.ts 的 ENFORCE 临时打开用。
if (params.get("trial")) {
	const days = Number(params.get("trial"));
	plugin.settings.trialStart = new Date(Date.now() - days * 86_400_000).toISOString();
}
if (params.get("lic")) plugin.settings.licenseKey = params.get("lic")!;
// 主题试色：只给预览用，插件本体还没有主题开关（先看图再决定做不做）
const themeName = params.get("theme");
if (themeName) document.body.classList.add(`lg-theme-${themeName}`);
// 截图留白：?pad=1 给设置页补左右留白（Obsidian 里本来有，预览页没有）
if (params.get("pad")) document.getElementById("root")!.style.padding = "0 28px";

// 首装视角：?fresh=1 空账本 + 没看过引导（看浮层）；?demo=1 直接塞示例数据。
if (params.get("fresh") === "1") {
	data.entries = [];
	plugin.settings.onboarded = false;
	plugin.ui.month = new Date().toISOString().slice(0, 7);
}
if (params.get("demo") === "1") {
	plugin.settings.onboarded = true;
	plugin.ui.month = new Date().toISOString().slice(0, 7);
	// 预览里的 store 是手写假实现，不能真调 seedDemo —— 直接把整份示例摊进 data，
	// 卡 / 物品 / 大件 / 报销单 / 项目 / 快照都要有，不然只有月视图能看到示例
	const b = demoBundle();
	data.entries = b.entries as any;
	data.cards = b.cards as any;
	data.goods = b.goods as any;
	data.goodsCategories = b.goodsCategories as any;
	data.services = b.services as any;
	data.trips = b.trips as any;
	data.projects = b.projects as any;
	data.savings = b.savings as any;
	// 预算也照示例来：上面那段 2026 年的预算 fixture 会让「本月」落进「不算预算」，
	// 截图里看不到预算条，反而以为示例没演示这个功能
	data.budgets = { ...b.budgets };
	data.budgetNotes = { ...b.budgetNotes };
	// 示例里上个月勾了「不算」（出差月），照搬过来才能看到那一勾
	data.budgetSkip = { ...b.budgetSkip };
	data.settings.defaultBudget = 0;
	// 一笔还没打「出差待报销」的交通支出：演示「先在支出上标记，再回来开报销单」
	data.entries.push({
		id: "e-hz-train",
		kind: "expense",
		amount: 540,
		date: "2026-12-16",
		month: "2026-12",
		precision: "day",
		categoryId: "c-transport",
		accountId: "a-bank",
		note: "杭州出差：高铁",
		createdAt: 9100,
		updatedAt: 9100
	} as any);
	// 大件「额外支出」用：买年卡时顺手加的护腕和摇杯
	data.entries.push({
		id: "e-gym-kit",
		kind: "expense",
		amount: 149,
		date: "2026-09-05",
		month: "2026-09",
		precision: "day",
		categoryId: "c-sport",
		accountId: "a-bank",
		note: "健身：护腕 + 摇杯",
		createdAt: 9101,
		updatedAt: 9101
	} as any);
	// 兼职收入：年页「总额抵超支」那条要它才看得见
	data.entries.push({
		id: "e-parttime-dec",
		kind: "income",
		amount: 1200,
		date: "2026-12-08",
		month: "2026-12",
		precision: "day",
		categoryId: "i-parttime",
		accountId: "a-bank",
		note: "兼职：公众号稿费",
		createdAt: 9102,
		updatedAt: 9102
	} as any);
}

// ?demo=1&firstrun=1 = 首装自动塞示例之后的样子：账本里全是示例，引导照样该浮出来
if (params.get("firstrun") === "1") {
	plugin.settings.onboarded = false;
	plugin.ui.month = new Date().toISOString().slice(0, 7);
}

if (params.get("preset") || params.get("kind")) {
	plugin.ui.list = {
		kind: (params.get("kind") as any) || "all",
		cats: [],
		preset: (params.get("preset") as any) || "all",
		from: params.get("from") || "",
		to: params.get("to") || "",
		q: params.get("q") || ""
	};
}

async function main() {
	const root = document.getElementById("root")!;
	// ?dbg=1：把授权判定的输入输出摊在页面顶上，排查「为什么还是解锁」用
	if (params.get("dbg") === "1") {
		const pre = document.createElement("pre");
		pre.id = "dbg";
		pre.style.cssText = "padding:6px 12px;font-size:12px;background:#fffbe6;border-bottom:1px solid #e8d8a0;white-space:pre-wrap";
		pre.textContent = JSON.stringify(
			{
				trialStart: (plugin.settings as any).trialStart ?? null,
				licHead: ((plugin.settings as any).licenseKey || "").slice(0, 24),
				access: plugin.access(),
				budget: plugin.moduleOn("budget"),
				goods: plugin.moduleOn("goods")
			},
			null,
			0
		);
		document.body.insertBefore(pre, document.body.firstChild);
	}
	if (params.get("page") === "settings") {
		const tab: any = new LedgerSettingTab({} as any, plugin);
		tab.plugin = plugin;
		// ?defs=1：走 1.13 的声明式那一路，把定义树和每个子页都真渲染一遍
		if (params.get("defs") === "1") {
			try {
				const defs = tab.getSettingDefinitions();
				const box = document.createElement("div");
				box.className = "lg-settings";
				const pre = document.createElement("pre");
				pre.className = "lg-defs-json";
				pre.textContent = JSON.stringify(
					defs.map((d: any) => ({
						type: d.type,
						name: d.name,
						hasPage: typeof d.page === "function",
						items: (d.items || []).map((g: any) => ({
							type: g.type,
							heading: g.heading,
							items: (g.items || []).map((i: any) => ({
								name: i.name,
								control: i.control ? { type: i.control.type, key: i.control.key, options: i.control.options } : undefined,
								kind: i.control ? "control" : i.render ? "render" : i.action ? "action" : "plain"
							}))
						}))
					})),
					null,
					1
				);
				box.appendChild(pre);
				for (const d of defs as any[]) {
					if (typeof d.page !== "function") continue;
					const page = d.page();
					page.display();
					const sec = document.createElement("section");
					sec.className = "lg-defs-page";
					const h = document.createElement("h3");
					h.textContent = "子页：" + page.title;
					sec.appendChild(h);
					sec.appendChild(page.containerEl);
					box.appendChild(sec);
				}
				root.appendChild(box);
				root.style.height = "auto";
				document.body.style.height = "auto";
			} catch (err) {
				const pre = document.createElement("pre");
				pre.style.cssText = "color:#c00;white-space:pre-wrap";
				pre.textContent = "DEFS THREW: " + (err as Error).message + "\n" + (err as Error).stack;
				document.body.appendChild(pre);
			}
			return;
		}
		// ?settings=modules / about：截图时直接落到对应 tab 上
		if (params.get("settings")) tab.activeTab = params.get("settings");
		try {
			tab.display();
		} catch (err) {
			const pre = document.createElement("pre");
			pre.style.cssText = "color:#c00;white-space:pre-wrap";
			pre.textContent = "SETTINGS THREW: " + (err as Error).message + "\n" + (err as Error).stack;
			document.body.appendChild(pre);
			throw err;
		}
		root.appendChild(tab.containerEl);
		// 设置页比一屏长，让整页自然滚动，scrollIntoView 才有意义
		root.style.height = "auto";
		document.body.style.height = "auto";
		if (params.get("iconset") === "1") {
			window.setTimeout(() => {
				(tab.containerEl.querySelector(".lg-set-ico") as HTMLElement | null)?.click();
			}, 120);
		}
		return;
	}
	let view: any;
	if (viewName === "year") view = new YearView({} as any, plugin);
	else if (viewName === "stats") view = new StatsView({} as any, plugin);
	else if (viewName === "service") view = new ServiceView({} as any, plugin);
	else if (viewName === "list") view = new ListView({} as any, plugin);
	else if (viewName === "saving") view = new SavingView({} as any, plugin);
	else if (viewName === "goods") view = new GoodsView({} as any, plugin);
	else if (viewName === "trip") view = new TripView({} as any, plugin);
	else view = new MonthView({} as any, plugin);

	// 截图里没有鼠标，hover 才出现的按钮行手动点亮
	if (params.get("hover") === "1") {
		const st = document.createElement("style");
		st.textContent = ".lg-svc-actions{opacity:1 !important}";
		document.head.appendChild(st);
	}
	// 大物页的筛选和排序是私有字段，预览时直接从外面设
	// 右侧「订阅 / 充值」默认看哪一栏
	if (params.get("recur") === "card" || params.get("recur") === "sub") view.recurTab = params.get("recur");
	if (viewName === "service" && params.get("filter")) view.filter = params.get("filter");
	if (viewName === "service" && params.get("sort")) view.sort = params.get("sort");
	if (viewName === "trip" && params.get("tripopen") === "1") {
		for (const t of data.trips || []) view.expanded?.add(t.id);
	}
	if (viewName === "trip" && params.get("tripfilter")) view.filter = params.get("tripfilter");

	try {
		await view.onOpen();
	} catch (err) {
		const pre = document.createElement("pre");
		pre.style.cssText = "color:#c00;white-space:pre-wrap;padding:16px;font-size:12px";
		pre.textContent = "VIEW THREW: " + (err as Error).message + "\n" + (err as Error).stack;
		document.body.appendChild(pre);
		throw err;
	}
	root.appendChild(view.containerEl);
	currentView = view;
	// 截图用：直接开一个空白的记账弹窗 / 一条带自定义属性的示例记录
	if (params.get("modal") === "new") {
		new EntryModal({} as any, plugin, {}).open();
		if (params.get("scroll") === "1") {
			window.setTimeout(() => {
				const box = document.querySelector(".modal-content") as HTMLElement | null;
				if (box) box.scrollTop = box.scrollHeight;
			}, 200);
		}
	} else if (params.get("modal") === "demo") {
		const demo = (data.entries || []).find((e) => e.kind === "expense");
		if (demo) new EntryModal({} as any, plugin, { entry: demo }).open();
	} else if (params.get("modal") === "income") {
		// 收入弹窗：看「出差」这一枚分类在不在（?modal=income&kind=income）
		new EntryModal({} as any, plugin, { kind: "income" }).open();
	} else if (params.get("modal") === "trip") {
		// 报销单：看「按自然日 / 按工作日」两枚小开关
		openTrip();
	}
	// 探针用：能在 CDP 里直接摸到插件和当前视图
	(window as any).lgPlugin = plugin;
	(window as any).lgView = view;

	// 录屏 / 探针用：在同一个页面里换视图，内存里的数据不丢。
	// 预览壳原来的 switchView / activateView 是空实现，点导航条没反应。
	(window as any).__lgOpenView = async (raw: string) => {
		const name = String(raw || "").replace(/^ledgerbook-/, "");
		document.querySelectorAll(".modal-container").forEach((n) => n.remove());
		const host = document.getElementById("root")!;
		host.innerHTML = "";
		let nv: any;
		if (name === "year") nv = new YearView({} as any, plugin);
		else if (name === "stats") nv = new StatsView({} as any, plugin);
		else if (name === "service") nv = new ServiceView({} as any, plugin);
		else if (name === "list") nv = new ListView({} as any, plugin);
		else if (name === "saving") nv = new SavingView({} as any, plugin);
		else if (name === "goods") nv = new GoodsView({} as any, plugin);
		else if (name === "trip") nv = new TripView({} as any, plugin);
		else nv = new MonthView({} as any, plugin);
		await nv.onOpen();
		host.appendChild(nv.containerEl);
		currentView = nv;
		(window as any).lgView = nv;
		return nv;
	};

	if (viewName === "list" && params.get("selmerge") === "1") {
		// 选中三条，看选中栏那一排按钮（六颗 + 计数）在宽窄屏下怎么排
		setTimeout(() => {
			const v: any = currentView;
			["e-20", "e-21", "e-22"].forEach((id) => v.selected.add(id));
			v.paint();
		}, 150);
	}
	if (viewName === "list" && params.get("itemopen") === "1") {
		// 点一下那条「🧾 N 项」的小字，应该摊开成多行
		setTimeout(() => {
			(document.querySelector(".lg-lnote-spread.is-items") as HTMLElement | null)?.click();
		}, 150);
	}
	if (viewName === "list" && params.get("listprobe") === "1") {
		// 「自定义」的日期范围：改日期只能换表格，不能把正在敲的那个框换掉
		setTimeout(() => {
			const boxes = () => Array.from(document.querySelectorAll<HTMLInputElement>(".lg-filter-range input"));
			const from = boxes()[0];
			const out: any = { found: !!from };
			if (from) {
				from.focus();
				out.focused0 = document.activeElement === from;
				// ① 敲到一半的年份（浏览器会给出 0022-01-01）：不认、不筛、框还得是同一个
				from.value = "0022-01-01";
				from.dispatchEvent(new Event("change"));
				out.half = {
					sameNode: boxes()[0] === from,
					focused: document.activeElement === from,
					err: from.classList.contains("is-error"),
					rows: document.querySelectorAll(".lg-lrow").length,
					count: document.querySelector(".lg-filter-count")?.textContent
				};
				// ② 敲完整的一年：表格跟着变，框不换、焦点不跑
				from.value = "2026-11-01";
				from.dispatchEvent(new Event("change"));
				out.full = {
					sameNode: boxes()[0] === from,
					focused: document.activeElement === from,
					err: from.classList.contains("is-error"),
					rows: document.querySelectorAll(".lg-lrow").length,
					count: document.querySelector(".lg-filter-count")?.textContent,
					dates: [...document.querySelectorAll(".lg-lrow .lg-ldate")].map((n) => n.textContent).slice(0, 3)
				};
				// ③ 带着半截日期离开：框里的值要回到真在用的那个
				from.value = "0002-11-01";
				from.dispatchEvent(new Event("change"));
				from.blur();
				out.blurred = { value: from.value, err: from.classList.contains("is-error") };
			}
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify(out);
			document.body.appendChild(pre);
		}, 350);
	}
	if (viewName === "month" && params.get("chipclick") === "1") {
		// 只是点一下（没有移动）应该照常打开编辑框，不能因为加了拖拽就失灵
		setTimeout(() => {
			const chip = document.querySelector(".lg-chip") as HTMLElement | null;
			if (!chip) return;
			const r = chip.getBoundingClientRect();
			const ev = (type: string) =>
				new PointerEvent(type, { bubbles: true, clientX: r.left + 20, clientY: r.top + 8, button: 0, pointerId: 1, isPrimary: true });
			chip.dispatchEvent(ev("pointerdown"));
			chip.dispatchEvent(ev("pointerup"));
			chip.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: r.left + 20, clientY: r.top + 8 }));
			const pre = document.createElement("pre");
			pre.id = "chipclick";
			pre.textContent = "modal=" + !!document.querySelector(".lg-modal-entry");
			document.body.appendChild(pre);
		}, 200);
	}
	if (viewName === "month" && params.get("ctxmenu")) {
		// 右键点开一条记录的菜单（优先点分次的那条）
		setTimeout(() => {
			const chips = [...document.querySelectorAll<HTMLElement>(".lg-chip")];
			const chip = chips.find((c) => c.querySelector(".lg-chip-loop")) || chips[0];
			if (!chip) return;
			const r = chip.getBoundingClientRect();
			chip.dispatchEvent(
				new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + 24, clientY: r.top + 10 })
			);
		}, 300);
	}
	if (viewName === "month" && params.get("dragchip")) {
		// 把日历上第一个胶囊拖到第 N 个格子；dragdrop=1 才松手
		setTimeout(() => {
			const chip = document.querySelector(".lg-chip") as HTMLElement | null;
			const cells = Array.from(document.querySelectorAll(".lg-cell")) as HTMLElement[];
			const target = cells[Number(params.get("dragchip"))];
			if (!chip || !target) return;
			const rc = chip.getBoundingClientRect();
			const rt = target.getBoundingClientRect();
			const ev = (type: string, x: number, y: number) =>
				new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0, pointerId: 1, isPrimary: true });
			const id = chip.getAttribute("data-entry-id")!;
			const before = data.entries.find((e) => e.id === id)?.date;
			chip.dispatchEvent(ev("pointerdown", rc.left + 20, rc.top + 8));
			document.dispatchEvent(ev("pointermove", rc.left + 26, rc.top + 14));
			document.dispatchEvent(ev("pointermove", rt.left + 40, rt.top + 40));
			if (params.get("dragdrop") === "1") {
				document.dispatchEvent(ev("pointerup", rt.left + 40, rt.top + 40));
				const after = data.entries.find((e) => e.id === id)?.date;
				const pre = document.createElement("pre");
				pre.id = "dragres";
				pre.textContent = `id=${id} ${before} -> ${after} target=${target.dataset.date} ghost=${!!document.querySelector(".lg-chip-ghost")}`;
				document.body.appendChild(pre);
			}
		}, 200);
	}
	if (params.get("modal") === "income-travelplain") {
		// 一条早就记好的「出差」收入（没挂单）：弹窗里该有一条「按报销单记」的路
		new EntryModal({} as any, plugin, {
			entry: { id: "e-plain-trip", kind: "income", amount: 500, date: "2026-11", month: "2026-11", precision: "month", categoryId: "i-trip", note: "出差补贴", createdAt: 1, updatedAt: 1 } as any
		}).open();
		window.setTimeout(() => {
			const link = document.querySelector<HTMLElement>(".lg-trip-jump");
			const out: any = { hasLink: !!link, text: link?.textContent || null };
			link?.click();
			window.setTimeout(() => {
				out.tripTitle = document.querySelector(".lg-modal-trip .modal-title")?.textContent || null;
				out.amount = document.querySelector<HTMLInputElement>(".lg-trip-income-add input[type=number]")?.value || null;
				if (params.get("save") === "1") {
					const ok = [...document.querySelectorAll<HTMLElement>(".lg-modal-trip .lg-btn")].find((b) => (b.textContent || "").trim() === "建好");
					ok?.click();
					out.input = (window as any).lastEntryInput;
				}
				const pre = document.createElement("pre");
				pre.id = "probe";
				pre.textContent = JSON.stringify(out);
				document.body.appendChild(pre);
			}, 250);
		}, 250);
	}
	if (params.get("modal") === "trip-edit" && params.get("probe") === "editincome") {
		// 到账行点「改」：在上面开那笔收入的编辑器，金额带出来
		window.setTimeout(() => {
			const row = document.querySelector<HTMLElement>(".lg-trip-entry-row.is-income");
			const btn = [...(row?.querySelectorAll<HTMLElement>(".lg-link-btn") || [])].find((b) => (b.textContent || "").trim() === "改");
			btn?.click();
			window.setTimeout(() => {
				const out = {
					entryModal: !!document.querySelector(".lg-modal-entry"),
					title: document.querySelector(".lg-modal-entry .modal-title")?.textContent || null,
					amount: document.querySelector<HTMLInputElement>(".lg-amount-input")?.value || null,
					tripStillOpen: !!document.querySelector(".lg-modal-trip")
				};
				const pre = document.createElement("pre");
				pre.id = "probe";
				pre.textContent = JSON.stringify(out);
				document.body.appendChild(pre);
			}, 250);
		}, 300);
	}
	if (params.get("modal") === "income-linked") {
		// 明细里点一笔「出差」收入（已挂单）：应该直接开那张报销单，不是普通收入弹窗
		const inc = data.entries.find((e) => e.id === "e-trip-income")!;
		plugin.openEntry({ entry: inc });
		window.setTimeout(() => {
			const out = {
				tripTitle: document.querySelector(".lg-modal-trip .modal-title")?.textContent || null,
				entryOpen: !!document.querySelector(".lg-modal-entry"),
				tabTrip: [...document.querySelectorAll(".lg-tab, .lg-seg-btn")].some((b) => (b.textContent || "").trim() === "出差")
			};
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify(out);
			document.body.appendChild(pre);
		}, 250);
	}
	if (params.get("modal") === "trip-cand") {
		// 行程那几天顺带买了日用，候选里应该只剩交通 / 住宿
		const oct: any[] = [
			["2026-10-01", 35.17, "c-daily", "电瓶车挡风+雨披"],
			["2026-10-01", 14.93, "c-digital", "耳机"],
			["2026-10-01", 320, "c-transport", "马鞍山-北京南"],
			["2026-10-02", 23, "c-sport", "瑜伽垫+泡沫轴"],
			["2026-10-02", 22.4, "c-daily", "猫砂+猫抓板"],
			["2026-10-02", 15.9, "c-shopping", "耳环"],
			["2026-10-02", 268, "c-house", "如家酒店"],
			["2026-10-03", 8.56, "c-daily", "拖鞋"],
			["2026-10-03", 29, "c-daily", "卫生巾"]
		];
		oct.forEach(([date, amount, categoryId, note], i) => {
			store.data.entries.push({
				id: `e-oct-${i}`,
				kind: "expense",
				amount: amount as number,
				date: date as string,
				month: (date as string).slice(0, 7),
				precision: "day",
				categoryId: categoryId as string,
				note: note as string,
				createdAt: 5000 + i,
				updatedAt: 5000 + i
			} as any);
		});
		openTrip({
			id: "tp-oct",
			name: "10 月北京出差",
			legs: [{ from: "2026-10-01", to: "2026-10-03", perDay: 180, place: "北京" }],
			entryIds: [],
			incomeEntryIds: [],
			createdAt: 9
		} as any);
		window.setTimeout(() => {
			const rows = [...document.querySelectorAll<HTMLElement>(".lg-trip-cand")];
			const out = {
				head: document.querySelector(".lg-trip-cand-head")?.textContent || null,
				count: rows.length,
				cands: rows.map((r) => (r.textContent || "").trim())
			};
			if (params.get("pick") === "1") {
				const btn = [...document.querySelectorAll<HTMLElement>(".lg-modal-trip .lg-btn")].find(
					(b) => (b.textContent || "").includes("从账本里挑")
				);
				btn?.click();
				window.setTimeout(() => {
					(out as any).groups = [...document.querySelectorAll(".lg-pick-group")].map((n) => (n.textContent || "").trim());
					(out as any).firstRows = [...document.querySelectorAll(".lg-pick-row")].slice(0, 3).map((n) => (n.textContent || "").trim());
					const pre = document.createElement("pre");
					pre.id = "probe";
					pre.textContent = JSON.stringify(out);
					document.body.appendChild(pre);
				}, 300);
				return;
			}
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify(out);
			document.body.appendChild(pre);
		}, 300);
	}
	if (params.get("modal") === "trip") {
		openTrip();
	}
	if (params.get("modal") === "trip-edit" || params.get("modal") === "trip-seed") {
		const t = (data.trips || [])[0];
		const seed = params.get("modal") === "trip-seed" ? data.entries.find((e) => e.id === params.get("seed")) : undefined;
		openTrip(params.get("modal") === "trip-edit" ? t : undefined, seed);
	}
	if (params.get("modal") === "trip-draft") {
		// 从「记一笔收入」切过来的样子：金额/日期已经带上了
		openTripDraft({
			amount: Number(params.get("amount") || 5874),
			date: params.get("date") || "2026-11-22",
			note: params.get("note") || "",
			categoryId: "i-trip"
		});
	}
	if (params.get("modal") === "income-travel") {
		// 记一笔收入 → 点「出差」分类：界面该直接换成报销单，金额跟着过去
		new EntryModal({} as any, plugin, { kind: "income", date: "2026-11-22" }).open();
		window.setTimeout(() => {
			const amt = document.querySelector<HTMLInputElement>(".lg-amount-input");
			if (amt) {
				amt.value = "5874";
				amt.dispatchEvent(new Event("input"));
			}
			clickCatChip("出差");
			window.setTimeout(() => {
				const out: any = {
					tripTitle: document.querySelector(".lg-modal-trip .modal-title")?.textContent || null,
					entryOpen: !!document.querySelector(".lg-modal-entry"),
					amount: document.querySelector<HTMLInputElement>(".lg-trip-income-add input[type=number]")?.value || null,
					legs: document.querySelectorAll(".lg-trip-leg").length
				};
				out.summary = document.querySelector(".lg-trip-summary")?.textContent || null;
				if (params.get("save") === "1") {
					const btns = [...document.querySelectorAll<HTMLElement>(".lg-modal-trip .lg-btn")];
					out.btns = btns.map((b) => (b.textContent || "").trim());
					const ok = btns.find((b) => (b.textContent || "").trim() === "建好");
					ok?.click();
					out.closed = !document.querySelector(".lg-modal-trip");
					// 预览里的 store.upsertEntry 只记参数，所以验「传了什么」+「单子挂没挂上」
					out.input = (window as any).lastEntryInput;
					const made = (store.data.trips as any[]).slice(-1)[0];
					out.trip = made ? { name: made.name, legs: made.legs.length, incomes: made.incomeEntryIds } : null;
				}
				const pre = document.createElement("pre");
				pre.id = "probe";
				pre.textContent = JSON.stringify(out);
				document.body.appendChild(pre);
			}, 250);
		}, 250);
	}
	if (params.get("modal") === "1") {
		new EntryModal({} as any, plugin, { date: "2026-08-26" }).open();
	}
	if (params.get("modal") === "entry-datebad") {
		// 日期框里留着敲了一半的年份就去点保存：该被拦下来（红框 + 提示），不能拿 0002 记账
		new EntryModal({} as any, plugin, { date: "2026-11-14" }).open();
		window.setTimeout(() => {
			const d = document.querySelector<HTMLInputElement>(".lg-modal-entry input[type=date]")!;
			d.value = "0002-12-01";
			d.dispatchEvent(new Event("change"));
			const amt = document.querySelector<HTMLInputElement>(".lg-amount-input")!;
			amt.value = "36";
			amt.dispatchEvent(new Event("input"));
			(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement).click();
		}, 280);
	}
	if (params.get("modal") === "entry-pending") {
		// 记一笔出差垫付、勾上「出差待报销」：提交时必须带上这个标记
		new EntryModal({} as any, plugin, { date: "2026-11-12" }).open();
		window.setTimeout(() => {
			const amt = document.querySelector<HTMLInputElement>(".lg-amount-input")!;
			amt.value = "688";
			amt.dispatchEvent(new Event("input"));
			const note = document.querySelector<HTMLInputElement>(".lg-modal-entry input[placeholder^='名称']");
			if (note) {
				note.value = "上海酒店";
				note.dispatchEvent(new Event("input"));
			}
			const chip = [...document.querySelectorAll<HTMLElement>(".lg-check-chip")].find((c) =>
				(c.textContent || "").includes("出差待报销")
			);
			chip?.querySelector<HTMLInputElement>("input[type=checkbox]")?.click();
			window.setTimeout(() => {
				(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement)?.click();
				window.setTimeout(() => {
					const out = {
						chipOn: !!chip?.classList.contains("is-on"),
						input: (window as any).lastEntryInput
					};
					const pre = document.createElement("pre");
					pre.id = "probe";
					pre.textContent = JSON.stringify(out);
					document.body.appendChild(pre);
				}, 200);
			}, 120);
		}, 260);
	}
	if (params.get("modal") === "entry-income") {
		new EntryModal({} as any, plugin, { kind: "income" }).open();
	}
	if (params.get("modal") === "entry-income-multi") {
		// 收入 + 多项录入：一屏十来项零碎（看广告、兼职），保存后必须还是收入
		new EntryModal({} as any, plugin, { kind: "income" }).open();
		window.setTimeout(() => {
			(document.querySelector(".lg-multi-toggle") as HTMLElement)?.click();
			window.setTimeout(() => {
				// 默认只有一行，先加一行出来
				(document.querySelector(".lg-multi-foot .lg-link-btn") as HTMLElement)?.click();
				const names = document.querySelectorAll<HTMLInputElement>(".lg-multi-name");
				const amts = document.querySelectorAll<HTMLInputElement>(".lg-multi-amt");
				const fill = (i: number, n: string, v: string) => {
					if (!names[i] || !amts[i]) return;
					names[i].value = n;
					names[i].dispatchEvent(new Event("input"));
					amts[i].value = v;
					amts[i].dispatchEvent(new Event("input"));
				};
				fill(0, "抖赚", "16.5");
				fill(1, "红果", "20");
				const totalText = (document.querySelector(".lg-multi-total") as HTMLElement)?.textContent || "";
				(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement)?.click();
				window.setTimeout(() => {
					const pre = document.createElement("pre");
					pre.id = "probe";
					pre.textContent = JSON.stringify({
						total: totalText,
						input: (window as any).lastEntryInput
					});
					document.body.appendChild(pre);
				}, 200);
			}, 250);
		}, 250);
	}
	if (params.get("modal") === "income-multi-fix") {
		// 用户那条「看广告」：本来是收入，12 项明细全是正数，保存时被按符号翻成了支出，
		// 还顺手在支出侧造了个同名「兼职」。这里复现那份数据，点「收入」再保存，看能不能改回来
		if (!data.categories.some((c) => c.id === "c-part")) {
			data.categories.push({ id: "c-part", name: "兼职", kind: "expense", color: "#B08968", icon: "💼" } as any);
			data.categories.push({ id: "i-part", name: "兼职", kind: "income", color: "#B08968", icon: "💼" } as any);
		}
		const adItems = [
			{ note: "抖赚", amount: 16.5 },
			{ note: "红果", amount: 20 },
			{ note: "快手", amount: 15 },
			{ note: "快极", amount: 15 },
			{ note: "快极", amount: 10.8 },
			{ note: "怀旧的小院", amount: 25.09 },
			{ note: "我的养老时光", amount: 10.9 }
		];
		data.entries.push({
			id: "e-ad",
			kind: "expense",
			amount: 185.65,
			date: "2026-11-01",
			month: "2026-11",
			precision: "day",
			categoryId: "c-part",
			note: "看广告",
			createdAt: 9001,
			updatedAt: 9001,
			items: adItems
		} as any);
		new EntryModal({} as any, plugin, { entry: data.entries.find((e) => e.id === "e-ad") }).open();
		window.setTimeout(() => {
			const income = [...document.querySelectorAll<HTMLElement>(".lg-seg-btn")].find((b) => (b.textContent || "").trim() === "收入");
			income?.click();
			// keep=1：只切到收入那边给人看，不保存（截图用）
			if (params.get("keep") === "1") return;
			window.setTimeout(() => {
				const catOn = [...document.querySelectorAll<HTMLElement>(".lg-cat-chip.is-active")].map((c) => (c.textContent || "").trim());
				(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement)?.click();
				window.setTimeout(() => {
					const pre = document.createElement("pre");
					pre.id = "probe";
					pre.textContent = JSON.stringify({
						tab: [...document.querySelectorAll<HTMLElement>(".lg-seg-btn.is-active")].map((b) => (b.textContent || "").trim()),
						catOn,
						input: (window as any).lastEntryInput
					});
					document.body.appendChild(pre);
				}, 200);
			}, 200);
		}, 300);
	}
	if (params.get("modal") === "entry-marked") {
		const target = data.entries.find((e) => e.mark === "bad");
		new EntryModal({} as any, plugin, { entry: target }).open();
	}
	if (params.get("modal") === "entry-bad-new") {
		// 新记一笔坑：勾上「糟糕的支出」，验证原因输入框跟着展开
		new EntryModal({} as any, plugin, { date: "2026-11-12" }).open();
		setTimeout(() => {
			// 按文字找，别用下标：分次的开关也带 check-chip 类，下标会错位
			const chip = Array.from(document.querySelectorAll<HTMLElement>(".lg-check-chip")).find((c) =>
				(c.textContent || "").includes("糟糕")
			);
			const cb = chip?.querySelector<HTMLInputElement>("input");
			if (cb) {
				cb.checked = true;
				cb.dispatchEvent(new Event("change"));
				document.querySelector<HTMLInputElement>(".lg-bad-reason input")?.focus();
			}
		}, 120);
	}
	if (params.get("modal") === "entry-spread") {
		// 新记一笔网球班：勾上分次、填 2560、16 次
		new EntryModal({} as any, plugin, { date: "2026-08-05" }).open();
		setTimeout(() => {
			const chip = document.querySelector<HTMLInputElement>(".lg-spread-toggle input");
			if (chip) {
				chip.checked = true;
				chip.dispatchEvent(new Event("change"));
			}
			const amt = document.querySelector<HTMLInputElement>(".lg-amount-input");
			if (amt) {
				amt.value = "2560";
				amt.dispatchEvent(new Event("input"));
			}
		}, 120);
	}
	if (params.get("modal") === "entry-spread-edit") {
		new EntryModal({} as any, plugin, { entry: data.entries.find((e) => e.id === "e-tennis") }).open();
	}
	if (params.get("modal") === "entry-sub") {
		// 编辑一条已有的月付订阅，验证「订阅」三选一回显和折算提示
		new EntryModal({} as any, plugin, { entry: data.entries.find((e) => e.id === "sub-1") }).open();
	}
	if (params.get("modal") === "entry-sub-new") {
		// 新记一笔年费：填 888，点「每年扣」
		new EntryModal({} as any, plugin, { date: "2026-11-12" }).open();
		setTimeout(() => {
			const amt = document.querySelector<HTMLInputElement>(".lg-amount-input");
			if (amt) {
				amt.value = "888";
				amt.dispatchEvent(new Event("input"));
			}
			const btns = document.querySelectorAll<HTMLElement>(".lg-sub-pick .lg-seg-btn");
			if (btns[2]) btns[2].click();
		}, 120);
	}
	if (params.get("modal") === "entry-card") {
		// 编辑一笔刷卡消费：验证「从卡里扣」回显和「刷完还剩多少」
		new EntryModal({} as any, plugin, { entry: data.entries.find((e) => e.id === "card-e-1") }).open();
	}
	if (params.get("modal") === "entry-card-new") {
		// 新记一笔：金额 300、选「天猫超市卡」，看扣完剩多少
		new EntryModal({} as any, plugin, { date: "2026-11-12" }).open();
		setTimeout(() => {
			const amt = document.querySelector<HTMLInputElement>(".lg-amount-input");
			if (amt) {
				amt.value = "300";
				amt.dispatchEvent(new Event("input"));
			}
			const sel = document.querySelector<HTMLSelectElement>(".lg-card-select");
			// ?card=card-1 指定哪张（默认第一张，排序后不一定是想要的那张 —— 快过期的排前面）
			const want = params.get("card") || "";
			if (sel && (want || sel.options[1])) {
				sel.value = want || sel.options[1].value;
				sel.dispatchEvent(new Event("change"));
			}
			// ?bonus=30：顺手填上赠金抵消，看「本金 + 赠金 = 实际」那行
			const bv = params.get("bonus");
			if (bv) {
				const b = document.querySelector<HTMLInputElement>(".lg-card-bonus");
				if (b) {
					b.value = bv;
					b.dispatchEvent(new Event("input"));
				}
			}
		}, 120);
	}
	if (params.get("modal") === "entry-temp") {
		// 新记一张卡带：填 320，点「会出掉」，回收价 260 —— 提示该写「实际花了 ¥60」
		new EntryModal({} as any, plugin, { date: "2026-11-12" }).open();
		setTimeout(() => {
			const amt = document.querySelector<HTMLInputElement>(".lg-amount-input");
			if (amt) {
				amt.value = "320";
				amt.dispatchEvent(new Event("input"));
			}
			const btns = document.querySelectorAll<HTMLElement>(".lg-sub-pick .lg-seg-btn");
			// 第 4 个就是「会出掉」：不是 / 每月扣 / 每年扣 / 会出掉
			btns[3]?.click();
			window.setTimeout(() => {
				const r = document.querySelector<HTMLInputElement>(".lg-resale-input");
				if (r && params.get("resale")) {
					r.value = params.get("resale")!;
					r.dispatchEvent(new Event("input"));
				}
			}, 80);
		}, 120);
	}
	if (params.get("modal") === "entry-temp-edit") {
		// 编辑一笔「会出掉」：看回显（按钮亮在哪、回收价填的是不是原来那个数）
		new EntryModal({} as any, plugin, { entry: data.entries.find((e) => e.id === "temp-1") }).open();
	}
	if (params.get("tempprobe") === "1") {
		// 走完整一遍：填买价 → 选会出掉 → 填回收价 → 保存，看传给 store 的字段
		new EntryModal({} as any, plugin, { date: "2026-11-12" }).open();
		window.setTimeout(() => {
			const amt = document.querySelector<HTMLInputElement>(".lg-amount-input")!;
			amt.value = "320";
			amt.dispatchEvent(new Event("input"));
			document.querySelectorAll<HTMLElement>(".lg-sub-pick .lg-seg-btn")[3]?.click();
			window.setTimeout(() => {
				const r = document.querySelector<HTMLInputElement>(".lg-resale-input")!;
				r.value = "260";
				r.dispatchEvent(new Event("input"));
				window.setTimeout(() => {
					(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement).click();
					const pre = document.createElement("pre");
					pre.id = "probe";
					pre.textContent = JSON.stringify({
						input: (window as any).lastEntryInput,
						temps: data.entries
							.filter((e: any) => e.temp)
							.map((e: any) => ({ note: e.note, amount: e.amount, resale: e.resale, net: netOf(e) }))
					});
					document.body.appendChild(pre);
				}, 120);
			}, 120);
		}, 200);
	}
	if (params.get("modal") === "entry-extra") {
		// 记一笔兼职：收入弹窗，填 1800，分类选「兼职」—— 分类自己带「算进预算池」
		new EntryModal({} as any, plugin, { kind: "income", date: "2026-11" }).open();
		setTimeout(() => {
			const amt = document.querySelector<HTMLInputElement>(".lg-amount-input");
			if (amt) {
				amt.value = "1800";
				amt.dispatchEvent(new Event("input"));
			}
			clickCatChip("兼职");
		}, 200);
	}
	if (params.get("extraprobe") === "1") {
		// 走完整一遍：填 1800 → 选「兼职」→ 保存，看池子有没有被抵
		new EntryModal({} as any, plugin, { kind: "income", date: "2026-11" }).open();
		window.setTimeout(() => {
			const amt = document.querySelector<HTMLInputElement>(".lg-amount-input")!;
			amt.value = "1800";
			amt.dispatchEvent(new Event("input"));
			clickCatChip("兼职");
			window.setTimeout(() => {
				(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement).click();
				// 预览用的 store 桩不落库，这里手动把提交内容塞进去，好看到池子被抵成什么样
				const input = (window as any).lastEntryInput;
				data.entries.push({ id: "e-extra-probe", month: "2026-11", precision: "month", createdAt: 1, updatedAt: 1, ...input } as any);
				const pool = budgetPool(data, 2026);
				const nov = pool.rows.find((r) => r.key === "2026-11");
				const pre = document.createElement("pre");
				pre.id = "probe";
				pre.textContent = JSON.stringify({
					input,
					nov: nov && { budget: nov.budget, expense: nov.expense, extra: nov.extra, diff: nov.diff, over: nov.over },
					pool: { budget: pool.budget, expense: pool.expense, extra: pool.extra, balance: pool.balance }
				});
				document.body.appendChild(pre);
			}, 120);
		}, 200);
	}
	if (params.get("modal") === "entry-multi") {
		// 多项录入：一屏一列表格，左边名称右边金额（收入没有「日期」那一列）
		const incomeMode = params.get("kind") === "income";
		new EntryModal({} as any, plugin, incomeMode ? { date: "2026-11", kind: "income" } : { date: "2026-11-12" }).open();
		window.setTimeout(() => {
			(document.querySelector(".lg-multi-toggle") as HTMLElement)?.click();
			window.setTimeout(() => {
				const rows = (params.get("rows") || "早饭:8,奶茶:12,水果:15,打车:23")
					.split(",")
					.map((s) => s.split(":") as [string, string, string?]);
				fillMultiRows(rows);
			}, 120);
		}, 150);
	}
	if (params.get("multiprobe") === "1") {
		// 填三行（最后一行故意空着）→ 保存：应该只写**一条**记录，金额是三项之和
		new EntryModal({} as any, plugin, { date: "2026-11-12" }).open();
		window.setTimeout(() => {
			(document.querySelector(".lg-multi-toggle") as HTMLElement)?.click();
			window.setTimeout(() => {
				fillMultiRows([
					["早饭", "8"],
					["奶茶", "12"],
					["水果", "15"],
					["", ""]
				]);
				// 名称留空：应该自动用第一项 + 「等 3 项」
				const sum = document.querySelector(".lg-hero-sum-num")?.textContent || "";
				const foot = document.querySelector(".lg-multi-foot .lg-multi-total")?.textContent || "";
				(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement).click();
				const pre = document.createElement("pre");
				pre.id = "probe";
				pre.textContent = JSON.stringify({ sum, foot, input: (window as any).lastEntryInput });
				document.body.appendChild(pre);
			}, 200);
		}, 200);
	}
	if (params.get("modal") === "entry-net-edit") {
		// 编辑一条净赢的记录：类型是收入、但日期和明细行都得照原样摆出来
		const want = params.get("id") || "e-net-win";
		const e = data.entries.find((x) => x.id === want);
		new EntryModal({} as any, plugin, { entry: e as any }).open();
	} else if (params.get("modal") === "entry-net") {
		// 只看样子：打牌的一串正负混填，合计是净额
		new EntryModal({} as any, plugin, { date: "2026-09-29" }).open();
		window.setTimeout(() => {
			(document.querySelector(".lg-multi-toggle") as HTMLElement)?.click();
			window.setTimeout(() => {
				fillMultiRows([
					["9.29", "58", "09-29"],
					["9.26", "-86", "09-26"],
					["9.25", "-32", "09-25"],
					["9.24", "10", "09-24"],
					["", "", ""]
				]);
			}, 120);
		}, 150);
	}
	if (params.get("multiprobe") === "net") {
		// 打牌：赢的写成负数、输的写正数。合计按净额算，净赢自动翻成收入
		new EntryModal({} as any, plugin, { date: "2026-09-29" }).open();
		window.setTimeout(() => {
			(document.querySelector(".lg-multi-toggle") as HTMLElement)?.click();
			window.setTimeout(() => {
				fillMultiRows([
					["9.29", "58", "09-29"],
					["9.26", "-86", "09-26"],
					["9.25", "-32", "09-25"],
					["", "", ""]
				]);
				const sum = document.querySelector(".lg-hero-sum-num")?.textContent || "";
				const sumCls = (document.querySelector(".lg-hero-sum-num") as HTMLElement)?.className || "";
				const foot = document.querySelector(".lg-multi-foot .lg-multi-total")?.textContent || "";
				const credit = document.querySelectorAll(".lg-multi-amt.is-credit").length;
				const heroSum = (document.querySelector(".lg-hero-sum-num") as HTMLElement)?.getBoundingClientRect();
				const amtCol = (document.querySelector(".lg-multi-row .lg-multi-amt") as HTMLElement)?.getBoundingClientRect();
				(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement).click();
				const pre = document.createElement("pre");
				pre.id = "probe";
				pre.textContent = JSON.stringify({
					sum,
					sumCredit: /is-credit/.test(sumCls),
					foot,
					credit,
					// 合计数字的右边缘应该和下面每行金额的右边缘对齐
					gap: heroSum && amtCol ? Math.round(amtCol.right - heroSum.right) : null,
					input: (window as any).lastEntryInput
				});
				document.body.appendChild(pre);
			}, 200);
		}, 200);
	}
	if (params.get("multiprobe") === "dates") {
		// 每项各带日期：写「11-11」、留空、写完整日期、只写日 —— 保存时都要落成正规日期，
		// 然后按日期摊到日历和月度统计上，金额一分不差
		const day = "2026-11-12";
		new EntryModal({} as any, plugin, { date: day }).open();
		window.setTimeout(() => {
			(document.querySelector(".lg-multi-toggle") as HTMLElement)?.click();
			window.setTimeout(() => {
				fillMultiRows([
					["早饭", "8", "11-11"],
					["奶茶", "12", ""],
					["水果", "15", "2026-11-10"],
					["打车", "23", "13"],
					["", "", ""]
				]);
				(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement).click();
				const input = (window as any).lastEntryInput;
				// 拿着弹窗传出去的东西，算一遍日历和月度统计看到的是不是对
				const probe = {
					id: "e-dates",
					month: day.slice(0, 7),
					precision: "day",
					createdAt: 1,
					updatedAt: 1,
					...input
				} as any;
				data.entries.push(probe);
				const agg = monthAgg(data, "2026-11");
				const byDay = dayItemsMap(data);
				const perDay = ["2026-11-10", "2026-11-11", "2026-11-12", "2026-11-13"].map((d) => {
					const hit = (byDay.get(d) || []).find((it) => it.entry.id === "e-dates");
					return hit ? { d, amount: hit.amount, items: (hit.items || []).map((x) => x.note) } : null;
				});
				const pre = document.createElement("pre");
				pre.id = "probe";
				pre.textContent = JSON.stringify({
					items: (input.items || []).map((it: any) => [it.note, it.amount, it.date || "(同整条)"]),
					amount: input.amount,
					novExpense: agg.expense,
					novDay12: agg.days["2026-11-12"]?.expense,
					perDay
				});
				document.body.appendChild(pre);
			}, 200);
		}, 200);
	}
	if (params.get("modal") === "entry-items-edit") {
		// 编辑一条带明细的记录：表格要摆出来、行要齐、保存还是同一条（id 不变）
		new EntryModal({} as any, plugin, { entry: data.entries.find((e) => e.id === "e-multi") as any }).open();
		window.setTimeout(() => {
			const names = Array.from(document.querySelectorAll<HTMLInputElement>(".lg-multi-name")).map((n) => n.value);
			const amts = Array.from(document.querySelectorAll<HTMLInputElement>(".lg-multi-amt")).map((n) => n.value);
			const sum = document.querySelector(".lg-hero-sum-num")?.textContent || "";
			const title = document.querySelector(".lg-hero-name") as HTMLInputElement | null;
			(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement).click();
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify({ title: title?.value, names, amts, sum, input: (window as any).lastEntryInput });
			document.body.appendChild(pre);
		}, 300);
	}
	if (params.get("modal") === "card-detail") {
		// 点开一张卡看它关联的支出：?card=card-1|card-2|card-3
		const id = params.get("card") || "card-1";
		const card = data.cards.find((x) => x.id === id)!;
		// cardempty=1：把卡上的支出全摘掉，看空状态
		if (params.get("cardempty") === "1") data.entries = data.entries.filter((e) => e.cardId !== card.id);
		new CardDetailModal({} as any, plugin, card).open();
	}
	if (params.get("bonusprobe") === "1") {
		// 填金额 + 选天猫卡 + 填赠金 → 点保存，看传给 store 的是什么
		new EntryModal({} as any, plugin, { date: "2026-11-12" }).open();
		window.setTimeout(() => {
			const amt = document.querySelector<HTMLInputElement>(".lg-amount-input")!;
			amt.value = "300";
			amt.dispatchEvent(new Event("input"));
			const sel = document.querySelector<HTMLSelectElement>(".lg-card-select")!;
			sel.value = "card-1";
			sel.dispatchEvent(new Event("change"));
			const b = document.querySelector<HTMLInputElement>(".lg-card-bonus")!;
			b.value = "30";
			b.dispatchEvent(new Event("input"));
			window.setTimeout(() => {
				(Array.from(document.querySelectorAll<HTMLElement>(".lg-modal-footer .lg-btn")) as HTMLElement[])
					.find((x) => x.textContent === "保存")!
					.click();
				const pre = document.createElement("pre");
				pre.id = "probe";
				pre.textContent = JSON.stringify((window as any).lastEntryInput);
				document.body.appendChild(pre);
			}, 120);
		}, 200);
	}
	if (params.get("bgyearprobe") === "1") {
		window.setTimeout(() => {
			const btns = Array.from(document.querySelectorAll<HTMLElement>(".lg-bgt-year .lg-icon-btn"));
			btns[1]?.click();
			window.setTimeout(() => {
				const pre = document.createElement("pre");
				pre.id = "probe";
				pre.textContent = JSON.stringify({
					title: document.querySelector(".lg-bgt-modal .modal-title")?.textContent,
					bar: document.querySelector(".lg-bgt-year b")?.textContent,
					firstRow: document.querySelector(".lg-bgt-row:not(.is-head) .lg-bgt-m")?.textContent
				});
				document.body.appendChild(pre);
			}, 200);
		}, 300);
	}
	if (params.get("bgskip") === "1") {
		// 勾 9 月再取消，看保存后账本里 budgetSkip 对不对
		window.setTimeout(() => {
			const modal = document.querySelector<HTMLElement>(".lg-bgt-modal")!;
			const boxes = Array.from(modal.querySelectorAll<HTMLInputElement>(".lg-bgt-skip"));
			boxes[2].click(); // 3 月 → 勾上
			(modal.querySelector(".lg-btn-primary") as HTMLElement).click();
			window.setTimeout(() => {
				const pre = document.createElement("pre");
				pre.id = "probe";
				pre.textContent = JSON.stringify({ skip: (store as any).data.budgetSkip });
				document.body.appendChild(pre);
			}, 150);
		}, 350);
	}
	if (params.get("cdw") === "1") {
		window.setTimeout(() => {
			const m = document.querySelector<HTMLElement>(".lg-modal-cd")!;
			const r = m.getBoundingClientRect();
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify({ left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), vw: window.innerWidth });
			document.body.appendChild(pre);
		}, 300);
	}
	if (params.get("cdlive") === "1") {
		// 详情开着的时候改动那一笔，看余额会不会自己跟着变（subscribe 重绘）
		const card = data.cards.find((x) => x.id === "card-1")!;
		new CardDetailModal({} as any, plugin, card).open();
		window.setTimeout(() => {
			const before = (document.querySelector(".lg-cd-amt b") as HTMLElement).textContent;
			const e = data.entries.find((x) => x.id === "card-e-0")! as any;
			(store as any).data.entries.find((x: any) => x.id === "card-e-0").amount = 1000;
			store.notify();
			window.setTimeout(() => {
				const after = (document.querySelector(".lg-cd-amt b") as HTMLElement).textContent;
				const used = document.querySelector(".lg-cd-tile-v.is-used")?.textContent;
				const pre = document.createElement("pre");
				pre.id = "probe";
				pre.textContent = JSON.stringify({ before, after, used, rows: document.querySelectorAll(".lg-cd-row").length });
				document.body.appendChild(pre);
			}, 200);
		}, 300);
	}
	if (params.get("cdprobe") === "1") {
		// 从侧栏点一张卡，看是不是进了详情而不是编辑
		view.recurTab = "card";
		view.render();
		window.setTimeout(() => {
			const item = document.querySelector<HTMLElement>(".lg-card-item");
			item?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
			window.setTimeout(() => {
				const pre = document.createElement("pre");
				pre.id = "probe";
				const cd = document.querySelector<HTMLElement>(".lg-modal-cd");
				const edit = document.querySelector<HTMLElement>(".lg-modal-card");
				pre.textContent = JSON.stringify({
					opened: !!cd,
					title: cd ? cd.querySelector(".modal-title")?.textContent : null,
					rows: cd ? cd.querySelectorAll(".lg-cd-row").length : 0,
					openedEditInstead: !!edit
				});
				document.body.appendChild(pre);
			}, 300);
		}, 300);
	}
	if (params.get("modal") === "budget") {
		new BudgetTableModal({} as any, plugin, Number(params.get("bgyear") || 2026), params.get("bgmonth") || undefined).open();
	}
	if (params.get("bgprobe") === "1") {
		// 改一格 → 点保存 → 看账本里的数字对不对
		window.setTimeout(() => {
			const modal = document.querySelector<HTMLElement>(".lg-bgt-modal")!;
			const inputs = Array.from(modal.querySelectorAll<HTMLInputElement>(".lg-bgt-input"));
			inputs[0].value = "4444";
			inputs[0].dispatchEvent(new Event("input"));
			const note = modal.querySelector<HTMLInputElement>(".lg-bgt-note")!;
			note.value = "八月太放飞";
			note.dispatchEvent(new Event("input"));
			(modal.querySelector(".lg-btn-primary") as HTMLElement).click();
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify({ jan: data.budgets["2026-01"], aug: data.budgets["2026-08"], notes: data.budgetNotes, stored: (store as any).data.budgets["2026-01"] });
			document.body.appendChild(pre);
		}, 350);
	}
	if (params.get("modal") === "card-new") {
		new CardModal({} as any, plugin).open();
		setTimeout(() => {
			const inputs = Array.from(document.querySelectorAll<HTMLInputElement>(".lg-modal-card .lg-input"));
			if (inputs[1]) {
				inputs[1].value = "天猫超市卡";
				inputs[1].dispatchEvent(new Event("input"));
			}
			if (inputs[3]) {
				inputs[3].value = "1500";
				inputs[3].dispatchEvent(new Event("input"));
			}
			if (inputs[4]) {
				inputs[4].value = "100";
				inputs[4].dispatchEvent(new Event("input"));
			}
		}, 150);
	}
	if (params.get("dateprobe") === "1") {
		// 日期框：敲到一半的年份不能被认下来，也不能把焦点抢到金额去
		new EntryModal({} as any, plugin).open();
		window.setTimeout(() => {
			const d = document.querySelector<HTMLInputElement>(".lg-modal-entry input[type=date]")!;
			if (!d) {
				const pre = document.createElement("pre");
				pre.id = "probe";
				pre.textContent = JSON.stringify({ error: "没找到日期框" });
				document.body.appendChild(pre);
				return;
			}
			d.focus();
			// 名称和金额先填好，最后那步才点得动保存
			const nameEl = document.querySelector<HTMLInputElement>(".lg-hero-name")!;
			nameEl.value = "日期探针";
			nameEl.dispatchEvent(new Event("input"));
			const amtEl = document.querySelector<HTMLInputElement>(".lg-amount-input")!;
			amtEl.value = "12";
			amtEl.dispatchEvent(new Event("input"));
			d.focus();
			const activePills = () => [...document.querySelectorAll(".lg-week-pill.is-active")].map((p) => p.getAttribute("title"));
			// ① 敲年份敲到一半：浏览器给出的「0002-11-14」
			d.value = "0002-11-14";
			d.dispatchEvent(new Event("change"));
			const half = {
				focused: document.activeElement === d,
				inDom: document.contains(d),
				value: d.value,
				activePill: activePills()
			};
			// ② 敲完：正常的一天
			d.value = "2026-09-09";
			d.dispatchEvent(new Event("change"));
			const full = {
				focused: document.activeElement === d,
				inDom: document.contains(d),
				value: d.value,
				activePill: activePills()
			};
			// ③ 切「收入」会重画整张表（日期框都换成月份框）：手还得留在日期那一格，
			//    以前重画完会固定聚焦到金额，正在敲的日子就被打断了
			document.querySelector<HTMLElement>(".lg-seg-btn:not(.is-active)")?.click();
			const monthInput = document.querySelector<HTMLInputElement>(".lg-modal-entry input[type=month]");
			const afterSwitch = {
				focusedDate: !!monthInput && document.activeElement === monthInput,
				kindShown: document.querySelector(".lg-seg-btn.is-active")?.textContent,
				value: monthInput?.value
			};
			// 切回支出，接着测保存
			document.querySelector<HTMLElement>(".lg-seg-btn:not(.is-active)")?.click();
			const d2 = document.querySelector<HTMLInputElement>(".lg-modal-entry input[type=date]")!;
			d2.value = "0002-12-01";
			d2.dispatchEvent(new Event("change"));
			(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement).click();
			const blocked = {
				saved: (window as any).lastEntryInput?.date,
				err: d2.classList.contains("is-error"),
				stillOpen: !!document.querySelector(".lg-modal-entry")
			};
			// ④ 改成一个正常的日子再保存：这回得记下来
			(window as any).lastEntryInput = undefined;
			d2.value = "2026-09-12";
			d2.dispatchEvent(new Event("change"));
			(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement).click();
			const saved = (window as any).lastEntryInput;
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify({
				half,
				full,
				afterSwitch,
				blocked,
				savedDate: saved?.date,
				savedKind: saved?.kind,
				amount: saved?.amount
			});
			document.body.appendChild(pre);
		}, 260);
	}
	if (params.get("goodsmenu") === "1") {
		// 右键菜单里该多出「记成物品」；已经记过的那条显示「改物品记录」；
		// 拆了明细的显示「已记几项 / 共几项」
		const e1 = data.entries.find((x: any) => !x.entryLinked && !(data.goods as any[]).some((g) => g.entryId === x.id) && x.kind === "expense");
		const e2 = data.entries.find((x: any) => x.id === "e-lotion");
		const e3 = data.entries.find((x: any) => x.id === "e-lotion-set");
		const readMenu = () =>
			[...document.querySelectorAll(".lg-menu-item")].map((n) => ({
				label: (n.querySelector(".lg-menu-label")?.textContent || "").trim(),
				hint: (n.querySelector(".lg-menu-hint")?.textContent || "").trim()
			}));
		openEntryMenu(plugin, e2 as any, 40, 60);
		const linked = readMenu();
		closeMenu();
		openEntryMenu(plugin, e1 as any, 40, 60);
		const labels2 = readMenu();
		closeMenu();
		openEntryMenu(plugin, e3 as any, 40, 60);
		const split = readMenu();
		closeMenu();
		const pre = document.createElement("pre");
		pre.id = "probe";
		pre.textContent = JSON.stringify({ linked, unlinked: labels2, split });
		document.body.appendChild(pre);
	}
	if (params.get("goodsbox") === "1") {
		// 量一量谁在横向溢出：窄屏下整页被裁，得知道是哪一层撑的
		window.setTimeout(() => {
			const q = (sel: string) => document.querySelector<HTMLElement>(sel);
			const w = (sel: string) => {
				const n = q(sel);
				return n ? Math.round(n.getBoundingClientRect().width) : -1;
			};
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify({
				win: window.innerWidth,
				doc: document.documentElement.scrollWidth,
				body: document.body.scrollWidth,
				view: w(".lg-view"),
				page: w(".lg-page"),
				card: w(".lg-goods-list"),
				table: w(".lg-goods-table"),
				row: w(".lg-goods-row"),
				noteHead: (() => {
					const n = q(".lg-goods-note-head");
					return n ? getComputedStyle(n).display : "none-in-dom";
				})(),
				noteCell: (() => {
					const n = q(".lg-goods-row:not(.is-head) .lg-goods-note");
					return n ? getComputedStyle(n).display : "none-in-dom";
				})(),
				kpi: w(".lg-kpi-row"),
				toolbar: w(".lg-toolbar"),
				toolbarScroll: q(".lg-toolbar")?.scrollWidth ?? -1
			});
			document.body.appendChild(pre);
		}, 400);
	}
	if (params.get("modal") === "goods") {
		// 手记一件：名称空着，看默认态
		new GoodsModal({} as any, plugin).open();
	}
	if (params.get("modal") === "goods-again") {
		// 「再记一次」：名称和单位垫好，容量价格留空 —— 这时候下面就该显示上次的价
		new GoodsModal({} as any, plugin, { prefill: { name: "猫粮", unit: "斤" } }).open();
	}
	if (params.get("modal") === "goods-entry") {
		// 从一条支出收编：名称金额日期都带过来，只剩容量和单位
		const e = data.entries.find((x: any) => x.id === "e-catfood");
		new GoodsModal({} as any, plugin, { entry: e as any }).open();
	}
	if (params.get("modal") === "goods-set") {
		// 拆了明细的一笔：弹窗该铺成一张表，每项一行填容量，已记的带回来
		const e = data.entries.find((x: any) => x.id === "e-lotion-set");
		new GoodsModal({} as any, plugin, { entry: e as any }).open();
	}
	if (params.get("modal") === "goods-edit") {
		new GoodsModal({} as any, plugin, { goods: (data.goods as any[]).find((g) => g.id === (params.get("id") || "g-catfood-3")) }).open();
	}
	if (params.get("goodsprobe") === "1") {
		// 端到端：填 10 斤 / 240 元 → 看折出来的单价和「比上次贵」，再保存核对落库
		new GoodsModal({} as any, plugin, { prefill: { name: "猫粮", unit: "斤" } }).open();
		window.setTimeout(() => {
			const qty = document.querySelector<HTMLInputElement>(".lg-goods-qty-input")!;
			const price = document.querySelector<HTMLInputElement>(".lg-goods-line .lg-goods-box:last-child .lg-input")!;
			qty.value = "10";
			qty.dispatchEvent(new Event("input"));
			price.value = "240";
			price.dispatchEvent(new Event("input"));
			const calc = document.querySelector<HTMLElement>(".lg-goods-calc-num")?.textContent || "";
			const trend = document.querySelector<HTMLElement>(".lg-goods-calc-trend")?.textContent || "";
			const sub = document.querySelector<HTMLElement>(".lg-goods-calc-sub")?.textContent || "";
			(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement).click();
			const saved = (window as any).lastGoodsInput;
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify({
				calc,
				trend,
				sub,
				savedName: saved?.name,
				savedQty: saved?.amount,
				savedUnit: saved?.unit,
				savedPrice: saved?.price,
				savedDate: saved?.date,
				savedEntry: saved?.entryId ?? null
			});
			document.body.appendChild(pre);
		}, 200);
	}
	if (params.get("goodsprobe") === "pick") {
		// 从「支出里选」走一遍：挑第一行，回填后看名称 / 金额 / 来源条
		new GoodsModal({} as any, plugin).open();
		window.setTimeout(() => {
			(document.querySelector(".lg-goods-pick") as HTMLElement).click();
			window.setTimeout(() => {
				// 挑一条没拆明细的（拆了的会直接换成批量表，那是另一条路）
				const row = [...document.querySelectorAll<HTMLElement>(".lg-goods-prow")].find((r) =>
					(r.textContent || "").includes("咖啡")
				);
				row?.click();
				window.setTimeout(() => {
					const nameEl = document.querySelector<HTMLInputElement>(".lg-goods-name-wrap .lg-input")!;
					const priceEl = document.querySelector<HTMLInputElement>(".lg-goods-line .lg-goods-box:last-child .lg-input")!;
					const dateEl = document.querySelector<HTMLInputElement>(".lg-goods-date")!;
					const src = document.querySelector<HTMLElement>(".lg-goods-src")?.textContent || "";
					const focused = (document.activeElement as HTMLElement)?.className || "";
					const pre = document.createElement("pre");
					pre.id = "probe";
					pre.textContent = JSON.stringify({
						name: nameEl.value,
						price: priceEl.value,
						src,
						focused,
						// 从支出里选的：名称、价格、日期都该锁住
						locks: [nameEl, priceEl, dateEl].map((i) => ({ readOnly: i.readOnly, cls: i.className }))
					});
					document.body.appendChild(pre);
				}, 120);
			}, 160);
		}, 160);
	}
	if (params.get("goodsprobe") === "linked-edit") {
		// 改一条挂支出的老记录：名称该显示支出名（不是记录里遗留的「水乳」），三格都锁住；
		// 点 ✕ 断开后恢复可编辑，改了名字保存，落库的是新名字、账上的价格和日期
		const g = (data.goods as any[]).find((x) => x.id === "g-lotion-2");
		new GoodsModal({} as any, plugin, { goods: g }).open();
		window.setTimeout(() => {
			const nameEl = document.querySelector<HTMLInputElement>(".lg-goods-name-wrap .lg-input")!;
			const priceEl = document.querySelector<HTMLInputElement>(".lg-goods-line .lg-goods-box:last-child .lg-input")!;
			const dateEl = document.querySelector<HTMLInputElement>(".lg-goods-date")!;
			const read = () => ({
				name: nameEl.value,
				price: priceEl.value,
				date: dateEl.value,
				locks: [nameEl, priceEl, dateEl].map((i) => ({ readOnly: i.readOnly, locked: i.classList.contains("is-locked") }))
			});
			const locked = read();
			(document.querySelector(".lg-goods-src-x") as HTMLElement).click();
			const unlocked = read();
			// 断开之后自己起名，保存
			nameEl.value = "自己起的水乳";
			nameEl.dispatchEvent(new Event("input"));
			(dateEl as HTMLInputElement).value = "2026-10-08";
			dateEl.dispatchEvent(new Event("change"));
			(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement).click();
			const saved = (window as any).lastGoodsInput;
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify({
				locked,
				unlocked,
				saved: { id: saved?.id, name: saved?.name, price: saved?.price, date: saved?.date, entryId: saved?.entryId ?? null }
			});
			document.body.appendChild(pre);
		}, 160);
	}
	if (params.get("goodsprobe") === "items") {
		// 拆了明细的一笔：打开就是一张表 —— 每项各一行，已记的把容量带回来，整笔不再占一行
		const e = data.entries.find((x: any) => x.id === "e-lotion-set");
		new GoodsModal({} as any, plugin, { entry: e as any }).open();
		window.setTimeout(() => {
			const rows = [...document.querySelectorAll<HTMLElement>(".lg-modal .lg-batch-row")].map((r) => {
				const u = r.querySelector<HTMLInputElement>(".lg-batch-unit");
				return {
					name: (r.querySelector(".lg-batch-name")?.textContent || "").trim(),
					tags: [...r.querySelectorAll(".lg-batch-tag")].map((t) => (t.textContent || "").trim()),
					cat: r.querySelector<HTMLSelectElement>(".lg-batch-cat")?.value ?? null,
					qty: r.querySelector<HTMLInputElement>(".lg-batch-qty")?.value ?? null,
					unit: u?.value ?? null,
					locked: u ? u.readOnly : null,
					price: (r.querySelector(".lg-batch-price")?.textContent || "").trim(),
					fill: !!r.querySelector(".lg-batch-fill"),
					recorded: r.classList.contains("is-recorded")
				};
			});
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify({
				title: document.querySelector(".lg-modal-title")?.textContent || "",
				lead: (document.querySelector(".lg-modal .lg-goods-lead")?.textContent || "").trim(),
				summary: (document.querySelector(".lg-batch-summary")?.textContent || "").trim(),
				saveText: (document.querySelector(".lg-modal-footer .lg-btn-primary")?.textContent || "").trim(),
				rows
			});
			document.body.appendChild(pre);
		}, 200);
	}
	if (params.get("goodsprobe") === "batch-cat") {
		// 从「水乳」里点进来的：没记过的几行默认全归水乳、单位锁成 ml；表尾按单位汇出容量和均价
		const e = data.entries.find((x: any) => x.id === "e-lotion-set");
		new GoodsModal({} as any, plugin, { entry: e as any, categoryId: "gc-skin" }).open();
		window.setTimeout(() => {
			const rows = [...document.querySelectorAll<HTMLElement>(".lg-modal .lg-batch-row")];
			const first = rows[0].querySelector<HTMLInputElement>(".lg-batch-qty")!;
			first.value = "25";
			first.dispatchEvent(new Event("input"));
			const cats = rows.map((r) => r.querySelector<HTMLSelectElement>(".lg-batch-cat")?.value ?? null);
			const units = rows.map((r) => {
				const u = r.querySelector<HTMLInputElement>(".lg-batch-unit")!;
				return { unit: u.value, locked: u.readOnly };
			});
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify({
				cats,
				units,
				total: (document.querySelector(".lg-batch-total")?.textContent || "").trim(),
				totalShown: document.querySelector(".lg-batch-total")?.classList.contains("is-on") ?? false
			});
			document.body.appendChild(pre);
		}, 200);
	}
	if (params.get("goodsprobe") === "batch-save") {
		// 两行各填一个容量（选水乳 → 单位跟着锁成 ml），一次保存，看落库了几条、对的是哪几项
		const e = data.entries.find((x: any) => x.id === "e-lotion-set");
		new GoodsModal({} as any, plugin, { entry: e as any }).open();
		window.setTimeout(() => {
			const rows = [...document.querySelectorAll<HTMLElement>(".lg-modal .lg-batch-row")];
			const fill = (row: HTMLElement, qty: string) => {
				const sel = row.querySelector<HTMLSelectElement>(".lg-batch-cat")!;
				sel.value = "gc-skin";
				sel.dispatchEvent(new Event("change"));
				const q = row.querySelector<HTMLInputElement>(".lg-batch-qty")!;
				q.value = qty;
				q.dispatchEvent(new Event("input"));
			};
			// 整笔那行没了：复颜妈妈是 rows[0]，防晒是 rows[4]（玻色因2 / 胶原水 已记，容量本来就有）
			fill(rows[0], "25");
			fill(rows[4], "50");
			const summary = (document.querySelector(".lg-batch-summary")?.textContent || "").trim();
			const total = (document.querySelector(".lg-batch-total")?.textContent || "").trim();
			const saveText = (document.querySelector(".lg-modal-footer .lg-btn-primary")?.textContent || "").trim();
			const filled = [rows[0], rows[4]].map((r) => {
				const u = r.querySelector<HTMLInputElement>(".lg-batch-unit")!;
				return {
					unit: u.value,
					locked: u.readOnly,
					price: (r.querySelector(".lg-batch-price")?.textContent || "").trim()
				};
			});
			(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement).click();
			const calls = ((window as any).goodsCalls || []).map((c: any) => ({
				id: c.id ?? null,
				name: c.name,
				amount: c.amount,
				unit: c.unit,
				price: c.price,
				entryId: c.entryId,
				itemIndex: c.itemIndex ?? null
			}));
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify({ summary, total, saveText, filled, calls });
			document.body.appendChild(pre);
		}, 220);
	}
	if (params.get("goodsprobe") === "switch") {
		// 单件弹窗里挑了拆了明细的一笔：应直接换成批量表，而不是只垫整笔
		new GoodsModal({} as any, plugin).open();
		window.setTimeout(() => {
			(document.querySelector(".lg-goods-pick") as HTMLElement).click();
			window.setTimeout(() => {
				const row = [...document.querySelectorAll<HTMLElement>(".lg-goods-prow")].find((r) =>
					(r.textContent || "").includes("欧莱雅水乳")
				);
				row?.click();
				window.setTimeout(() => {
					const rows = [...document.querySelectorAll<HTMLElement>(".lg-modal .lg-batch-row")].map(
						(r) => (r.querySelector(".lg-batch-name")?.textContent || "").trim()
					);
					const pre = document.createElement("pre");
					pre.id = "probe";
					pre.textContent = JSON.stringify({
						batch: !!document.querySelector(".lg-modal .lg-batch"),
						single: !!document.querySelector(".lg-modal .lg-goods-name-wrap"),
						rows
					});
					document.body.appendChild(pre);
				}, 150);
			}, 160);
		}, 160);
	}
	if (params.get("goodsprobe") === "unit") {
		// 单位跟着分类走：猫粮这一类按斤，输入框锁住；换到水乳就跟着变 ml
		new GoodsModal({} as any, plugin, { prefill: { name: "猫粮", unit: "斤", categoryId: "gc-pet" } }).open();
		window.setTimeout(() => {
			const unitEl = document.querySelector<HTMLInputElement>(".lg-goods-unit")!;
			const noteEl = document.querySelector<HTMLElement>(".lg-goods-unit-note")!;
			const read = () => ({
				value: unitEl.value,
				readOnly: unitEl.readOnly,
				locked: unitEl.classList.contains("is-locked"),
				note: (noteEl.textContent || "").trim()
			});
			const first = read();
			const chips = [...document.querySelectorAll<HTMLElement>(".lg-goods-cat-grid .lg-cat-chip")];
			chips.find((c) => (c.textContent || "").includes("水乳"))?.click();
			const second = read();
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify({ first, second });
			document.body.appendChild(pre);
		}, 150);
	}
	if (params.get("modal") === "saving") {
		// 新建一次：余额按上一次垫好，只要改变了的
		new SavingModal({} as any, plugin).open();
	}
	if (params.get("modal") === "saving-neg") {
		// 看负余额长什么样：投资那组整组都是负的（比本金亏光了还得再欠钱那种）
		new SavingModal({} as any, plugin).open();
		window.setTimeout(() => {
			for (const box of [...document.querySelectorAll<HTMLInputElement>(".lg-sav-group.is-invest .lg-sav-amt")]) {
				box.value = "-1200";
				box.dispatchEvent(new Event("input"));
			}
		}, 120);
	}
	if (params.get("modal") === "saving-edit") {
		new SavingModal({} as any, plugin, store.snapshot(params.get("id") || "sv-11")).open();
	}
	if (params.get("modal") === "accounts") {
		new AccountsModal({} as any, plugin).open();
	}
	if (params.get("savbox") === "1") {
		// 弹窗到底有多宽：窄屏下是不是顶出屏幕
		new SavingModal({} as any, plugin).open();
		window.setTimeout(() => {
			const m = document.querySelector<HTMLElement>(".lg-modal")!;
			const r = m.getBoundingClientRect();
			const dateRow = m.querySelector<HTMLElement>(".lg-sav-date")!;
			const dr = dateRow.getBoundingClientRect();
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify({
				modal: [Math.round(r.left), Math.round(r.right), Math.round(r.width)],
				dateRow: [Math.round(dr.left), Math.round(dr.right), Math.round(dr.width)],
				vw: window.innerWidth,
				bodyScroll: document.body.scrollWidth
			});
			document.body.appendChild(pre);
		}, 300);
	}
	if (params.get("savingprobe") === "1") {
		// 打开「记一次」：先看垫好的余额和合计，改一个数再保存，核对落库的那条
		new SavingModal({} as any, plugin).open();
		window.setTimeout(() => {
			const hero1 = document.querySelector(".lg-sav-hero-num")?.textContent || "";
			const sums1 = [...document.querySelectorAll(".lg-sav-sum")].map((n) => n.textContent);
			const filled = [...document.querySelectorAll<HTMLInputElement>(".lg-sav-amt")].filter((i) => i.value).length;
			const first = document.querySelector<HTMLInputElement>(".lg-sav-amt")!;
			first.value = "20000";
			first.dispatchEvent(new Event("input"));
			const hero2 = document.querySelector(".lg-sav-hero-num")?.textContent || "";
			(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement).click();
			const s = savingSummary(data as any);
			const last = (window as any).lastSnapshotInput;
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify({
				heroBefore: hero1,
				sumsBefore: sums1,
				filledRows: filled,
				heroAfter: hero2,
				saved: last,
				snaps: data.savings.length,
				points: s.points.length,
				total: s.total,
				invest: s.invest,
				cash: s.cash,
				delta: s.delta,
				investDelta: s.investDelta,
				pl: s.pl
			});
			document.body.appendChild(pre);
		}, 250);
	}
	if (params.get("savingprobe") === "neg") {
		// 投资余额填负数：以前一保存就被「v > 0」吞掉，这里核对它有没有走到落库
		new SavingModal({} as any, plugin).open();
		window.setTimeout(() => {
			const hero1 = document.querySelector(".lg-sav-hero-num")?.textContent || "";
			const subs1 = [...document.querySelectorAll(".lg-sav-hero-sub span")].map((n) => n.textContent);
			const box = document.querySelector<HTMLInputElement>(".lg-sav-group.is-invest .lg-sav-amt");
			if (!box) {
				const pre = document.createElement("pre");
				pre.id = "probe";
				pre.textContent = JSON.stringify({ error: "投资那组没有输入框" });
				document.body.appendChild(pre);
				return;
			}
			box.value = "-1200";
			box.dispatchEvent(new Event("input"));
			const typed = { value: box.value, neg: box.classList.contains("is-neg") };
			const sums2 = [...document.querySelectorAll(".lg-sav-sum")].map((n) => n.textContent);
			const warn = document.querySelector(".lg-sav-hero-warn")?.textContent || "";
			(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement).click();
			const last = (window as any).lastSnapshotInput;
			const savedInvest = (last?.lines || []).find((l: any) => l.amount < 0);
			const s = savingSummary(data as any);
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify({
				typed,
				sumsAfter: sums2,
				heroSum: hero1,
				heroSub: subs1,
				warn,
				savedLines: last?.lines,
				savedNeg: savedInvest?.amount,
				invest: s.invest,
				cash: s.cash,
				total: s.total
			});
			document.body.appendChild(pre);
		}, 300);
	}
	if (params.get("modal") === "merge") {
		// 造 16 条「网球班 160」，看合并弹窗长什么样
		const base = data.entries.find((e) => e.id === "e-tennis")!;
		const picks = Array.from({ length: 16 }, (_, i) => {
			const d = new Date(2026, 7, 5 + i * 7);
			const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
			return { ...base, id: `m-${i}`, note: "网球班", amount: 160, date: iso, month: iso.slice(0, 7), spread: undefined } as any;
		});
		new MergeSpreadModal({} as any, plugin, picks, () => {}).open();
	}
	if (params.get("modal") === "merge-items") {
		// 选中三笔零碎（买菜 68 / 咖啡 22 / 午饭 28），看「并成一条」的预览
		const ids = (params.get("ids") || "e-20,e-21,e-22").split(",");
		const picked = ids.map((id) => data.entries.find((e) => e.id === id)).filter(Boolean) as any[];
		new MergeItemsModal({} as any, plugin, picked, () => {}).open();
	}
	if (params.get("mergeprobe") === "1") {
		// 点下「并成一条」：看传给 store 的参数、剩下几条、并完那一条长什么样
		const ids = ["e-20", "e-21", "e-22"];
		const picked = ids.map((id) => data.entries.find((e) => e.id === id)).filter(Boolean) as any[];
		new MergeItemsModal({} as any, plugin, picked, () => {}).open();
		window.setTimeout(() => {
			(document.querySelector(".lg-modal-footer .lg-btn-primary") as HTMLElement).click();
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify({
				call: (window as any).lastMerge,
				left: data.entries
					.filter((e: any) => ids.includes(e.id))
					.map((e: any) => ({ id: e.id, amount: e.amount, note: e.note, items: e.items }))
			});
			document.body.appendChild(pre);
		}, 250);
	}
	if (params.get("icon") === "1") {
		// 打开记账弹窗，再点一下那个图标按钮，看浮层
		const modal = new EntryModal({} as any, plugin, { date: "2026-08-26" });
		modal.open();
		window.setTimeout(() => {
			(modal.contentEl.querySelector(".lg-icon-pick") as HTMLElement | null)?.click();
		}, 80);
	}
	if (params.get("icon") === "edit") {
		const target = data.entries.find((e) => e.note === "体检");
		const modal = new EntryModal({} as any, plugin, { entry: target });
		modal.open();
		window.setTimeout(() => {
			(modal.contentEl.querySelector(".lg-icon-pick") as HTMLElement | null)?.click();
		}, 80);
	}
	if (params.get("modal") === "paste") {
		new CsvPasteModal({} as any, () => {}).open();
	}
	if (params.get("modal") === "picker") {
		new ServicePickerModal({} as any, plugin).open();
	}
	if (params.get("modal") === "confirm") {
		new ConfirmModal({} as any, {
			title: "导入确认",
			message:
				"解析到 1872 条记录，时间跨度 2017-12 ~ 2026-11，其中支出合计 ¥200,523.01。\n列对应：日期←date · 金额←money · 分类←type · 备注←name\n分类：娱乐、餐饮、日用、订阅、住房、购物、交通、Sports、Electronic、Failure 等 16 个\n有 38 行读不出日期或金额，会被跳过（点左下「查看这 38 行」可以逐条核对）。\n会新建 7 个分类：订阅、Sports、Electronic、Failure、Family、Pet…\n记录会追加到现有账本，重复的（日期+金额+备注相同）会自动跳过。",
			confirmText: "开始导入",
			danger: false,
			extraAction: {
				text: "查看这 38 行",
				onClick: () => new SkippedRowsModal({} as any, demoSkipped(), 38).open()
			},
			onConfirm: () => {}
		}).open();
	}
	if (params.get("modal") === "skipped") {
		new SkippedRowsModal({} as any, demoSkipped(), 38).open();
	}
	if (params.get("modal") === "attributable") {
		new AttributablePickerModal({} as any, plugin).open();
	}
	if (params.get("modal") === "service") {
		const gymEntry = data.entries.find((e) => e.note === "健身房年卡")!;
		const row = serviceRows(data).find((r) => r.entry.id === gymEntry.id)!;
		new ServiceConfigModal({} as any, plugin, row, () => {}).open();
	}
	if (params.get("modal") === "service-paused") {
		const row = serviceRows(data).find((r) => !r.active && !r.retiredAt)!;
		new ServiceConfigModal({} as any, plugin, row, () => {}).open();
	}
	if (params.get("modal") === "goal") {
		new GoalModal({} as any, plugin, 2026, () => {}).open();
	}
	if (params.get("modal") === "migrate") {
		const cat = data.categories.find((c) => c.name === "购物") || data.categories[2];
		new MigrateCategoryModal({} as any, plugin, cat, () => {}).open();
	}
	if (viewName === "list" && params.get("drag")) {
		setTimeout(() => {
			const rows = Array.from(document.querySelectorAll(".lg-lrow")) as HTMLElement[];
			const a = rows[1];
			const b = rows[Number(params.get("drag")) || 5];
			const ra = a.getBoundingClientRect();
			const rb = b.getBoundingClientRect();
			const ev = (type: string, x: number, y: number) =>
				new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, button: 0, pointerId: 1, isPrimary: true });
			a.dispatchEvent(ev("pointerdown", ra.left + 20, ra.top + 12));
			document.dispatchEvent(ev("pointermove", rb.left + 20, rb.top + 12));
			document.dispatchEvent(ev("pointerup", rb.left + 20, rb.top + 12));
			const pre = document.createElement("pre");
			pre.id = "drag";
			pre.textContent = "selected=" + (view as any).selected.size + " bar=" + document.querySelector(".lg-selbar")?.className;
			document.body.appendChild(pre);
		}, 120);
	}
	if (viewName === "list" && params.get("toggle")) {
		setTimeout(() => {
			const want = (params.get("toggle") as string).split(",").map(Number);
			const rows = Array.from(document.querySelectorAll(".lg-lrow")) as HTMLElement[];
			for (const i of want) {
				const box = rows[i]?.querySelector(".lg-lcheck") as HTMLElement | null;
				if (!box) continue;
				const r = box.getBoundingClientRect();
				box.dispatchEvent(
					new PointerEvent("pointerdown", { bubbles: true, clientX: r.left + 7, clientY: r.top + 7, button: 0, pointerId: 1, isPrimary: true })
				);
				document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, button: 0, pointerId: 1, isPrimary: true }));
			}
			const pre = document.createElement("pre");
			pre.id = "toggle";
			pre.textContent =
				"selected=" +
				(view as any).selected.size +
				" idx=" +
				(view as any).rows
					.filter((e: any) => (view as any).selected.has(e.id))
					.map((e: any) => (view as any).rows.indexOf(e))
					.join(",");
			document.body.appendChild(pre);
		}, 120);
	}
	if (viewName === "list" && params.get("sel")) {
		const n = Number(params.get("sel"));
		view.selected.clear();
		view.rows.slice(0, n).forEach((e: any) => view.selected.add(e.id));
		view.paint();
	}
	if (params.get("modal") === "batch") {
		const ids = data.entries.filter((e) => e.kind === "expense").slice(0, 5).map((e) => e.id);
		const modal = new BatchEditModal({} as any, plugin, ids, () => {}, (params.get("tab") as any) || "category");
		modal.open();
		if (params.get("apply") === "1") {
			window.setTimeout(() => {
				// 选中一个目标分类再点应用，验证 store 真的改了
				const chip = modal.contentEl.querySelectorAll(".lg-cat-chip")[3] as HTMLElement;
				chip?.click();
				const ok = Array.from(modal.contentEl.querySelectorAll("button")).find((b) => b.textContent === "应用") as HTMLElement;
				ok?.click();
				const before = data.entries.filter((e) => ids.includes(e.id));
				const pre = document.createElement("pre");
				pre.id = "apply";
				pre.textContent = JSON.stringify(
					before.map((e) => `${e.date}|${plugin.store.category(e.categoryId)?.name}`),
					null,
					0
				);
				document.body.appendChild(pre);
			}, 60);
		}
	}
	if (params.get("modal") === "search") {
		const modal = new SearchModal({} as any, plugin);
		modal.open();
		const q = params.get("q");
		if (q) {
			const input = modal.contentEl.querySelector(".lg-search-input") as HTMLInputElement;
			if (input) {
				input.value = q;
				input.dispatchEvent(new Event("input"));
			}
			if (params.get("pick") === "1") {
				window.setTimeout(() => {
					const row = modal.contentEl.querySelector(".lg-search-row") as HTMLElement;
					row?.click();
				}, 40);
			}
		}
	}

	if (params.get("debug") === "hit") {
		setTimeout(() => {
			const hit = document.querySelector(".lg-chip.is-hit") as HTMLElement;
			const pre = document.createElement("pre");
			pre.id = "debug";
			if (!hit) {
				pre.textContent = "no .is-hit chip";
			} else {
				const cs = getComputedStyle(hit);
				pre.textContent = JSON.stringify(
					{
						cls: hit.className,
						boxShadow: cs.boxShadow,
						outline: cs.outline,
						border: cs.borderTopColor,
						bg: cs.backgroundColor,
						animation: cs.animationName,
						rect: hit.getBoundingClientRect().toJSON()
					},
					null,
					2
				);
			}
			document.body.appendChild(pre);
		}, 500);
	}

	if (params.get("measure")) {
		const sel = params.get("measure") as string;
		setTimeout(() => {
			const lines = Array.from(document.querySelectorAll(sel)).slice(0, 14).map((n) => {
				const r = (n as HTMLElement).getBoundingClientRect();
				const cls = (n as HTMLElement).className || (n as HTMLElement).tagName;
				return `${cls} | x=${Math.round(r.x)} w=${Math.round(r.width)} | align=${getComputedStyle(n as HTMLElement).textAlign} | ${((n as HTMLElement).textContent || "").trim().slice(0, 14)}`;
			});
			const pre = document.createElement("pre");
			pre.id = "measure";
			pre.textContent = lines.join("\n");
			document.body.innerHTML = "";
			document.body.appendChild(pre);
		}, 300);
	}

	if (params.get("debug") === "1") {
		setTimeout(() => {
			const cell = document.querySelector(".lg-cell.is-out") as HTMLElement;
			const pre = document.createElement("pre");
			pre.id = "debug";
			if (cell) {
				const cs = getComputedStyle(cell);
				const all = Array.from(document.querySelectorAll(".lg-cell")).map((n) => {
					const el2 = n as HTMLElement;
					return `${el2.querySelector(".lg-daynum")?.textContent}|${el2.className.replace("lg-cell", "").trim()}|${getComputedStyle(el2).backgroundColor}`;
				});
				pre.textContent = JSON.stringify(
					{
						cls: cell.className,
						borderColor: cs.borderTopColor,
						borderWidth: cs.borderTopWidth,
						opacity: cs.opacity,
						background: cs.backgroundColor,
						weekCount: document.querySelectorAll(".is-current-week").length,
						all
					},
					null,
					2
				);
			} else {
				pre.textContent = "no .is-out cell";
			}
			document.body.appendChild(pre);
		}, 200);
	}
	if (params.get("projectprobe") === "list") {
		// 明细页顶部那一栏：合账数字、展开成员、明细行上的归属标记
		setTimeout(() => {
			const out: any = {};
			out.cards = document.querySelectorAll(".lg-project-card").length;
			out.name = document.querySelector(".lg-project-name")?.textContent;
			out.range = document.querySelector(".lg-project-range")?.textContent;
			out.money = document.querySelector(".lg-project-money")?.textContent;
			out.tag = document.querySelector(".lg-lnote-project")?.textContent;
			out.closedBodies = document.querySelectorAll(".lg-project-body").length;
			(document.querySelector(".lg-project-card-head") as HTMLElement | null)?.click();
			out.openRows = document.querySelectorAll(".lg-project-body .lg-project-entry").length;
			out.entries = [...document.querySelectorAll(".lg-project-entry-name")].map((n) => n.textContent);
			out.dates = [...document.querySelectorAll(".lg-project-entry-date")].map((n) => n.textContent);
			out.amts = [...document.querySelectorAll(".lg-project-entry-amt")].map((n) => n.textContent);
			const pre = document.createElement("pre");
			pre.id = "probe";
			pre.textContent = JSON.stringify(out);
			document.body.appendChild(pre);
		}, 300);
	}

	if (params.get("projectprobe") === "modal") {
		// 编辑事项：改报销要立刻反映在净支出上；移出成员、保存都要落回数据
		setTimeout(() => {
			plugin.openProject(data.projects[0]);
			setTimeout(() => {
				const out: any = {};
				out.title = document.querySelector(".modal-title")?.textContent;
				const inputs = [...document.querySelectorAll<HTMLInputElement>(".lg-modal-project input")];
				out.values = inputs.map((i) => i.value);
				out.rows = document.querySelectorAll(".lg-project-row").length;
				out.total = document.querySelector(".lg-project-total")?.textContent;
				const num = document.querySelector<HTMLInputElement>(".lg-project-refund input[type=number]");
				if (num) {
					num.value = "600";
					num.dispatchEvent(new Event("input"));
				}
				out.totalRefund = document.querySelector(".lg-project-total")?.textContent;
				(document.querySelector(".lg-project-row .lg-link-btn") as HTMLElement | null)?.click();
				out.rowsAfterRemove = document.querySelectorAll(".lg-project-row").length;
				out.totalAfterRemove = document.querySelector(".lg-project-total")?.textContent;
				const save = [...document.querySelectorAll<HTMLElement>(".lg-modal-project .lg-btn")].find((b) => (b.textContent || "").trim() === "保存");
				save?.click();
				out.saved = {
					refund: data.projects[0].refund,
					members: data.projects[0].entryIds.length,
					closed: !document.querySelector(".lg-modal-project")
				};
				const pre = document.createElement("pre");
				pre.id = "probe";
				pre.textContent = JSON.stringify(out);
				document.body.appendChild(pre);
			}, 200);
		}, 250);
	}

	if (params.get("projectprobe") === "pick") {
		// 右键「归到事项」：挑一件已有的事，记录从原来的地方挪过来，不复制
		setTimeout(() => {
			const entry = data.entries.find((e: any) => !store.projectOfEntry(e.id))!;
			plugin.openProjectPicker(entry);
			setTimeout(() => {
				const out: any = {};
				out.title = document.querySelector(".modal-title")?.textContent;
				const rows = [...document.querySelectorAll<HTMLElement>(".lg-modal-project-pick .lg-pick-row")];
				out.rows = rows.length;
				out.rowText = rows[0]?.textContent;
				out.before = store.projectOfEntry(entry.id)?.name || null;
				rows[0]?.click();
				out.after = store.projectOfEntry(entry.id)?.name || null;
				out.members = data.projects[0].entryIds.length;
				out.closed = !document.querySelector(".lg-modal-project-pick");
				const pre = document.createElement("pre");
				pre.id = "probe";
				pre.textContent = JSON.stringify(out);
				document.body.appendChild(pre);
			}, 150);
		}, 250);
	}

	if (params.get("projectprobe") === "new") {
		// 从一笔记录进来新建：名字先用这笔的名字，保存后它就归过去了
		setTimeout(() => {
			const entry = data.entries.find((e: any) => e.id === "e-tooth-1")!;
			new ProjectModal({} as any, plugin, undefined, entry).open();
			setTimeout(() => {
				const out: any = {};
				const name = document.querySelector<HTMLInputElement>(".lg-modal-project input[type=text]");
				out.name = name?.value;
				out.rows = document.querySelectorAll(".lg-project-row").length;
				out.total = document.querySelector(".lg-project-total")?.textContent;
				const ok = [...document.querySelectorAll<HTMLElement>(".lg-modal-project .lg-btn")].find((b) => (b.textContent || "").trim() === "建好");
				ok?.click();
				const made = (data.projects || []).find((p: any) => p.name === "牙科拍片");
				out.made = made ? made.entryIds : null;
				out.movedFromOld = data.projects[0].entryIds.includes("e-tooth-1");
				const pre = document.createElement("pre");
				pre.id = "probe";
				pre.textContent = JSON.stringify(out);
				document.body.appendChild(pre);
			}, 200);
		}, 250);
	}

}

void main();











