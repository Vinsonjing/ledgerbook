/**
 * 模块登记表：一个模块 = 一块看得见的功能。
 *
 * 为什么要有这张表：
 * 插件已经长到九个视图，再往下加，工具栏会挤成一条地铁线路图。让用户自己挑
 * 「我只要记账」还是「我要连订阅、储值卡、大件摊销一起管」，比替他决定更好。
 *
 * 这张表同时是**收费结构的唯一出处**：每个模块标一个 tier，以后要改免费/付费，
 * 只动这里一行，不用去设置页、工具栏、命令面板各处追。
 *
 * 三条约定：
 * 1. 新增功能时先来这张表登记，再写界面 —— 没登记的模块拿不到开关。
 * 2. `locked` 的模块关不掉（月视图就是账本本身，关了等于插件没装）。
 * 3. tier 只决定「标签上写免费还是付费」，**不做功能封锁**。真要锁的时候，
 *    在 FEATURE 里加一道校验；现在还没有授权体系，别提前把功能关成残废。
 */
import {
	VIEW_TYPE_GOODS,
	VIEW_TYPE_LIST,
	VIEW_TYPE_MONTH,
	VIEW_TYPE_SAVING,
	VIEW_TYPE_SERVICE,
	VIEW_TYPE_STATS,
	VIEW_TYPE_TRAIN,
	VIEW_TYPE_TRIP,
	VIEW_TYPE_YEAR
} from "./constants";

export type ModuleTier = "free" | "paid";

/** 设置页里的分组：记账、看账、重度工具、可选扩展 */
export type ModuleGroup = "daily" | "review" | "pro" | "extra";

export interface ModuleDef {
	id: string;
	/** 中文名（走 t()） */
	label: string;
	/** 一句话说清「打开后你会看到什么」 */
	desc: string;
	group: ModuleGroup;
	tier: ModuleTier;
	/** 关不掉的模块 */
	locked?: boolean;
	/** 这个模块拥有的视图类型：关掉后这些视图不再从页签 / 命令进入 */
	views?: string[];
	/** 主工具栏上的页签 key */
	tab?: string;
	/** 默认开启（不写 = 开） */
	defaultOn?: boolean;
}

export const MODULES: ModuleDef[] = [
	{
		id: "month",
		label: "月视图",
		desc: "按月记账的主界面：日历、本月四张卡片、点某一天直接记一笔。",
		group: "daily",
		tier: "free",
		locked: true,
		views: [VIEW_TYPE_MONTH],
		tab: "month"
	},
	{
		id: "list",
		label: "明细",
		desc: "全部记录摊在一页，可筛选、可批量改、可跨月调整日期。",
		group: "daily",
		tier: "free",
		views: [VIEW_TYPE_LIST],
		tab: "list"
	},
	{
		id: "year",
		label: "年度汇总",
		desc: "一年的收入、支出、结余按月排开，看趋势用。",
		group: "review",
		tier: "free",
		views: [VIEW_TYPE_YEAR],
		tab: "year"
	},
	{
		id: "stats",
		label: "统计分析",
		desc: "分类占比、日均、对比上月，找「钱花在哪了」。",
		group: "review",
		tier: "free",
		views: [VIEW_TYPE_STATS],
		tab: "stats"
	},
	{
		id: "budget",
		label: "预算与年度结转",
		desc: "月预算、超支原因、把没花完的钱结转到下个月。",
		group: "pro",
		tier: "paid"
	},
	{
		id: "recur",
		label: "订阅与储值卡",
		desc: "每月自动扣的订阅、先充后用的储值卡，在月历右侧盯着余额和到期。",
		group: "pro",
		tier: "paid"
	},
	{
		id: "service",
		label: "大件摊销",
		desc: "耐用品折成「每天多少钱」，三种摊法：按天、按打卡天、按使用次数。",
		group: "pro",
		tier: "paid",
		views: [VIEW_TYPE_SERVICE]
	},
	{
		id: "goods",
		label: "物品比价",
		desc: "猫粮、水乳、纸巾这类消耗品，折成同单位单价，和上次买的比。",
		group: "pro",
		tier: "paid",
		views: [VIEW_TYPE_GOODS],
		tab: "goods"
	},
	{
		id: "trip",
		label: "出差报销单",
		desc: "一次行程的垫付、补贴、到账归到一张单子里，算清还差多少没报。",
		group: "pro",
		tier: "paid",
		views: [VIEW_TYPE_TRIP]
	},
	{
		id: "saving",
		label: "储蓄快照",
		desc: "每月抄一次余额，看攒钱曲线和投资的涨跌。",
		group: "pro",
		tier: "paid",
		views: [VIEW_TYPE_SAVING],
		tab: "saving"
	},
	{
		id: "train",
		label: "训练联动",
		desc: "读「生活日志」的打卡天数，给大件按活跃天算均价用。装了那个插件再开。",
		group: "extra",
		tier: "free",
		views: [VIEW_TYPE_TRAIN],
		defaultOn: false
	}
];

export const MODULE_BY_ID = new Map(MODULES.map((m) => [m.id, m]));

/** 页签 key → 模块 id（工具栏过滤用） */
export const TAB_MODULE: Record<string, string> = Object.fromEntries(
	MODULES.filter((m) => m.tab).map((m) => [m.tab as string, m.id])
);

/** 视图类型 → 模块 id（视图打开时校验用） */
export const VIEW_MODULE: Record<string, string> = Object.fromEntries(
	MODULES.flatMap((m) => (m.views || []).map((v) => [v, m.id] as [string, string]))
);

/**
 * 这个模块开着没。
 *
 * 没存过 = 用登记表里的默认值。这样以后加新模块，老用户不用手动打开一次
 * —— 免费模块默认开、付费模块默认关，靠 defaultOn 一个字段决定。
 */
export function moduleOn(modules: Record<string, boolean> | undefined, id: string): boolean {
	const def = MODULE_BY_ID.get(id);
	if (!def) return true;
	if (def.locked) return true;
	const v = modules?.[id];
	return typeof v === "boolean" ? v : def.defaultOn !== false;
}
