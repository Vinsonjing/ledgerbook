/**
 * 模块登记表：一个模块 = 一块看得见的功能。
 *
 * 为什么要有这张表：
 * 插件已经长到九个视图，再往下加，工具栏会挤成一条地铁线路图。让用户自己挑
 * 「我只要记账」还是「我要连订阅、储值卡、大件摊销一起管」，比替他决定更好。
 *
 * 这张表管「谁看得见什么」：所有模块平权，没有再分免费/付费 ——
 * 整个插件一次买断，授权码在设置页里填，没激活时所有视图都是同一张提示。
 *
 * 三条约定：
 * 1. 新增功能时先来这张表登记，再写界面 —— 没登记的模块拿不到开关。
 * 2. `locked` 的模块关不掉（月视图就是账本本身，关了等于插件没装）。
 * 3. 模块开关只管「显不显示」，不管「收不收费」；收费只看 src/license.ts。
 */
import {
	VIEW_TYPE_GOODS,
	VIEW_TYPE_LIST,
	VIEW_TYPE_MONTH,
	VIEW_TYPE_SAVING,
	VIEW_TYPE_SERVICE,
	VIEW_TYPE_STATS,
	VIEW_TYPE_TRIP,
	VIEW_TYPE_YEAR
} from "./constants";
import { LITE } from "./edition";

/** 设置页里的分组：记账、看账、重度工具、可选扩展 */
export type ModuleGroup = "daily" | "review" | "pro";

export interface ModuleDef {
	id: string;
	/** 中文名（走 t()） */
	label: string;
	/** 一句话说清「打开后你会看到什么」 */
	desc: string;
	group: ModuleGroup;
	/** 关不掉的模块 */
	locked?: boolean;
	/** 进阶模块：没授权码时整个模块不出现（免费版只留记账） */
	paid?: boolean;
	/** 这个模块拥有的视图类型：关掉后这些视图不再从页签 / 命令进入 */
	views?: string[];
	/** 主工具栏上的页签 key */
	tab?: string;
	/** 默认开启（不写 = 开） */
	defaultOn?: boolean;
	/**
	 * 授权按哪一项算。不写 = 就是自己的 id。
	 *
	 * 订阅、储值卡、回收是三个开关、三块界面，但对买家来说仍然是「订阅那一块」
	 * 的授权 —— 一枚含 recur 的码应该三样全开。所以开关按 id 记，
	 * 权限按 perm 判，收费结构还是五个进阶模块不变。
	 */
	perm?: string;
}

export const MODULES: ModuleDef[] = [
	{
		id: "month",
		label: "月视图",
		desc: "按月记账的主界面：日历、本月四张卡片、点某一天直接记一笔。",
		group: "daily",
		locked: true,
		views: [VIEW_TYPE_MONTH],
		tab: "month"
	},
	{
		id: "list",
		label: "明细",
		desc: "全部记录摊在一页，可筛选、可批量改、可跨月调整日期。",
		group: "daily",
		views: [VIEW_TYPE_LIST],
		tab: "list"
	},
	{
		id: "year",
		label: "年度汇总",
		desc: "一年的收入、支出、结余按月排开，看趋势用。",
		group: "review",
		views: [VIEW_TYPE_YEAR],
		tab: "year"
	},
	{
		id: "stats",
		label: "统计分析",
		desc: "分类占比、日均、对比上月，找「钱花在哪了」。",
		group: "review",
		views: [VIEW_TYPE_STATS],
		tab: "stats"
	},
	{
		id: "saving",
		label: "储蓄快照",
		desc: "每月抄一次余额，看攒钱曲线和投资的涨跌。",
		group: "review",
		views: [VIEW_TYPE_SAVING],
		tab: "saving"
	},
	{
		id: "budget",
		paid: true,
		label: "预算与年度结转",
		desc: "月预算、超支原因、把没花完的钱结转到下个月。",
		group: "pro",
	},
	{
		id: "recur",
		paid: true,
		label: "订阅",
		desc: "每月 / 每年自动扣的会员：在月历右侧盯着续费日，折合每年多少钱。",
		group: "pro",
	},
	{
		id: "card",
		paid: true,
		perm: "recur",
		label: "储值卡",
		desc: "先充后用的卡（饭卡、公交卡、会员余额）：盯着余额、到期和每张卡花了多少。",
		group: "pro",
	},
	{
		id: "resale",
		paid: true,
		perm: "recur",
		label: "回收",
		desc: "买了以后还会卖掉的（相机、押金、卡带）：记账时勾「回收」，记着买价和能卖回多少。",
		group: "pro",
	},
	{
		id: "service",
		paid: true,
		label: "大件摊销",
		desc: "耐用品折成「每天多少钱」，按天或按次数摊，还能设回本线。",
		group: "pro",
		views: [VIEW_TYPE_SERVICE]
	},
	{
		id: "goods",
		paid: true,
		label: "物品比价",
		desc: "猫粮、水乳、纸巾这类消耗品，折成同单位单价，和上次买的比。",
		group: "pro",
		views: [VIEW_TYPE_GOODS],
		tab: "goods"
	},
	{
		id: "trip",
		paid: true,
		label: "出差报销单",
		desc: "一次行程的垫付、补贴、到账归到一张单子里，算清还差多少没报。",
		group: "pro",
		views: [VIEW_TYPE_TRIP]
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
 * 这个模块算不算「进阶」。记账、看账、储蓄都免费，剩五个靠授权码解锁。
 * 判断只看登记表，不看用户有没有买 —— 买没买是 license.ts 的事。
 */
export function isPaidModule(id: string): boolean {
	return MODULE_BY_ID.get(id)?.paid === true;
}

/**
 * 这个模块开着没。
 *
 * 没存过 = 用登记表里的默认值。这样以后加新模块，老用户不用手动打开一次
 * —— 默认全开，靠 defaultOn 一个字段决定。
 */
export function moduleOn(modules: Record<string, boolean> | undefined, id: string): boolean {
	const def = MODULE_BY_ID.get(id);
	if (!def) return true;
	if (def.locked) return true;
	// 免费版里进阶模块一律当作关着：月历上的预算条、储值卡、大件、出差统计
	// 全靠这一个判断收口，不用在每个视图里各写一遍 `!LITE`
	if (LITE && def.paid) return false;
	const v = modules?.[id];
	return typeof v === "boolean" ? v : def.defaultOn !== false;
}
