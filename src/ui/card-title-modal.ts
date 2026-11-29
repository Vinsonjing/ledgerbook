import { App, Modal, Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { CardKey, CardLabel } from "../types";
import { clear, el } from "./dom";
import { closeIconPicker, openIconPicker } from "./icon-picker";
import { t } from "../i18n";

/**
 * 首页卡片的默认名字。
 *
 * 只在这里定义一次：渲染时「用户改过的」优先，没改的用这里的值 ——
 * 这样升级时改了默认名字，没自定义过的用户也能跟着更新。
 */
export const CARD_DEFAULTS: Record<CardKey, Required<CardLabel>> = {
	goal: { title: "年度目标", icon: "🎯" },
	service: { title: "大物", icon: "🧰" },
	bad: { title: "糟糕的支出", icon: "💸" },
	lucky: { title: "好运多多", icon: "🍀" }
};

export function cardLabel(plugin: FinanceLedgerPlugin, key: CardKey): Required<CardLabel> {
	const saved = plugin.store.data.settings.cards?.[key];
	const def = CARD_DEFAULTS[key];
	return {
		title: (saved?.title || "").trim() || t(def.title),
		icon: (saved?.icon || "").trim() || def.icon
	};
}

/**
 * 改一张卡片的标题和图标。
 *
 * 卡片上的铅笔进这里，改完立刻回写并重画首页 —— 不跳设置页，
 * 和「分类」那一套是同一个原则：名字这种东西应该能在看见它的地方改。
 */
export class CardTitleModal extends Modal {
	private icon: string;
	private title: string;

	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private key: CardKey,
		private onDone?: () => void,
		private opts: { withYear?: number } = {}
	) {
		super(app);
		const cur = cardLabel(plugin, key);
		this.icon = cur.icon;
		this.title = cur.title;
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.titleEl.setText(t("卡片标题"));

		const lead = el("div", {
			cls: "lg-field-note",
			text: this.opts.withYear
				? t("标题前面会自动带上 {year}，这里只写后半句。", { year: this.opts.withYear ?? 0 })
				: "这张卡片叫什么，由你定。"
		});
		this.contentEl.appendChild(lead);

		const row = el("div", { cls: "lg-card-title-row" });

		const ico = el("button", { cls: "lg-set-ico", attr: { type: "button", title: "换图标" }, text: this.icon });
		ico.addEventListener("click", (ev) => {
			ev.preventDefault();
			openIconPicker(ico, this.icon, (icon) => {
				this.icon = icon || this.icon;
				ico.setText(this.icon);
			});
		});

		const input = el("input", { cls: "lg-input", attr: { type: "text", placeholder: CARD_DEFAULTS[this.key].title } }) as HTMLInputElement;
		input.value = this.title;
		input.addEventListener("input", () => (this.title = input.value));

		row.appendChild(ico);
		row.appendChild(input);
		this.contentEl.appendChild(row);

		const actions = el("div", { cls: "lg-modal-footer" });
		const reset = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: t("恢复默认") });
		reset.addEventListener("click", () => {
			const def = CARD_DEFAULTS[this.key];
			this.icon = def.icon;
			this.title = def.title;
			ico.setText(this.icon);
			input.value = this.title;
		});
		const save = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: t("保存") });
		save.addEventListener("click", () => {
			const title = this.title.trim();
			const def = CARD_DEFAULTS[this.key];
			// 空标题 / 默认图标都不写盘：存下来只会变成「以后想改默认也改不动」
			const patch: CardLabel = {
				title: title && title !== def.title ? title : undefined,
				icon: this.icon && this.icon !== def.icon ? this.icon : undefined
			};
			this.plugin.store.setCardLabel(this.key, patch);
			this.close();
			this.onDone?.();
		});
		actions.appendChild(reset);
		actions.appendChild(save);
		this.contentEl.appendChild(actions);

		window.setTimeout(() => input.focus(), 20);
	}

	onClose(): void {
		clear(this.contentEl);
		closeIconPicker();
	}
}


