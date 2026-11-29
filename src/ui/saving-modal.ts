import { App, Modal, Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { Account, SavingLine, SavingSnapshot } from "../types";
import { fmtMoney, todayISO } from "../utils";
import { clear, el } from "./dom";

interface Row {
	/** 已有账户的 id。新加的那一行没有，保存时才建 */
	accountId?: string;
	name: string;
	icon?: string;
	invest: boolean;
	amount: string;
	/** 这次新加的：名称可以改，存下来就是一个新账户 */
	isNew?: boolean;
	/** 老账户后来归档了：这次仍然摆出来，好让历史能改 */
	archived?: boolean;
}

/**
 * 记一次储蓄。
 *
 * 记的是「这一天所有账户里一共有多少钱」，不是流水 —— 所以这里**不会**生成任何支出或收入。
 * 一个月记一次就够：两次之间的差，就是这个月攒下（或亏掉）的钱。
 *
 * 口径上最容易错的一点写在明面上：投资那组是「卡里那组的一部分」（基金、积存金本来就放在某张卡里），
 * 总储蓄只加卡里那组，投资只标出来看涨跌。两栏相加就是把同一笔钱算两遍。
 */
export class SavingModal extends Modal {
	private date = todayISO();
	private rows: Row[] = [];
	private investIn = "";
	private note = "";
	private heroEl!: HTMLElement;
	private rowBoxes: { cash: HTMLElement; invest: HTMLElement } = { cash: el("div"), invest: el("div") };
	private cashSubEl!: HTMLElement;
	private investSubEl!: HTMLElement;
	private rowEls: { name?: HTMLInputElement; amount?: HTMLInputElement }[] = [];

	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private editing?: SavingSnapshot
	) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-saving");
		this.titleEl.setText(this.editing ? "改这次储蓄" : "记一次储蓄");

		const store = this.plugin.store;
		const snap = this.editing;
		// 新建时拿上一次的余额垫着 —— 一个月过去，多数账户只差一点，改掉变了的就行
		const prev = store.lastSnapshot();
		const prevLine = (id: string): string => {
			const line = prev?.lines.find((l) => l.accountId === id);
			return line && line.amount ? String(line.amount) : "";
		};

		this.rows = [];
		for (const a of store.data.accounts) {
			const line = snap?.lines.find((l) => l.accountId === a.id);
			// 归档的账户：新建时不问，编辑时只要这次有数就摆出来
			if (a.archived && !line) continue;
			const amount = snap ? (line ? String(line.amount) : "") : prevLine(a.id);
			this.rows.push({
				accountId: a.id,
				name: a.name,
				icon: a.icon,
				invest: !!a.invest,
				amount,
				archived: !!a.archived
			});
		}
		this.date = snap?.date || todayISO();
		this.investIn = snap?.investIn ? String(snap.investIn) : "";
		this.note = snap?.note || "";
		this.render();
	}

	onClose(): void {
		clear(this.contentEl);
	}

	/* ---------------- 渲染 ---------------- */

	private render(): void {
		const c = this.contentEl;
		clear(c);
		const cur = this.plugin.store.data.settings.currency;
		const dec = this.plugin.store.data.settings.decimal;
		this.rowEls = [];

		/* 日期 */
		const dateRow = el("div", { cls: "lg-field" });
		dateRow.appendChild(el("label", { cls: "lg-field-label", text: "哪天的余额" }));
		const dateWrap = el("div", { cls: "lg-sav-date" });
		const dateInput = el("input", { cls: "lg-input", attr: { type: "date" } }) as HTMLInputElement;
		dateInput.value = this.date;
		dateInput.addEventListener("change", () => {
			this.date = dateInput.value || todayISO();
			this.syncHero();
		});
		dateWrap.appendChild(dateInput);
		const reset = el("button", { cls: "lg-btn lg-btn-ghost lg-sav-reset", attr: { type: "button" }, text: "清空重填" });
		reset.addEventListener("click", () => {
			this.syncRows();
			for (const r of this.rows) if (!r.isNew) r.amount = "";
			this.render();
		});
		reset.setAttribute("title", "把已经垫好的余额全清掉，从这里重新抄");
		dateWrap.appendChild(reset);
		dateRow.appendChild(dateWrap);
		c.appendChild(dateRow);

		/* 实时合计：改哪一行上面都跟着变 */
		this.heroEl = el("div", { cls: "lg-sav-hero" });
		c.appendChild(this.heroEl);

		/* 两根柱子 */
		this.rowBoxes = { cash: el("div", { cls: "lg-sav-rows" }), invest: el("div", { cls: "lg-sav-rows" }) };
		c.appendChild(
			this.buildGroup({
				invest: false,
				title: "卡里的钱",
				sub: "总储蓄 = 这一组之和",
				box: this.rowBoxes.cash
			})
		);
		c.appendChild(
			this.buildGroup({
				invest: true,
				title: "其中投出去的钱",
				sub: "已经算在上面了，别重复加",
				box: this.rowBoxes.invest
			})
		);

		/* 新投进去的钱 + 备注 */
		const inRow = el("div", { cls: "lg-field lg-sav-in" });
		inRow.appendChild(el("label", { cls: "lg-field-label", text: "新投进去" }));
		const inWrap = el("div", { cls: "lg-sav-in-wrap" });
		const inInput = el("input", {
			cls: "lg-input",
			attr: { type: "text", inputmode: "decimal", placeholder: "0", autocomplete: "off" }
		}) as HTMLInputElement;
		inInput.value = this.investIn;
		inInput.addEventListener("input", () => {
			this.investIn = inInput.value;
			this.syncHero();
		});
		inInput.setAttribute("title", "这个月往投资里新放进去多少钱。取出来了就填负数。填了它，涨跌才只算市场那部分；不填就当 0");
		inWrap.appendChild(inInput);
		inWrap.appendChild(el("span", { cls: "lg-field-note", text: "选填 · 不填就当 0，新加的钱会被算成「涨」" }));
		inRow.appendChild(inWrap);
		c.appendChild(inRow);

		const noteRow = el("div", { cls: "lg-field" });
		noteRow.appendChild(el("label", { cls: "lg-field-label", text: "备注" }));
		const noteInput = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "这个月怎么变的，一句话" } }) as HTMLInputElement;
		noteInput.value = this.note;
		noteInput.addEventListener("input", () => {
			this.note = noteInput.value;
		});
		noteRow.appendChild(noteInput);
		c.appendChild(noteRow);

		c.appendChild(
			el("div", {
				cls: "lg-modal-tip",
				text: "一个月记一次就够 · 空着的账户这次不算 · 余额是负的就带个 − 记 · 不会生成支出或收入"
			})
		);

		this.paintRows();
		this.syncHero();

		/* 底部 */
		const footer = el("div", { cls: "lg-modal-footer" });
		if (this.editing) {
			const del = el("button", { cls: "lg-btn lg-btn-danger", attr: { type: "button" }, text: "删除" });
			let armed = false;
			del.addEventListener("click", () => {
				if (!armed) {
					armed = true;
					del.setText("确认删除？");
					window.setTimeout(() => {
						armed = false;
						del.setText("删除");
					}, 3000);
					return;
				}
				this.plugin.store.deleteSnapshot(this.editing!.id);
				new Notice("这次快照删了");
				this.close();
			});
			footer.appendChild(del);
		}
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "取消" });
		cancel.addEventListener("click", () => this.close());
		footer.appendChild(cancel);
		const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "保存" });
		ok.addEventListener("click", () => this.save());
		footer.appendChild(ok);
		c.appendChild(footer);

		const onKey = (ev: KeyboardEvent) => {
			if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) {
				ev.preventDefault();
				ok.click();
			}
		};
		c.addEventListener("keydown", (ev) => onKey(ev as KeyboardEvent));

		window.setTimeout(() => {
			const first = this.rowEls.find((r) => r.amount);
			first?.amount?.focus();
			first?.amount?.select();
		}, 30);
	}

	private buildGroup(opts: { invest: boolean; title: string; sub: string; box: HTMLElement }): HTMLElement {
		const group = el("div", { cls: "lg-sav-group" + (opts.invest ? " is-invest" : "") });
		const head = el("div", { cls: "lg-sav-head" });
		head.appendChild(el("span", { cls: "lg-sav-title", text: opts.title }));
		head.appendChild(el("span", { cls: "lg-sav-sub", text: opts.sub }));
		const sub = el("span", { cls: "lg-sav-sum", text: "¥0" });
		head.appendChild(sub);
		group.appendChild(head);
		group.appendChild(opts.box);

		const foot = el("div", { cls: "lg-sav-group-foot" });
		const add = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "＋ 加一个账户" });
		add.addEventListener("click", () => {
			this.syncRows();
			this.rows.push({ name: "", invest: opts.invest, amount: "", isNew: true });
			this.render();
			const last = this.rowEls[this.rowEls.length - 1];
			last?.name?.focus();
		});
		foot.appendChild(add);
		group.appendChild(foot);

		if (opts.invest) this.investSubEl = sub;
		else this.cashSubEl = sub;
		return group;
	}

	/** 只重画行，不动上面已经填好的输入框 */
	private paintRows(): void {
		clear(this.rowBoxes.cash);
		clear(this.rowBoxes.invest);
		this.rowEls = [];

		const head = (box: HTMLElement) => {
			const h = el("div", { cls: "lg-sav-row is-head" });
			h.appendChild(el("span", { text: "账户" }));
			h.appendChild(el("span", { cls: "is-num", text: "余额" }));
			h.appendChild(el("span"));
			box.appendChild(h);
		};
		if (this.rows.some((r) => !r.invest)) head(this.rowBoxes.cash);
		if (this.rows.some((r) => r.invest)) head(this.rowBoxes.invest);

		this.rows.forEach((row, i) => {
			const line = el("div", { cls: "lg-sav-row" + (row.isNew ? " is-new" : "") });
			const nameWrap = el("div", { cls: "lg-sav-name-wrap" });
			if (row.icon) nameWrap.appendChild(el("span", { cls: "lg-sav-ico", text: row.icon }));
			if (row.isNew) {
				const name = el("input", {
					cls: "lg-sav-name-input",
					attr: { type: "text", placeholder: "新账户叫什么", autocomplete: "off" }
				}) as HTMLInputElement;
				name.value = row.name;
				name.addEventListener("input", () => {
					row.name = name.value;
				});
				nameWrap.appendChild(name);
				this.rowEls[i] = { ...(this.rowEls[i] || {}), name };
			} else {
				nameWrap.appendChild(el("span", { cls: "lg-sav-name", text: row.name }));
				if (row.archived) nameWrap.appendChild(el("span", { cls: "lg-sav-tag", text: "已归档" }));
			}

			const amount = el("input", {
				cls: "lg-sav-amt",
				attr: { type: "text", inputmode: "decimal", placeholder: "—", autocomplete: "off", spellcheck: "false" }
			}) as HTMLInputElement;
			amount.value = row.amount;
			// 负余额（欠款、亏到本金以下）标一下就看得出来「负号留着」，不然只当自己是手滑
			const paintNeg = () => amount.classList.toggle("is-neg", parseAmount(amount.value) !== null && (parseAmount(amount.value) as number) < 0);
			paintNeg();
			amount.addEventListener("input", () => {
				row.amount = amount.value;
				amount.removeClass("is-error");
				paintNeg();
				this.syncHero();
			});
			amount.addEventListener("keydown", (ev) => {
				// Enter 一行一行往下跳，和记账那张表一个手感
				if (ev.key !== "Enter") return;
				ev.preventDefault();
				const next = this.rowEls.slice(i + 1).find((r) => r.amount)?.amount;
				if (next) next.focus();
				else amount.blur();
			});

			const del = el("button", { cls: "lg-sav-del", attr: { type: "button", title: "这次不填它（账户还在）" }, text: "✕" });
			del.addEventListener("click", () => {
				this.syncRows();
				this.rows.splice(i, 1);
				this.render();
			});

			line.appendChild(nameWrap);
			line.appendChild(amount);
			line.appendChild(del);
			(row.invest ? this.rowBoxes.invest : this.rowBoxes.cash).appendChild(line);
			this.rowEls[i] = { ...(this.rowEls[i] || {}), amount };
		});
	}

	/* ---------------- 实时合计 ---------------- */

	/** 把还在这儿敲的值收回 rows —— 不然重画一次就白填 */
	private syncRows(): void {
		this.rows.forEach((row, i) => {
			const els = this.rowEls[i];
			if (!els) return;
			if (els.name) row.name = els.name.value;
			if (els.amount) row.amount = els.amount.value;
		});
	}

	private totals(): { cash: number; invest: number; total: number } {
		let cash = 0;
		let invest = 0;
		for (const row of this.rows) {
			const v = parseAmount(row.amount);
			if (v === null) continue;
			if (row.invest) invest += v;
			else cash += v;
		}
		// 总储蓄 = 卡里那组之和。投资已经在这数里面，所以只标出来、不再加一遍
		return { cash: Math.round(cash * 100) / 100, invest: Math.round(invest * 100) / 100, total: Math.round(cash * 100) / 100 };
	}

	private syncHero(): void {
		if (!this.heroEl) return;
		const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
		const { cash, invest, total } = this.totals();
		clear(this.heroEl);

		const main = el("div", { cls: "lg-sav-hero-main" });
		main.appendChild(el("span", { cls: "lg-sav-hero-label", text: "总储蓄" }));
		main.appendChild(el("span", { cls: "lg-sav-hero-num", text: fmtMoney(total, cur, dec) }));
		this.heroEl.appendChild(main);

		const sub = el("div", { cls: "lg-sav-hero-sub" });
		sub.appendChild(el("span", { text: `现金 ${fmtMoney(total - invest, cur, dec)}` }));
		sub.appendChild(el("span", { cls: "lg-sav-hero-sep", text: "·" }));
		sub.appendChild(el("span", { text: `投资 ${fmtMoney(invest, cur, dec)}` }));
		if (total > 0 && invest > 0) {
			sub.appendChild(el("span", { cls: "lg-sav-hero-pct", text: `${Math.round((invest / total) * 100)}% 在投资里` }));
		}
		this.heroEl.appendChild(sub);

		// 投资比卡里的钱还多 = 只能是把投资重复算了一遍
		if (total > 0 && invest > total) {
			this.heroEl.appendChild(
				el("div", { cls: "lg-sav-hero-warn", text: "投资那组比卡里的钱还多 —— 它是「已经算在卡里」的那部分，检查一下金额" })
			);
		} else if (total === 0 && invest !== 0) {
			this.heroEl.appendChild(el("div", { cls: "lg-sav-hero-warn", text: "卡里那组还没填 —— 总储蓄是它加出来的" }));
		} else if (invest < 0) {
			// 负数照样认：投资亏到本金以下、或者还欠着钱，都是真实余额。
			// 只是「现金」那格是 总储蓄 − 投资，负的投资会让它变大，先说明白
			this.heroEl.appendChild(
				el("div", { cls: "lg-sav-hero-warn", text: "投资是负数（亏到本金以下 / 还欠着）· 现金那格会跟着变大，总储蓄不受影响" })
			);
		}

		if (this.cashSubEl) this.cashSubEl.setText(fmtMoney(cash, cur, dec));
		if (this.investSubEl) this.investSubEl.setText(fmtMoney(invest, cur, dec));
	}

	/* ---------------- 保存 ---------------- */

	private save(): void {
		this.syncRows();
		const store = this.plugin.store;
		const { currency: cur, decimal: dec } = store.data.settings;

		if (!/^\d{4}-\d{2}-\d{2}$/.test(this.date)) {
			new Notice("先选个日期");
			return;
		}
		const lines: SavingLine[] = [];
		let badRow = "";
		for (const row of this.rows) {
			const v = parseAmount(row.amount);
			if (v === null) {
				if (row.amount.trim()) badRow = row.name || row.amount;
				continue;
			}
			// 0 也留着（「真的归零了」和「这次没抄它」是两件事）；**负数更要留着** ——
			// 投资亏到本金以下、卡透支都是真实余额。以前这里写的是 v > 0，一个负号落库就凭空消失了
			let accountId = row.accountId;
			if (!accountId) {
				// 新加的那一行：名字都不填就当没这一行，别留一堆「新账户」
				if (!row.name.trim()) continue;
				accountId = store.addAccount({ name: row.name, icon: row.icon, invest: row.invest }).id;
			}
			lines.push({ accountId, amount: v });
		}
		if (badRow) {
			new Notice(`「${badRow}」的金额看不懂`);
			return;
		}
		if (!lines.length) {
			new Notice("至少填一个账户的余额");
			return;
		}

		const investIn = parseAmount(this.investIn);
		store.upsertSnapshot({
			id: this.editing?.id,
			date: this.date,
			lines,
			// 负数也认：负数 = 这个月从投资里取出来了一些，涨跌要跟着加回去
			investIn: investIn ? investIn : undefined,
			note: this.note
		});
		const { cash, invest } = this.totals();
		new Notice(
			`已记 ${this.date} · 总储蓄 ${fmtMoney(cash, cur, dec)}${invest > 0 ? `（含投资 ${fmtMoney(invest, cur, dec)}）` : ""}`
		);
		this.close();
	}
}

/** 余额：支持 12,000 / 1.2万 / -1.2万 这种写法；空着返回 null（这次不算） */
function parseAmount(raw: string): number | null {
	// 减号有好几种写法（键盘的 -、全角 －、排版用的 – — −），从别处粘过来认不出就等于白填
	const text = (raw || "").replace(/[，,\s¥￥]/g, "").replace(/[−–—－]/g, "-").trim();
	if (!text) return null;
	const wan = text.match(/^(-?\d+(?:\.\d+)?)万$/);
	if (wan) return Math.round(Number(wan[1]) * 10000 * 100) / 100;
	const n = Number(text);
	if (!Number.isFinite(n)) return null;
	return Math.round(n * 100) / 100;
}

/**
 * 账户管理：加、改名、改图标、在「卡里 / 投资」之间换、归档、删除。
 *
 * 账户是**所有快照共用**的一份清单 —— 改名会作用到历史快照（它只存 id 和金额），
 * 这正是想要的：把「中行」改成「招行」不该让去年的曲线断掉。
 */
export class AccountsModal extends Modal {
	constructor(app: App, private plugin: FinanceLedgerPlugin) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-accounts");
		this.titleEl.setText("账户");
		this.render();
	}

	onClose(): void {
		clear(this.contentEl);
	}

	private render(): void {
		const c = this.contentEl;
		clear(c);
		const store = this.plugin.store;
		const list = store.data.accounts.slice().sort((a, b) => Number(!!a.invest) - Number(!!b.invest) || a.createdAt - b.createdAt);

		c.appendChild(
			el("div", {
				cls: "lg-field-note is-block",
				text: "这些就是记储蓄时要填的账户。改名字、换分组都会作用到历史快照 —— 快照只记「哪个账户、多少钱」。"
			})
		);

		const box = el("div", { cls: "lg-acc-list" });
		list.forEach((a) => box.appendChild(this.buildRow(a)));
		c.appendChild(box);

		const add = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "＋ 加一个账户" });
		add.addEventListener("click", () => {
			const acc = store.addAccount({ name: "新账户", invest: false });
			this.render();
			const input = this.contentEl.querySelector<HTMLInputElement>(`input[data-acc="${acc.id}"]`);
			input?.focus();
			input?.select();
		});
		c.appendChild(add);

		const footer = el("div", { cls: "lg-modal-footer" });
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "好了" });
		ok.addEventListener("click", () => this.close());
		footer.appendChild(ok);
		c.appendChild(footer);
	}

	private buildRow(a: Account): HTMLElement {
		const store = this.plugin.store;
		const row = el("div", { cls: "lg-acc-row" + (a.archived ? " is-archived" : "") });

		const icon = el("input", { cls: "lg-input lg-acc-ico", attr: { type: "text", maxlength: "2", placeholder: "🏦" } }) as HTMLInputElement;
		icon.value = a.icon || "";
		icon.addEventListener("change", () => {
			store.updateAccount(a.id, { icon: icon.value });
			this.render();
		});
		row.appendChild(icon);

		const name = el("input", { cls: "lg-input lg-acc-name", attr: { type: "text", placeholder: "账户名" } }) as HTMLInputElement;
		name.value = a.name;
		name.dataset.acc = a.id;
		name.addEventListener("change", () => {
			store.updateAccount(a.id, { name: name.value });
			this.render();
		});
		name.addEventListener("keydown", (ev) => {
			if (ev.key === "Enter") name.blur();
		});
		row.appendChild(name);

		// 卡里 / 投资：一个按钮来回换，比下拉省地方
		const kind = el("button", {
			cls: "lg-acc-kind" + (a.invest ? " is-invest" : ""),
			attr: { type: "button", title: a.invest ? "这是投资账户（钱已经在卡里，只标出来）" : "这是普通账户（总储蓄加它）" },
			text: a.invest ? "投资" : "卡里"
		});
		kind.addEventListener("click", () => {
			store.updateAccount(a.id, { invest: !a.invest });
			this.render();
		});
		row.appendChild(kind);

		const used = store.data.savings.filter((s) => s.lines.some((l) => l.accountId === a.id)).length;
		const arch = el("button", {
			cls: "lg-link-btn lg-acc-arch",
			attr: { type: "button" },
			text: a.archived ? "恢复" : "归档"
		});
		arch.setAttribute("title", a.archived ? "以后又要在快照里填它" : "以后新快照不再问它，历史那几次的数照旧算");
		arch.addEventListener("click", () => {
			store.updateAccount(a.id, { archived: !a.archived });
			this.render();
		});
		row.appendChild(arch);

		const del = el("button", { cls: "lg-acc-del", attr: { type: "button", title: "删掉这个账户" }, text: "✕" });
		let armed = false;
		del.addEventListener("click", () => {
			if (!armed) {
				armed = true;
				del.setText("删?");
				window.setTimeout(() => {
					armed = false;
					del.setText("✕");
				}, 3000);
				return;
			}
			store.deleteAccount(a.id);
			new Notice(used ? `${a.name} 删了，${used} 次快照里的那一行也跟着没了` : `${a.name} 删了`);
			this.render();
		});
		row.appendChild(del);
		return row;
	}
}
