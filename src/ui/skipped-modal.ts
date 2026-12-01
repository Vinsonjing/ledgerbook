import { App, Modal, Notice } from "obsidian";
import type { SkippedRow } from "../csv";
import { clear, el } from "./dom";

/**
 * 把「没导进去的那几行」摊开给用户看。
 * 只读，不改任何数据 —— 用户对着行号回原文件改，再单独导一次。
 */
export class SkippedRowsModal extends Modal {
	constructor(app: App, private rows: SkippedRow[], private total: number) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-wide");
		this.titleEl.setText(`跳过的 ${this.total} 行`);

		const c = this.contentEl;
		c.appendChild(
			el("div", {
				cls: "lg-field-note",
				text: "这些行没能读出日期或金额，所以没有导入。对着行号回原文件改一下，再单独导一次就行。"
			})
		);

		const table = el("div", { cls: "lg-skip-table" });
		const head = el("div", { cls: "lg-skip-head" });
		["行", "原因", "日期", "金额", "备注"].forEach((t) => head.appendChild(el("span", { text: t })));
		table.appendChild(head);

		const list = el("div", { cls: "lg-skip-list" });
		this.rows.forEach((r) => {
			const row = el("div", { cls: "lg-skip-row", attr: { title: r.raw } });
			row.appendChild(el("span", { cls: "lg-skip-line", text: String(r.line) }));
			row.appendChild(el("span", { cls: "lg-skip-why", text: r.reason }));
			row.appendChild(el("span", { cls: "lg-skip-cell", text: r.date || "—" }));
			row.appendChild(el("span", { cls: "lg-skip-cell", text: r.amount || "—" }));
			row.appendChild(el("span", { cls: "lg-skip-cell lg-skip-note", text: r.note || "—" }));
			list.appendChild(row);
		});
		table.appendChild(list);
		c.appendChild(table);

		if (this.total > this.rows.length) {
			c.appendChild(el("div", { cls: "lg-field-note", text: `只列了前 ${this.rows.length} 行，剩下的同理。` }));
		}

		const footer = el("div", { cls: "lg-modal-footer" });
		const copy = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "复制清单" });
		copy.addEventListener("click", () => void this.copyAll());
		footer.appendChild(copy);
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "知道了" });
		ok.addEventListener("click", () => this.close());
		footer.appendChild(ok);
		c.appendChild(footer);

		window.setTimeout(() => ok.focus(), 30);
	}

	private async copyAll(): Promise<void> {
		const text = ["行号\t原因\t日期\t金额\t备注"]
			.concat(this.rows.map((r) => [r.line, r.reason, r.date, r.amount, r.note].join("\t")))
			.join("\n");
		try {
			await navigator.clipboard.writeText(text);
			new Notice(`已复制 ${this.rows.length} 行，可直接粘到 Excel`);
		} catch {
			new Notice("复制失败，可以手动选中表格内容");
		}
	}

	onClose(): void {
		clear(this.contentEl);
	}
}
