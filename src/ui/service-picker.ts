import { App, Modal, Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import { daysBetween } from "../selectors";
import type { Entry } from "../types";
import { fmtMoney, todayISO } from "../utils";
import { clear, el } from "./dom";

/** 从已有支出里勾选「一次买、天天用」的东西 */
export class ServicePickerModal extends Modal {
	private selected = new Set<string>();
	private query = "";
	private mode: "untracked" | "all" = "untracked";
	private listEl!: HTMLElement;
	private summaryEl!: HTMLElement;

	constructor(app: App, private plugin: FinanceLedgerPlugin) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-picker");
		this.titleEl.setText("挑几个大件");
		this.render();
	}

	onClose(): void {
		clear(this.contentEl);
	}

	private candidates(): Entry[] {
		const tracked = new Set(this.plugin.store.data.services.map((s) => s.entryId));
		const q = this.query.trim().toLowerCase();
		return this.plugin.store.data.entries
			.filter((e) => e.kind === "expense" && e.precision === "day")
			// 分次记录也放行：它本来就知道「一共几次」，收编后直接按次计价，不用再填一遍
			.filter((e) => (this.mode === "all" ? true : !tracked.has(e.id)))
			.filter((e) => {
				if (!q) return true;
				const cat = this.plugin.store.category(e.categoryId)?.name || "";
				return `${e.note} ${cat} ${e.amount} ${e.date}`.toLowerCase().includes(q);
			})
			.sort((a, b) => b.amount - a.amount);
	}

	private render(): void {
		const c = this.contentEl;
		clear(c);

		c.appendChild(
			el("div", {
				cls: "lg-field-note",
				text: "勾选「一次买、天天用」的支出。价格和日期直接取那条记录，以后改记录这里会跟着变。"
			})
		);

		/* 搜索 + 范围 */
		const bar = el("div", { cls: "lg-pick-bar" });
		const search = el("input", { cls: "lg-input", attr: { type: "search", placeholder: "搜名称 / 分类 / 金额" } });
		search.value = this.query;
		search.addEventListener("input", () => {
			this.query = search.value;
			this.renderList();
		});
		bar.appendChild(search);
		const seg = el("div", { cls: "lg-seg lg-seg-sm" });
		(["untracked", "all"] as const).forEach((m) => {
			const b = el("button", {
				cls: "lg-seg-btn" + (this.mode === m ? " is-active" : ""),
				attr: { type: "button" },
				text: m === "untracked" ? "未收编" : "全部"
			});
			b.addEventListener("click", () => {
				this.mode = m;
				this.render();
			});
			seg.appendChild(b);
		});
		bar.appendChild(seg);
		c.appendChild(bar);

		this.listEl = el("div", { cls: "lg-pick-list" });
		c.appendChild(this.listEl);

		/* 底部 */
		this.summaryEl = el("div", { cls: "lg-pick-summary" });
		c.appendChild(this.summaryEl);

		const footer = el("div", { cls: "lg-modal-footer" });
		const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "取消" });
		cancel.addEventListener("click", () => this.close());
		footer.appendChild(cancel);
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "收编" });
		ok.addEventListener("click", () => {
			if (!this.selected.size) {
				new Notice("先勾选几个");
				return;
			}
			const n = this.plugin.store.addServices([...this.selected]);
			new Notice(`收编了 ${n} 个大件`);
			this.close();
		});
		footer.appendChild(ok);
		c.appendChild(footer);

		this.renderList();
	}

	private renderList(): void {
		const list = this.listEl;
		clear(list);
		const cur = this.plugin.store.data.settings.currency;
		const dec = this.plugin.store.data.settings.decimal;
		const tracked = new Set(this.plugin.store.data.services.map((s) => s.entryId));
		const all = this.candidates();
		const shown = all.slice(0, 200);

		if (!shown.length) {
			list.appendChild(el("div", { cls: "lg-empty-desc", text: this.query ? "没有匹配的支出" : "没有可收编的支出了" }));
			this.updateSummary();
			return;
		}

		for (const e of shown) {
			const cat = this.plugin.store.category(e.categoryId);
			const isTracked = tracked.has(e.id);
			const row = el("label", { cls: "lg-pick-row" + (isTracked ? " is-tracked" : "") });
			const cb = el("input", { cls: "lg-pick-cb", attr: { type: "checkbox" } });
			cb.checked = isTracked || this.selected.has(e.id);
			cb.disabled = isTracked;
			cb.addEventListener("change", () => {
				if (cb.checked) this.selected.add(e.id);
				else this.selected.delete(e.id);
				this.updateSummary();
				row.toggleClass("is-selected", cb.checked);
			});
			row.toggleClass("is-selected", cb.checked);

			row.appendChild(cb);
			row.appendChild(el("span", { cls: "lg-pick-date", text: e.date.slice(2).replace(/-/g, "/") }));
			row.appendChild(el("span", { cls: "lg-pick-name", text: e.note || cat?.name || "支出" }));
			row.appendChild(el("span", { cls: "lg-pick-cat", text: cat?.name || "未分类" }));
			row.appendChild(el("span", { cls: "lg-pick-amt", text: fmtMoney(e.amount, cur, dec) }));
			if (isTracked) row.appendChild(el("span", { cls: "lg-pick-tag", text: "已收编" }));
			list.appendChild(row);
		}

		if (all.length > shown.length) {
			list.appendChild(
				el("div", { cls: "lg-pick-more", text: `只显示金额最大的 ${shown.length} 条，用搜索缩小范围` })
			);
		}
		this.updateSummary();
	}

	private updateSummary(): void {
		const cur = this.plugin.store.data.settings.currency;
		const dec = this.plugin.store.data.settings.decimal;
		const entries = this.plugin.store.data.entries;
		const byId = new Map(entries.map((e) => [e.id, e]));
		const today = todayISO();
		let total = 0;
		let daily = 0;
		for (const id of this.selected) {
			const e = byId.get(id);
			if (!e) continue;
			total += e.amount;
			const days = Math.max(1, daysBetween(e.date, today) + 1);
			daily += e.amount / days;
		}
		this.summaryEl.setText(
			this.selected.size
				? `已选 ${this.selected.size} 件 · 合计 ${fmtMoney(total, cur, dec)} · 摊到每天 ${fmtMoney(daily, cur, dec)}`
				: "还没选。挑那些买完一直在用的东西。"
		);
		this.summaryEl.toggleClass("is-active", this.selected.size > 0);
	}
}

/** 退役：记下停用的日期，天数就冻结在那儿 */
export class RetireModal extends Modal {
	constructor(app: App, private plugin: FinanceLedgerPlugin, private entry: Entry, private onDone?: () => void) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.titleEl.setText("让它退役");
		const c = this.contentEl;
		c.appendChild(
			el("div", {
				cls: "lg-field-note",
				text: "退役后服役天数停止累计，日均本钱就固定下来。比如送人、坏了、丢了的那天。"
			})
		);
		const row = el("div", { cls: "lg-field" });
		row.appendChild(el("label", { cls: "lg-field-label", text: "退役日期" }));
		const input = el("input", { cls: "lg-input", attr: { type: "date", min: this.entry.date.slice(0, 10), max: todayISO() } });
		input.value = todayISO();
		row.appendChild(input);
		c.appendChild(row);

		const footer = el("div", { cls: "lg-modal-footer" });
		const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "取消" });
		cancel.addEventListener("click", () => this.close());
		footer.appendChild(cancel);
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "退役" });
		ok.addEventListener("click", () => {
			this.plugin.store.retireService(this.entry.id, input.value || todayISO());
			new Notice("已退役");
			this.onDone?.();
			this.close();
		});
		footer.appendChild(ok);
		c.appendChild(footer);
	}

	onClose(): void {
		clear(this.contentEl);
	}
}
