import { App, Modal } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import { availableYears, markedEntries } from "../selectors";
import { markById } from "../marks";
import { fmtMoney } from "../utils";
import { clear, el } from "./dom";
import { t } from "../i18n";

/**
 * 一个记号的全部记录。
 *
 * 卡片上只摆最近 3 笔，剩下的一律进这里 ——
 * 用弹窗而不是在卡片里就地展开：卡片在顶部并排，一展开就把日历挤下去，
 * 而且条数一多，滚动条嵌在一个小方格里很难看。
 *
 * 弹窗里按年切：记号是「回头看」的东西，跨月看才有意义；
 * 但年份一多，全部铺开也找不着，所以要能一年一年翻。
 */
export class MarkDetailModal extends Modal {
	/** null = 全部年份 */
	private year: number | null = null;

	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private markId: string
	) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal", "lg-mark-modal");
		this.render();
	}

	private render(): void {
		const { contentEl, titleEl } = this;
		clear(contentEl);

		const data = this.plugin.store.data;
		const s = data.settings;
		const def = markById(s, this.markId);
		titleEl.setText((def?.icon ? def.icon + "  " : "") + (def?.name || t("记号")));

		const all = markedEntries(data, this.markId);
		// 只列真的有记录的年份，别给一串空年份让人点
		const years = availableYears(data).filter((y) => all.some((e) => e.date.slice(0, 4) === String(y)));

		const seg = el("div", { cls: "lg-seg lg-seg-sm lg-mark-years" });
		const opts: Array<[number | null, string]> = [[null, t("全部")], ...years.map((y) => [y, String(y)] as [number, string])];
		for (const [v, label] of opts) {
			const btn = el("button", {
				cls: "lg-seg-btn" + (this.year === v ? " is-active" : ""),
				attr: { type: "button" },
				text: label
			});
			btn.addEventListener("click", () => {
				this.year = v;
				this.render();
			});
			seg.appendChild(btn);
		}
		contentEl.appendChild(seg);

		const rows = this.year === null ? all : all.filter((e) => e.date.slice(0, 4) === String(this.year));
		const total = rows.reduce((sum, e) => sum + e.amount, 0);

		const stat = el("div", { cls: "lg-mark-stat" });
		stat.appendChild(el("span", { cls: "lg-mark-count", text: `${rows.length} 笔` }));
		if (rows.length) {
			stat.appendChild(el("span", { cls: "lg-mark-sep", text: "·" }));
			stat.appendChild(el("span", { cls: "lg-mark-total", text: fmtMoney(total, s.currency, s.decimal) }));
		}
		contentEl.appendChild(stat);

		if (!rows.length) {
			contentEl.appendChild(
				el("div", {
					cls: "lg-flag-empty",
					text: this.year === null ? t("还没有打过这个记号的记录。") : t("这一年还没有。")
				})
			);
			return;
		}

		const list = el("div", { cls: "lg-mark-list" });
		for (const e of rows) {
			const cat = this.plugin.store.category(e.categoryId);
			const row = el("div", { cls: "lg-mark-row" });
			const dateCell = el("span", { cls: "lg-mark-date" });
			dateCell.appendChild(el("span", { text: e.date }));
			// 置顶的记号在首页有一张卡，这里标一下，免得「明明在首页怎么还有这么多」
			if (def?.pinned) {
				dateCell.appendChild(el("span", { cls: "lg-mark-pin", attr: { title: t("这个记号在首页有一张卡") }, text: "📌" }));
			}
			row.appendChild(dateCell);
			row.appendChild(el("span", { cls: "lg-mark-emo", text: e.icon || cat?.icon || def?.icon || "🔖" }));
			const name = el("span", { cls: "lg-mark-name" });
			name.appendChild(el("span", { cls: "lg-mark-note", text: e.note || cat?.name || t("记录") }));
			row.appendChild(name);
			row.appendChild(
				el("span", {
					cls: "lg-mark-amt",
					text: (e.kind === "income" ? "+" : "") + fmtMoney(e.amount, s.currency, s.decimal)
				})
			);
			row.setAttribute("title", t("点一下改这条（在这里也能取消记号）"));
			row.addEventListener("click", () => {
				this.close();
				this.plugin.openEntry({ entry: e });
			});
			list.appendChild(row);
		}
		contentEl.appendChild(list);
	}

	onClose(): void {
		clear(this.contentEl);
	}
}
