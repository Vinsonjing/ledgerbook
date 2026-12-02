import { App, Modal, Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { Entry, Project } from "../types";
import { netOf, projectRows } from "../selectors";
import { fmtMoney } from "../utils";
import { clear, el } from "./dom";
import { ConfirmModal } from "./modals";

/**
 * 新建 / 编辑一件事。
 *
 * 项目自己不存支出：成员是账本里的记录，合计按净额现算。
 * 报销填在项目上 —— 那是这件事的成本降了，不是这个月多赚了，
 * 所以不进收入统计，也不用为了它单独记一笔。
 */
export class ProjectModal extends Modal {
	private name: string;
	private note: string;
	private entryIds: string[];
	private listEl!: HTMLElement;
	private totalEl!: HTMLElement;

	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private project?: Project,
		seed?: Entry,
		private onDone?: () => void
	) {
		super(app);
		this.name = project?.name || seed?.note || "";
		this.note = project?.note || "";
		this.entryIds = project ? [...project.entryIds] : seed ? [seed.id] : [];
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-project");
		this.titleEl.setText(this.project ? `项目 · ${this.project.name}` : "新建项目");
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

		c.appendChild(
			el("div", {
				cls: "lg-field-note is-block",
				text: "一件事分好几次花钱（拍片 → 拔牙 → 复诊），把它们归到一起看总账。支出和回收分开列，回收从账本里的收入挑。"
			})
		);

		/* 名称 */
		const nameField = el("div", { cls: "lg-field" });
		nameField.appendChild(el("label", { cls: "lg-field-label", text: "这件事叫什么" }));
		const nameInput = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "拔智齿、装修、婚礼…", autocomplete: "off" } });
		nameInput.value = this.name;
		nameInput.addEventListener("input", () => (this.name = nameInput.value));
		nameInput.addEventListener("keydown", (ev) => ev.stopPropagation());
		nameField.appendChild(nameInput);
		c.appendChild(nameField);

		/* 备注 */
		const noteField = el("div", { cls: "lg-field" });
		noteField.appendChild(el("label", { cls: "lg-field-label", text: "备注" }));
		const noteInput = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "比如「单位补充医疗报一半」", autocomplete: "off" } });
		noteInput.value = this.note;
		noteInput.addEventListener("input", () => (this.note = noteInput.value));
		noteInput.addEventListener("keydown", (ev) => ev.stopPropagation());
		noteField.appendChild(noteInput);
		c.appendChild(noteField);

		/* 成员：支出和收入分开列，两个「挑」按钮并排放在列表下面。
		   收入不许手写 —— 报销、退款在账本里本来就记成收入，挑那条就行 */
		c.appendChild(el("div", { cls: "lg-cfg-label", text: "这件事的账" }));
		this.listEl = el("div", { cls: "lg-project-list" });
		c.appendChild(this.listEl);
		this.paintMembers(cur, dec);

		const pickRow = el("div", { cls: "lg-project-picks" });
		const addExpense = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "+ 挑支出" });
		addExpense.addEventListener("click", () => {
			new ProjectEntryPickerModal(
				this.app,
				this.plugin,
				this.entryIds,
				(id) => {
					if (!this.entryIds.includes(id)) this.entryIds.push(id);
					this.paintMembers(cur, dec);
					this.paintTotals(cur, dec);
				},
				"expense"
			).open();
		});
		pickRow.appendChild(addExpense);

		const addIncome = el("button", {
			cls: "lg-btn lg-btn-ghost lg-btn-sm",
			attr: { type: "button" },
			text: "+ 挑收入（报销 / 退款）"
		});
		addIncome.addEventListener("click", () => {
			new ProjectIncomePickerModal(this.app, this.plugin, this.entryIds, (id) => {
				if (!this.entryIds.includes(id)) this.entryIds.push(id);
				this.paintMembers(cur, dec);
				this.paintTotals(cur, dec);
			}).open();
		});
		pickRow.appendChild(addIncome);
		c.appendChild(pickRow);

		this.totalEl = el("div", { cls: "lg-project-total" });
		c.appendChild(this.totalEl);
		this.paintTotals(cur, dec);

		/* footer */
		const footer = el("div", { cls: "lg-modal-footer" });
		if (this.project) {
			const del = el("button", { cls: "lg-btn lg-btn-danger", attr: { type: "button" }, text: "删除项目" });
			del.addEventListener("click", () => {
				new ConfirmModal(this.app, {
					title: "删除这个项目？",
					message: `「${this.project?.name || "这个项目"}」会被删掉，里面的记录**不会**跟着删，只是不再归在一起。报销金额也会一起没。`,
					confirmText: "删除",
					danger: true,
					onConfirm: () => {
						if (this.project) this.plugin.store.deleteProject(this.project.id);
						new Notice("已删除项目");
						this.onDone?.();
						this.close();
					}
				}).open();
			});
			footer.appendChild(del);
		}
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "取消" });
		cancel.addEventListener("click", () => this.close());
		footer.appendChild(cancel);
		const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: this.project ? "保存" : "建好" });
		ok.addEventListener("click", () => this.save());
		footer.appendChild(ok);
		c.appendChild(footer);

		window.setTimeout(() => nameInput.focus(), 20);
	}

	private paintMembers(cur: string, dec: number): void {
		const list = this.listEl;
		clear(list);
		const entries = this.entryIds
			.map((id) => this.plugin.store.getEntry(id))
			.filter((e): e is Entry => !!e)
			.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));

		if (!entries.length) {
			list.appendChild(el("div", { cls: "lg-field-note is-block", text: "还没有归进来的记录。用下面的按钮从账本里挑，或者从任意一条记录的右键菜单进来。" }));
			return;
		}

		// 支出和收入分开列：一边是这件事花的钱，一边是收回来的钱，混在一串里看不出净额怎么来的
		this.paintGroup(
			list,
			"支出",
			entries.filter((e) => e.kind !== "income"),
			cur,
			dec,
			"还没挑支出。"
		);
		this.paintGroup(
			list,
			"回收",
			entries.filter((e) => e.kind === "income"),
			cur,
			dec,
			"还没挑收入。报销、退款在账本里记成收入，用下面「挑收入」选那条。"
		);
	}

	private paintGroup(host: HTMLElement, title: string, rows: Entry[], cur: string, dec: number, empty: string): void {
		const box = el("div", { cls: "lg-pgroup" + (title === "回收" ? " is-income" : "") });
		const head = el("div", { cls: "lg-pgroup-head" });
		head.appendChild(el("span", { cls: "lg-pgroup-title", text: title }));
		if (rows.length) {
			const sum = rows.reduce((s, e) => s + (e.kind === "income" ? e.amount : netOf(e)), 0);
			head.appendChild(el("span", { cls: "lg-pgroup-count", text: `${rows.length} 笔` }));
			head.appendChild(
				el("span", {
					cls: "lg-pgroup-sum " + (title === "回收" ? "is-income" : "is-expense"),
					text: (title === "回收" ? "+" : "−") + fmtMoney(sum, cur, dec)
				})
			);
		}
		box.appendChild(head);

		if (!rows.length) {
			box.appendChild(el("div", { cls: "lg-pgroup-empty", text: empty }));
		}
		rows.forEach((e) => {
			const row = el("div", { cls: "lg-project-row" });
			row.appendChild(el("span", { cls: "lg-project-date", text: e.date }));
			row.appendChild(el("span", { cls: "lg-project-name", text: e.note || "未命名" }));
			row.appendChild(
				el("span", {
					cls: "lg-project-amt " + (e.kind === "income" ? "is-income" : "is-expense"),
					text: (e.kind === "income" ? "+" : "−") + fmtMoney(e.kind === "income" ? e.amount : netOf(e), cur, dec)
				})
			);
			const rm = el("button", { cls: "lg-link-btn", attr: { type: "button", title: "移出这个项目（记录本身不删）" }, text: "移出" });
			rm.addEventListener("click", () => {
				this.entryIds = this.entryIds.filter((id) => id !== e.id);
				this.paintMembers(cur, dec);
				this.paintTotals(cur, dec);
			});
			row.appendChild(rm);
			box.appendChild(row);
		});
		host.appendChild(box);
	}

	private paintTotals(cur: string, dec: number): void {
		if (!this.totalEl) return;
		const host = this.totalEl;
		clear(host);
		const entries = this.entryIds.map((id) => this.plugin.store.getEntry(id)).filter((e): e is Entry => !!e);
		let expense = 0;
		let income = 0;
		for (const e of entries) {
			if (e.kind === "income") income += e.amount;
			else expense += netOf(e);
		}
		// 老项目上可能还留着当年手填的报销，只读计入，不再提供填的地方
		const legacy = Math.max(0, Number(this.project?.refund) || 0);
		const recovered = Math.round((income + legacy) * 100) / 100;
		const net = Math.round((expense - recovered) * 100) / 100;

		host.appendChild(el("span", { cls: "lg-project-total-item", text: `支出 ${fmtMoney(expense, cur, dec)}` }));
		if (recovered > 0) {
			host.appendChild(el("span", { cls: "lg-project-total-item is-recovered", text: `回收 ${fmtMoney(recovered, cur, dec)}` }));
		}
		host.appendChild(
			el("span", {
				cls: "lg-project-total-item is-net" + (net < 0 ? " is-income" : ""),
				text: `净支出 ${fmtMoney(net, cur, dec)}`
			})
		);
	}

	private save(): void {
		// 手填回收已经取消：旧值原样留着，新项目不写这两栏
		const patch = {
			name: this.name,
			refund: this.project?.refund,
			refundDate: this.project?.refundDate,
			note: this.note || undefined
		};
		const project = this.project
			? this.plugin.store.updateProject(this.project.id, patch)
			: this.plugin.store.addProject(patch);
		if (!project) return;
		this.plugin.store.setProjectEntries(project.id, this.entryIds);
		new Notice(this.project ? "已保存项目" : `已归到「${project.name}」`);
		this.onDone?.();
		this.close();
	}
}

/**
 * 右键「归到项目」之后的那一步：挑一件已有的事，或者新建。
 * 这条记录已经在某个项目里的话，先把它标出来，再给一条「移出」的路。
 */
export class ProjectPickerModal extends Modal {
	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private entry: Entry,
		private onDone?: () => void
	) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-project-pick");
		this.titleEl.setText(`归到项目 · ${this.entry.note || "这笔"}`);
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
		const current = this.plugin.store.projectOfEntry(this.entry.id);

		c.appendChild(
			el("div", {
				cls: "lg-field-note is-block",
				text: "一笔记录只归一个项目。挑一件已有的事，它就从原来的地方挪过来。"
			})
		);

		const create = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "+ 新建一个项目" });
		create.addEventListener("click", () => {
			this.close();
			new ProjectModal(this.app, this.plugin, undefined, this.entry, this.onDone).open();
		});
		c.appendChild(create);

		const list = el("div", { cls: "lg-pick-list" });
		c.appendChild(list);
		if (!rows.length) {
			list.appendChild(el("div", { cls: "lg-field-note is-block", text: "还没有项目。上面新建一个，这笔就归进去了。" }));
			return;
		}
		rows.forEach((r) => {
			const on = current?.id === r.project.id;
			const row = el("button", { cls: "lg-pick-row is-project" + (on ? " is-selected" : ""), attr: { type: "button" } });
			row.appendChild(el("span", { cls: "lg-pick-name", text: r.project.name }));
			row.appendChild(el("span", { cls: "lg-project-pick-meta", text: `${r.count} 笔 · 净支出 ${fmtMoney(r.net, cur, dec)}` }));
			if (on) row.appendChild(el("span", { cls: "lg-project-pick-tag", text: "当前" }));
			row.addEventListener("click", () => {
				if (on) {
					this.close();
					return;
				}
				const ids = [...r.project.entryIds, this.entry.id];
				this.plugin.store.setProjectEntries(r.project.id, ids);
				new Notice(`已归到「${r.project.name}」`);
				this.onDone?.();
				this.close();
			});
			list.appendChild(row);
		});

		if (current) {
			const out = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "移出项目" });
			out.addEventListener("click", () => {
				this.plugin.store.removeFromProject(this.entry.id);
				new Notice("已移出项目");
				this.onDone?.();
				this.close();
			});
			c.appendChild(out);
		}
	}
}

/** 从账本里挑一笔归进来。支出、收入都列 —— 以前记成收入的报销，归进来就等于是回收 */
export class ProjectEntryPickerModal extends Modal {
	private query = "";
	private listEl!: HTMLElement;

	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private exclude: string[],
		private onPick: (entryId: string) => void,
		/** 只让挑一类：回收那块只挑收入，别把支出又挑一遍 */
		private onlyKind?: "expense" | "income"
	) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-extra");
		this.titleEl.setText(
			this.onlyKind === "income" ? "挑一笔收入当回收" : this.onlyKind === "expense" ? "挑一笔支出" : "挑一笔归进这件事"
		);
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
				text:
					this.onlyKind === "income"
						? "账本里记过的报销、退款都在这儿。归进来就当回收，从净支出里抵掉 —— 日期和金额都按账本那条走。"
						: this.onlyKind === "expense"
							? "挑这条事情花过的钱。挑进来只归组，金额和日期仍以账本那条为准。"
							: "支出算进这件事的成本；收进来的钱算回收，和报销一样从净支出里抵掉。"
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
			.filter((e) => !this.exclude.includes(e.id))
			.filter((e) => !this.onlyKind || e.kind === this.onlyKind)
			.filter((e) => !q || (e.note || "").toLowerCase().includes(q) || (e.memo || "").toLowerCase().includes(q))
			.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
			.slice(0, 80);

		if (!rows.length) {
			list.appendChild(el("div", { cls: "lg-field-note is-block", text: q ? "没有匹配的记录" : "没有可挑的记录了" }));
			return;
		}
		rows.forEach((e) => {
			const row = el("button", { cls: "lg-pick-row is-extra", attr: { type: "button" } });
			row.appendChild(el("span", { cls: "lg-pick-date", text: e.date }));
			row.appendChild(el("span", { cls: "lg-pick-name", text: e.note || "未命名" }));
			row.appendChild(
				el("span", {
					cls: "lg-pick-amt " + (e.kind === "income" ? "is-income" : ""),
					text: (e.kind === "income" ? "+" : "") + fmtMoney(e.kind === "income" ? e.amount : netOf(e), cur, dec)
				})
			);
			row.addEventListener("click", () => {
				this.onPick(e.id);
				this.close();
			});
			list.appendChild(row);
		});
	}
}

/**
 * 项目里那块「回收」用的：只列收入。
 *
 * 报销、退款在账本里本来就记成收入了，再从这儿挑一遍就行 ——
 * 手填金额和到账日等于把同一笔钱说两遍。
 */
export class ProjectIncomePickerModal extends ProjectEntryPickerModal {
	constructor(app: App, plugin: FinanceLedgerPlugin, exclude: string[], onPick: (entryId: string) => void) {
		super(app, plugin, exclude, onPick, "income");
	}
}
