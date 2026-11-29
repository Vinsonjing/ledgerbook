import { App, Modal } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import { clear, el } from "./dom";

/**
 * 年度目标：一段自由文本。
 * 不做成「数字目标 + 进度条」，是因为记账的人想要的往往不是「今年别超过 5 万」，
 * 而是「今年要存下 3 万」「少点外卖」「买台相机」这种没法算的话。
 */
export class GoalModal extends Modal {
	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private year: number,
		private onDone: () => void
	) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-goal");
		this.titleEl.setText(`${this.year} 年，想干点什么`);
		const c = this.contentEl;

		const ta = el("textarea", {
			cls: "lg-textarea lg-goal-input",
			attr: { rows: "5", placeholder: "比如：存下 3 万 / 少点外卖 / 把相机买了\n想写几行写几行，换行会保留" }
		}) as HTMLTextAreaElement;
		ta.value = this.plugin.store.goal(this.year);
		c.appendChild(ta);

		c.appendChild(el("div", { cls: "lg-field-note", text: "这段字会显示在月历最上面的卡片里，随时能改。" }));

		const footer = el("div", { cls: "lg-modal-footer" });
		const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "取消" });
		cancel.addEventListener("click", () => this.close());
		footer.appendChild(cancel);

		const clearBtn = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: "清空" });
		clearBtn.addEventListener("click", () => {
			ta.value = "";
			ta.focus();
		});
		footer.appendChild(clearBtn);

		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "保存" });
		ok.addEventListener("click", () => {
			this.plugin.store.setGoal(this.year, ta.value);
			this.onDone();
			this.close();
		});
		footer.appendChild(ok);
		c.appendChild(footer);

		window.setTimeout(() => ta.focus(), 30);
		// Ctrl/Cmd + Enter 直接保存
		ta.addEventListener("keydown", (ev) => {
			if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") {
				ev.preventDefault();
				ok.click();
			}
		});
	}

	onClose(): void {
		clear(this.contentEl);
	}
}
