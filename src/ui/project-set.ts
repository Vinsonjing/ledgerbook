import { App, Modal } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { Project } from "../types";
import { projectRows } from "../selectors";
import { fmtMoney } from "../utils";
import { clear, el, iconBtn } from "./dom";
import { ProjectModal } from "./project-modal";

/**
 * 项目集：所有项目都在这儿，包括已经办完归档的。
 *
 * 明细页只列在用的那些 —— 一件事办完（拔完智齿、搬完家）还杵在明细顶上，
 * 天天滚过去一遍没意义。归档不删数据，想翻回来在这里。
 */
export class ProjectSetModal extends Modal {
	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private onDone?: () => void
	) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-project-set");
		this.titleEl.setText("项目集");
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
		const rows = projectRows(this.plugin.store.data);
		const active = rows.filter((r) => r.project.archived !== true);
		const done = rows.filter((r) => r.project.archived === true);

		c.appendChild(
			el("div", {
				cls: "lg-field-note is-block",
				text: "一件事办完就归档，归档的不占明细页。这里能看到全部，随时收回来。"
			})
		);

		const add = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "+ 新建项目" });
		add.addEventListener("click", () => {
			new ProjectModal(this.app, this.plugin, undefined, undefined, () => {
				this.onDone?.();
				this.render();
			}).open();
		});
		c.appendChild(add);

		if (!rows.length) {
			c.appendChild(el("div", { cls: "lg-field-note is-block", text: "还没有项目。拍片、复诊这种分几次花的钱可以归到一起。" }));
			return;
		}

		this.section(c, "在用", active, cur, dec);
		this.section(c, "已归档", done, cur, dec);
	}

	private section(host: HTMLElement, title: string, rows: ReturnType<typeof projectRows>, cur: string, dec: number): void {
		if (!rows.length) return;
		const box = el("div", { cls: "lg-pset" });
		const head = el("div", { cls: "lg-pset-head" });
		head.appendChild(el("span", { cls: "lg-pset-title", text: title }));
		head.appendChild(el("span", { cls: "lg-pset-count", text: String(rows.length) }));
		box.appendChild(head);

		const list = el("div", { cls: "lg-pset-list" });
		for (const r of rows) {
			const archived = r.project.archived === true;
			const row = el("div", { cls: "lg-pset-row" + (archived ? " is-archived" : "") });
			const main = el("div", { cls: "lg-pset-main" });
			const line = el("div", { cls: "lg-pset-line" });
			line.appendChild(el("span", { cls: "lg-pset-name", text: r.project.name }));
			const meta = r.from
				? `${r.from}${r.to && r.to !== r.from ? ` → ${r.to}` : ""} · ${r.count} 笔${r.travel ? ` · 出差 ${r.travel.days} 天` : ""}`
				: "还没有记录";
			line.appendChild(el("span", { cls: "lg-pset-meta", text: meta }));
			main.appendChild(line);
			// 出差收入：按月的「在外几天 / 当月几天」，一眼看得出这个月跑了多少
			if (r.travel) {
				main.appendChild(
					el("div", {
						cls: "lg-pset-travel",
						text: r.travel.months.map((m) => `${Number(m.month.slice(5, 7))}月 ${m.days}/${m.monthDays}`).join(" · ")
					})
				);
			}
			main.appendChild(
				el("div", {
					cls: "lg-pset-money",
					text: `支出 ${fmtMoney(r.expenseTotal, cur, dec)} · 净支出 ${fmtMoney(r.net, cur, dec)}`
				})
			);
			row.appendChild(main);

			const acts = el("div", { cls: "lg-pset-acts" });
			acts.appendChild(
				iconBtn(archived ? "archive-restore" : "archive", archived ? "收回到在用" : "归档：办完了，先从明细页收起来", () => {
					this.plugin.store.setProjectArchived(r.project.id, !archived);
					this.onDone?.();
					this.render();
				}, "lg-icon-btn")
			);
			acts.appendChild(
				iconBtn("pencil", "改名称、成员和回收", () => {
					new ProjectModal(this.app, this.plugin, r.project, undefined, () => {
						this.onDone?.();
						this.render();
					}).open();
				}, "lg-icon-btn")
			);
			row.appendChild(acts);
			list.appendChild(row);
		}
		box.appendChild(list);
		host.appendChild(box);
	}
}

/** 明细页那句「项目集」入口用的：只数，不渲染 */
export function projectCounts(data: { projects?: Project[] }): { active: number; total: number } {
	const all = data.projects || [];
	return { active: all.filter((p) => p.archived !== true).length, total: all.length };
}
