import { resolveUiLang } from "./i18n";
import type { Account, Activity, Category, Habit, LedgerData, LedgerSettings, MarkDef } from "./types";

export const EXPENSE_CATEGORIES: Omit<Category, "kind">[] = [
	{ id: "c-food", name: "餐饮", color: "#E8836B", icon: "🍜" },
	{ id: "c-transport", name: "交通", color: "#5B9BD5", icon: "🚌" },
	{ id: "c-shopping", name: "购物", color: "#C77DBB", icon: "🛍️" },
	{ id: "c-daily", name: "日用", color: "#E0B44A", icon: "🧻" },
	{ id: "c-house", name: "住房", color: "#8E7CC3", icon: "🏠" },
	{ id: "c-fun", name: "娱乐", color: "#4FB3A8", icon: "🎮" },
	{ id: "c-health", name: "医疗", color: "#E06C75", icon: "💊" },
	{ id: "c-study", name: "学习", color: "#6FA8DC", icon: "📚" },
	{ id: "c-gift", name: "人情", color: "#D98BA0", icon: "🎁" },
	{ id: "c-travel", name: "旅行", color: "#52A675", icon: "✈️" },
	{ id: "c-phone", name: "通讯", color: "#7F8C9B", icon: "📱" },
	{ id: "c-other", name: "其他", color: "#9AA0A6", icon: "✨" }
];

export const INCOME_CATEGORIES: Omit<Category, "kind">[] = [
	{ id: "i-salary", name: "工资", color: "#3FA37A", icon: "💰" },
	{ id: "i-bonus", name: "奖金", color: "#56B98C", icon: "🎯" },
	{ id: "i-invest", name: "理财", color: "#4E9A9A", icon: "📈" },
	{ id: "i-parttime", name: "兼职", color: "#7AA6C2", icon: "🧩", extra: true },
	// 出差补贴：买了「出差报销单」模块的人选这一项就直接开单子；
	// 没买的（或不想开单的）照常当一笔普通收入记，不影响什么
	{ id: "i-trip", name: "出差", color: "#8A7FD6", icon: "🧳" },
	{ id: "i-gift", name: "红包", color: "#D98BA0", icon: "🧧" },
	{ id: "i-other", name: "其他收入", color: "#9AA0A6", icon: "✨" }
];

/**
 * 默认运动项目。kind 决定它归在「无氧 / 有氧 / 球类」哪一栏，
 * 也决定统计页里的颜色。可以自己加，改名不影响已有打卡。
 */
/** 头三个习惯只是起个示范，删光了不会再长回来 */
export const DEFAULT_HABITS: Habit[] = [
	{ id: "h-water", name: "喝够水", icon: "💧" },
	{ id: "h-sleep", name: "早点睡", icon: "🌙" },
	{ id: "h-read", name: "看书", icon: "📖" }
];

export const DEFAULT_ACTIVITIES: Activity[] = [
	{ id: "w-strength", name: "力量训练", kind: "strength", icon: "🏋️" },
	{ id: "w-dumbbell", name: "哑铃课", kind: "strength", icon: "🏋️" },
	{ id: "w-machine", name: "器械", kind: "strength", icon: "⚙️" },
	{ id: "w-core", name: "核心", kind: "strength", icon: "🧗" },
	{ id: "w-treadmill", name: "爬坡", kind: "cardio", icon: "🏃" },
	{ id: "w-swim", name: "游泳", kind: "cardio", icon: "🏊" },
	{ id: "w-run", name: "跑步", kind: "cardio", icon: "👟" },
	{ id: "w-bike", name: "单车", kind: "cardio", icon: "🚴" },
	{ id: "w-tennis", name: "网球", kind: "ball", icon: "🎾" },
	{ id: "w-badminton", name: "羽毛球", kind: "ball", icon: "🏸" },
	{ id: "w-basketball", name: "篮球", kind: "ball", icon: "🏀" },
	{ id: "w-walk", name: "散步", kind: "other", icon: "🚶" },
	{ id: "w-yoga", name: "瑜伽", kind: "other", icon: "🧘" }
];

export const ACTIVITY_KIND_LABEL: Record<Activity["kind"], string> = {
	strength: "无氧",
	cardio: "有氧",
	ball: "球类",
	other: "其他"
};

export const ACTIVITY_KIND_COLOR: Record<Activity["kind"], string> = {
	strength: "#A8563A",
	cardio: "#3E7F6B",
	ball: "#C08A2E",
	other: "#7F8C9B"
};

/**
 * 默认的「放钱的地方」：左边那栏是卡里的钱，右边那栏是投出去的那部分。
 *
 * 投资账户不是额外的一笔 —— 它就在某张卡里，所以快照合计只加卡，
 * 投资那组只用来算「投了多少、涨了多少」。
 */
export const DEFAULT_ACCOUNTS: Omit<Account, "createdAt">[] = [
	{ id: "a-boc", name: "中行", icon: "🏦" },
	{ id: "a-alipay", name: "支付宝", icon: "💙" },
	{ id: "a-tmall", name: "天猫", icon: "🛍️" },
	{ id: "a-other", name: "其他", icon: "✨" },
	{ id: "a-gold-fund", name: "黄金基金", icon: "🥇", invest: true },
	{ id: "a-alipay-gold", name: "支付宝积存", icon: "🪙", invest: true },
	{ id: "a-jd-gold", name: "京东积存金", icon: "📦", invest: true },
	{ id: "a-fund", name: "基金", icon: "📈", invest: true }
];

export const DEFAULT_SETTINGS: LedgerSettings = {
	currency: "¥",
	weekStart: 1,
	defaultBudget: 0,
	decimal: 2,
	showIncomeInCalendar: true,
	dailyBudgetHint: true,
	markHomeCount: 3,
	subSoonDays: 7,
	// 亏损默认关：多数人记账不需要「这笔亏了多少」；要用的人在设置里开
	lossOn: false,
	// 默认也不进预算：先开亏损，再决定要不要让它占预算 —— 两个都从关开始
	lossInBudget: false,
	travelPerDay: 180,
	// 补贴天数默认按自然日数；改成 workday 就只数周一到周五
	travelDayMode: "natural",
	goals: {},
	marks: defaultMarks()
};

/**
 * 内置的两个记号。id 必须保持 "bad" / "lucky" ——
 * 老账本里的 entry.mark 存的就是这两个字符串，换了 id 历史记录就对不上了。
 *
 * 每次调用都给一份新的：设置对象里存的是会被就地改写的数组，
 * 共用同一份会让「新增一个记号」悄悄改到默认值上。
 */
export function defaultMarks(lang?: "zh" | "en"): MarkDef[] {
	const en = (lang ?? resolveUiLang()) === "en";
	return [
		{
			id: "bad",
			name: en ? "Bad spending" : "糟糕的支出",
			icon: "💸",
			kind: "expense",
			pinned: true,
			builtin: true
		},
		{
			id: "lucky",
			name: en ? "Lucky money" : "好运多多",
			icon: "🍀",
			kind: "income",
			pinned: true,
			builtin: true
		}
	];
}

/**
 * 4 = 存储格式改成「一条记录一行」的紧凑 JSON。
 * 旧文件是 JSON.stringify(x, null, 2)，2000 条记录会撑到 2 万多行，
 * 用户点开账本.md 会把 Obsidian 卡死。升版本号可以让插件在下次启动时
 * 自动备份 + 重写成紧凑格式。
 *
 * 5 = 大件换成「计价基准 + 使用区间」的新结构，并新增运动打卡、习惯、日签。
 * 老的大件只有 {entryId, retiredAt}，升级时补成日历天基准，语义不变。
 *
 * 6 = 新增「储蓄快照」和「放钱的地方」。老账本没有这两层，
 * 升级时建一份默认账户，快照留空 —— 不会凭空多出余额。
 *
 * 8 = 物品（比单价）加分类。老账本读进来是一张空分类表，已有物品先算「未分类」，
 * 不会替人瞎猜「猫粮属于宠物」。
 *
 * 9 = 物品可以对上一条支出的某一项明细。老记录没有这一格，仍然算「对整笔支出」，
 * 语义不变；只是分项买的东西现在能一项一项比单价了。
 *
 * 10 = 单位挪到物品分类上（猫粮按 g、水乳按 ml）。老账本升级时按每一类最近一次
 * 记过的单位补上，记录本身的单位原样留着 —— 历史单价不会因为升级就变。
 *
 * 11 = 新增「项目」：跨天的几笔支出归成一件事，报销记在项目上而不是记一笔收入。
 * 老账本没有这一层，读进来是空表。
 *
 * 12 = 新增「出差报销单」：一张单子里有多段行程、垫付的交通住宿、到账的收入。
 * 报销到账后垫付核销、只把补贴算收入。老账本没有这一层，读进来是空表，
 * 统计口径一分不变（没有单子就没有核销）。
 *
 * 14 = 收入分类里补一个「出差」（补贴、报销差额都往这儿记）。老账本升级时补上，
 * 已经有同名 / 同 id 的不重复加；删过的人下次也不会被硬塞回来。
 */
export const DATA_VERSION = 15;

/**
 * 新装用户看到的默认名字。英文界面下给英文，中文界面原样 ——
 * 只是「初始值」，已有账本里的名字是用户数据，一律不动。
 */
const DEFAULT_NAME_EN: Record<string, string> = {
	餐饮: "Food",
	交通: "Transport",
	购物: "Shopping",
	日用: "Daily",
	住房: "Housing",
	娱乐: "Fun",
	医疗: "Health",
	学习: "Learning",
	人情: "Gifts",
	旅行: "Travel",
	通讯: "Phone",
	其他: "Other",
	工资: "Salary",
	奖金: "Bonus",
	理财: "Investing",
	兼职: "Side job",
	出差: "Business trip",
	红包: "Red packet",
	其他收入: "Other income",
	喝够水: "Drink water",
	早点睡: "Sleep early",
	看书: "Read",
	力量训练: "Weights",
	哑铃课: "Dumbbells",
	器械: "Machines",
	核心: "Core",
	爬坡: "Incline walk",
	游泳: "Swim",
	跑步: "Run",
	单车: "Cycle",
	网球: "Tennis",
	羽毛球: "Badminton",
	篮球: "Basketball",
	散步: "Walk",
	瑜伽: "Yoga",
	中行: "BOC",
	支付宝: "Alipay",
	天猫: "Tmall",
	黄金基金: "Gold fund",
	支付宝积存: "Alipay gold",
	京东积存金: "JD gold",
	基金: "Funds"
};

function nameForDefault(name: string): string {
	return resolveUiLang() === "en" ? DEFAULT_NAME_EN[name] ?? name : name;
}

/** 复制一份并把 name 换成当前界面语言的默认名 */
function localizeDefaults<T extends { name: string }>(list: T[]): T[] {
	return list.map((x) => ({ ...x, name: nameForDefault(x.name) }));
}

export function createDefaultData(): LedgerData {
	return {
		version: DATA_VERSION,
		entries: [],
		categories: localizeDefaults([
			...EXPENSE_CATEGORIES.map((c) => ({ ...c, kind: "expense" as const })),
			...INCOME_CATEGORIES.map((c) => ({ ...c, kind: "income" as const }))
		]),
		budgets: {},
		budgetNotes: {},
		budgetSkip: {},
		services: [],
		projects: [],
		trips: [],
		activities: localizeDefaults(DEFAULT_ACTIVITIES),
		workouts: [],
		attributableEntryIds: [],
		cards: [],
		accounts: DEFAULT_ACCOUNTS.map((a) => ({ ...a, name: nameForDefault(a.name), createdAt: Date.now() })),
		savings: [],
		goods: [],
		goodsCategories: [],
		habits: localizeDefaults(DEFAULT_HABITS),
		habitLogs: [],
		daily: [],
		customFields: [],
		// 记号是会被就地改写的数组，必须单独给一份，不能和 DEFAULT_SETTINGS 共用
		settings: { ...DEFAULT_SETTINGS, marks: defaultMarks() }
	};
}
