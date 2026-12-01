/**
 * 进阶模块的闸门（免费版不调用）。
 *
 * 现在的分法：记账核心（月视图、明细、记一笔、分类、导入）永远免费；
 * 年度、统计、预算、订阅储值卡、大件摊销、物品比价、出差报销、储蓄快照
 * 这八个是进阶模块 —— 装上后有 7 天全功能试用，到期要么填码，要么这些入口
 * 从界面里收起来（判断在 main.ts 的 moduleOn 里）。
 *
 * 这个函数是兜底：如果某个进阶视图的页签在试用到期前就开着，重开 Obsidian
 * 时它还会被恢复出来，这里负责画成一张说明卡，而不是白屏。
 *
 * 返回 true = 放行，false = 已经画好提示、调用方直接 return。
 */
import { t } from "../i18n";
import { accessState } from "../license";
import type FinanceLedgerPlugin from "../main";

export function licenseGate(c: HTMLElement, plugin: FinanceLedgerPlugin): boolean {
	const st = accessState(plugin.settings.licenseKey, plugin.settings.trialStart);
	if (st.allowed) return true;

	c.empty();
	c.addClass("lg-locked");

	const box = c.createDiv({ cls: "lg-locked-box" });
	box.createDiv({ cls: "lg-locked-title", text: t("这是进阶模块") });
	box.createDiv({
		cls: "lg-locked-desc",
		text: t("记账、明细、分类一直是免费的，你的记录一条都没动。年度、统计、预算、订阅、摊销、比价、出差、储蓄这八个模块要授权码。")
	});
	box.createDiv({
		cls: "lg-locked-buy",
		text: t("¥12 一次买断，永久可用。购买方式见插件说明页（设置 → 第三方插件 → Ledgerbook）。")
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
