/**
 * 进阶模块的闸门（免费版不调用）。
 *
 * 现在的分法：记账核心（月视图、明细、记一笔、分类、导入）永远免费；
 * 预算、订阅储值卡、大件摊销、物品比价、出差报销这五个是进阶模块，
 * 每个 ¥2、五个合起来封顶 ¥10，一枚码可以只解锁其中几个。
 *
 * 这个函数是兜底：付费视图的页签如果在授权变化前就开着，重开 Obsidian 时
 * 它还会被恢复出来，这里负责画成一张说明卡，而不是白屏。
 *
 * 返回 true = 放行，false = 已经画好提示、调用方直接 return。
 */
import { t } from "../i18n";
import { accessState, moduleUnlocked, PRICE_ALL, PRICE_PER_MODULE } from "../license";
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
	box.createDiv({ cls: "lg-locked-title", text: t("「{name}」这个模块还没解锁", { name }) });
	box.createDiv({
		cls: "lg-locked-desc",
		text: t(
			"记账、明细、年度、统计、储蓄一直是免费的，你的记录一条都没动。预算、订阅储值卡、大件摊销、物品比价、出差报销这五个是进阶模块，可以只买你要的那一个。"
		)
	});
	box.createDiv({
		cls: "lg-locked-buy",
		text: t("单个 ¥{per}，五个全开 ¥{all}（一次买断，永久可用）。购买方式：小红书 / B 站搜「粥记 Cieu」私信我。", {
			per: String(PRICE_PER_MODULE),
			all: String(PRICE_ALL)
		})
	});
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
