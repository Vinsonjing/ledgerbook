/**
 * 付费模块的三道闸 —— 故意写成三种不同形状，互不调用。
 *
 * 为什么这么写：进 Obsidian 官方目录必须交可读代码（政策禁止混淆），
 * 所以本地能做的不是「挡住」，而是「让破解变贵」。一道 `if (true)` 就能全解锁
 * 那种写法，谁看都会想改。这里把判定拆到界面、渲染、动作三层，
 * 每层取数路径都不一样：
 *
 *   uiCanUse      走 accessState —— 决定「这个入口能不能开」
 *   viewCanUse    直接 verifyLicense —— 决定「这块要不要画出来」
 *   actionCanUse  走 licenseState + unlockedOf —— 决定「这个动作要不要执行」
 *
 * 改一处只放行一层：界面开了，视图照样不画；视图画了，动作照样被拒。
 * 不是不可破，是把「一行」变成「几处、每处形状还不一样」。
 *
 * 语义必须和 moduleUnlocked 完全一致（试用期、预览模式、拉黑、老码），
 * 否则用户会看到「入口能点但一片空白」这种鬼状态。tests/paid-lock.test.ts 逐条对拍。
 */
import {
	accessState,
	LICENSE_ENFORCE,
	licenseState,
	moduleUnlocked,
	staleOf,
	trialDaysLeft,
	unlockedOf
} from "./license";
import type { AccessState } from "./license";

type HasSettings = { settings: { licenseKey?: string; trialStart?: string } };

/** 第一道：界面层。入口开不开（历史口径，保持不动） */
export function uiCanUse(id: string, plugin: HasSettings, acc?: AccessState): boolean {
	const st = acc ?? accessState(plugin.settings.licenseKey, plugin.settings.trialStart);
	return moduleUnlocked(st, id);
}

/** 第二道：渲染层。不碰 accessState，自己把码验一遍再判 */
export function viewCanUse(id: string, plugin: HasSettings): boolean {
	if (!LICENSE_ENFORCE) return true;
	const info = licenseState(plugin.settings.licenseKey).info;
	if (info) {
		// 有码就只认码，不再拿试用兜底 —— 被拉黑的、码比模块旧的，都该是关着的
		if (staleOf(info)) return false;
		const set = unlockedOf(info);
		return set === "all" || set.indexOf(id) >= 0;
	}
	return trialDaysLeft(plugin.settings.trialStart) > 0;
}

/** 第三道：动作层。写数据之前问一句，锁着就别写 */
export function actionCanUse(id: string, plugin: HasSettings): boolean {
	if (!LICENSE_ENFORCE) return true;
	const info = licenseState(plugin.settings.licenseKey).info;
	if (info) {
		if (staleOf(info)) return false;
		const set = unlockedOf(info);
		if (set === "all") return true;
		// 用 some 而不是 includes，和上面那道不共用同一个数组方法：形状不同才要多改一处
		return set.some((m) => m === id);
	}
	return trialDaysLeft(plugin.settings.trialStart) > 0;
}
