/**
 * 示例账本：第一次装插件、账本还是空的时候，塞几条「今天的」记录进去。
 *
 * 为什么一定要按今天算日期：示例如果写死在某个固定月份，用户装的时候正在看别的月，
 * 打开一片空白，反而以为插件坏了。所以这里所有日期都从 todayISO() 往前推，
 * 并且不早于本月 1 号 —— 打开就是当前月，日历上今天就有东西。
 *
 * 所有示例记录的 id 都带 `demo-` 前缀，清空只删这些，绝不动用户自己记的。
 */
import type { LedgerStore } from "./store";
import type { EntryInput } from "./store";
import { todayISO } from "./utils";

export const DEMO_PREFIX = "demo-";

export function hasDemo(store: LedgerStore): boolean {
	return store.data.entries.some((e) => e.id.startsWith(DEMO_PREFIX));
}

export function clearDemo(store: LedgerStore): number {
	const ids = store.data.entries.filter((e) => e.id.startsWith(DEMO_PREFIX)).map((e) => e.id);
	if (!ids.length) return 0;
	store.deleteMany(ids);
	return ids.length;
}

/**
 * 当前月里往前推 n 天，但不越过 1 号。
 *
 * 装插件那天如果是月初，往前推会全挤在 1 号上，日历看着像一坨。
 * 所以撞车的时候往后顺延到还没用过的日子 —— 宁可有一两条落在「未来几天」，
 * 也胜过把八条记录叠成一天。反正是示例，横幅里也写明了。
 */
function spreadDates(monthKey: string, days: number[], dayCount: number): string[] {
	const today = todayISO();
	const isThisMonth = today.slice(0, 7) === monthKey;
	const todayDay = isThisMonth ? Number(today.slice(8, 10)) : 1;
	const used = new Set<number>();
	const out: string[] = [];
	for (const back of days) {
		let d = Math.max(1, todayDay - back);
		while (used.has(d) && d < Math.min(dayCount, todayDay + 6)) d++;
		if (used.has(d)) {
			d = Math.max(1, todayDay - back);
			while (used.has(d) && d < dayCount) d++;
		}
		used.add(d);
		out.push(`${monthKey}-${String(d).padStart(2, "0")}`);
	}
	return out;
}

/**
 * 塞示例数据，返回塞了几条。
 * 只在「没有示例、也没有真实记录」时由首装引导调用，重复调用会覆盖同 id 的记录。
 */
export function seedDemo(store: LedgerStore): number {
	const inputs = demoInputs();
	store.addEntries(inputs);
	return inputs.length;
}

/** 示例记录本身：日期全按今天推，纯粹给预览和测试复用 */
export function demoInputs(): EntryInput[] {
	const key = todayISO().slice(0, 7);
	const dates = spreadDates(key, [0, 0, 1, 2, 4, 6, 8], 31);
	const [today, today2, back1, back2, back4, back6, back8] = dates;

	return [
		{
			id: `${DEMO_PREFIX}1`,
			kind: "expense" as const,
			categoryId: "c-food",
			amount: 12,
			date: today,
			note: "早饭：豆浆油条",
			memo: "示例：点一下这条可以改任何字段"
		},
		{
			id: `${DEMO_PREFIX}2`,
			kind: "expense" as const,
			categoryId: "c-transport",
			amount: 6,
			date: today2,
			note: "地铁"
		},
		{
			id: `${DEMO_PREFIX}3`,
			kind: "expense" as const,
			categoryId: "c-food",
			amount: 26,
			date: back1,
			note: "下午茶",
			items: [
				{ note: "美式", amount: 18 },
				{ note: "可颂", amount: 8 }
			],
			memo: "示例：一条记录里攒几个小项，日历只算一次"
		},
		{
			id: `${DEMO_PREFIX}4`,
			kind: "expense" as const,
			categoryId: "c-daily",
			amount: 86.5,
			date: back2,
			note: "超市"
		},
		{
			id: `${DEMO_PREFIX}5`,
			kind: "expense" as const,
			categoryId: "c-shopping",
			amount: 129,
			date: back4,
			note: "猫粮 2kg"
		},
		{
			id: `${DEMO_PREFIX}6`,
			kind: "expense" as const,
			categoryId: "c-fun",
			amount: 25,
			date: back6,
			note: "视频会员",
			sub: "month" as const,
			memo: "示例：标成订阅，月视图右侧会盯着下次扣款"
		},
		{
			id: `${DEMO_PREFIX}7`,
			kind: "expense" as const,
			categoryId: "c-fun",
			amount: 45,
			date: back8,
			note: "电影票"
		},
		{
			id: `${DEMO_PREFIX}8`,
			kind: "income" as const,
			categoryId: "i-salary",
			amount: 12000,
			date: key,
			note: "工资"
		}
	];
}
