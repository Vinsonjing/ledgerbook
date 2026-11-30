/**
 * 整插件共用的「先看授权」闸门。
 *
 * 现在是全付费，但有 7 天试用：装上就能用一周，到期才需要码。
 * 设置页永远不拦 —— 不然你连码都没地方填。
 *
 * 真正的判断在 license.ts 的 accessState 里（授权码 → 试用 → 拦截），
 * 这里只负责「把结果画成一张卡」。八个视图的 render 开头都调这一个函数。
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
	box.createDiv({ cls: "lg-locked-title", text: t("试用结束了") });
	box.createDiv({
		cls: "lg-locked-desc",
		text: t("这七天里记的东西一条都没动，还在这份账本里。填上授权码就能接着用，校验在本地做，插件不联网。")
	});
	box.createDiv({
		cls: "lg-locked-buy",
		text: t("还没有授权码？¥12 一次买断，购买方式见插件说明页（Settings → Community plugins → Ledgerbook）。")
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
