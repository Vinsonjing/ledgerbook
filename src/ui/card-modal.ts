import { App, Modal, Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { PrepaidCard } from "../types";
import { cardRows } from "../selectors";
import { fmtMoney, todayISO } from "../utils";
import { clear, el } from "./dom";

/**
 * 充值卡：买卡那一刻填一次，之后刷卡时从余额里扣。
 *
 * 这里**不会**生成一笔支出 —— 买 1500 的卡不是花了 1500，是现金变成了余额。
 * 真花钱是刷卡那次，所以弹窗底下特意写清楚，免得以为漏记了。
 */
export class CardModal extends Modal {
	private name = "";
	private icon = "";
	private purchasedAt = todayISO();
	private amount = "";
	private bonus = "";
	private expiresAt = "";
	private note = "";
	private hintEl!: HTMLElement;

	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private editing?: PrepaidCard
	) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-card");
		this.titleEl.setText(this.editing ? "改这张卡" : "新增充值");

		if (this.editing) {
			const c = this.editing;
			this.name = c.name;
			this.icon = c.icon || "";
			this.purchasedAt = c.purchasedAt;
			this.amount = String(c.amount);
			this.bonus = c.bonus ? String(c.bonus) : "";
			this.expiresAt = c.expiresAt || "";
			this.note = c.note || "";
		}

		this.render();
	}

	onClose(): void {
		clear(this.contentEl);
	}

	private render(): void {
		const c = this.contentEl;
		clear(c);
		const cur = this.plugin.store.data.settings.currency;
		const dec = this.plugin.store.data.settings.decimal;

		/* 名称 + 图标 */
		const nameRow = el("div", { cls: "lg-field lg-card-name" });
		nameRow.appendChild(el("label", { cls: "lg-field-label", text: "名称" }));
		const iconInput = el("input", { cls: "lg-input lg-card-ico", attr: { type: "text", maxlength: "2", placeholder: "🎫" } }) as HTMLInputElement;
		iconInput.value = this.icon;
		iconInput.addEventListener("input", () => {
			this.icon = iconInput.value.trim();
		});
		nameRow.appendChild(iconInput);
		const nameInput = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "天猫超市卡 / 星巴克卡 / 加油卡" } }) as HTMLInputElement;
		nameInput.value = this.name;
		nameInput.addEventListener("input", () => {
			this.name = nameInput.value;
		});
		nameRow.appendChild(nameInput);
		c.appendChild(nameRow);

		/* 购买日期 */
		const dateRow = el("div", { cls: "lg-field" });
		dateRow.appendChild(el("label", { cls: "lg-field-label", text: "购买日期" }));
		const dateInput = el("input", { cls: "lg-input", attr: { type: "date" } }) as HTMLInputElement;
		dateInput.value = this.purchasedAt;
		dateInput.addEventListener("change", () => {
			this.purchasedAt = dateInput.value || todayISO();
		});
		dateRow.appendChild(dateInput);
		c.appendChild(dateRow);

		/* 充值金额 + 赠金 */
		const amtRow = el("div", { cls: "lg-field lg-card-amt" });
		amtRow.appendChild(el("label", { cls: "lg-field-label", text: "充值金额" }));
		const amtInput = el("input", { cls: "lg-input", attr: { type: "text", inputmode: "decimal", placeholder: "1500" } }) as HTMLInputElement;
		amtInput.value = this.amount;
		amtInput.addEventListener("input", () => {
			this.amount = amtInput.value;
			this.syncHint();
		});
		amtRow.appendChild(amtInput);
		amtRow.appendChild(el("span", { cls: "lg-card-sep", text: "＋ 赠金" }));
		const bonusInput = el("input", { cls: "lg-input lg-card-bonus", attr: { type: "text", inputmode: "decimal", placeholder: "0" } }) as HTMLInputElement;
		bonusInput.value = this.bonus;
		bonusInput.addEventListener("input", () => {
			this.bonus = bonusInput.value;
			this.syncHint();
		});
		amtRow.appendChild(bonusInput);
		c.appendChild(amtRow);

		/* 过期时间 */
		const expRow = el("div", { cls: "lg-field lg-card-exp" });
		expRow.appendChild(el("label", { cls: "lg-field-label", text: "过期时间" }));
		const expInput = el("input", { cls: "lg-input", attr: { type: "date" } }) as HTMLInputElement;
		expInput.value = this.expiresAt;
		expInput.addEventListener("change", () => {
			this.expiresAt = expInput.value;
		});
		expRow.appendChild(expInput);
		const clearExp = el("button", { cls: "lg-btn lg-btn-ghost lg-card-clear", attr: { type: "button" }, text: "不过期" });
		clearExp.addEventListener("click", () => {
			expInput.value = "";
			this.expiresAt = "";
		});
		expRow.appendChild(clearExp);
		c.appendChild(expRow);

		/* 备注 */
		const noteRow = el("div", { cls: "lg-field" });
		noteRow.appendChild(el("label", { cls: "lg-field-label", text: "备注" }));
		const noteInput = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "哪买的、送了多少、有什么限制" } }) as HTMLInputElement;
		noteInput.value = this.note;
		noteInput.addEventListener("input", () => {
			this.note = noteInput.value;
		});
		noteRow.appendChild(noteInput);
		c.appendChild(noteRow);

		this.hintEl = el("div", { cls: "lg-field-note is-block" });
		c.appendChild(this.hintEl);
		this.syncHint();

		/* 已用掉多少（只在改已有卡时显示） */
		if (this.editing) {
			const row = cardRows(this.plugin.store.data).find((r) => r.card.id === this.editing!.id);
			if (row && row.usedCount) {
				c.appendChild(
					el("div", {
						cls: "lg-field-note is-block",
						text: `这张卡已经刷掉 ${fmtMoney(row.consumed, cur, dec)}（${row.usedCount} 笔），剩 ${fmtMoney(row.remaining, cur, dec)}。改金额会直接改变余额。`
					})
				);
			}
		}

		/* 底部 */
		const footer = el("div", { cls: "lg-modal-footer" });
		const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "取消" });
		cancel.addEventListener("click", () => this.close());
		footer.appendChild(cancel);

		if (this.editing) {
			const del = el("button", { cls: "lg-btn lg-btn-danger", attr: { type: "button" }, text: "删掉这张卡" });
			del.addEventListener("click", () => {
				const used = this.plugin.store.data.entries.filter((e) => e.cardId === this.editing!.id).length;
				this.plugin.store.deleteCard(this.editing!.id);
				new Notice(used ? `卡删了，挂着它的 ${used} 笔记录还在（只是不再显示卡名）` : "卡删了");
				this.close();
			});
			footer.appendChild(del);
		}

		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "保存" });
		ok.addEventListener("click", () => this.save());
		footer.appendChild(ok);
		c.appendChild(footer);

		window.setTimeout(() => (this.editing ? amtInput : nameInput).focus(), 30);
		const onKey = (ev: KeyboardEvent) => {
			if (ev.key === "Enter") {
				ev.preventDefault();
				ok.click();
			}
		};
		[nameInput, amtInput, bonusInput].forEach((i) => i.addEventListener("keydown", onKey));
	}

	/** 实时算「这卡里一共有多少」—— 本金和赠金分开填，但花的时候是一起花的 */
	private syncHint(): void {
		if (!this.hintEl) return;
		const cur = this.plugin.store.data.settings.currency;
		const dec = this.plugin.store.data.settings.decimal;
		const base = Number((this.amount || "").replace(/[,，\s]/g, "")) || 0;
		const bonus = Number((this.bonus || "").replace(/[,，\s]/g, "")) || 0;
		if (!(base > 0)) {
			this.hintEl.setText("买卡这笔不进支出统计 —— 钱只是从现金变成卡里的余额。刷卡时记一笔、选这张卡，才算是花了钱。");
			return;
		}
		const total = base + bonus;
		this.hintEl.setText(
			bonus > 0
				? `卡里一共 ${fmtMoney(total, cur, dec)}（本金 ${fmtMoney(base, cur, dec)} ＋ 赠金 ${fmtMoney(bonus, cur, dec)}）。买卡不进支出统计，刷卡记账时才扣。`
				: `卡里一共 ${fmtMoney(total, cur, dec)}。买卡不进支出统计，刷卡记账时才扣。`
		);
	}

	private save(): void {
		const cur = this.plugin.store.data.settings.currency;
		const dec = this.plugin.store.data.settings.decimal;
		const amount = Number((this.amount || "").replace(/[,，\s]/g, ""));
		if (!this.name.trim()) {
			new Notice("给它起个名字吧");
			return;
		}
		if (!(amount > 0)) {
			new Notice("充值金额要填一个正数");
			return;
		}
		const bonus = Number((this.bonus || "").replace(/[,，\s]/g, "")) || 0;
		this.plugin.store.upsertCard({
			id: this.editing?.id,
			name: this.name,
			icon: this.icon,
			purchasedAt: this.purchasedAt,
			amount,
			bonus,
			expiresAt: this.expiresAt,
			note: this.note
		});
		new Notice(`已记 ${this.name.trim()} · 卡里 ${fmtMoney(amount + bonus, cur, dec)}`);
		this.close();
	}
}
