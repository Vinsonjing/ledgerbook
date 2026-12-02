import { App, Modal, Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import { budgetPool } from "../selectors";
import { evalAmount, fmtMoney, todayISO } from "../utils";
import { clear, el } from "./dom";

/**
 * 一个月在表格里的一行草稿。
 * 输入框里存的是**原始文本**，不是数字 —— 用户可以写「3000/2」这种算式，
 * 一边打字一边把它变成数字会让光标乱跳。
 */
interface Draft {
	/** YYYY-MM */
	key: string;
	month: number;
	/** 输入框里的原文 */
	budget: string;
	note: string;
	/** 这个月已经花了多少（摊完的），只用来判断超没超、算差额 */
	expense: number;
	/** 这个月「兼职」类收入的合计：算总额余额时补进来，抵掉超支 */
	extra: number;
	/** 留空时回落到这个数（设置里的默认预算） */
	fallback: number;
	/** 打开时的显式预算，0 = 没单独设。用来区分「空 = 用默认」和「填了」 */
	had: number;
	/** 勾了「这个月不管预算」：不算超支、不进年度年度结余 */
	skip: boolean;
}

interface RowRefs {
	root: HTMLElement;
	budget: HTMLInputElement;
	note: HTMLInputElement;
	diff: HTMLElement;
}

/**
 * 预算表格：12 个月摊在一张表里，金额和超支原因一起改，一次保存。
 *
 * 为什么不是一个月一个弹窗：调预算从来不是「只改这个月」，而是「往后几个月都按这个数花」。
 * 一个月改一次要点 12 次弹窗，还不如摆成表一眼看完 —— 哪个月超了、超了多少、
 * 为什么超，全在一条横线上。
 */
export class BudgetTableModal extends Modal {
	private year: number;
	private drafts: Draft[] = [];
	private refs = new Map<string, RowRefs>();
	private dirty = false;
	/** 表格和合计挂在这里，换年份只重画这一块 */
	private body!: HTMLElement;
	private sumEl!: HTMLElement;
	/** 工具栏里那个「2026 年」，换年时要跟着变 */
	private yearLabel!: HTMLElement;
	private defaultBudget = 0;

	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		year: number,
		private focusKey?: string,
		private focusField: "budget" | "note" = "budget"
	) {
		super(app);
		this.year = year;
	}

	/** 抵进预算的那笔钱叫什么：按用户勾的分类说，没勾到名字就说「外快」 */
	private extraName(): string {
		const names = this.plugin.store.data.categories.filter((c) => c.kind === "income" && c.extra).map((c) => c.name);
		return names.length ? names.join("、") : "外快";
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal", "lg-bgt-modal");
		this.titleEl.setText(`预算 · ${this.year} 年`);
		this.buildChrome();
		this.renderBody();
	}

	onClose(): void {
		// 直接关掉（X / Esc / 点遮罩）也不该把改了一半的表扔掉
		if (this.dirty) this.commit(true);
		clear(this.contentEl);
	}

	/* ---------------- 骨架 ---------------- */

	private buildChrome(): void {
		const c = this.contentEl;
		clear(c);

		/* 年份 + 一键填充 */
		const bar = el("div", { cls: "lg-bgt-bar" });

		const years = el("div", { cls: "lg-bgt-year" });
		const prev = el("button", { cls: "lg-icon-btn", attr: { type: "button", title: "上一年" }, text: "‹" });
		prev.addEventListener("click", () => this.setYear(this.year - 1));
		years.appendChild(prev);
		this.yearLabel = el("b", { text: `${this.year} 年` });
		years.appendChild(this.yearLabel);
		const next = el("button", { cls: "lg-icon-btn", attr: { type: "button", title: "下一年" }, text: "›" });
		next.addEventListener("click", () => this.setYear(this.year + 1));
		years.appendChild(next);
		bar.appendChild(years);

		bar.appendChild(el("div", { cls: "lg-spacer" }));

		// 批量：先想好一个数，一次填进所有还空着的月份，再逐个微调
		const fillWrap = el("div", { cls: "lg-bgt-fill" });
		const fillInput = el("input", {
			cls: "lg-bgt-fill-input",
			attr: { type: "text", inputmode: "decimal", placeholder: "统一金额" }
		});
		fillWrap.appendChild(el("span", { cls: "lg-bgt-cur", text: this.plugin.store.data.settings.currency }));
		fillWrap.appendChild(fillInput);
		const fillBtn = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: "填到空月份" });
		fillBtn.addEventListener("click", () => {
			const v = evalAmount(fillInput.value);
			if (v == null || v <= 0) {
				new Notice("先填一个金额");
				return;
			}
			let n = 0;
			for (const d of this.drafts) {
				if (d.skip || d.had > 0 || (d.budget || "").trim()) continue;
				d.budget = String(v);
				// 预算列必须当场显示这个数：只改 d.budget 的话输入框还是空的，
				// 而差额已经按新预算算出来 —— 看起来就像「填到了差额里」
				const refs = this.refs.get(d.key);
				if (refs) refs.budget.value = String(v);
				n++;
			}
			this.dirty = n > 0 || this.dirty;
			this.paintAll();
			new Notice(n ? `填好了 ${n} 个月` : "没有空着的月份了");
		});
		fillWrap.appendChild(fillBtn);
		bar.appendChild(fillWrap);
		c.appendChild(bar);

		this.defaultBudget = this.plugin.store.data.settings.defaultBudget || 0;
		const dec = this.plugin.store.data.settings.decimal;
		c.appendChild(
			el("div", {
				cls: "lg-field-note",
				text: this.defaultBudget
					? `留空 = 用默认预算 ${fmtMoney(this.defaultBudget, this.plugin.store.data.settings.currency, dec)} · 只有超支的月份才能填原因 · 勾「不算」的月份不进年度结余`
					: "留空 = 这个月不限预算 · 只有超支的月份才能填原因 · 勾「不算」的月份不进年度结余"
			})
		);

		/* 表头 */
		const head = el("div", { cls: "lg-bgt-row is-head" });
		// 表头不写字：20px 塞「不算」会竖着折行，说明放在上面那行小字里
		head.appendChild(el("span", { cls: "lg-bgt-skip-head", attr: { title: "勾上 = 这个月不管预算：不算超支，也不进年度结余" } }));
		head.appendChild(el("span", { cls: "lg-bgt-m", text: "月份" }));
		head.appendChild(el("span", { cls: "lg-bgt-num", text: "已花" }));
		head.appendChild(el("span", { cls: "lg-bgt-num is-budget", text: "预算" }));
		head.appendChild(el("span", { cls: "lg-bgt-num", text: "差额" }));
		head.appendChild(el("span", { cls: "lg-bgt-why", text: "超支原因" }));
		c.appendChild(head);

		this.body = el("div", { cls: "lg-bgt-body" });
		c.appendChild(this.body);

		/* 汇总 + 底部按钮 */
		this.sumEl = el("div", { cls: "lg-bgt-sum" });
		c.appendChild(this.sumEl);

		const footer = el("div", { cls: "lg-modal-footer" });
		const reset = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "还原" });
		reset.addEventListener("click", () => {
			this.dirty = false;
			this.renderBody();
		});
		footer.appendChild(reset);
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const save = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "保存" });
		save.addEventListener("click", () => {
			this.commit(false);
			this.close();
		});
		footer.appendChild(save);
		c.appendChild(footer);
	}

	private setYear(year: number): void {
		if (year === this.year) return;
		// 换年之前先把这一年的改动落库，否则切回去就白填了
		if (this.dirty) this.commit(true);
		this.year = year;
		// 标题和工具栏里那个年份是两处文字，得一起改 —— 只改一处就会出现「标题 2025、下面 2026」
		this.titleEl.setText(`预算 · ${year} 年`);
		if (this.yearLabel) this.yearLabel.setText(`${year} 年`);
		this.renderBody();
	}

	/* ---------------- 表格 ---------------- */

	private renderBody(): void {
		const data = this.plugin.store.data;
		this.defaultBudget = data.settings.defaultBudget || 0;
		this.drafts = [];
		this.refs.clear();
		clear(this.body);

		// 每个月的「已花」由总额一次算完，别再逐月 monthAgg（12 次全表扫描）
		for (const row of budgetPool(data, this.year, this.plugin.moduleOn("trip")).rows) {
			const key = row.key;
			const had = typeof data.budgets[key] === "number" ? data.budgets[key] : 0;
			const draft: Draft = {
				key,
				month: row.month,
				budget: had > 0 ? String(had) : "",
				note: data.budgetNotes?.[key] || "",
				expense: row.expense,
				extra: row.extra,
				fallback: this.defaultBudget,
				had,
				skip: row.skip
			};
			this.drafts.push(draft);
			this.body.appendChild(this.buildRow(draft));
		}
		this.paintAll();

		// 从「本月概览」点进来时直接落在这个月上，省得自己找
		const nowKey = todayISO().slice(0, 7);
		const focus = this.focusKey && this.drafts.some((d) => d.key === this.focusKey) ? this.focusKey : nowKey.startsWith(String(this.year)) ? nowKey : "";
		const refs = focus ? this.refs.get(focus) : null;
		if (refs) {
			refs.root.classList.add("is-focus");
			window.setTimeout(() => {
				const input = refs[this.focusField];
				input.focus();
				if (input === refs.budget) refs.budget.select();
			}, 40);
		}
	}

	private buildRow(d: Draft): HTMLElement {
		const row = el("div", { cls: "lg-bgt-row" });

		// 「这个月不用管预算」：不算超支、也不进年度年度结余。
		// 不是删预算 —— 数字留着，哪个月想起来再取消勾选就恢复
		const skipBox = el("input", {
			cls: "lg-bgt-skip",
			attr: { type: "checkbox", title: "这个月不管预算：不算超支，也不进年度年度结余" }
		});
		skipBox.checked = d.skip;
		skipBox.addEventListener("change", () => {
			d.skip = skipBox.checked;
			this.dirty = true;
			this.paint(d);
			this.paintSum();
		});
		row.appendChild(skipBox);

		row.appendChild(el("span", { cls: "lg-bgt-m", text: `${d.month + 1}月` }));

		row.appendChild(el("span", { cls: "lg-bgt-num lg-bgt-spent", text: d.expense ? fmtMoney(d.expense, this.cur(), this.dec()) : "—" }));

		const budgetWrap = el("div", { cls: "lg-bgt-cell" });
		budgetWrap.appendChild(el("span", { cls: "lg-bgt-cur", text: this.cur() }));
		const budget = el("input", {
			cls: "lg-bgt-input",
			attr: { type: "text", inputmode: "decimal", placeholder: d.fallback ? String(d.fallback) : "不限" }
		});
		budget.value = d.budget;
		budgetWrap.appendChild(budget);
		row.appendChild(budgetWrap);

		const diff = el("span", { cls: "lg-bgt-num lg-bgt-diff" });
		row.appendChild(diff);

		const noteWrap = el("div", { cls: "lg-bgt-cell lg-bgt-whycell" });
		const note = el("input", { cls: "lg-bgt-note", attr: { type: "text", placeholder: "" } });
		note.value = d.note;
		noteWrap.appendChild(note);
		row.appendChild(noteWrap);

		this.refs.set(d.key, { root: row, budget, note, diff });

		budget.addEventListener("input", () => {
			d.budget = budget.value;
			this.dirty = true;
			this.paint(d);
			this.paintSum();
		});
		note.addEventListener("input", () => {
			d.note = note.value;
			this.dirty = true;
		});
		// 表格式的键盘习惯：Enter 往下走，不关闭弹窗
		budget.addEventListener("keydown", (ev) => this.hop(ev, d.month, "budget"));
		note.addEventListener("keydown", (ev) => this.hop(ev, d.month, "note"));

		return row;
	}

	/** Enter / ↓ 跳到下一个月同一列，↓ 到表尾就落到保存按钮那一片空白处 */
	private hop(ev: KeyboardEvent, month: number, field: "budget" | "note"): void {
		if (ev.key !== "Enter" && ev.key !== "ArrowDown") return;
		ev.preventDefault();
		// 跳过勾了「不算」的月份：那两格是锁着的，落上去会没反应
		for (let i = month + 1; i < this.drafts.length; i++) {
			const refs = this.refs.get(this.drafts[i].key);
			if (refs && !refs[field].disabled) {
				refs[field].focus();
				return;
			}
		}
		if (field === "budget") {
			for (const d of this.drafts) {
				const refs = this.refs.get(d.key);
				if (refs && !refs.budget.disabled) {
					refs.budget.focus();
					return;
				}
			}
		}
	}

	private paintAll(): void {
		for (const d of this.drafts) this.paint(d);
		this.paintSum();
	}

	/** 一行：算出生效预算、超没超，决定差额颜色和原因框能不能填 */
	private paint(d: Draft): void {
		const refs = this.refs.get(d.key);
		if (!refs) return;
		const budget = this.effective(d);
		// 差额还是纯支出：兼职收入不改变「这个月花超了没有」，只在总额里抵
		const over = !d.skip && budget > 0 && d.expense > budget;
		const diff = budget > 0 ? budget - d.expense : 0;

		refs.root.toggleClass("is-over", over);
		refs.root.toggleClass("is-empty", budget <= 0);
		refs.root.toggleClass("is-skip", d.skip);

		// 跳过结算的月份不写差额：写了「+2,500」会让人以为这钱还真省下了
		refs.diff.setText(d.skip ? "不计入" : budget > 0 ? (diff >= 0 ? `+${fmtMoney(diff, this.cur(), this.dec())}` : `−${fmtMoney(-diff, this.cur(), this.dec())}`) : "—");
		// 总额里掺了兼职收入，得能查账：不然「已花 4000、预算 3500、结余 4300」会像算错
		refs.diff.setAttribute(
			"title",
			budget > 0
				? `预算 ${fmtMoney(budget, this.cur(), this.dec())} − 支出 ${fmtMoney(d.expense, this.cur(), this.dec())}${
						d.extra > 0 ? `；另有${this.extraName()}收入 ${fmtMoney(d.extra, this.cur(), this.dec())}，会补进年度总额` : ""
					}`
				: ""
		);
		refs.diff.toggleClass("is-over", over);
		refs.diff.toggleClass("is-saved", !d.skip && budget > 0 && diff > 0);
		refs.diff.toggleClass("is-off", d.skip);

		// 跳过的月份预算框也锁上：这个月都不用管预算了，留着框能改反而容易误触
		refs.budget.disabled = d.skip;

		// 没超就没得解释：禁掉，免得写了一段「为什么超」结果根本没超
		refs.note.disabled = d.skip || !over;
		refs.note.placeholder = d.skip ? "这个月不算" : over ? "为什么超了？" : "没超支";
		refs.note.toggleClass("is-off", d.skip || !over);
		// 预算输入框在空着的时候标一下，提示这格走的是默认预算
		refs.budget.placeholder = d.fallback ? String(d.fallback) : "不限";
		// 别处改过 d.budget（填到空月份、还原、换年）时，把值同步回输入框；
		// 正在这一格里打字的不要动，否则光标会被拽走
		if (activeDocument.activeElement !== refs.budget && refs.budget.value !== d.budget) {
			refs.budget.value = d.budget;
		}
	}

	private paintSum(): void {
		if (!this.sumEl) return;
		const cur = this.cur();
		const dec = this.dec();
		const nowKey = todayISO().slice(0, 7);
		let budget = 0;
		let expense = 0;
		let extra = 0;
		let setCount = 0;
		let skipped = 0;
		let futureBudget = 0;
		let futureCount = 0;
		for (const d of this.drafts) {
			if (d.skip) {
				skipped++;
				continue;
			}
			// 兼职收入不看这个月有没有设预算：钱已经进兜了，总额就得认（和 budgetPool 一个口径）
			if (d.key <= nowKey) extra += d.extra;
			const b = this.effective(d);
			if (b <= 0) continue;
			// 还没到的月份只是「打算花」，提前算进结余等于把没发生的事当成了省下的钱
			if (d.key > nowKey) {
				futureBudget += b;
				futureCount++;
				continue;
			}
			setCount++;
			budget += b;
			expense += d.expense;
		}
		const balance = budget - expense + extra;
		// 抵消前（不算兼职）的结余：表格上那个数已经抵过兼职了，鼠标停一下能看到原始口径
		const gross = budget - expense;
		clear(this.sumEl);

		const left = el("div", { cls: "lg-bgt-sum-main" });
		left.appendChild(el("span", { cls: "lg-bgt-sum-k", text: setCount ? `${setCount} 个月参与结算` : "还没到可以结算的月份" }));
		left.appendChild(el("span", { cls: "lg-bgt-sum-v", text: `${fmtMoney(budget, cur, dec)}` }));
		this.sumEl.appendChild(left);

		if (setCount) {
			const right = el("div", { cls: "lg-bgt-sum-side" });
			right.appendChild(el("span", { cls: "lg-bgt-spent", text: `已花 ${fmtMoney(expense, cur, dec)}` }));
			// 兼职收入单列一格：它既不是预算也不是支出，混进「已花」会让人以为花多了
			if (extra > 0) right.appendChild(el("span", { cls: "lg-bgt-spent is-extra", text: `${this.extraName()} ${fmtMoney(extra, cur, dec)}` }));
			right.appendChild(
				el("b", {
					cls: "lg-bgt-net " + (balance >= 0 ? "is-saved" : "is-over"),
					// 已经排除了未到的月份和勾了「不算」的月份，就不该再叫「全年」
					text: balance >= 0 ? `结余 ${fmtMoney(balance, cur, dec)}` : `超支 ${fmtMoney(-balance, cur, dec)}`,
					// 这个数已经抵过兼职；原始口径放在 title 里，省得又变成「三千多是哪种」
					attr: extra > 0
						? {
								title: `抵消前（不算${this.extraName()}）${gross >= 0 ? "结余" : "超支"} ${fmtMoney(Math.abs(gross), cur, dec)} · ${this.extraName()} ${fmtMoney(extra, cur, dec)} 补进来`
							}
						: {}
				})
			);
			this.sumEl.appendChild(right);
		}

		// 把「为什么合计比全年预算小」说清楚，否则会以为哪儿算漏了
		const notes: string[] = [];
		if (futureCount) notes.push(`${futureCount} 个月还没到（${fmtMoney(futureBudget, cur, dec)}）不算进去`);
		if (skipped) notes.push(`${skipped} 个月勾了「不算」`);
		if (notes.length) this.sumEl.appendChild(el("div", { cls: "lg-bgt-sum-note", text: notes.join(" · ") }));
	}

	private effective(d: Draft): number {
		const v = evalAmount(d.budget);
		if (v != null && v > 0) return v;
		return d.fallback > 0 ? d.fallback : 0;
	}

	private commit(silent: boolean): void {
		const rows = this.drafts.map((d) => {
			const budget = this.effective(d);
			const over = !d.skip && budget > 0 && d.expense > budget;
			return { key: d.key, amount: evalAmount(d.budget) || 0, note: over ? d.note : "", skip: d.skip };
		});
		this.plugin.store.setBudgetsBulk(rows);
		this.dirty = false;
		if (silent) new Notice("预算已保存");
	}

	private cur(): string {
		return this.plugin.store.data.settings.currency;
	}

	private dec(): number {
		return this.plugin.store.data.settings.decimal;
	}
}
