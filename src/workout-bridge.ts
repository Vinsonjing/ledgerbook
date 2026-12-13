import type { LedgerData, Workout } from "./types";

/**
 * 训练打卡已经搬到「训练日志」（fit-log）插件了。
 *
 * 但账本还有一个地方真的要它：大件按「活跃天」算均价时分母就是打卡天数，
 * 健身房年卡 ¥2980 除以你实际去的 51 天，那个 51 只能从训练记录里来。
 *
 * 所以这里留一个只读的接入口子：
 * - fit-log 装着、并且已经有数据 → 用它
 * - 没装 / 还没迁移 → 用账本文件里那份老记录（历史不会因为搬家而消失）
 *
 * 账本自己不再写 workouts，读到什么就是什么。
 */
let external: Workout[] | null = null;

export function setExternalWorkouts(list: Workout[] | null): void {
	external = list && list.length ? list : null;
}

export function hasExternalWorkouts(): boolean {
	return !!external;
}

export function allWorkouts(data: LedgerData): Workout[] {
	return external ?? data.workouts;
}
