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
import { accessState, moduleSince, PRICE_ALL } from "../license";
import { uiCanUse } from "../paid-lock";
import { isPaidModule, MODULE_BY_ID } from "../modules";
import type FinanceLedgerPlugin from "../main";

export function licenseGate(c: HTMLElement, plugin: FinanceLedgerPlugin, moduleId?: string): boolean {
	// 免费模块、或者没说要查哪个模块：直接放行
	if (!moduleId || !isPaidModule(moduleId)) return true;

	const st = accessState(plugin.settings.licenseKey, plugin.settings.trialStart);
	if (uiCanUse(moduleId, plugin, st)) return true;

	const name = t(MODULE_BY_ID.get(moduleId)?.label ?? "");
	c.empty();
	c.addClass("lg-locked");

	const box = c.createDiv({ cls: "lg-locked-box" });
	// 码是真的，只是这个模块比码新（比如拿 2.x 的码去开 3.0 新增的模块）：
	// 别写「还没解锁」，会让人以为得重新填码
	if (st.info && Number(st.info.m) < moduleSince(moduleId)) {
		box.createDiv({
			cls: "lg-locked-title",
			text: t("「{name}」是 {v}.x 新加的", { name, v: String(moduleSince(moduleId)) })
		});
		box.createDiv({
			cls: "lg-locked-desc",
			text: t("你的码是 {m}.x 签的：原来那几个模块照旧能用，更新也不用来回填码；想用这个新模块，换一枚新码就行。", {
				m: String(st.info.m)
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
				"五个全开 ¥{all}，一次买断、不订阅，以后更新加的新功能都包含，不用重新填码。到小红书搜「今日喝什么粥」私信我下单，买完把邮箱发我，码回你小红书私信。",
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


