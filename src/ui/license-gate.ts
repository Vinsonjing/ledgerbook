/**
 * 整插件共用的「先看授权」闸门。
 *
 * 现在是全付费：没授权码就一个视图也不给进（设置页除外 —— 不然你连码都没地方填）。
 * 但 LICENSE_ENFORCE 仍是 false，所以这道闸门现在整个是放行的；开卖那天
 * 把那一行改成 true，八个视图会同时变成同一张提示卡，不用改每个视图的逻辑。
 *
 * 返回 true = 放行，false = 已经画好提示、调用方直接 return。
 */
import { t } from "../i18n";
import { licenseState } from "../license";
import type FinanceLedgerPlugin from "../main";

export function licenseGate(c: HTMLElement, plugin: FinanceLedgerPlugin): boolean {
	const st = licenseState(plugin.settings.licenseKey);
	if (st.active) return true;

	c.empty();
	c.addClass("lg-locked");

	const box = c.createDiv({ cls: "lg-locked-box" });
	box.createDiv({ cls: "lg-locked-title", text: t("需要授权码") });
	box.createDiv({
		cls: "lg-locked-desc",
		text: t("这个插件是一次买断的。在设置里填上授权码就能用，校验在本地做，插件不联网。")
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
