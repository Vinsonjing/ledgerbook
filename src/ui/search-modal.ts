import { App, Modal } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import { searchEntries, type SearchHit } from "../search";
import { fmtMoney } from "../utils";
import { clear, el, iconBtn } from "./dom";

/**
 * 全文搜索账目。选中一条 → 跳到它所在月份的日历，把那一条圈出来。
 */
export class SearchModal extends Modal {
	private input!: HTMLInputElement;
	private listEl!: HTMLElement;
	private footEl!: HTMLElement;
	private hits: SearchHit[] = [];
	private active = 0;

	constructor(app: App, private plugin: FinanceLedgerPlugin) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-search-modal");
		this.titleEl.setText("搜索账目");

		const c = this.contentEl;

		const box = el("div", { cls: "lg-search-box" });
		this.input = el("input", {
			cls: "lg-search-input",
			attr: {
				type: "text",
				spellcheck: "false",
				placeholder: "搜名称、备注、分类、金额，比如「午饭」「奶茶」「28」"
			}
		});
		box.appendChild(this.input);
		c.appendChild(box);

		c.appendChild(
			el("div", { cls: "lg-field-note", text: "↑↓ 选择 · 回车跳到日历并高亮 · Ctrl+回车直接改 · Esc 关闭" })
		);

		this.listEl = el("div", { cls: "lg-search-list" });
		c.appendChild(this.listEl);

		this.footEl = el("div", { cls: "lg-search-foot" });
		c.appendChild(this.footEl);

		this.input.addEventListener("input", () => this.refresh());
		this.input.addEventListener("keydown", (ev) => this.onKey(ev));

		this.refresh();
		window.setTimeout(() => this.input.focus(), 30);
	}

	private refresh(): void {
		this.hits = searchEntries(this.plugin.store.data, this.input.value, 60);
		this.active = 0;
		this.renderList(this.input.value);
	}

	private renderList(query: string): void {
		const data = this.plugin.store.data;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;
		clear(this.listEl);

		if (!this.hits.length) {
			this.listEl.appendChild(
				el("div", {
					cls: "lg-search-empty",
					text: query.trim() ? "没有匹配的记录，换个词试试" : "账本还是空的"
				})
			);
			this.footEl.textContent = "";
			return;
		}

		this.hits.forEach((hit, i) => {
			const e = hit.entry;
			const cat = this.plugin.store.category(e.categoryId);
			const row = el("div", {
				cls: "lg-search-row" + (i === this.active ? " is-active" : ""),
				attr: { "data-idx": i }
			});

			const dateText = e.precision === "month" ? e.date.slice(0, 7) : e.date.slice(5).replace("-", "/");
			row.appendChild(el("span", { cls: "lg-search-date" + (hit.field === "date" ? " is-hit" : ""), text: dateText }));
			if (e.icon) row.appendChild(el("span", { cls: "lg-search-ico", text: e.icon }));
			else row.appendChild(el("span", { cls: "lg-dot", style: { "--dot": cat?.color || "#9AA0A6" } }));

			const noteEl = el("span", { cls: "lg-search-note" });
			this.appendHighlighted(noteEl, e.note || cat?.name || "记录", query);
			if (e.memo) {
				// 备注跟在名称后面，同一行里淡一点，不抢名称的位置
				noteEl.appendChild(el("span", { cls: "lg-search-memo" + (hit.field === "memo" ? " is-hit" : ""), text: " · " + e.memo }));
			}
			row.appendChild(noteEl);

			row.appendChild(el("span", { cls: "lg-search-cat" + (hit.field === "category" ? " is-hit" : ""), text: cat?.name || "" }));
			row.appendChild(
				el("span", {
					cls: "lg-search-amt" + (hit.field === "amount" ? " is-hit" : "") + (e.kind === "income" ? " is-income" : ""),
					text: (e.kind === "income" ? "+" : "") + fmtMoney(e.amount, cur, dec)
				})
			);

			const edit = iconBtn(
				"pencil",
				"直接改这条",
				(ev) => {
					ev.stopPropagation();
					this.pick(i, true);
				},
				"lg-icon-btn lg-search-edit"
			);
			row.appendChild(edit);

			row.addEventListener("click", () => this.pick(i, false));
			this.listEl.appendChild(row);
		});

		this.footEl.textContent = `${this.hits.length} 条结果`;
	}

	/** 把命中的那几个字标出来，让人一眼看到「为什么这条被搜出来」 */
	private appendHighlighted(host: HTMLElement, text: string, query: string): void {
		const needle = query.trim().toLowerCase();
		const idx = needle ? text.toLowerCase().indexOf(needle) : -1;
		if (idx < 0) {
			host.textContent = text;
			return;
		}
		host.appendChild(activeDocument.createTextNode(text.slice(0, idx)));
		host.appendChild(el("mark", { text: text.slice(idx, idx + needle.length) }));
		host.appendChild(activeDocument.createTextNode(text.slice(idx + needle.length)));
	}

	private onKey(ev: KeyboardEvent): void {
		if (ev.key === "ArrowDown") {
			ev.preventDefault();
			this.move(1);
		} else if (ev.key === "ArrowUp") {
			ev.preventDefault();
			this.move(-1);
		} else if (ev.key === "Enter") {
			ev.preventDefault();
			this.pick(this.active, ev.ctrlKey || ev.metaKey);
		} else if (ev.key === "Escape") {
			ev.preventDefault();
			this.close();
		}
	}

	private move(delta: number): void {
		if (!this.hits.length) return;
		const next = Math.min(this.hits.length - 1, Math.max(0, this.active + delta));
		if (next === this.active) return;
		this.active = next;
		const rows = this.listEl.querySelectorAll<HTMLElement>(".lg-search-row");
		rows.forEach((row, i) => row.classList.toggle("is-active", i === this.active));
		rows[this.active]?.scrollIntoView({ block: "nearest" });
	}

	private pick(index: number, edit: boolean): void {
		const hit = this.hits[index];
		if (!hit) return;
		const entry = hit.entry;
		this.close();
		if (edit) {
			this.plugin.openEntry({ entry });
			return;
		}
		void this.plugin.revealEntry(entry);
	}

	onClose(): void {
		clear(this.contentEl);
	}
}
