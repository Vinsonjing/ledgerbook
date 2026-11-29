import { App, Modal, Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { Category } from "../types";
import { fmtMoney } from "../utils";
import { clear, el } from "./dom";

/**
 * 把一个分类下的记录整批挪到另一个分类。
 * 迁完如果原分类空了，可以顺手删掉 —— 这就是「合并两个分类」。
 */
export class MigrateCategoryModal extends Modal {
	private targetId: string | null = null;
	private removeAfter = true;
	private listEl!: HTMLElement;
	private footBtn!: HTMLButtonElement;

	constructor(app: App, private plugin: FinanceLedgerPlugin, private from: Category, private onDone?: () => void) {
		super(app);
	}

	onOpen(): void {
		const store = this.plugin.store;
		const { currency, decimal } = store.data.settings;
		const rows = store.data.entries.filter((e) => e.categoryId === this.from.id);
		const total = rows.reduce((s, e) => s + e.amount, 0);
		const kindLabel = this.from.kind === "income" ? "收入" : "支出";
		const targets = store.data.categories.filter((c) => c.kind === this.from.kind && c.id !== this.from.id && !c.archived);

		this.modalEl.addClass("lg-modal");
		this.titleEl.setText(`迁移「${this.from.name}」`);
		const c = this.contentEl;

		c.appendChild(
			el("div", {
				cls: "lg-confirm-msg",
				text: `「${this.from.name}」下面有 ${rows.length} 笔${kindLabel}，合计 ${fmtMoney(total, currency, decimal)}。\n选一个分类，把这些记录整批挪过去 —— 记录本身不会变，只是换个归属。`
			})
		);

		if (!targets.length) {
			c.appendChild(el("div", { cls: "lg-empty-desc", text: `没有别的${kindLabel}分类可以迁。先在上面新建一个，再回来迁移。` }));
			const footer = el("div", { cls: "lg-modal-footer" });
			footer.appendChild(el("div", { cls: "lg-spacer" }));
			const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "知道了" });
			ok.addEventListener("click", () => this.close());
			footer.appendChild(ok);
			c.appendChild(footer);
			return;
		}

		this.listEl = el("div", { cls: "lg-mig-list" });
		c.appendChild(this.listEl);

		const check = el("label", { cls: "lg-check-row" });
		const cb = el("input", { cls: "lg-checkbox", attr: { type: "checkbox" } });
		cb.checked = true;
		cb.addEventListener("change", () => {
			this.removeAfter = cb.checked;
			this.updateButton();
		});
		check.appendChild(cb);
		check.appendChild(el("span", { text: `迁完后删掉「${this.from.name}」这个分类` }));
		c.appendChild(check);

		const footer = el("div", { cls: "lg-modal-footer" });
		const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "取消" });
		cancel.addEventListener("click", () => this.close());
		footer.appendChild(cancel);
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		this.footBtn = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "选择目标分类" });
		this.footBtn.disabled = true;
		this.footBtn.addEventListener("click", () => this.commit());
		footer.appendChild(this.footBtn);
		c.appendChild(footer);

		this.renderTargets(targets);
	}

	private renderTargets(targets: Category[]): void {
		clear(this.listEl);
		const store = this.plugin.store;
		targets.forEach((cat) => {
			const count = store.countEntriesOfCategory(cat.id);
			const row = el("div", {
				cls: "lg-mig-row" + (this.targetId === cat.id ? " is-active" : ""),
				attr: { "data-id": cat.id }
			});
			row.appendChild(el("span", { cls: "lg-dot", style: { "--dot": cat.color } }));
			row.appendChild(el("span", { cls: "lg-mig-name", text: cat.name }));
			row.appendChild(el("span", { cls: "lg-mig-count", text: count ? `现有 ${count} 笔` : "还没有记录" }));
			row.addEventListener("click", () => {
				this.targetId = cat.id;
				this.renderTargets(targets);
				this.updateButton();
			});
			this.listEl.appendChild(row);
		});
	}

	private updateButton(): void {
		const target = this.targetId ? this.plugin.store.category(this.targetId) : undefined;
		this.footBtn.disabled = !target;
		this.footBtn.setText(target ? `迁到「${target.name}」` : "选择目标分类");
	}

	private commit(): void {
		if (!this.targetId) return;
		const store = this.plugin.store;
		const target = store.category(this.targetId);
		if (!target) return;
		const n = store.migrateCategory(this.from.id, this.targetId);
		let removed = false;
		if (this.removeAfter && store.countEntriesOfCategory(this.from.id) === 0) {
			removed = store.deleteCategory(this.from.id);
		}
		new Notice(`已把 ${n} 笔记录迁到「${target.name}」${removed ? `，并删掉了「${this.from.name}」` : ""}`);
		this.onDone?.();
		this.close();
	}

	onClose(): void {
		clear(this.contentEl);
	}
}
