/**
 * 进阶模块的闸门（免费版不调用）。
 *
 * 现在的分法：记账核心（月视图、明细、记一笔、分类、导入）永远免费；
 * 预算、订阅储值卡、大件摊销、物品比价、出差报销这五个是进阶模块，
 * ¥6.6 全包一次买断。先按模块拆着卖过一版（单个 ¥2、封顶 ¥10），
 * 2.16 起收回 —— 单模块定价让用户在「值不值 ¥2」上做的决策，比钱本身贵。
 *
 * 这个函数是兜底：付费视图的页签如果在授权变化前就开着，重开 Obsidian 时
 * 它还会被恢复出来，这里负责画成一张说明卡，而不是白屏。
 *
 * 返回 true = 放行，false = 已经画好提示、调用方直接 return。
 */
import { t } from "../i18n";
import { accessState, moduleUnlocked, LICENSE_MAJOR, PRICE_ALL } from "../license";
import { isPaidModule, MODULE_BY_ID } from "../modules";
import type FinanceLedgerPlugin from "../main";

export function licenseGate(c: HTMLElement, plugin: FinanceLedgerPlugin, moduleId?: string): boolean {
	// 免费模块、或者没说要查哪个模块：直接放行
	if (!moduleId || !isPaidModule(moduleId)) return true;

	const st = accessState(plugin.settings.licenseKey, plugin.settings.trialStart);
	if (moduleUnlocked(st, moduleId)) return true;

	const name = t(MODULE_BY_ID.get(moduleId)?.label ?? "");
	c.empty();
	c.addClass("lg-locked");

	const box = c.createDiv({ cls: "lg-locked-box" });
	// 码验过了但作废（旧大版本 / 被拉黑）：别写「还没解锁」，会让人以为没买
	if (st.reason === "outdated") {
		box.createDiv({ cls: "lg-locked-title", text: t("这枚码是 {m}.x 的", { m: String(st.info?.m ?? "") }) });
		box.createDiv({
			cls: "lg-locked-desc",
			text: t("当前版本是 {cur}.x，跨大版本的新功能要换新码。旧版本里照旧能用，数据一条没动。", {
				cur: String(LICENSE_MAJOR)
			})
		});
	} else if (st.reason === "revoked") {
		box.createDiv({ cls: "lg-locked-title", text: t("这枚码已停用") });
		box.createDiv({
			cls: "lg-locked-desc",
			text: t("记账、月视图、明细、年度、统计、储蓄照旧免费，数据一条没动。")
		});
	} else {
		box.createDiv({ cls: "lg-locked-title", text: t("「{name}」这个模块还没解锁", { name }) });
		box.createDiv({
			cls: "lg-locked-desc",
			text: t(
				"记账、明细、年度、统计、储蓄一直是免费的，你的记录一条都没动。预算、订阅储值卡、大件摊销、物品比价、出差报销这五个是进阶模块，一次全开。"
			)
		});
		box.createDiv({
			cls: "lg-locked-buy",
			text: t(
				"五个全开 ¥{all}，一次买断、不订阅，当前大版本内永久可用（跨大版本的新功能另需新码）。购买方式：小红书 / B 站搜「粥记 Cieu」私信我。",
				{ all: String(PRICE_ALL) }
			)
		});
	}
	const btn = box.createEl("button", { cls: "lg-locked-btn", text: t("去填授权码") });
	btn.addEventListener("click", () => openLicenseSettings(plugin));
	return false;
}

/** 跳到本插件的设置页（授权码输入框在「常规」最下面） */
export function openLicenseSettings(plugin: FinanceLedgerPlugin): void {
	const app = plugin.app as unknown as {
		setting?: { open?: () => void; openTabById?: (id: string) => void };
	};
	app.setting?.open?.();
	app.setting?.openTabById?.(plugin.manifest.id);
}
