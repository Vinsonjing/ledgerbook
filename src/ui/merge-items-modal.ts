import { App, Modal, Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { Entry, EntryItem, Kind } from "../types";
import { autoNoteOf, itemsFromRecords } from "../store";
import { fmtMoney } from "../utils";
import { clear, el } from "./dom";

/**
 * 把选中的几条并成**一条**带明细的记录。
 *
 * 和「合并为分次」是两条路，别混：
 * - 分次：一笔钱一次付掉、按次摊到日历上（网球班 16 次）。日历上还是会出现 16 次。
 * - 这里：几条零碎其实是同一件事，收进一条记录里，明细里只占一行（点开能看到每一项）。
 *
 * 预览里的金额和落库用的是同一个函数（itemsFromRecords），不会出现「看到的合计」和
 * 「存进去的合计」两回事。
 */
export class MergeItemsModal extends Modal {
	private kind: Kind;
	private items: EntryItem[];
	private note: string;
	private date: string;
	private categoryId: string;

	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private entries: Entry[],
		private onDone?: () => void
	) {
		super(app);
		// 按日期排一遍：明细的顺序、默认名称的第一项、默认日期都得跟着时间走，而不是跟着点选顺序
		const sorted = entries.slice().sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
		this.entries = sorted;
		this.kind = sorted[0]?.kind || "expense";
		this.items = itemsFromRecords(sorted);
		this.note = autoNoteOf(this.items);
		// 日期默认取最近的那一天：并的多半是「这一段攒下来的零碎」，落在最后一次更像话
		const latest = sorted
			.map((e) => e.date)
			.slice()
			.sort()
			.pop();
		this.date = this.kind === "income" ? (latest || "").slice(0, 7) : (latest || "").slice(0, 10);
		// 分类默认跟着钱最多的那条走
		const top = sorted.slice().sort((a, b) => b.amount - a.amount)[0];
		this.categoryId = top?.categoryId || "";
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-merge");
		this.titleEl.setText("并成一条");
		this.render();
	}

	onClose(): void {
		clear(this.contentEl);
	}

	private total(): number {
		return Math.round(this.items.reduce((s, it) => s + it.amount, 0) * 100) / 100;
	}

	private render(): void {
		const c = this.contentEl;
		clear(c);
		const data = this.plugin.store.data;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;
		const n = this.entries.length;

		c.appendChild(
			el("div", {
				cls: "lg-merge-lead",
				text: `把这 ${n} 笔并成一条（${this.items.length} 项明细）：明细里只占一行 ${fmtMoney(Math.abs(this.total()), cur, dec)}${
					this.items.some((it) => it.amount < 0) ? "（净额）" : ""
				}，点开能看到里面每一项。`
			})
		);

		/* 明细预览：就是这个弹窗存下去的样子 */
		const list = el("div", { cls: "lg-merge-list" });
		list.appendChild(el("div", { cls: "lg-merge-list-head", text: `明细 · ${this.items.length} 项` }));
		const showDate = this.items.some((it) => it.date);
		this.items.slice(0, 8).forEach((it) => {
			const stamp = showDate ? `${it.date ? it.date.slice(5) : "——"}　` : "";
			list.appendChild(el("div", { cls: "lg-merge-row", text: `${stamp}${it.note || "—"}　${fmtMoney(it.amount, cur, dec)}` }));
		});
		if (this.items.length > 8) {
			list.appendChild(el("div", { cls: "lg-merge-more", text: `…还有 ${this.items.length - 8} 项` }));
		}
		c.appendChild(list);

		/* 名称 */
		const nameRow = el("div", { cls: "lg-field" });
		nameRow.appendChild(el("label", { cls: "lg-field-label", text: "这一笔叫什么" }));
		const nameInput = el("input", {
			cls: "lg-input",
			attr: { type: "text", placeholder: "留空就自动用第一项", autocomplete: "off" }
		}) as HTMLInputElement;
		nameInput.value = this.note;
		nameInput.addEventListener("input", () => {
			this.note = nameInput.value;
		});
		nameRow.appendChild(nameInput);
		c.appendChild(nameRow);

		/* 日期 + 分类 */
		const meta = el("div", { cls: "lg-merge-meta" });
		const dateField = el("div", { cls: "lg-field" });
		dateField.appendChild(el("label", { cls: "lg-field-label", text: this.kind === "income" ? "月份" : "日期" }));
		const dateInput = el("input", {
			cls: "lg-input",
			attr: { type: this.kind === "income" ? "month" : "date" }
		}) as HTMLInputElement;
		dateInput.value = this.date;
		dateInput.addEventListener("change", () => {
			this.date = dateInput.value || this.date;
		});
		dateField.appendChild(dateInput);
		meta.appendChild(dateField);

		const catField = el("div", { cls: "lg-field" });
		catField.appendChild(el("label", { cls: "lg-field-label", text: "分类" }));
		const sel = el("select", { cls: "lg-input" }) as HTMLSelectElement;
		this.plugin.store.categoriesOf(this.kind).forEach((cat) => {
			const opt = document.createElement("option");
			opt.value = cat.id;
			opt.textContent = cat.name;
			if (cat.id === this.categoryId) opt.selected = true;
			sel.appendChild(opt);
		});
		// 默认分类被归档 / 删掉时，至少别留一个空选中
		if (!sel.value && sel.options.length) sel.selectedIndex = 0;
		this.categoryId = sel.value;
		sel.addEventListener("change", () => {
			this.categoryId = sel.value;
		});
		catField.appendChild(sel);
		// 跨分类合并时把话说清楚：并完就只有这一个分类了（收入尤其要紧 —— 兼职分类会进预算池）
		const catIds = new Set(this.entries.map((e) => e.categoryId));
		if (catIds.size > 1) {
			catField.appendChild(
				el("div", { cls: "lg-field-note is-block", text: `这几笔原本分属 ${catIds.size} 个分类，并完都算在选中的这个里。` })
			);
		}
		meta.appendChild(catField);
		c.appendChild(meta);

		/* 说完就丢的那些信息：说清楚，别让人合并完才发现记号没了 */
		const lost: string[] = [];
		if (this.entries.some((e) => this.plugin.store.isService(e.id))) lost.push("大物收编");
		if (this.entries.some((e) => e.temp)) lost.push("会出掉（按实际支出并进来）");
		if (this.entries.some((e) => e.sub)) lost.push("订阅标记");
		if (this.entries.some((e) => e.spread)) lost.push("分次的摊法");
		if (this.entries.some((e) => e.cardId)) lost.push("储值卡归属");
		if (this.entries.some((e) => e.mark)) lost.push("糟了 / 赚了 的记号");
		if (this.entries.some((e) => e.memo)) lost.push("备注");
		if (lost.length) {
			c.appendChild(el("div", { cls: "lg-field-note is-block", text: `这几笔上的${lost.join("、")}并完就没有了 —— 一条记录只能有一种记法。` }));
		}

		/* 底部 */
		const footer = el("div", { cls: "lg-modal-footer" });
		const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "取消" });
		cancel.addEventListener("click", () => this.close());
		footer.appendChild(cancel);
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "并成一条" });
		ok.addEventListener("click", () => this.commit());
		footer.appendChild(ok);
		c.appendChild(footer);

		window.setTimeout(() => {
			nameInput.focus();
			nameInput.select();
		}, 30);
	}

	private commit(): void {
		const made = this.plugin.store.mergeIntoItems(
			this.entries.map((e) => e.id),
			{ note: this.note, date: this.date, categoryId: this.categoryId }
		);
		if (!made) {
			new Notice("合并失败：要至少 2 笔、同一类型，而且合起来的方向不能和原来相反");
			return;
		}
		new Notice(`已并成一条 · ${made.items?.length || 0} 项明细`);
		this.onDone?.();
		this.close();
	}
}
