import { App, Modal, Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { Kind } from "../types";
import { fmtMoney, todayISO } from "../utils";
import { clear, dot, el } from "./dom";

/**
 * 批量修改：只做两件事 —— 换分类、挪日期。
 * 选中里混了支出和收入时，分类不能改（两边的分类是两套），会直接说明原因。
 */
export class BatchEditModal extends Modal {
	private mode: "category" | "date";
	private categoryId = "";
	private dateMode: "set" | "month" | "shift" = "set";
	private dateValue = todayISO();
	private shiftDays = 0;

	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private ids: string[],
		private onDone: () => void,
		initial: "category" | "date" = "category"
	) {
		super(app);
		this.mode = initial;
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-batch");
		this.titleEl.setText(`批量修改 · ${this.ids.length} 笔`);
		this.renderBody();
	}

	onClose(): void {
		clear(this.contentEl);
	}

	private kinds(): Set<Kind> {
		const set = new Set<Kind>();
		const ids = new Set(this.ids);
		for (const e of this.plugin.store.data.entries) if (ids.has(e.id)) set.add(e.kind);
		return set;
	}

	private sum(): number {
		const ids = new Set(this.ids);
		return this.plugin.store.data.entries.filter((e) => ids.has(e.id)).reduce((s, e) => s + e.amount, 0);
	}

	private renderBody(): void {
		const c = this.contentEl;
		clear(c);
		const { currency, decimal } = this.plugin.store.data.settings;
		const kinds = this.kinds();
		const mixed = kinds.size > 1;

		c.appendChild(
			el("div", {
				cls: "lg-batch-sum",
				text: `合计 ${fmtMoney(this.sum(), currency, decimal)} · ${[...kinds].map((k) => (k === "income" ? "收入" : "支出")).join(" + ")}`
			})
		);

		const seg = el("div", { cls: "lg-seg" });
		([
			["category", "改分类"],
			["date", "改日期"]
		] as const).forEach(([k, label]) => {
			const b = el("button", {
				cls: "lg-seg-btn" + (this.mode === k ? " is-active" : ""),
				attr: { type: "button" },
				text: label
			});
			b.addEventListener("click", () => {
				this.mode = k;
				this.renderBody();
			});
			seg.appendChild(b);
		});
		c.appendChild(seg);

		if (this.mode === "category") this.renderCategory(mixed, kinds);
		else this.renderDate(kinds);

		const footer = el("div", { cls: "lg-modal-footer" });
		const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "取消" });
		cancel.addEventListener("click", () => this.close());
		footer.appendChild(cancel);
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "应用" });
		ok.addEventListener("click", () => this.apply(mixed));
		footer.appendChild(ok);
		c.appendChild(footer);
	}

	private renderCategory(mixed: boolean, kinds: Set<Kind>): void {
		const c = this.contentEl;
		if (mixed) {
			c.appendChild(
				el("div", {
					cls: "lg-field-note is-warn",
					text: "选中的记录里既有支出也有收入，分类是两套体系，没法一起换。先按类型筛一下再改。"
				})
			);
			return;
		}
		const kind: Kind = [...kinds][0] || "expense";
		const list = this.plugin.store.categoriesOf(kind).filter((x) => !x.archived);
		const counts = new Map<string, number>();
		const ids = new Set(this.ids);
		for (const e of this.plugin.store.data.entries) if (ids.has(e.id)) counts.set(e.categoryId, (counts.get(e.categoryId) || 0) + 1);

		// 选中的本来就都在同一个分类里，就默认选中它
		if (!this.categoryId && counts.size === 1) this.categoryId = [...counts.keys()][0];

		c.appendChild(el("div", { cls: "lg-field-note", text: `改成${kind === "expense" ? "支出" : "收入"}分类：` }));
		const grid = el("div", { cls: "lg-cat-grid" });
		list.forEach((cat) => {
			const hit = counts.get(cat.id) || 0;
			const chip = el("button", {
				cls: "lg-cat-chip" + (this.categoryId === cat.id ? " is-active" : ""),
				attr: { type: "button" },
				style: { "--chip": cat.color }
			});
			chip.appendChild(el("span", { cls: "lg-cat-emoji", text: cat.icon || "•" }));
			chip.appendChild(el("span", { cls: "lg-cat-name", text: cat.name }));
			if (hit) chip.appendChild(el("span", { cls: "lg-cat-hit", text: String(hit) }));
			chip.addEventListener("click", () => {
				this.categoryId = cat.id;
				grid.querySelectorAll(".lg-cat-chip").forEach((n) => n.removeClass("is-active"));
				chip.addClass("is-active");
			});
			grid.appendChild(chip);
		});
		c.appendChild(grid);
	}

	private renderDate(kinds: Set<Kind>): void {
		const c = this.contentEl;
		const incomeOnly = kinds.size === 1 && kinds.has("income");

		const seg = el("div", { cls: "lg-seg lg-seg-sm" });
		([
			["set", "设为同一天"],
			["month", "只换月份"],
			["shift", "整体平移"]
		] as const).forEach(([k, label]) => {
			const b = el("button", {
				cls: "lg-seg-btn" + (this.dateMode === k ? " is-active" : ""),
				attr: { type: "button" },
				text: label
			});
			b.addEventListener("click", () => {
				this.dateMode = k;
				this.renderBody();
			});
			seg.appendChild(b);
		});
		c.appendChild(seg);

		const row = el("div", { cls: "lg-field" });
		if (this.dateMode === "set") {
			row.appendChild(el("label", { cls: "lg-field-label", text: incomeOnly ? "月份" : "日期" }));
			const input = el("input", { cls: "lg-input", attr: { type: incomeOnly ? "month" : "date" } });
			input.value = incomeOnly ? this.dateValue.slice(0, 7) : this.dateValue;
			input.addEventListener("change", () => {
				this.dateValue = input.value || todayISO();
			});
			row.appendChild(input);
			c.appendChild(row);
			c.appendChild(
				el("div", {
					cls: "lg-field-note",
					text: incomeOnly ? "收入只记到月，这里选月份就行。" : "所有选中的记录都会变成这一天。收入记录会落到这个月。"
				})
			);
		} else if (this.dateMode === "month") {
			row.appendChild(el("label", { cls: "lg-field-label", text: "月份" }));
			const input = el("input", { cls: "lg-input", attr: { type: "month" } });
			input.value = this.dateValue.slice(0, 7);
			input.addEventListener("change", () => {
				this.dateValue = (input.value || todayISO().slice(0, 7)) + "-01";
			});
			row.appendChild(input);
			c.appendChild(row);
			c.appendChild(
				el("div", {
					cls: "lg-field-note",
					text: "只把月份挪过去，各自原本是几号还留几号（31 号遇到小月自动落到月末）。"
				})
			);
		} else {
			row.appendChild(el("label", { cls: "lg-field-label", text: "天数" }));
			const input = el("input", { cls: "lg-input lg-input-num", attr: { type: "number", step: "1" } });
			input.value = String(this.shiftDays);
			input.addEventListener("input", () => {
				this.shiftDays = Number(input.value) || 0;
			});
			row.appendChild(input);
			const unit = el("span", { cls: "lg-field-suffix", text: "天（负数往前挪）" });
			row.appendChild(unit);
			c.appendChild(row);
			c.appendChild(el("div", { cls: "lg-field-note", text: "例：填 -1 全部提前一天；填 30 全部往后推一个月左右。收入按结果所在的月份归类。" }));
		}
	}

	private apply(mixed: boolean): void {
		const store = this.plugin.store;
		if (this.mode === "category") {
			if (mixed) return;
			if (!this.categoryId) {
				new Notice("先选一个目标分类");
				return;
			}
			const n = store.updateMany(this.ids, { categoryId: this.categoryId });
			new Notice(`已把 ${n} 笔改成「${store.category(this.categoryId)?.name || ""}」`);
		} else if (this.dateMode === "set") {
			const n = store.updateMany(this.ids, { date: this.dateValue });
			new Notice(`已把 ${n} 笔的日期改成 ${this.dateValue}`);
		} else if (this.dateMode === "month") {
			const month = this.dateValue.slice(0, 7);
			const n = store.setMonthMany(this.ids, month);
			new Notice(`已把 ${n} 笔挪到 ${month}`);
		} else {
			if (!this.shiftDays) {
				new Notice("填一个非 0 的天数");
				return;
			}
			const n = store.shiftMany(this.ids, this.shiftDays);
			new Notice(`已把 ${n} 笔整体${this.shiftDays > 0 ? "往后" : "往前"}挪 ${Math.abs(this.shiftDays)} 天`);
		}
		this.onDone();
		this.close();
	}
}
