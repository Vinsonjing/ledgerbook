import { App, Modal, Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { Entry, Trip, TripDayMode, TripLeg } from "../types";
import { netOf, tripDaysOf } from "../selectors";
import { addDays, fmtMoney, isHomeOverheadNote, isTravelCategoryName, isTravelCostCategoryName, todayISO } from "../utils";
import { clear, el } from "./dom";
import { ConfirmModal, EntryModal } from "./modals";
import { TripEntryPickerModal, TripIncomePickerModal } from "./trip-picker";
import { tripSettleItems } from "./trip-settle";

/**
 * 从「记一笔收入」切过来时带的东西：金额、日期、备注都是刚在收入弹窗里填好的。
 * 单子保存时，这笔收入一起落地 —— 所以报销单里不需要再填第二遍。
 */
export interface TripIncomeDraft {
	amount: number;
	/** 收入是按月记的，可能只有 YYYY-MM；只有完整日期才拿去预填到账日 */
	date: string;
	note?: string;
	memo?: string;
	categoryId?: string;
	/** 改的是一条已经记好的收入：保存时改它，不再新建一条 */
	editingId?: string;
}

interface LegDraft {
	from: string;
	to: string;
	place: string;
	/** 从哪出发，选填 */
	origin: string;
	/** 每天补贴，空 = 用设置里的默认值 */
	perDay: string;
	/** 天数：默认按自然日自动带出来，手动改过就不再跟着日期走 */
	days: string;
	daysCustom: boolean;
}

/**
 * 新建 / 编辑一张出差报销单。
 *
 * 这里只做三件事：填行程（几号到几号、每天多少）、挑垫付的交通住宿、关联到账的钱。
 * 剩下的都交给 selectors 现算 —— 应报多少、净收入多少、是多了还是少了。
 */
export class TripModal extends Modal {
	private name: string;
	private note: string;
	private legs: LegDraft[];
	private entryIds: string[];
	private incomeEntryIds: string[];
	/** 这张单子按自然日还是按工作日数天数（照设置里的默认，单张可改） */
	private mode: TripDayMode;
	/** 模式切换按钮，改的时候只翻高亮，不整页重画 */
	private modeBtns: HTMLButtonElement[] = [];

	private legsHost!: HTMLElement;
	private legsNoteEl!: HTMLElement;
	private allowanceEl!: HTMLElement;
	private entriesHost!: HTMLElement;
	private incomesHost!: HTMLElement;
	private summaryEl!: HTMLElement;
	private createAmount!: HTMLInputElement;
	private createDate!: HTMLInputElement;
	/** 到账记录在别处被改（比如上面「改」打开的那笔），回来得重画 */
	private unsub?: () => void;
	/** 到账日期被人动过没有：没动过才敢保留原来「只记到月份」的写法 */
	private dateTouched = false;

	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private trip?: Trip,
		private seed?: Entry,
		private onDone?: () => void,
		private draft?: TripIncomeDraft
	) {
		super(app);
		const fallbackPerDay = plugin.store.data.settings.travelPerDay || 180;
		// 老单子没存模式 = 当年就是按自然日算的，别用新设置去改它的历史金额
		this.mode = trip ? (trip.dayMode === "workday" ? "workday" : "natural") : plugin.store.data.settings.travelDayMode === "workday" ? "workday" : "natural";
		this.name =
			trip?.name ||
			(seed ? `${seed.date.slice(0, 7)} 出差` : draft ? draft.note?.trim() || `${draft.date.slice(0, 7)} 出差` : "");
		this.note = trip?.note || "";
		this.entryIds = trip ? [...trip.entryIds] : seed?.kind === "expense" ? [seed.id] : [];
		this.incomeEntryIds = trip ? [...trip.incomeEntryIds] : seed?.kind === "income" ? [seed.id] : [];
		if (trip?.legs.length) {
			this.legs = trip.legs.map((l) => {
				const autoNow = tripDaysOf(l.from, l.to, this.mode);
				const autoOther = tripDaysOf(l.from, l.to, this.mode === "workday" ? "natural" : "workday");
				// 存下来的天数如果正好是某一种口径的自动值，那它不是手改的，换口径 / 改日期时该跟着重算。
				// 以前只要存过 days 就当成手改，于是切到「按工作日」还挂着自然日的天数
				const custom = typeof l.days === "number" && l.days > 0 && l.days !== autoNow && l.days !== autoOther;
				return {
					from: l.from,
					to: l.to,
					place: l.place || "",
					origin: l.origin || "",
					perDay: l.perDay === undefined ? "" : String(l.perDay),
					days: String(custom ? l.days : autoNow),
					daysCustom: custom
				};
			});
		} else {
			// 从一笔支出或一笔收入过来，日期就用那条记录的；只有月份就落到今天
			const anchor = seed?.kind === "expense" ? seed.date : draft && draft.date.length >= 10 ? draft.date : todayISO();
			const day = anchor.slice(0, 10);
			const perDay = String(fallbackPerDay);
			this.legs = [{ from: day, to: day, place: "", origin: "", perDay, days: "1", daysCustom: false }];
		}
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-trip");
		this.titleEl.setText(this.trip ? `出差 · ${this.trip.name}` : this.draft ? "出差报销单" : "新建出差报销单");
		this.render();
		this.unsub = this.plugin.store.subscribe(() => {
			if (!this.summaryEl) return;
			const { currency, decimal } = this.plugin.store.data.settings;
			this.paintIncomes(currency, decimal);
			this.paintSummary(currency, decimal);
		});
	}

	onClose(): void {
		this.unsub?.();
		clear(this.contentEl);
	}

	private perDayOf(d: LegDraft): number {
		const n = Number(d.perDay);
		if (Number.isFinite(n) && n >= 0) return n;
		return this.plugin.store.data.settings.travelPerDay || 180;
	}

	private autoDays(d: LegDraft): number {
		return tripDaysOf(d.from, d.to, this.mode);
	}

	private daysOf(d: LegDraft): number {
		const n = Number(d.days);
		if (d.daysCustom && Number.isFinite(n) && n > 0) return Math.round(n);
		return this.autoDays(d);
	}

	private totals(): { cost: number; received: number; allowance: number; days: number } {
		const byId = new Map(this.plugin.store.data.entries.map((e) => [e.id, e]));
		const cost = this.entryIds.reduce((s, id) => {
			const e = byId.get(id);
			return s + (e ? netOf(e) : 0);
		}, 0);
		// 从收入弹窗切过来时那笔还没落地，但框里的数就是这次到账 —— 得算进汇总，
		// 否则上面写着 5874、下面写「到账 ¥0」，看着像没填
		const pending = this.draft && !this.incomeEntryIds.length ? Number(this.createAmount?.value) || 0 : 0;
		const received = this.incomeEntryIds.reduce((s, id) => s + (byId.get(id)?.amount || 0), 0) + pending;
		const allowance = this.legs.reduce((s, d) => s + this.daysOf(d) * this.perDayOf(d), 0);
		const days = this.legs.reduce((s, d) => s + this.daysOf(d), 0);
		return { cost, received, allowance, days };
	}

	private render(): void {
		const c = this.contentEl;
		clear(c);
		const cur = this.plugin.store.data.settings.currency;
		const dec = this.plugin.store.data.settings.decimal;

		c.appendChild(
			el("div", {
				cls: "lg-field-note is-block",
				text: "出差的钱 = 交通住宿（先垫）＋ 每天补贴。报销到账后，垫付那截核销，剩下的才是净收入。"
			})
		);

		/* 名称 */
		const nameField = el("div", { cls: "lg-field is-stack" });
		nameField.appendChild(el("label", { cls: "lg-field-label", text: "这张单子叫什么" }));
		const nameInput = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "8 月北京出差、9 月报销…", autocomplete: "off" } });
		nameInput.value = this.name;
		nameInput.addEventListener("input", () => (this.name = nameInput.value));
		nameInput.addEventListener("keydown", (ev) => ev.stopPropagation());
		nameField.appendChild(nameInput);
		c.appendChild(nameField);

		/* 行程段 */
		const legsHead = el("div", { cls: "lg-trip-sec-head" });
		legsHead.appendChild(el("div", { cls: "lg-cfg-label", text: "行程（几号走、几号回）" }));
		legsHead.appendChild(this.buildModeSwitch());
		this.allowanceEl = el("span", { cls: "lg-trip-allowance" });
		legsHead.appendChild(this.allowanceEl);
		c.appendChild(legsHead);
		this.legsNoteEl = el("div", { cls: "lg-field-note is-block", text: this.modeNote() });
		c.appendChild(this.legsNoteEl);

		this.legsHost = el("div", { cls: "lg-trip-legs" });
		c.appendChild(this.legsHost);
		this.paintLegs(cur, dec);

		const addLeg = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "+ 再加一段行程" });
		addLeg.addEventListener("click", () => {
			const last = this.legs[this.legs.length - 1];
			const from = last?.to || todayISO();
			this.legs.push({
				from,
				to: from,
				place: "",
				origin: last ? last.origin : "",
				perDay: last ? last.perDay : String(this.plugin.store.data.settings.travelPerDay || 180),
				days: "1",
				daysCustom: false
			});
			this.paintLegs(cur, dec);
			this.paintSummary(cur, dec);
		});
		c.appendChild(addLeg);

		/* 垫付 */
		c.appendChild(el("div", { cls: "lg-cfg-label", text: "垫付的交通 / 住宿" }));
		this.entriesHost = el("div", { cls: "lg-trip-entries" });
		c.appendChild(this.entriesHost);
		const pickEntry = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "+ 从账本里挑" });
		pickEntry.addEventListener("click", () => {
			new TripEntryPickerModal(this.app, this.plugin, this.entryIds, this.range(), (e) => {
				if (!this.entryIds.includes(e.id)) this.entryIds.push(e.id);
				this.paintEntries(cur, dec);
				this.paintSummary(cur, dec);
			}).open();
		});
		c.appendChild(pickEntry);

		/* 到账 */
		c.appendChild(el("div", { cls: "lg-cfg-label", text: "报销到账" }));
		this.incomesHost = el("div", { cls: "lg-trip-incomes" });
		c.appendChild(this.incomesHost);
		const incomeRow = el("div", { cls: "lg-trip-income-add" });
		this.createAmount = el("input", { cls: "lg-input", attr: { type: "number", min: "0", step: "0.01", placeholder: "到账金额" } });
		this.createDate = el("input", { cls: "lg-input lg-input-date", attr: { type: "date" } });
		this.createDate.value = todayISO();
		// 从「记一笔收入」切过来：金额和日期已经填过了，别让人再填一遍
		if (this.draft && !this.incomeEntryIds.length) {
			if (this.draft.amount > 0) this.createAmount.value = String(this.draft.amount);
			if (this.draft.date.length >= 10) this.createDate.value = this.draft.date.slice(0, 10);
			// 改金额/日期时，下面那条汇总（到账、净收入、多报少报）要跟着动
			this.createAmount.addEventListener("input", () => this.paintSummary(cur, dec));
			this.createDate.addEventListener("change", () => {
				this.dateTouched = true;
				this.paintSummary(cur, dec);
			});
		}
		const createBtn = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "记一笔到账并关联" });
		createBtn.addEventListener("click", () => this.createIncome());
		incomeRow.appendChild(this.createAmount);
		incomeRow.appendChild(this.createDate);
		incomeRow.appendChild(createBtn);
		const pickIncome = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "关联已记的收入" });
		pickIncome.addEventListener("click", () => {
			new TripIncomePickerModal(this.app, this.plugin, this.incomeEntryIds, (e) => {
				if (!this.incomeEntryIds.includes(e.id)) this.incomeEntryIds.push(e.id);
				this.paintIncomes(cur, dec);
				this.paintSummary(cur, dec);
			}).open();
		});
		c.appendChild(incomeRow);
		c.appendChild(pickIncome);
		c.appendChild(
			el("div", {
				cls: "lg-field-note is-block",
				text:
					this.draft && !this.incomeEntryIds.length
						? "这笔到账在你「建好 / 保存」时一起记进收入（分类照你选的「出差」），不用再单开一次记账。"
						: "到账还没进账本的话，直接在上面填金额和日期记一笔 —— 这笔会记成收入，类别优先找「出差」。"
			})
		);

		/* 备注 */
		const noteField = el("div", { cls: "lg-field" });
		noteField.appendChild(el("label", { cls: "lg-field-label", text: "备注" }));
		const noteInput = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "比如「公司只报 80%」", autocomplete: "off" } });
		noteInput.value = this.note;
		noteInput.addEventListener("input", () => (this.note = noteInput.value));
		noteInput.addEventListener("keydown", (ev) => ev.stopPropagation());
		noteField.appendChild(noteInput);
		c.appendChild(noteField);

		/* 汇总 */
		this.summaryEl = el("div", { cls: "lg-trip-summary" });
		c.appendChild(this.summaryEl);
		this.paintSummary(cur, dec);

		/* footer */
		const footer = el("div", { cls: "lg-modal-footer" });
		if (this.trip) {
			const del = el("button", { cls: "lg-btn lg-btn-danger", attr: { type: "button" }, text: "删除这张单子" });
			del.addEventListener("click", () => {
				new ConfirmModal(this.app, {
					title: "删除这张报销单？",
					message: `「${this.trip?.name || "这张单子"}」会被删掉，关联的支出和收入记录**不会**跟着删，只是不再挂着 —— 统计会退回「没报销」的口径。`,
					confirmText: "删除",
					danger: true,
					onConfirm: () => {
						if (this.trip) this.plugin.store.deleteTrip(this.trip.id);
						new Notice("已删除报销单");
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
		const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: this.trip ? "保存" : "建好" });
		ok.addEventListener("click", () => this.save());
		footer.appendChild(ok);
		c.appendChild(footer);

		this.paintEntries(cur, dec);
		this.paintIncomes(cur, dec);

		window.setTimeout(() => nameInput.focus(), 20);
	}

	/**
	 * 「按自然日 / 按工作日」两枚小开关。
	 *
	 * 切换只重算「自动天数」—— 手动改过天数的段保持原样，不然人家特意少算两天，
	 * 一点开关就被改回去了。选中的模式会存到这张单子上，也顺手记成下次的默认。
	 */
	private modeNote(): string {
		return this.mode === "workday"
			? "天数按工作日算：只数周一到周五，周五走、周一回 = 2 天（不算法定节假日）。每天补贴默认 180，可以按段改；真要再少算几天，就把「天」改小。"
			: "天数按自然日算：29 号走、31 号回 = 3 天。每天补贴默认 180，可以按段改；真要少算几天，就把「天」改小。";
	}

	private buildModeSwitch(): HTMLElement {
		const row = el("div", { cls: "lg-trip-modes" });
		this.modeBtns = [];
		const items: Array<[TripDayMode, string]> = [
			["natural", "按自然日"],
			["workday", "按工作日"]
		];
		for (const [id, text] of items) {
			const btn = el("button", {
				cls: "lg-trip-mode" + (this.mode === id ? " is-on" : ""),
				attr: { type: "button", title: id === "natural" ? "从走到回一天不落" : "只数周一到周五" }
			});
			btn.setText(text);
			btn.dataset.mode = id;
			btn.addEventListener("click", () => {
				if (this.mode === id) return;
				this.mode = id;
				this.modeBtns.forEach((b) => b.toggleClass("is-on", b.dataset.mode === id));
				this.legsNoteEl?.setText(this.modeNote());
				// 换口径就是换算法：天数一律按新口径重算，之前手填的那格也一起放掉，
				// 否则切到「按工作日」还挂着自然日数出来的 4 天
				this.legs.forEach((d) => {
					d.daysCustom = false;
					d.days = String(this.autoDays(d) || "");
				});
				const { currency, decimal } = this.plugin.store.data.settings;
				this.paintLegs(currency, decimal);
				this.paintSummary(currency, decimal);
			});
			this.modeBtns.push(btn);
			row.appendChild(btn);
		}
		return row;
	}

	private range(): { from?: string; to?: string } {		const legs = this.legs.filter((d) => d.from && d.to);
		if (!legs.length) return {};
		const from = legs.map((d) => d.from).sort()[0];
		const to = legs.map((d) => d.to).sort().pop();
		return { from, to };
	}

	private paintLegs(cur: string, dec: number): void {
		const host = this.legsHost;
		clear(host);
		this.legs.forEach((d, i) => {
			const row = el("div", { cls: "lg-trip-leg" });

			const from = el("input", { cls: "lg-input lg-input-date", attr: { type: "date", min: "1900-01-01", max: "2100-12-31" } });
			from.value = d.from;
			const to = el("input", { cls: "lg-input lg-input-date", attr: { type: "date", min: "1900-01-01", max: "2100-12-31" } });
			to.value = d.to;

			const syncDays = () => {
				// 日期变了，天数就按日期算（手填过的那格也重算）—— 「天」是算出来的，不是让你每次自己改
				d.daysCustom = false;
				const n = this.autoDays(d);
				d.days = String(n || "");
				days.value = d.days;
				this.paintAllowance(cur, dec);
				this.paintSummary(cur, dec);
			};
			// 选完日期当天就要把天数算出来，不必等它失焦；手打日期打全了也算
			from.addEventListener("input", () => {
				if (from.value.length !== 10) return;
				d.from = from.value;
				if (d.to && d.to < d.from) {
					d.to = d.from;
					to.value = d.to;
				}
				syncDays();
			});
			from.addEventListener("change", () => {
				d.from = from.value;
				if (d.to && d.to < d.from) {
					d.to = d.from;
					to.value = d.to;
				}
				syncDays();
			});
			to.addEventListener("input", () => {
				if (to.value.length !== 10) return;
				d.to = to.value;
				if (d.from && d.to < d.from) {
					d.from = d.to;
					from.value = d.from;
				}
				syncDays();
			});
			to.addEventListener("change", () => {
				d.to = to.value;
				if (d.from && d.to < d.from) {
					d.from = d.to;
					from.value = d.from;
				}
				syncDays();
			});

			const origin = el("input", { cls: "lg-input lg-trip-from", attr: { type: "text", placeholder: "从哪（选填）", title: "出发地，比如公司、上海" } });
			origin.value = d.origin;
			origin.addEventListener("input", () => (d.origin = origin.value));
			origin.addEventListener("keydown", (ev) => ev.stopPropagation());

			const place = el("input", { cls: "lg-input lg-trip-place", attr: { type: "text", placeholder: "去哪（选填）", title: "目的地，比如北京" } });
			place.value = d.place;
			place.addEventListener("input", () => (d.place = place.value));
			place.addEventListener("keydown", (ev) => ev.stopPropagation());

			const perDay = el("input", { cls: "lg-input lg-trip-perday", attr: { type: "number", min: "0", step: "1", title: "每天补贴" } });
			perDay.value = d.perDay;
			perDay.addEventListener("input", () => {
				d.perDay = perDay.value;
				this.paintAllowance(cur, dec);
				this.paintSummary(cur, dec);
			});

			const days = el("input", { cls: "lg-input lg-trip-days", attr: { type: "number", min: "1", step: "1", title: "算几天" } });
			days.value = d.days;
			days.addEventListener("input", () => {
				const auto = this.autoDays(d);
				const n = Number(days.value);
				d.daysCustom = Number.isFinite(n) && n > 0 && Math.round(n) !== auto;
				d.days = days.value;
				this.paintAllowance(cur, dec);
				this.paintSummary(cur, dec);
			});

			const label = (text: string) => el("span", { cls: "lg-trip-unit", text });

			// 分两段：日期 → 日期；地点／每天／天数。窄屏时后一段自己掉到第二行，
			// 不会把「/天」「天」这两个小字甩到行首去。
			const dates = el("div", { cls: "lg-trip-leg-dates" });
			dates.appendChild(from);
			dates.appendChild(el("span", { cls: "lg-trip-arrow", text: "→" }));
			dates.appendChild(to);

			const meta = el("div", { cls: "lg-trip-leg-meta" });
			const places = el("span", { cls: "lg-trip-places" });
			places.appendChild(origin);
			places.appendChild(el("span", { cls: "lg-trip-arrow", text: "→" }));
			places.appendChild(place);
			meta.appendChild(places);
			meta.appendChild(perDay);
			meta.appendChild(label("/天"));
			meta.appendChild(days);
			meta.appendChild(label("天"));

			if (this.legs.length > 1) {
				const rm = el("button", { cls: "lg-trip-del", attr: { type: "button", title: "删掉这一段" }, text: "×" });
				rm.addEventListener("click", () => {
					this.legs.splice(i, 1);
					this.paintLegs(cur, dec);
					this.paintAllowance(cur, dec);
					this.paintSummary(cur, dec);
				});
				meta.appendChild(rm);
			}

			row.appendChild(dates);
			row.appendChild(meta);
			host.appendChild(row);
		});
		this.paintAllowance(cur, dec);
	}

	private paintAllowance(cur: string, dec: number): void {
		if (!this.allowanceEl) return;
		const t = this.totals();
		this.allowanceEl.setText(`共 ${t.days} 天 · 补贴 ${fmtMoney(t.allowance, cur, dec)}`);
	}

	private paintEntries(cur: string, dec: number): void {
		const host = this.entriesHost;
		clear(host);
		const data = this.plugin.store.data;
		const byId = new Map(data.entries.map((e) => [e.id, e]));
		const linked = this.entryIds.map((id) => byId.get(id)).filter((e): e is Entry => !!e && e.kind === "expense");
		if (linked.length) {
			const list = el("div", { cls: "lg-trip-entry-list" });
			linked.forEach((e) => {
				const row = el("div", { cls: "lg-trip-entry-row" });
				row.appendChild(el("span", { cls: "lg-trip-entry-date", text: e.date }));
				row.appendChild(el("span", { cls: "lg-trip-entry-name", text: e.note || "未命名" }));
				row.appendChild(el("span", { cls: "lg-trip-entry-amt", text: fmtMoney(netOf(e), cur, dec) }));
				const rm = el("button", { cls: "lg-link-btn", attr: { type: "button", title: "不算垫付了（记录本身不删）" }, text: "移出" });
				rm.addEventListener("click", () => {
					this.entryIds = this.entryIds.filter((id) => id !== e.id);
					this.paintEntries(cur, dec);
					this.paintSummary(cur, dec);
				});
				row.appendChild(rm);
				list.appendChild(row);
			});
			host.appendChild(list);
		}

		// 行程里的候选：只列交通 / 住宿那类垫付，勾一下就加进来。
		// 行程那几天顺带买的日用、猫粮不算垫付，混进来只会让人勾错。
		const { from, to } = this.range();
		if (!from || !to) {
			if (!linked.length) {
				host.appendChild(el("div", { cls: "lg-field-note is-block", text: "还没有挑垫付的支出。行程日期填好之后，下面会把那几天的交通 / 住宿列出来。" }));
			}
			return;
		}
		const catName = new Map(data.categories.map((c) => [c.id, c.name]));
		const isCost = (e: Entry) =>
			isTravelCostCategoryName(catName.get(e.categoryId || "") || "") && !isHomeOverheadNote(e.note) && netOf(e) > 0;
		const pick = (lo: string, hi: string) =>
			data.entries
				.filter((e) => e.kind === "expense" && !this.entryIds.includes(e.id) && e.date >= lo && e.date <= hi && isCost(e))
				.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
				.slice(0, 12);

		let cands = pick(from, to);
		// 车票常常记在出发前一晚 / 回来次日，行程里一笔都没有时才放宽到前后 3 天
		let wide = false;
		if (!cands.length) {
			cands = pick(addDays(from, -3), addDays(to, 3));
			wide = !!cands.length;
		}
		if (!cands.length) {
			if (linked.length) return;
			const anyExpense = data.entries.some(
				(e) => e.kind === "expense" && !this.entryIds.includes(e.id) && e.date >= from && e.date <= to
			);
			if (anyExpense) {
				host.appendChild(
					el("div", {
						cls: "lg-trip-cand-head",
						text: "这几天没有归到「住房 / 交通」的支出。要挑别的分类，用下面「从账本里挑」。"
					})
				);
			} else {
				host.appendChild(
					el("div", {
						cls: "lg-trip-cand-head",
						text: "这几天账本里还没有支出。先记一笔，或者用下面「从账本里挑」。"
					})
				);
			}
			return;
		}
		host.appendChild(
			el("div", {
				cls: "lg-trip-cand-head",
				text: wide ? "行程前后这几笔交通 / 住宿，勾上就是垫付：" : "行程里的交通 / 住宿，勾上就是垫付："
			})
		);
		const list = el("div", { cls: "lg-trip-cands" });
		cands.forEach((e) => {
			const row = el("label", { cls: "lg-trip-cand" });
			const cb = el("input", { attr: { type: "checkbox" } });
			cb.addEventListener("change", () => {
				if (cb.checked) {
					if (!this.entryIds.includes(e.id)) this.entryIds.push(e.id);
				} else {
					this.entryIds = this.entryIds.filter((id) => id !== e.id);
				}
				this.paintEntries(cur, dec);
				this.paintSummary(cur, dec);
			});
			row.appendChild(cb);
			row.appendChild(el("span", { cls: "lg-trip-cand-date", text: e.date.slice(5) }));
			row.appendChild(el("span", { cls: "lg-trip-cand-name", text: e.note || "未命名" }));
			row.appendChild(el("span", { cls: "lg-trip-cand-amt", text: fmtMoney(netOf(e), cur, dec) }));
			list.appendChild(row);
		});
		host.appendChild(list);
	}

	private paintIncomes(cur: string, dec: number): void {
		const host = this.incomesHost;
		clear(host);
		const byId = new Map(this.plugin.store.data.entries.map((e) => [e.id, e]));
		const linked = this.incomeEntryIds.map((id) => byId.get(id)).filter((e): e is Entry => !!e && e.kind === "income");
		if (!linked.length) {
			host.appendChild(el("div", { cls: "lg-field-note is-block", text: "还没到账。钱到了再回来关联；在此之前，垫付仍然算你的支出。" }));
			return;
		}
		const list = el("div", { cls: "lg-trip-entry-list" });
		linked.forEach((e) => {
			const row = el("div", { cls: "lg-trip-entry-row is-income" });
			row.appendChild(el("span", { cls: "lg-trip-entry-date", text: e.date }));
			row.appendChild(el("span", { cls: "lg-trip-entry-name", text: e.note || "出差报销" }));
			row.appendChild(el("span", { cls: "lg-trip-entry-amt is-income", text: "+" + fmtMoney(e.amount, cur, dec) }));
			// 金额填错了不用绕去明细：就在这儿把那条收入打开改，改完订阅会重画这张单子
			const edit = el("button", { cls: "lg-link-btn", attr: { type: "button", title: "改这笔到账的金额 / 日期 / 备注" }, text: "改" });
			edit.addEventListener("click", () => {
				new EntryModal(this.app, this.plugin, { entry: e }).open();
			});
			row.appendChild(edit);
			const rm = el("button", { cls: "lg-link-btn", attr: { type: "button", title: "不再关联这笔到账" }, text: "移出" });
			rm.addEventListener("click", () => {
				this.incomeEntryIds = this.incomeEntryIds.filter((id) => id !== e.id);
				this.paintIncomes(cur, dec);
				this.paintSummary(cur, dec);
			});
			row.appendChild(rm);
			list.appendChild(row);
		});
		host.appendChild(list);
	}

	private paintSummary(cur: string, dec: number): void {
		if (!this.summaryEl) return;
		const host = this.summaryEl;
		clear(host);
		const t = this.totals();
		const expected = t.cost + t.allowance;
		const settled = t.received > 0 && t.received >= t.cost;
		// 和出差总览、明细里那条到账记录用的是同一份结账行
		tripSettleItems(
			{
				cost: t.cost,
				allowance: t.allowance,
				expected,
				received: t.received,
				net: t.received - t.cost,
				diff: t.received - expected,
				settled
			},
			cur,
			dec
		).forEach((n) => host.appendChild(n));
	}

	/** 报销到账记到哪个收入分类：优先名字带「出差 / 差旅」的，没有就随便一个收入分类 */
	private travelCategory(): string {
		const cats = this.plugin.store.data.categories;
		const hit = cats.find((c) => c.kind === "income" && isTravelCategoryName(c.name)) || cats.find((c) => c.kind === "income");
		return hit?.id || "";
	}

	private createIncome(): void {
		const amount = Number(this.createAmount.value);
		const date = this.createDate.value;
		if (!Number.isFinite(amount) || amount <= 0) {
			new Notice("到账金额要大于 0");
			this.createAmount.focus();
			return;
		}
		if (!date) {
			new Notice("选一下到账日期");
			this.createDate.focus();
			return;
		}
		const store = this.plugin.store;
		const cat = this.travelCategory();
		if (!cat) {
			new Notice("账本里没有收入分类，先去设置里加一个");
			return;
		}
		const made = store.upsertEntry({
			kind: "income",
			amount,
			date,
			categoryId: cat,
			note: this.draft?.note?.trim() || this.name.trim() || "出差报销",
			memo: this.draft?.memo
		});
		if (!this.incomeEntryIds.includes(made.id)) this.incomeEntryIds.push(made.id);
		this.createAmount.value = "";
		const cur = store.data.settings.currency;
		const dec = store.data.settings.decimal;
		this.paintIncomes(cur, dec);
		this.paintSummary(cur, dec);
		new Notice(`已记一笔到账 ${fmtMoney(made.amount, cur, dec)}`);
	}

	/**
	 * 从「记一笔收入」切过来时，那笔收入还没落地 —— 到账金额就在上面那个框里，
	 * 保存单子的时候一起写。这样「收入分类选出差」等于一张报销单，不是一个空壳。
	 */
	private saveDraftIncome(): void {
		if (!this.draft || this.incomeEntryIds.length) return;
		const amount = Number(this.createAmount.value);
		if (!Number.isFinite(amount) || amount <= 0) return;
		const cat = this.draft.categoryId || this.travelCategory();
		if (!cat) return;
		// 改一条原来只记到月份的收入，人没动日期就别给它添上具体哪一天
		const keepMonth = !!this.draft.editingId && this.draft.date.length === 7 && !this.dateTouched;
		const date = keepMonth ? this.draft.date : (this.createDate.value || "").slice(0, 10) || todayISO();
		const made = this.plugin.store.upsertEntry({
			id: this.draft.editingId,
			kind: "income",
			amount,
			date,
			categoryId: cat,
			note: this.draft.note?.trim() || this.name.trim() || "出差报销",
			memo: this.draft.memo
		});
		if (!this.incomeEntryIds.includes(made.id)) this.incomeEntryIds.push(made.id);
	}

	private save(): void {
		const legs: TripLeg[] = this.legs
			.filter((d) => d.from && d.to)
			.map((d) => {
				const perDay = Number(d.perDay);
				const days = Number(d.days);
				return {
					from: d.from,
					to: d.to < d.from ? d.from : d.to,
					perDay: Number.isFinite(perDay) && perDay >= 0 ? perDay : undefined,
					days: d.daysCustom && Number.isFinite(days) && days > 0 ? Math.round(days) : undefined,
					place: d.place.trim() || undefined,
					origin: d.origin.trim() || undefined
				};
			});
		if (!legs.length) {
			new Notice("至少填一段行程的起止日期");
			return;
		}
		const trip = this.trip
			? this.plugin.store.updateTrip(this.trip.id, { name: this.name, legs, dayMode: this.mode, note: this.note })
			: this.plugin.store.addTrip({ name: this.name, legs, dayMode: this.mode, note: this.note });
		if (!trip) return;
		// 这张单子用的标准，记成下一次新建时的默认 —— 「填一次，以后自动带」。
		// 只影响以后：单子上已经写死了 perDay / days，旧单子的补贴金额不会跟着变。
		this.rememberDefaults(legs);
		this.saveDraftIncome();
		this.plugin.store.setTripEntries(trip.id, this.entryIds);
		this.plugin.store.setTripIncomes(trip.id, this.incomeEntryIds);
		new Notice(this.trip ? "已保存报销单" : this.draft ? `已记好「${trip.name}」` : `已建好「${trip.name}」`);
		this.onDone?.();
		this.close();
	}

	/** 把这次用的补贴标准 / 天数口径存成设置里的默认（下次新建自动带出来） */
	private rememberDefaults(legs: TripLeg[]): void {
		const store = this.plugin.store;
		const settings = store.data.settings;
		const perDay = legs.find((l) => typeof l.perDay === "number")?.perDay;
		let dirty = false;
		if (typeof perDay === "number" && perDay > 0 && perDay !== settings.travelPerDay) {
			settings.travelPerDay = perDay;
			dirty = true;
		}
		const mode: TripDayMode = this.mode === "workday" ? "workday" : "natural";
		if ((settings.travelDayMode || "natural") !== mode) {
			settings.travelDayMode = mode;
			dirty = true;
		}
		if (dirty) store.markChanged();
	}
}
