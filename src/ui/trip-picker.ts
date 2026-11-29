import { App, Modal, Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { Entry } from "../types";
import { netOf, tripRows } from "../selectors";
import { addDays, fmtMoney, isHomeOverheadNote, isTravelCostCategoryName } from "../utils";
import { clear, el } from "./dom";

/**
 * 从账本里挑垫付的交通 / 住宿。
 *
 * 出差单的日期段是已知的，所以先把这段时间（前后各留 3 天，回来那天买的车票也算）
 * 的支出排在最前面 —— 大多数时候要挑的就是那几笔，不用翻 2000 条记录。
 */
export class TripEntryPickerModal extends Modal {
	private query = "";
	private listEl!: HTMLElement;

	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private exclude: string[],
		private range: { from?: string; to?: string } = {},
		private onPick: (entry: Entry) => void
	) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-extra");
		this.titleEl.setText("挑垫付的支出");
		this.render();
	}

	onClose(): void {
		clear(this.contentEl);
	}

	private render(): void {
		const c = this.contentEl;
		clear(c);
		c.appendChild(
			el("div", {
				cls: "lg-field-note is-block",
				text: "选交通、住宿这种「先垫出去、回头公司报」的支出。垫付不算你的支出，报销到账后才核销。"
			})
		);

		const search = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "搜名称 / 备注…" } });
		search.value = this.query;
		let composing = false;
		search.addEventListener("compositionstart", () => {
			composing = true;
		});
		search.addEventListener("compositionend", () => {
			composing = false;
			this.query = search.value;
			this.renderList();
		});
		search.addEventListener("input", () => {
			if (composing) return;
			this.query = search.value;
			this.renderList();
		});
		search.addEventListener("keydown", (ev) => ev.stopPropagation());
		c.appendChild(search);

		this.listEl = el("div", { cls: "lg-pick-list" });
		c.appendChild(this.listEl);
		this.renderList();
		window.setTimeout(() => search.focus(), 20);
	}

	private renderList(): void {
		const list = this.listEl;
		clear(list);
		const data = this.plugin.store.data;
		const { currency: cur, decimal: dec } = data.settings;
		const q = this.query.trim().toLowerCase();
		const { from, to } = this.range;
		const catName = new Map(data.categories.map((c) => [c.id, c.name]));
		// 行程里的交通 / 住宿排最前（车票偶尔记在出发前一晚或回来次日，各放宽 3 天）
		const near = (e: Entry) => {
			if (!from || !to) return false;
			const lo = shiftDay(from, -3);
			const hi = shiftDay(to, 3);
			if (e.date < lo || e.date > hi) return false;
			const name = catName.get(e.categoryId || "") || "";
			return isTravelCostCategoryName(name) && !isHomeOverheadNote(e.note);
		};
		const rows = data.entries
			.filter((e) => e.kind === "expense" && !this.exclude.includes(e.id))
			.filter((e) => !q || (e.note || "").toLowerCase().includes(q) || (e.memo || "").toLowerCase().includes(q))
			.sort((a, b) => {
				const an = near(a) ? 0 : 1;
				const bn = near(b) ? 0 : 1;
				if (an !== bn) return an - bn;
				return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
			})
			.slice(0, 100);

		if (!rows.length) {
			list.appendChild(el("div", { cls: "lg-field-note is-block", text: q ? "没有匹配的支出" : "没有可挑的支出了" }));
			return;
		}
		const nearCount = rows.filter(near).length;
		if (nearCount && !q) {
			list.appendChild(el("div", { cls: "lg-pick-group", text: `行程里的交通 / 住宿 ${nearCount} 笔` }));
		}
		rows.forEach((e, i) => {
			if (!q && nearCount && i === nearCount) {
				list.appendChild(el("div", { cls: "lg-pick-group", text: "其它支出" }));
			}
			const row = el("button", { cls: "lg-pick-row is-extra", attr: { type: "button" } });
			row.appendChild(el("span", { cls: "lg-pick-date", text: e.date }));
			row.appendChild(el("span", { cls: "lg-pick-name", text: e.note || "未命名" }));
			row.appendChild(el("span", { cls: "lg-pick-amt", text: fmtMoney(netOf(e), cur, dec) }));
			row.addEventListener("click", () => {
				this.onPick(e);
				this.close();
			});
			list.appendChild(row);
		});
	}
}

/** 挑到账的收入记录（工资里夹着报销的那笔、单独记的「出差」收入都行） */
export class TripIncomePickerModal extends Modal {
	private query = "";
	private listEl!: HTMLElement;

	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private exclude: string[],
		private onPick: (entry: Entry) => void
	) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-extra");
		this.titleEl.setText("关联到账的收入");
		this.render();
	}

	onClose(): void {
		clear(this.contentEl);
	}

	private render(): void {
		const c = this.contentEl;
		clear(c);
		c.appendChild(
			el("div", {
				cls: "lg-field-note is-block",
				text: "这笔钱到账时记的那条收入。关联之后，只有「到账 − 垫付」那部分算净收入，垫付那截拿去核销。"
			})
		);

		const search = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "搜名称 / 备注…" } });
		search.value = this.query;
		let composing = false;
		search.addEventListener("compositionstart", () => {
			composing = true;
		});
		search.addEventListener("compositionend", () => {
			composing = false;
			this.query = search.value;
			this.renderList();
		});
		search.addEventListener("input", () => {
			if (composing) return;
			this.query = search.value;
			this.renderList();
		});
		search.addEventListener("keydown", (ev) => ev.stopPropagation());
		c.appendChild(search);

		this.listEl = el("div", { cls: "lg-pick-list" });
		c.appendChild(this.listEl);
		this.renderList();
		window.setTimeout(() => search.focus(), 20);
	}

	private renderList(): void {
		const list = this.listEl;
		clear(list);
		const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
		const q = this.query.trim().toLowerCase();
		const rows = this.plugin.store.data.entries
			.filter((e) => e.kind === "income" && !this.exclude.includes(e.id))
			.filter((e) => !q || (e.note || "").toLowerCase().includes(q) || (e.memo || "").toLowerCase().includes(q))
			.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
			.slice(0, 100);

		if (!rows.length) {
			list.appendChild(el("div", { cls: "lg-field-note is-block", text: q ? "没有匹配的收入" : "还没记过收入" }));
			return;
		}
		rows.forEach((e) => {
			const row = el("button", { cls: "lg-pick-row is-extra", attr: { type: "button" } });
			row.appendChild(el("span", { cls: "lg-pick-date", text: e.date }));
			row.appendChild(el("span", { cls: "lg-pick-name", text: e.note || "收入" }));
			row.appendChild(el("span", { cls: "lg-pick-amt is-income", text: "+" + fmtMoney(e.amount, cur, dec) }));
			row.addEventListener("click", () => {
				this.onPick(e);
				this.close();
			});
			list.appendChild(row);
		});
	}
}

/**
 * 右键「归到出差」：一条记录先挑一张已有的单子，或者新建一张。
 * 支出进垫付、收入进到账，按记录自己的方向走。
 */
export class TripPickerModal extends Modal {
	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private entry: Entry,
		/** 还没有单子时，新建的入口交给外面，免得两个文件互相 import */
		private openCreate: () => void,
		private onDone?: () => void
	) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-project-pick");
		this.titleEl.setText(`归到出差 · ${this.entry.note || "这笔"}`);
		this.render();
	}

	onClose(): void {
		clear(this.contentEl);
	}

	private render(): void {
		const c = this.contentEl;
		clear(c);
		const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
		const income = this.entry.kind === "income";
		const rows = tripRows(this.plugin.store.data);
		const current = this.plugin.store.tripOfEntry(this.entry.id);

		c.appendChild(
			el("div", {
				cls: "lg-field-note is-block",
				text: income
					? "这笔记成收入的钱要挂到哪张出差单上。挂上之后，只有净剩的那截算收入。"
					: "这笔垫付的交通 / 住宿要挂到哪张出差单上。一笔只挂一张单子。"
			})
		);

		const create = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "+ 新建一张报销单" });
		create.addEventListener("click", () => {
			this.close();
			this.openCreate();
		});
		c.appendChild(create);

		const list = el("div", { cls: "lg-pick-list" });
		c.appendChild(list);
		if (!rows.length) {
			list.appendChild(el("div", { cls: "lg-field-note is-block", text: "还没有报销单。上面新建一张，这笔就挂进去了。" }));
			return;
		}
		rows.forEach((r) => {
			const on = current?.id === r.trip.id;
			const row = el("button", { cls: "lg-pick-row is-project" + (on ? " is-selected" : ""), attr: { type: "button" } });
			row.appendChild(el("span", { cls: "lg-pick-name", text: r.trip.name }));
			row.appendChild(
				el("span", {
					cls: "lg-project-pick-meta",
					text: `${r.legs.length} 段 · ${r.days} 天 · 垫付 ${fmtMoney(r.cost, cur, dec)}`
				})
			);
			if (on) row.appendChild(el("span", { cls: "lg-project-pick-tag", text: "当前" }));
			row.addEventListener("click", () => {
				if (on) {
					this.close();
					return;
				}
				if (income) {
					this.plugin.store.setTripIncomes(r.trip.id, [...r.trip.incomeEntryIds, this.entry.id]);
				} else {
					this.plugin.store.setTripEntries(r.trip.id, [...r.trip.entryIds, this.entry.id]);
				}
				new Notice(`已归到「${r.trip.name}」`);
				this.onDone?.();
				this.close();
			});
			list.appendChild(row);
		});

		if (current) {
			const out = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "移出这张报销单" });
			out.addEventListener("click", () => {
				this.plugin.store.removeFromTrip(this.entry.id);
				new Notice("已移出报销单");
				this.onDone?.();
				this.close();
			});
			c.appendChild(out);
		}
	}
}

function shiftDay(date: string, delta: number): string {
	return addDays(date, delta);
}
