import { App, Modal, Notice, setIcon } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { Entry } from "../types";
import { availableYears, markedEntries, lossOf } from "../selectors";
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

		// 年份和「放在首页」同一行：置顶与否本来就该在这里改，
		// 让人为了挪一张卡跑一趟设置页，是最没必要的一段路
		const top = el("div", { cls: "lg-mark-top" });
		top.appendChild(seg);
		if (def) top.appendChild(this.pinToggle(def));
		contentEl.appendChild(top);

		const rows = this.year === null ? all : all.filter((e) => e.date.slice(0, 4) === String(this.year));
		const total = rows.reduce((sum, e) => sum + e.amount, 0);
		// 亏损合计：这些记录里自己认下来的亏。设置里关着亏损就一分不算
		const lossOn = s.lossOn === true;
		const inBudget = s.lossInBudget !== false;
		const overpay = lossOn ? rows.reduce((sum, e) => sum + lossOf(e), 0) : 0;

		const stat = el("div", { cls: "lg-mark-stat" });
		stat.appendChild(el("span", { cls: "lg-mark-count", text: `${rows.length} 笔` }));
		if (rows.length) {
			stat.appendChild(el("span", { cls: "lg-mark-sep", text: "·" }));
			stat.appendChild(el("span", { cls: "lg-mark-total", text: fmtMoney(total, s.currency, s.decimal) }));
			if (overpay > 0) {
				stat.appendChild(el("span", { cls: "lg-mark-sep", text: "·" }));
				stat.appendChild(
					el("span", {
						cls: "lg-mark-overpay",
						attr: { title: inBudget ? "这些记录里亏掉的钱。不进现金流，但算进当月支出和预算" : "这些记录里亏掉的钱。只记录，不算进支出和预算" },
						text: `${t("亏损")} ${fmtMoney(overpay, s.currency, s.decimal)}`
					})
				);
			}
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
		const picked = all.filter((x) => x.home === true).length;
		for (const e of rows) {
			const cat = this.plugin.store.category(e.categoryId);
			const row = el("div", { cls: "lg-mark-row" });
			const dateCell = el("span", { cls: "lg-mark-date" });
			dateCell.appendChild(el("span", { text: e.date }));
			row.appendChild(dateCell);
			row.appendChild(el("span", { cls: "lg-mark-emo", text: e.icon || cat?.icon || def?.icon || "🔖" }));
			// 和首页卡一样：标题是名称（note），下一行才是备注里写的原因（memo）；
			// 分类不顶到标题位。老账本把原因用「 · 」拼在名称里，这里兜一下
			const [head, ...tail] = (e.note || "").split("·").map((x) => x.trim());
			const sub = (e.memo || "").trim() || tail.join(" · ");
			const name = el("div", { cls: "lg-mark-name" });
			name.appendChild(el("span", { cls: "lg-mark-note", text: head || cat?.name || t("记录") }));
			if (sub) name.appendChild(el("span", { cls: "lg-mark-reason", text: sub }));
			row.appendChild(name);
			const amtBox = el("div", { cls: "lg-mark-amtbox" });
			amtBox.appendChild(
				el("span", {
					cls: "lg-mark-amt",
					text: (e.kind === "income" ? "+" : "") + fmtMoney(e.amount, s.currency, s.decimal)
				})
			);
			const gap = lossOf(e);
			if (gap > 0 && lossOn) {
				amtBox.appendChild(el("span", { cls: "lg-mark-gap", text: t("亏") + " " + fmtMoney(gap, s.currency, s.decimal) }));
			}
			row.appendChild(amtBox);
			// 逐条决定上不上首页：首页只摆得下三条，摆哪三条由你挑
			row.appendChild(this.homeBtn(e, picked));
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

	/** 「放在首页」：勾上，月视图顶部就多一张这个记号的卡；取消就收回去 */
	private pinToggle(def: { id: string; pinned?: boolean }): HTMLElement {
		const box = el("label", { cls: "lg-mark-set-toggle" + (def.pinned ? " is-on" : ""), attr: { title: t("勾上之后，月视图顶部会有这个记号的一张卡") } });
		const cb = el("input", { cls: "lg-checkbox", attr: { type: "checkbox" } });
		cb.checked = Boolean(def.pinned);
		cb.addEventListener("change", () => {
			this.plugin.store.updateMark(def.id, { pinned: cb.checked });
			// 首页那几张卡要立刻长出来 / 收回去，不然关掉弹窗还以为没生效
			this.plugin.refreshAllViews();
			this.render();
		});
		box.appendChild(cb);
		box.appendChild(el("span", { text: t("放在首页") }));
		return box;
	}

	/**
	 * 每行一个图钉：这一条要不要摆到首页那张卡上。
	 *
	 * 能摆几条由设置里的「首页记号卡摆几条」定（默认三条），所以由用户挑，
	 * 而不是按日期替他取最近几条。已经摆满时再加就提示一句 —— 不悄悄挤掉他之前挑的那条。
	 */
	private homeBtn(e: Entry, picked: number): HTMLElement {
		const on = e.home === true;
		const max = Math.max(1, Math.min(9, this.plugin.store.data.settings.markHomeCount || 3));
		const btn = el("button", {
			cls: "lg-mark-pick" + (on ? " is-on" : ""),
			attr: { type: "button", title: on ? t("从首页撤下这一条") : t("把这一条摆到首页") }
		});
		const ico = el("span", { cls: "lg-mark-pick-ico" });
		setIcon(ico, on ? "pin" : "pin-off");
		btn.appendChild(ico);
		btn.addEventListener("click", (ev) => {
			ev.stopPropagation();
			if (!on && picked >= max) {
				new Notice(t("首页只放得下 {n} 条。先撤掉一条，再摆这条。", { n: max }));
				return;
			}
			this.plugin.store.setHome(e.id, !on);
			this.plugin.refreshAllViews();
			this.render();
		});
		return btn;
	}
}
