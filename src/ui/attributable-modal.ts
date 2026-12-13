import { App, Modal, Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { Entry } from "../types";
import { fmtMoney } from "../utils";
import { clear, el } from "./dom";

/**
 * 「可归属的支出」的范围。
 *
 * 训练打卡的归属不直接铺开成全部大件 —— 大件可能有几十上百件，跟健身没关系的（熨斗、耳机）
 * 混在里面只是噪音。所以先在这里圈一个总额，打卡时只从总额里选。
 *
 * 总额里的东西会自动收编成大件（分次=按次，其余=按活跃天），因为能被「练一次摊一次」的，
 * 本来就是按次/按天用的东西；不收编的话它在账本里没有单价，归属就白归了。
 */
export class AttributablePickerModal extends Modal {
	private selected = new Set<string>();
	private query = "";
	private listEl!: HTMLElement;
	private summaryEl!: HTMLElement;

	constructor(app: App, private plugin: FinanceLedgerPlugin, private onDone?: () => void) {
		super(app);
		this.selected = new Set(plugin.store.data.attributableEntryIds);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-picker");
		this.titleEl.setText("可归属的支出");
		this.render();
	}

	onClose(): void {
		clear(this.contentEl);
	}

	private rows(): Entry[] {
		const q = this.query.trim().toLowerCase();
		return this.plugin.store.data.entries
			.filter((e) => e.kind === "expense" && e.precision === "day")
			.filter((e) => {
				if (!q) return true;
				const cat = this.plugin.store.category(e.categoryId)?.name || "";
				return `${e.note} ${cat} ${e.amount} ${e.date}`.toLowerCase().includes(q);
			})
			.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
	}

	private render(): void {
		const c = this.contentEl;
		clear(c);

		c.appendChild(
			el("div", {
				cls: "lg-field-note",
				text: "挑出「练一次就摊一次」的那些支出 —— 健身卡、网球班、私教课。记训练时只能从这里面选归属。"
			})
		);

		const search = el("input", { cls: "lg-input", attr: { type: "search", placeholder: "搜名称 / 分类 / 金额" } });
		search.value = this.query;
		search.addEventListener("input", () => {
			this.query = search.value;
			this.renderList();
		});
		c.appendChild(search);

		this.listEl = el("div", { cls: "lg-pick-list" });
		c.appendChild(this.listEl);

		this.summaryEl = el("div", { cls: "lg-pick-summary" });
		c.appendChild(this.summaryEl);

		const footer = el("div", { cls: "lg-modal-footer" });
		const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "取消" });
		cancel.addEventListener("click", () => this.close());
		footer.appendChild(cancel);
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "保存" });
		ok.addEventListener("click", () => this.save());
		footer.appendChild(ok);
		c.appendChild(footer);

		this.renderList();
	}

	private renderList(): void {
		const list = this.listEl;
		clear(list);
		const cur = this.plugin.store.data.settings.currency;
		const dec = this.plugin.store.data.settings.decimal;
		const all = this.rows();
		// 已经选中的永远排前面，否则勾了几个之后翻不到它们
		const shown = [...all.filter((e) => this.selected.has(e.id)), ...all.filter((e) => !this.selected.has(e.id))].slice(0, 300);

		if (!shown.length) {
			list.appendChild(el("div", { cls: "lg-empty-desc", text: this.query ? "没有匹配的支出" : "账本里还没有支出记录" }));
			this.updateSummary();
			return;
		}

		for (const e of shown) {
			const cat = this.plugin.store.category(e.categoryId);
			const row = el("label", { cls: "lg-pick-row" });
			const cb = el("input", { cls: "lg-pick-cb", attr: { type: "checkbox" } });
			cb.checked = this.selected.has(e.id);
			row.toggleClass("is-selected", cb.checked);
			cb.addEventListener("change", () => {
				if (cb.checked) this.selected.add(e.id);
				else this.selected.delete(e.id);
				row.toggleClass("is-selected", cb.checked);
				this.updateSummary();
			});

			row.appendChild(cb);
			row.appendChild(el("span", { cls: "lg-pick-date", text: e.date.slice(2).replace(/-/g, "/") }));
			row.appendChild(el("span", { cls: "lg-pick-name", text: e.note || cat?.name || "支出" }));
			row.appendChild(el("span", { cls: "lg-pick-cat", text: cat?.name || "未分类" }));
			row.appendChild(el("span", { cls: "lg-pick-amt", text: fmtMoney(e.amount, cur, dec) }));
			if (this.plugin.store.isService(e.id)) row.appendChild(el("span", { cls: "lg-pick-tag", text: "已是大件" }));
			list.appendChild(row);
		}

		if (all.length > shown.length) {
			list.appendChild(el("div", { cls: "lg-pick-more", text: `只显示 ${shown.length} 条，用搜索缩小范围` }));
		}
		this.updateSummary();
	}

	private updateSummary(): void {
		const cur = this.plugin.store.data.settings.currency;
		const dec = this.plugin.store.data.settings.decimal;
		const byId = new Map(this.plugin.store.data.entries.map((e) => [e.id, e]));
		let total = 0;
		for (const id of this.selected) total += byId.get(id)?.amount || 0;
		const summary = this.summaryEl;
		summary.setText(
			this.selected.size ? `已选 ${this.selected.size} 笔 · 合计 ${fmtMoney(total, cur, dec)}` : "还没选。空着的话，记训练时就没得归属。"
		);
		summary.toggleClass("is-active", this.selected.size > 0);
	}

	private save(): void {
		const res = this.plugin.store.setAttributable([...this.selected]);
		const parts: string[] = [];
		if (res.madeService.length) parts.push(`顺手收编成 ${res.madeService.length} 件大件`);
		if (res.switched.length) parts.push(`${res.switched.join("、")} 改成按活跃天`);
		new Notice(parts.length ? `已保存 · ${parts.join("，")}` : "已保存", 6000);
		this.onDone?.();
		this.close();
	}
}
