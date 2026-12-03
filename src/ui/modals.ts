import { App, Menu, Modal, Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import { autoNoteOf } from "../store";
import type { CustomField, CustomFieldType, CustomValue, Entry, Kind, SpreadFreq, SubCycle, SubMode } from "../types";
import { cardBalanceLabel, cardRows, recentCategories } from "../selectors";
import { marksFor } from "../marks";
import { clamp, evalAmount, fmtMoney, gapDays, isTravelCategoryName, parseItemDate, spreadDate, todayISO, weekdayLabel } from "../utils";
import { clear, el } from "./dom";
import { closeIconPicker, openIconPicker } from "./icon-picker";
import { CategoryManagerModal, nextPaletteColor } from "./category-manager";
import { t } from "../i18n";

export interface EntryModalOptions {
	date?: string;
	entry?: Entry;
	kind?: Kind;
	/** 预先挂到某张储值卡上（卡片详情里「用这张卡记一笔」） */
	cardId?: string;
}

/**
 * 多项录入里的一行。date 原样存着用户敲的（「11-10」「2026-11-10」），
 * 留空 = 这一项就是整条日期那天 —— 大多数时候一串零碎本来就都是同一天的。
 */
export interface MultiRow {
	note: string;
	amount: string;
	date: string;
}

export const emptyMultiRow = (): MultiRow => ({ note: "", amount: "", date: "" });

export class EntryModal extends Modal {
	private kind: Kind;
	private date: string;
	private categoryId: string;
	private note: string;
	private memo = "";
	private icon = "";
	private amountRaw = "";
	private editingId?: string;
	private wantService = false;
	/**
	 * 选中的记号（一个 id，空 = 不打记号）。
	 * 记号表由设置里的 marks 决定，这里不再写死 bad / lucky ——
	 * 用户新加的记号会直接出现在这一排胶囊里。
	 */
	private mark = "";
	/**
	 * 多项录入：一屏一列表格，一次记一串零碎。
	 * 攒了一堆小钱（早饭、奶茶、地铁、水果）时，一条一条开弹窗太费劲。
	 * 同一类型、同一分类、同一天，只写「名称 + 金额」，下面自动汇总。
	 */
	private multi = false;
	/** 多项录入的行。DOM 才是真相，重绘前会先同步回来 */
	private multiRows: MultiRow[] = [];
	/** 行输入框的引用：重绘前把还在这儿敲的值收回 multiRows，否则改个日期就白填 */
	private multiRowEls: { name: HTMLInputElement; amount: HTMLInputElement; date?: HTMLInputElement }[] = [];
	/** 表格里的行容器 / 合计那一行 */
	private multiRowBox?: HTMLElement;
	private multiTotalEl?: HTMLElement;
	/** 多项模式下右上角那个大号合计（是算出来的，不给改） */
	private multiSumEl?: HTMLElement;
	/** 正在编辑的这条原本带明细：编辑时也得摆出表格，否则一保存明细就没了 */
	private editingItems = false;
	/**
	 * 这条是不是按天记的。**不只看 kind**：净额账（打牌赢了）会从支出翻成收入，
	 * 但它仍然是几场牌各有各的日子，日期那一列不能因为翻成收入就消失。
	 * 判断依据就一条：日期长到 10 位就是按天记的（收入按月记只有 7 位）。
	 */
	private get dayPrecision(): boolean {
		return this.date.length >= 10;
	}
	/** 订阅周期：空 = 不是订阅（仅支出）。按月/按年扣的固定开销 */
	private sub: SubCycle | "" = "";
	/**
	 * 临时支出：买了还会二手出掉（卡带、相机、票）。
	 * 和订阅共用同一栏 —— 都是「钱先出去、之后有下文」，只是下文不一样。
	 */
	private temp = false;
	/**
	 * 出差待报销：这笔钱先垫着，公司会给报回来 —— 勾上就先不算支出。
	 * 报销一般要等到下个月月底，不勾的话这个月的支出会被一趟出差撑爆。
	 */
	private wantPending = false;
	/** 回收价：原样存输入（可能是算式），提交时再算 */
	private resaleRaw = "";
	private resaleInput?: HTMLInputElement;
	/**
	 * 现在多少钱：同款后来降价了，记下现价只用来算「早买贵了多少」。
	 * 这是心里那笔账，不进任何合计 —— 没有人退钱，支出照旧。
	 */
	private priceNowRaw = "";
	private priceNowInput?: HTMLInputElement;
	/** 本该多少：收入侧的反向「现价」，少拿的那部分算亏损 */
	private shouldBeRaw = "";
	private shouldBeInput?: HTMLInputElement;
	/** 从哪张储值卡里扣：空 = 不关联（现金/其他） */
	private cardId = "";
	/** 这笔用掉多少赠金。原样存输入（可能是算式），提交时再算 */
	private cardBonusRaw = "";
	private bonusInput?: HTMLInputElement;
	/** 分次：一次付掉、按次摊开 */
	private spreadOn = false;
	private spreadCount = "16";
	private spreadFreq: SpreadFreq = "week";

	private amountInput!: HTMLInputElement;
	private dateInput!: HTMLInputElement;
	private noteInput!: HTMLInputElement;
	private memoInput!: HTMLInputElement;
	/** 这一周的日条：点一下换日期，改了就只换高亮、不重画整张表 */
	private weekStrip?: HTMLElement;
	/** 重画前记一下焦点在哪一格，画完还回去 —— 不然一改分类/日期手就被踢走 */
	private focusSlot: "note" | "amount" | "date" | "memo" | null = null;
	private hintEl!: HTMLElement;
	private spreadPane!: HTMLElement;
	/** 金额变化时重算分次摘要 */
	private spreadRepaint?: () => void;
	/** 金额变化时重算「这张卡刷完还剩多少」 */
	private cardRepaint?: () => void;
	/** 金额变化时重算订阅折算 */
	private subRepaint?: () => void;
	/** 金额或现价变化时重算「早买贵了多少」 */
	private priceRepaint?: () => void;
	private savedHint?: string;
	/** 自定义属性的值。键是字段 id，只存标量 */
	private custom: Record<string, CustomValue> = {};

	constructor(app: App, private plugin: FinanceLedgerPlugin, opts: EntryModalOptions = {}) {
		super(app);
		const entry = opts.entry;
		this.editingId = entry?.id;
		this.kind = entry?.kind || opts.kind || "expense";
		this.date = entry?.date || opts.date || todayISO();
		/**
		 * 普通收入只记到月份。但**净额账**（明细里有负数那种，打牌赢了）是按天记的 ——
		 * 一场一场各有各的日子，截成月份等于把「赢的是哪天」全抹掉。
		 */
		const netEntry = entry?.items?.some((it) => it.amount < 0) === true;
		if (this.kind === "income" && this.date.length > 7 && !netEntry) this.date = this.date.slice(0, 7);
		this.categoryId = entry?.categoryId || "";
		this.note = entry?.note || "";
		this.memo = entry?.memo || "";
		this.icon = entry?.icon || "";
		this.amountRaw = entry ? String(entry.amount) : "";
		this.wantService = entry ? this.plugin.store.isService(entry.id) : false;
		this.mark = entry?.mark || "";
		this.sub = entry?.sub || "";
		this.temp = entry?.temp === true;
		this.wantPending = entry?.pendingReimb === true;
		this.resaleRaw = entry?.resale ? String(entry.resale) : "";
		this.priceNowRaw = entry?.priceNow ? String(entry.priceNow) : "";
		this.shouldBeRaw = entry?.shouldBe ? String(entry.shouldBe) : "";
		this.cardId = entry?.cardId || opts.cardId || "";
		this.cardBonusRaw = entry?.cardBonus ? String(entry.cardBonus) : "";
		// 自定义属性：老记录可能没有，空对象兜底；不传下去就是「一条都没填」
		this.custom = { ...(entry?.custom || {}) };
		if (entry?.spread) {
			this.spreadOn = true;
			this.spreadCount = String(entry.spread.count);
			this.spreadFreq = entry.spread.freq;
		}
		// 这是一条「攒起来」的账：编辑它就等于编辑里面那几行，直接摆表格
		if (entry?.items?.length) {
			this.editingItems = true;
			this.multi = true;
			this.multiRows = entry.items.map((it) => ({
				note: it.note,
				amount: String(it.amount),
				// 存的是完整日期，表格里也照原样摆，不动它就不会丢年份
				date: it.date || ""
			}));
			// 末尾留一行空的，接着加项不用先点「加一行」
			this.multiRows.push(emptyMultiRow());
		}
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-entry");
		this.titleEl.setText(this.editingId ? "编辑记录" : "记一笔");
		this.renderForm({ focus: true });
	}

	onClose(): void {
		// 挑图标的浮层挂在 body 上，不跟着弹窗走，得手动收
		closeIconPicker();
		clear(this.contentEl);
	}

	private defaultCategory(): string {
		const list = this.plugin.store.categoriesOf(this.kind);
		if (!list.length) return "";
		const recents = recentCategories(this.plugin.store.data, this.kind, 6);
		const hit = recents.map((id) => list.find((c) => c.id === id)).find(Boolean);
		return hit ? hit.id : list[0].id;
	}

	/**
	 * 切「支出 / 收入」时，原来那个分类该跟着走到另一边去哪。
	 *
	 * 支出分类和收入分类是两套 id：收入那侧本来就有个「兼职」，从支出切回收入时
	 * 该落回那个「兼职」，而不是随手跳到「最近用过的收入分类」。找不到同名的才退回默认分类。
	 * **这里不新建分类** —— 用户可能切过去看一眼又切回来，不该在设置里凭空多一个空分类。
	 */
	private categoryAcrossKind(kind: Kind): string {
		const cat = this.categoryId ? this.plugin.store.category(this.categoryId) : undefined;
		if (cat) {
			if (cat.kind === kind) return cat.id;
			const name = cat.name.trim();
			const same = this.plugin.store.categoriesOf(kind).find((c) => c.name.trim() === name);
			if (same) return same.id;
		}
		return this.defaultCategory();
	}

	private renderForm(opts: { focus?: boolean } = {}): void {
		const c = this.contentEl;
		// 重绘前先把还在输入框里的原样收回来，否则一改日期/一切类型就白填了
		if (this.amountInput) this.amountRaw = this.amountInput.value;
		if (this.resaleInput) this.resaleRaw = this.resaleInput.value;
		if (this.priceNowInput) this.priceNowRaw = this.priceNowInput.value;
		if (this.shouldBeInput) this.shouldBeRaw = this.shouldBeInput.value;
		// 重画之后旧的那一格已经不在文档里了，别让 updateHint 还往它上面写
		this.priceRepaint = undefined;
		// 焦点也得收回来：重建 DOM 之后原来的输入框已经不在文档里，
		// 不还回去的话手就被踢到别处（以前是固定落回金额，正在敲日期都能被抢走）
		const active = activeDocument.activeElement;
		this.focusSlot = !active
			? null
			: active === this.noteInput
			? "note"
			: active === this.amountInput
			? "amount"
			: active === this.dateInput
			? "date"
			: active === this.memoInput
			? "memo"
			: null;
		this.syncMulti();
		// 会出掉的东西只算临时支出，不当耐用品摊 —— 它本来就不打算久留
		if (this.temp) this.wantService = false;
		clear(c);
		if (!this.categoryId || !this.plugin.store.category(this.categoryId)) this.categoryId = this.defaultCategory();

		/* 类型切换 + 图标 + 多项 */
		const segRow = el("div", { cls: "lg-seg-row" });
		const seg = el("div", { cls: "lg-seg" });
		(["expense", "income"] as Kind[]).forEach((k) => {
			const btn = el("button", {
				cls: "lg-seg-btn" + (this.kind === k ? " is-active" : ""),
				attr: { type: "button" },
				text: k === "expense" ? "支出" : "收入",
				on: {
					click: () => {
						if (this.kind === k) return;
						this.kind = k;
						// 同名分类跟着换边（兼职 → 兼职），换不过去才退回默认分类
						this.categoryId = this.categoryAcrossKind(k);
						this.date = k === "income" ? this.date.slice(0, 7) : this.date.length === 7 ? this.date + "-01" : this.date;
						this.renderForm();
					}
				}
			});
			seg.appendChild(btn);
		});
		segRow.appendChild(seg);
		// 多项录入里每一行都是光秃秃的一条，没有「这一笔挑个图标」的位置
		if (!this.multi) segRow.appendChild(this.buildIconButton());
		// 编辑一条已有的记录时不摆这张表格：改的是「这一笔」，不是再记一批。
		// 例外是这条本来就有明细 —— 那得让人改得了里面那几行
		if (!this.editingId || this.editingItems) segRow.appendChild(this.buildMultiToggle());
		c.appendChild(segRow);

		if (this.multi) {
			// 表格模式自己有一套焦点规则（renderMulti 里停在第一行名称上）
			this.focusSlot = null;
			this.renderMulti(c);
			return;
		}

		/* 名称 + 金额：一行。习惯都是先写叫什么、再写多少钱，
		   把名称压到分类底下去写，等于每记一笔都要往回找一次 */
		const cur = this.plugin.store.data.settings.currency;
		const hero = el("div", { cls: "lg-hero" });
		this.noteInput = el("input", {
			cls: "lg-hero-name",
			attr: { type: "text", placeholder: "名称，比如午饭", autocomplete: "off" }
		});
		this.noteInput.value = this.note;
		this.noteInput.addEventListener("input", () => (this.note = this.noteInput.value));
		this.noteInput.addEventListener("keydown", (ev) => {
			if (ev.key !== "Enter") return;
			ev.preventDefault();
			// 名称写完直接跳到金额 —— 中间隔着一个金额框，手不用离开键盘
			if (!this.amountInput.value.trim()) {
				this.amountInput.focus();
				return;
			}
			this.submit(ev.metaKey || ev.ctrlKey);
		});
		hero.appendChild(this.noteInput);

		const amountWrap = el("div", { cls: "lg-amount-wrap" });
		amountWrap.appendChild(el("span", { cls: "lg-amount-cur", text: cur }));
		this.amountInput = el("input", {
			cls: "lg-amount-input",
			attr: { type: "text", inputmode: "decimal", placeholder: "0", autocomplete: "off", spellcheck: "false" }
		});
		this.amountInput.value = this.amountRaw;
		this.amountInput.addEventListener("input", () => {
			this.amountRaw = this.amountInput.value;
			this.amountInput.removeClass("is-error");
			this.updateHint();
		});
		this.amountInput.addEventListener("keydown", (ev) => {
			if (ev.key === "Enter") {
				ev.preventDefault();
				this.submit(ev.metaKey || ev.ctrlKey);
			}
		});
		amountWrap.appendChild(this.amountInput);
		hero.appendChild(amountWrap);
		c.appendChild(hero);
		this.hintEl = el("div", { cls: "lg-amount-hint" });
		c.appendChild(this.hintEl);

		/* 日期 */
		c.appendChild(this.buildDateBlock());

		/* 分类 */
		c.appendChild(this.buildCategoryBlock());

		/* 账户已隐藏：记账时不选账户，统一落到默认账户上（旧数据里的账户归属不受影响） */

		/* 备注：单独一行纯文本，记点「和谁、在哪」这种细节 */
		const memoRow = el("div", { cls: "lg-field" });
		memoRow.appendChild(el("label", { cls: "lg-field-label", text: t("备注") }));
		this.memoInput = el("input", {
			cls: "lg-input",
			attr: { type: "text", placeholder: t("可以空着。写点细节：和谁、在哪、为什么"), autocomplete: "off" }
		});
		this.memoInput.value = this.memo;
		this.memoInput.addEventListener("input", () => (this.memo = this.memoInput.value));
		this.memoInput.addEventListener("keydown", (ev) => {
			if (ev.key === "Enter") {
				ev.preventDefault();
				this.submit(ev.metaKey || ev.ctrlKey);
			}
		});
		memoRow.appendChild(this.memoInput);
		c.appendChild(memoRow);

		/* 亏损：支出看「现在多少钱」，收入看「本该多少」。
		   差价不进现金流，但会算进当月支出和预算 —— 预算吃紧了才知道要补 */
		c.appendChild(this.buildLossRow(cur));

		/* 分次：网球班、房租、年卡这种「一次付掉、按次摊」的 */
		if (this.kind === "expense") c.appendChild(this.buildSpreadBlock());

		/* 顺手勾一下的几个记号：大件 / 出差待报销 / 用户自己定义的那些，一律同一排 */
		const checkRow = el("div", { cls: "lg-check-row" });
		// 「大件」和订阅/充值同属进阶模块：没开就整块不摆，不然一堆看不懂的格子和标记
		// 会挂在免费版的每一条记录上；买了（激活）之后自己就回来了
		const svcOn = this.plugin.moduleOn("service");
		if (this.kind === "expense") {
			if (svcOn) {
				checkRow.appendChild(
					this.buildCheckChip("🧰", "大件", this.wantService, "收编为耐用品，按天/按次摊本钱", (v) => {
						this.wantService = v;
						// 大件按天摊、会出掉按净额算，两条路只能走一条 —— 反过来勾也得把对面摘掉
						if (v && this.temp) {
							this.temp = false;
							this.renderForm();
						}
					})
				);
			}
			// 出差模块关掉的人：没有报销单，这个标记也没处核销，整块不出现
			if (this.plugin.moduleOn("trip")) {
				checkRow.appendChild(
					this.buildCheckChip(
						"🧳",
						"出差待报销",
						this.wantPending,
						"交通、住宿这种先垫着、回头公司报的 —— 勾上就先不计入支出，报销到账后再核销（明细里随时能取消）",
						(v) => (this.wantPending = v)
					)
				);
			}
		}
		// 记号接在同一排后面：以前单起一行，两排胶囊左边不齐，看着像两组不相干的东西
		this.mountMarkChips(checkRow);
		c.appendChild(checkRow);

		/* 订阅 / 回收 / 储值卡：三块各管各的，各有各的开关
		   订阅 = 多久扣一次；回收 = 以后能收回多少；储值卡 = 这笔从哪张卡里出。
		   它们都是进阶模块，关着的那一块一个字都不露 */
		if (this.kind === "expense") {
			const subOn = this.plugin.moduleOn("recur");
			const resaleOn = this.plugin.moduleOn("resale");
			const cardOn = this.plugin.moduleOn("card");
			if (subOn || resaleOn || cardOn) {
				if (subOn) c.appendChild(this.buildSubBlock());
				if (resaleOn) c.appendChild(this.buildResaleBlock());
				if (cardOn) c.appendChild(this.buildCardBlock());
			} else if (svcOn) {
				// 大件还开着，只是这三块没开 —— 不用一整句「模块已收起」吓人
				c.appendChild(this.buildServiceOffNote());
			}
		}

		/* 底部按钮 */
		const footer = el("div", { cls: "lg-modal-footer" });
		if (this.editingId) footer.appendChild(this.buildDeleteButton());
		footer.appendChild(el("div", { cls: "lg-spacer" }));

		if (!this.editingId) {
			const again = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "保存并继续" });
			again.addEventListener("click", () => this.submit(true));
			footer.appendChild(again);
		}
		const save = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "保存" });
		save.addEventListener("click", () => this.submit(false));
		footer.appendChild(save);
		c.appendChild(footer);

		const tip = el("div", { cls: "lg-modal-tip", text: "Enter 跳到下一格（金额里按 Enter 直接保存）· 金额支持 12+8 这样的算式" });
		c.appendChild(tip);

		this.updateHint();
		// 打开时停在名称上；名称已经填了（编辑旧记录）就直接选金额。
		// 只在**打开**（和「保存并继续」）时抢焦点 —— 每次重画都抢，
		// 用户正在别处打字就会被硬拽到金额那一格（输入日期时最明显）
		const restore = this.focusSlot;
		this.focusSlot = null;
		if (opts.focus) {
			window.setTimeout(() => {
				// 30ms 里用户可能已经自己点到某一格了（比如直接去改日期）—— 别抢
				const now = activeDocument.activeElement;
				if (now && now !== activeDocument.body && this.contentEl.contains(now)) return;
				if (!this.noteInput.value.trim()) {
					this.noteInput.focus();
					return;
				}
				this.amountInput.focus();
				this.amountInput.select();
			}, 30);
			return;
		}
		if (!restore) return;
		const target =
			restore === "note" ? this.noteInput : restore === "amount" ? this.amountInput : restore === "date" ? this.dateInput : this.memoInput;
		target.focus();
		// 金额是「选中全部」的：重画后接着敲就是替换，而不是插在旧数中间
		if (restore === "amount") this.amountInput.select();
		else if (restore === "note") this.noteInput.setSelectionRange?.(this.noteInput.value.length, this.noteInput.value.length);
	}

	/**
	 * 亏损那一行：支出填「同款现在多少钱」，收入填「本该拿到多少」。
	 *
	 * 差出来的钱不进现金流（没人退你），但会算进当月支出和预算 ——
	 * 预算被这笔亏撑大，才会想着用兼职把它补回来。
	 */
	private buildLossRow(cur: string): HTMLElement {
		const dec = this.plugin.store.data.settings.decimal;
		const isExpense = this.kind === "expense";
		const row = el("div", { cls: "lg-field" });
		row.appendChild(el("label", { cls: "lg-field-label", text: isExpense ? t("现在多少钱") : t("本该多少") }));
		const wrap = el("div", { cls: "lg-price-wrap" });
		wrap.appendChild(el("span", { cls: "lg-resale-cur", text: cur }));
		const input = el("input", {
			cls: "lg-input lg-price-input",
			attr: {
				type: "text",
				inputmode: "decimal",
				autocomplete: "off",
				placeholder: isExpense ? t("同款现在卖多少，可空着") : t("本来该拿到多少，可空着")
			}
		});
		input.value = isExpense ? this.priceNowRaw : this.shouldBeRaw;
		const gapEl = el("span", { cls: "lg-price-gap is-hidden" });
		gapEl.setAttribute("title", t("不进现金流，但算进当月支出和预算"));
		const paint = () => {
			if (isExpense) this.priceNowRaw = input.value;
			else this.shouldBeRaw = input.value;
			const paid = evalAmount(this.amountInput?.value || this.amountRaw);
			const base = evalAmount(input.value);
			let gap = 0;
			if (paid !== null && base !== null) gap = Math.round((isExpense ? paid - base : base - paid) * 100) / 100;
			gapEl.setText(gap > 0 ? t("亏") + " " + fmtMoney(gap, cur, dec) : "");
			gapEl.toggleClass("is-hidden", gap <= 0);
		};
		input.addEventListener("input", paint);
		if (isExpense) this.priceNowInput = input;
		else this.shouldBeInput = input;
		wrap.appendChild(input);
		wrap.appendChild(gapEl);
		row.appendChild(wrap);
		this.priceRepaint = paint;
		paint();
		return row;
	}

	/** 编辑态的删除按钮：第一次点变成「确认删除？」，三秒内再点才真删 */
	private buildDeleteButton(): HTMLElement {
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
			this.plugin.store.deleteEntry(this.editingId!);
			new Notice("已删除");
			this.close();
		});
		return del;
	}

	/* ---------------- 日期 / 分类（单项和多项共用） ---------------- */

	/**
	 * 日期框里那个值靠不靠得住。
	 *
	 * 年份敲到一半时浏览器也会给出一个「合法」值 —— 敲一个 2 就是 `0002-11-14`，
	 * 以前这个数会直接写进 this.date 然后整张表重画，于是那一年就停在了 0002，
	 * 焦点还被抢到金额上。所以年份不像年份的一律不认。
	 */
	private static saneDay(raw: string): string | null {
		const text = (raw || "").trim();
		if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
		const y = Number(text.slice(0, 4));
		const m = Number(text.slice(5, 7));
		const d = Number(text.slice(8, 10));
		if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
		return text;
	}

	private static saneMonth(raw: string): string | null {
		const text = (raw || "").trim();
		if (!/^\d{4}-\d{2}$/.test(text)) return null;
		const y = Number(text.slice(0, 4));
		const m = Number(text.slice(5, 7));
		return y >= 1900 && y <= 2100 && m >= 1 && m <= 12 ? text : null;
	}

	/**
	 * 换日期但**不重画整张表**。
	 *
	 * 重画会把正在输入的那个日期框一起换掉：焦点丢了、刚敲的年也被打断。
	 * 日期真正牵动的只有两处 —— 周条上的高亮、下面那句提示。
	 */
	private setDate(next: string, opts: { syncInput?: boolean } = {}): void {
		this.date = next;
		if (opts.syncInput !== false && this.dateInput) this.dateInput.value = this.dayPrecision ? next.slice(0, 10) : next.slice(0, 7);
		// 跳到别的周了，周条上就没有这一天可高亮 —— 只换那条，别整张表重建
		const stale = this.weekStrip && !this.weekStrip.querySelector(`.lg-week-pill[title="${next}"]`);
		if (stale) {
			const fresh = this.buildWeekStrip();
			this.weekStrip!.replaceWith(fresh);
			this.weekStrip = fresh;
		}
		this.paintDateDeps();
	}

	private paintDateDeps(): void {
		if (this.weekStrip) {
			for (const pill of Array.from(this.weekStrip.querySelectorAll<HTMLElement>(".lg-week-pill"))) {
				pill.classList.toggle("is-active", pill.getAttribute("title") === this.date);
			}
		}
		// 分次那一栏写着「从哪天开始」，换了日期得跟着改
		if (this.spreadOn) this.paintSpread();
		// 多项表格里每行的日期占位符写的是「留空就是整条那天」，也得跟着换
		if (this.multi) {
			const hint = this.date.slice(5, 10);
			for (const input of Array.from(this.contentEl.querySelectorAll<HTMLInputElement>(".lg-multi-date"))) {
				input.placeholder = hint || "同整条";
			}
		}
		this.updateHint();
	}

	private buildDateBlock(): HTMLElement {
		const wrap = el("div");
		if (this.dayPrecision) {
			const strip = this.buildWeekStrip();
			this.weekStrip = strip;
			wrap.appendChild(strip);
			const row = el("div", { cls: "lg-field" });
			row.appendChild(el("label", { cls: "lg-field-label", text: "日期" }));
			this.dateInput = el("input", { cls: "lg-input", attr: { type: "date" } });
			this.dateInput.value = this.date;
			this.dateInput.addEventListener("change", () => {
				const day = EntryModal.saneDay(this.dateInput.value);
				if (day) {
					this.dateInput.removeClass("is-error");
					this.setDate(day, { syncInput: false });
					return;
				}
				// 清空了就当今天；剩下的是敲了一半的年份，先不认，等 blur / 保存时再兜
				if (!this.dateInput.value) this.setDate(todayISO());
			});
			// 离开这一格还没凑成一个像样的日子：把框里的值改回认得的那个，别让它带着 0002 去保存
			this.dateInput.addEventListener("blur", () => {
				if (!EntryModal.saneDay(this.dateInput.value)) this.dateInput.value = this.date;
			});
			row.appendChild(this.dateInput);
			wrap.appendChild(row);
			return wrap;
		}
		const row = el("div", { cls: "lg-field" });
		row.appendChild(el("label", { cls: "lg-field-label", text: "月份" }));
		this.dateInput = el("input", { cls: "lg-input", attr: { type: "month" } });
		this.dateInput.value = this.date.slice(0, 7);
		this.dateInput.addEventListener("change", () => {
			const month = EntryModal.saneMonth(this.dateInput.value);
			if (month) {
				this.dateInput.removeClass("is-error");
				this.setDate(month, { syncInput: false });
				return;
			}
			if (!this.dateInput.value) this.setDate(todayISO().slice(0, 7));
		});
		this.dateInput.addEventListener("blur", () => {
			if (!EntryModal.saneMonth(this.dateInput.value)) this.dateInput.value = this.date.slice(0, 7);
		});
		row.appendChild(this.dateInput);
		wrap.appendChild(row);
		wrap.appendChild(el("div", { cls: "lg-field-note", text: "收入按月记录即可，不用精确到某一天。" }));
		return wrap;
	}

	private buildCategoryBlock(): HTMLElement {
		const catBlock = el("div", { cls: "lg-field lg-field-block" });
		const catHead = el("div", { cls: "lg-field-head" });
		catHead.appendChild(el("label", { cls: "lg-field-label", text: this.kind === "expense" ? t("支出分类") : t("收入分类") }));
		// 组右侧的「管理」：这一组分类的唯一明确入口。**不再走「打开设置 + 关掉弹窗」** ——
		// 那样会把填了一半的金额、多项表格整个丢掉。这里是同层浮层，回来接着填。
		catHead.appendChild(
			el("button", {
				cls: "lg-group-manage",
				attr: { type: "button", title: "改名、颜色、图标、排序、停用、并入其他分类" },
				text: "管理",
				on: { click: () => this.openCategoryManager() }
			})
		);
		catBlock.appendChild(catHead);

		const grid = el("div", { cls: "lg-cat-grid" });
		// 停用的分类平时不出现在记账弹窗里；但这条记录本来就在那一类时得露出来，
		// 否则打开一条老记录会看见「一个都没选中」，像是分类丢了
		const tripOn = this.plugin.moduleOn("trip");
		// 「出差」一直在收入分类里：买了出差模块的人点它直接变报销单，
		// 没买的人照常记一笔出差补贴，不该因为这个分类被藏起来找不着
		const list = this.plugin.store.categoriesOf(this.kind, true).filter((cat) => !cat.archived || cat.id === this.categoryId);
		list.forEach((cat) => {
			const active = cat.id === this.categoryId;
			const chip = el("button", {
				cls: "lg-cat-chip" + (active ? " is-active" : "") + (cat.archived ? " is-archived" : ""),
				attr: { type: "button" },
				style: { "--chip": cat.color },
				on: {
					click: () => {
						// 收入选到「出差 / 差旅」：这笔钱里有垫付的交通住宿，按报销单来记 ——
						// 界面直接换成报销单（行程、垫付、到账），刚填的金额/日期/备注带过去
						if (tripOn && this.kind === "income" && isTravelCategoryName(cat.name)) {
							this.switchToTrip(cat.id);
							return;
						}
						this.categoryId = cat.id;
						grid.querySelectorAll(".lg-cat-chip").forEach((n) => n.removeClass("is-active"));
						chip.addClass("is-active");
						this.updateHint();
					}
				}
			});
			chip.appendChild(el("span", { cls: "lg-cat-emoji", text: cat.icon || "•" }));
			chip.appendChild(el("span", { cls: "lg-cat-name", text: cat.name }));
			chip.setAttribute("title", `${cat.name}${cat.archived ? "（已停用）" : ""} · 选它记账；改名或换色点上面「管理」`);
			chip.addEventListener("dblclick", (ev) => {
				ev.preventDefault();
				ev.stopPropagation();
				this.openCategoryManager(cat.id);
			});
			chip.addEventListener("contextmenu", (ev) => {
				ev.preventDefault();
				ev.stopPropagation();
				openIconPicker(chip, cat.icon || "", (icon) => {
					this.plugin.store.updateCategory(cat.id, { icon: icon || undefined });
					this.renderForm();
				});
			});
			grid.appendChild(chip);
		});

		const addChip = el("button", { cls: "lg-cat-chip lg-cat-add", attr: { type: "button", title: "就地新建一个分类，不用离开这一页" } });
		addChip.appendChild(el("span", { cls: "lg-cat-emoji", text: "＋" }));
		addChip.appendChild(el("span", { cls: "lg-cat-name", text: "新建" }));
		addChip.addEventListener("click", () => {
			addChip.replaceWith(this.buildCategoryCreator());
		});
		grid.appendChild(addChip);
		catBlock.appendChild(grid);

		// 已经停在「出差」分类上（比如默认分类就是它）：给一条去报销单的路，
		// 否则这笔会记成一条光秃秃的收入，垫付核销、补贴都无从算起
		if (this.multi === false && this.kind === "income") {
			const cat = this.plugin.store.category(this.categoryId);
			const linked = this.editingId ? this.plugin.store.tripOfEntry(this.editingId) : undefined;
			if (cat && isTravelCategoryName(cat.name) && !linked) {
				const note = el("div", { cls: "lg-field-note is-block" });
				if (tripOn) {
					const link = el("a", {
						cls: "lg-trip-jump",
						attr: { href: "#" },
						text: "按报销单记：填行程、挑垫付，到账后只算净收入 →",
						on: {
							click: (ev) => {
								ev.preventDefault();
								this.switchToTrip(cat.id);
							}
						}
					});
					note.appendChild(link);
				} else {
					// 没买「出差报销单」：这笔就老老实实是收入，顺手说一句在哪儿开
					note.setText("这一笔会按普通收入记。想按报销单记（垫付核销、按天补贴），先去设置 → 模块 里打开「出差报销单」。");
				}
				catBlock.appendChild(note);
			}
		}
		return catBlock;
	}

	private openCategoryManager(focusId?: string): void {
		new CategoryManagerModal(this.app, this.plugin, {
			kind: this.kind,
			focusId,
			// 关掉浮层之后把芯片重画一遍：改名、换色、停用、排序都在那边改的
			onChange: () => this.renderForm()
		}).open();
	}

	/**
		 * 自定义属性这一组。
		 *
		 * 和「分类」不一样：分类是选已有的，属性是填值。所以这里不是一排芯片，
		 * 是「标签 + 输入框」的格子；最后一个格子永远是虚线框的「+ 自定义属性」，
		 * 点开就在原地起名、选类型，和截图里那个入口是一个意思。
		 */
	private buildCustomBlock(): HTMLElement {
		const block = el("div", { cls: "lg-field lg-field-block" });
		const head = el("div", { cls: "lg-field-head" });
		head.appendChild(el("label", { cls: "lg-field-label", text: t("自定义属性") }));
		head.appendChild(el("span", { cls: "lg-field-note", text: t("右键字段可以删掉它") }));
		block.appendChild(head);

		const grid = el("div", { cls: "lg-custom-grid" });
		for (const f of this.plugin.store.customFieldsOf(this.kind)) grid.appendChild(this.buildCustomCell(f));

		const add = el("button", { cls: "lg-custom-add", attr: { type: "button", title: t("加一个自己的字段（支付方式、报销人、项目代号…）") } });
		add.appendChild(el("span", { cls: "lg-custom-add-plus", text: "＋" }));
		add.appendChild(el("span", { text: "自定义属性" }));
		add.addEventListener("click", () => add.replaceWith(this.buildFieldCreator()));
		grid.appendChild(add);
		block.appendChild(grid);
		return block;
	}

	private buildCustomCell(field: CustomField): HTMLElement {
		const cell = el("div", { cls: "lg-custom-cell", attr: { title: `${field.name} · 右键删除这个字段` } });
		cell.appendChild(el("span", { cls: "lg-custom-label", text: field.name }));

		let input: HTMLElement;
		const cur = this.custom[field.id];
		if (field.type === "checkbox") {
			const on = cur === true;
			const btn = el("button", {
				cls: "lg-custom-check" + (on ? " is-on" : ""),
				attr: { type: "button" },
				text: on ? "✓" : "—"
			});
			btn.addEventListener("click", () => {
				const next = cur !== true;
				if (next) this.custom[field.id] = true;
				else delete this.custom[field.id];
				btn.toggleClass("is-on", next);
				btn.setText(next ? "✓" : "—");
			});
			input = btn;
		} else if (field.type === "select") {
			const sel = el("select", { cls: "lg-input lg-custom-input" });
			sel.appendChild(el("option", { attr: { value: "" }, text: "—" }));
			for (const o of field.options || []) sel.appendChild(el("option", { attr: { value: o }, text: o }));
			sel.value = typeof cur === "string" ? cur : "";
			sel.addEventListener("change", () => {
				if (sel.value) this.custom[field.id] = sel.value;
				else delete this.custom[field.id];
			});
			input = sel;
		} else {
			const inp = el("input", {
				cls: "lg-input lg-custom-input",
				attr: {
					type: field.type === "number" || field.type === "money" ? "number" : field.type === "date" ? "date" : "text",
					inputmode: field.type === "money" ? "decimal" : undefined,
					placeholder: field.type === "money" ? "金额" : field.type === "date" ? "" : "填点"
				}
			});
			inp.value = cur === undefined || cur === null ? "" : String(cur);
			inp.addEventListener("input", () => {
				const v = inp.value.trim();
				if (!v) {
					delete this.custom[field.id];
					return;
				}
				if (field.type === "number" || field.type === "money") {
					const n = Number(v);
					if (Number.isFinite(n)) this.custom[field.id] = n;
					return;
				}
				this.custom[field.id] = v;
			});
			input = inp;
		}
		cell.appendChild(input);

		cell.addEventListener("contextmenu", (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			const menu = new Menu();
			menu.addItem((item) =>
				item.setTitle("删除这个字段（记录里的值保留）").onClick(() => {
					this.plugin.store.deleteCustomField(field.id);
					delete this.custom[field.id];
					this.renderForm();
				})
			);
			menu.showAtMouseEvent(ev);
		});
		return cell;
	}

	/** 就地起一个字段：名字 + 类型（下拉得填选项），加完立刻出现在上面那排格子里 */
	private buildFieldCreator(): HTMLElement {
		const wrap = el("div", { cls: "lg-custom-creator" });
		const name = el("input", { cls: "lg-input", attr: { type: "text", placeholder: t("字段名（支付方式 / 报销人）"), autocomplete: "off" } });
		const type = el("select", { cls: "lg-input" });
		const TYPES: [CustomFieldType, string][] = [
			["text", "文本"],
			["number", "数字"],
			["money", "金额"],
			["date", "日期"],
			["checkbox", "勾选"],
			["select", "下拉"]
		];
		for (const [v, label] of TYPES) type.appendChild(el("option", { attr: { value: v }, text: label }));
		const options = el("input", { cls: "lg-input", attr: { type: "text", placeholder: t("选项，用逗号隔开（现金,刷卡,转账）"), autocomplete: "off" } });
		options.addClass("is-hidden");

		const commit = () => {
			const n = name.value.trim();
			if (!n) {
				name.focus();
				return;
			}
			const ftype = type.value as CustomFieldType;
			const opts = options.value
				.split(/[,，]/)
				.map((s) => s.trim())
				.filter(Boolean);
			if (ftype === "select" && !opts.length) {
				new Notice(t("下拉字段至少要有两个选项"));
				options.focus();
				return;
			}
			this.plugin.store.addCustomField(n, ftype, { options: opts, scope: this.kind });
			this.renderForm();
		};

		type.addEventListener("change", () => options.toggleClass("is-hidden", type.value !== "select"));
		name.addEventListener("keydown", (ev) => {
			if (ev.key === "Enter") {
				ev.preventDefault();
				ev.stopPropagation();
				commit();
			}
		});
		const ok = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: "加" });
		ok.addEventListener("click", commit);

		wrap.appendChild(name);
		wrap.appendChild(type);
		wrap.appendChild(options);
		wrap.appendChild(ok);
		window.setTimeout(() => name.focus(), 20);
		return wrap;
	}

	/* ---------------- 多项录入 ---------------- */

	/** 单项 / 多项的切换。放在类型右边，一眼就知道记账还有另一种写法 */
	private buildMultiToggle(): HTMLElement {
		const btn = el("button", {
			cls: "lg-multi-toggle" + (this.multi ? " is-on" : ""),
			attr: { type: "button" },
			text: this.multi ? "一笔一笔" : "多项"
		});
		btn.setAttribute("title", this.multi ? "回到单笔记账" : "一次记一串零碎：左边名称、右边金额，下面自动汇总");
		btn.addEventListener("click", () => {
			this.syncMulti();
			if (this.multi) {
				this.multi = false;
				// 只填了一行的话，把它带回单笔表单 —— 不然切回来是一片空白，像白填了
				const filled = this.multiRows.filter((r) => r.note.trim() || r.amount.trim());
				if (filled.length === 1) {
					this.note = filled[0].note;
					this.amountRaw = filled[0].amount;
				} else if (filled.length > 1) {
					// 好几行并成一笔：名称留着，金额换成合计数。那几行还在内存里，切回来还在。
					// 取绝对值 —— 单笔表单的金额框只认正数，方向留给类型那两颗按钮
					this.amountRaw = String(Math.abs(this.multiTotal().total));
				}
				this.renderForm();
				return;
			}
			// 单笔表单里已经写了东西，就带进第一行，别让人重打一遍
			if (!this.multiRows.length) this.multiRows = [emptyMultiRow()];
			if (!this.multiRows.some((r) => r.note.trim() || r.amount.trim()) && (this.note.trim() || this.amountRaw.trim())) {
				this.multiRows = [{ note: this.note, amount: this.amountRaw, date: "" }, emptyMultiRow()];
			}
			this.multi = true;
			this.renderForm();
		});
		return btn;
	}

	/**
	 * 表格里的每一行都在 input 事件里写回了 multiRows（DOM 是唯一的真相），
	 * 所以这里不用抄值，只把旧节点的引用丢掉 —— 重绘之后它们就不属于任何一行了。
	 */
	private syncMulti(): void {
		this.multiRowEls = [];
	}

	private renderMulti(c: HTMLElement): void {
		this.multiRowEls = [];
		c.appendChild(this.buildDateBlock());
		c.appendChild(this.buildCategoryBlock());

		/* 名称 + 合计：还是「一笔」的样子，只是金额是下面几行加出来的。
		   这一条在明细里就是一行，行里再挂着 N 个小项 */
		const cur = this.plugin.store.data.settings.currency;
		// 收入按月记，说不到「哪一天」，所以只有按天记的才摆日期那一列
		const dated = this.dayPrecision;
		const hero = el("div", { cls: "lg-hero" + (dated ? " is-dated" : "") });
		this.noteInput = el("input", {
			cls: "lg-hero-name",
			attr: { type: "text", placeholder: "这一笔叫什么（可不填，用第一项）", autocomplete: "off" }
		});
		this.noteInput.value = this.note;
		this.noteInput.addEventListener("input", () => (this.note = this.noteInput.value));
		hero.appendChild(this.noteInput);
		const sumWrap = el("div", { cls: "lg-hero-sum" });
		sumWrap.appendChild(el("span", { cls: "lg-hero-sum-cur", text: cur }));
		this.multiSumEl = el("span", { cls: "lg-hero-sum-num", text: "0" });
		sumWrap.appendChild(this.multiSumEl);
		hero.appendChild(sumWrap);
		c.appendChild(hero);

		const box = el("div", { cls: "lg-multi" + (dated ? " is-dated" : "") });
		const head = el("div", { cls: "lg-multi-head" });
		head.appendChild(el("span", { text: "明细 · 名称" }));
		const amtHead = el("span", { cls: "lg-multi-head-amt", text: "金额" });
		amtHead.setAttribute("title", this.kind === "income" ? "这一项多少钱，整条记成收入" : "有输有赢的事（打牌、跑单）就写成 -58、86 这样，合计按净额算");
		head.appendChild(amtHead);
		if (dated) head.appendChild(el("span", { cls: "lg-multi-head-date", text: "日期" }));
		head.appendChild(el("span"));
		box.appendChild(head);

		this.multiRowBox = el("div", { cls: "lg-multi-rows" });
		box.appendChild(this.multiRowBox);
		this.multiRows.forEach((row, i) => this.appendMultiRow(i));

		const foot = el("div", { cls: "lg-multi-foot" });
		const add = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "＋ 加一行" });
		add.addEventListener("click", () => {
			this.syncMulti();
			this.multiRows.push(emptyMultiRow());
			const idx = this.multiRows.length - 1;
			this.renderMultiRows();
			this.multiRowEls[idx]?.name.focus();
		});
		foot.appendChild(add);
		this.multiTotalEl = el("div", { cls: "lg-multi-total" });
		foot.appendChild(this.multiTotalEl);
		box.appendChild(foot);
		c.appendChild(box);

		const footer = el("div", { cls: "lg-modal-footer" });
		if (this.editingId) footer.appendChild(this.buildDeleteButton());
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		if (!this.editingId) {
			const again = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "保存并继续" });
			again.addEventListener("click", () => this.submitMulti(true));
			footer.appendChild(again);
		}
		const save = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "保存" });
		save.addEventListener("click", () => this.submitMulti(false));
		footer.appendChild(save);
		c.appendChild(footer);

		c.appendChild(
			el("div", {
				cls: "lg-modal-tip",
				text: dated
					? "Enter 跳到下一项 · 空行自动跳过 · 日期留空就跟上面那天 · 金额前面加 − 是进账"
					: "Enter 跳到下一项 · 空行自动跳过 · 上面是几行加出来的净额，记成一条"
			})
		);

		this.paintMultiTotal();
		window.setTimeout(() => this.multiRowEls[0]?.name.focus(), 30);
	}

	/** 只重画表格：加一行、删一行时不用把日期和分类也拆了重搭 */
	private renderMultiRows(): void {
		const box = this.multiRowBox;
		if (!box) return;
		clear(box);
		this.multiRowEls = [];
		this.multiRows.forEach((_, i) => this.appendMultiRow(i));
		this.paintMultiTotal();
	}

	private appendMultiRow(i: number): void {
		const box = this.multiRowBox;
		const row = this.multiRows[i];
		if (!box || !row) return;
		const dated = this.dayPrecision;
		const line = el("div", { cls: "lg-multi-row" });
		const name = el("input", {
			cls: "lg-multi-name",
			attr: {
				type: "text",
				placeholder: i === 0 ? (this.kind === "income" ? "兼职、稿费、卖二手…" : "早饭、奶茶、地铁…") : "",
				autocomplete: "off"
			}
		});
		name.value = row.note;
		name.addEventListener("input", () => {
			row.note = name.value;
		});
		const amount = el("input", {
			cls: "lg-multi-amt",
			attr: { type: "text", inputmode: "decimal", placeholder: "0", autocomplete: "off", spellcheck: "false" }
		});
		amount.value = row.amount;
		amount.setAttribute(
			"title",
			this.kind === "income"
				? "这一项多少钱。整条记成收入，负数表示这一项冲减（退款、打折）"
				: "这一项多少钱。前面加个 − 就是进账（打牌赢的那几场、退回来的钱），整条按输赢净额记"
		);
		const paintSign = () => amount.toggleClass("is-credit", (evalAmount(amount.value) ?? 0) < -0.005);
		paintSign();
		amount.addEventListener("input", () => {
			row.amount = amount.value;
			amount.removeClass("is-error");
			paintSign();
			this.paintMultiTotal();
		});

		/* Enter：名称 → 金额 → 下一行的名称；最后一行就自己长出一行来 */
		name.addEventListener("keydown", (ev) => {
			if (ev.key !== "Enter") return;
			ev.preventDefault();
			if (ev.metaKey || ev.ctrlKey) {
				this.submitMulti(false);
				return;
			}
			amount.focus();
		});
		amount.addEventListener("keydown", (ev) => {
			if (ev.key !== "Enter") return;
			ev.preventDefault();
			if (ev.metaKey || ev.ctrlKey) {
				this.submitMulti(false);
				return;
			}
			this.focusNextMultiRow(i);
		});
		// ↓ 从名称跳到金额，省得用鼠标
		name.addEventListener("keydown", (ev) => {
			if (ev.key === "ArrowDown") {
				ev.preventDefault();
				amount.focus();
			}
		});

		const del = el("button", { cls: "lg-multi-del", attr: { type: "button", title: "删掉这行" }, text: "✕" });
		del.addEventListener("click", () => {
			this.syncMulti();
			this.multiRows.splice(i, 1);
			if (!this.multiRows.length) this.multiRows.push(emptyMultiRow());
			this.renderMultiRows();
		});

		line.appendChild(name);
		line.appendChild(amount);

		/* 日期：可选的一列。留空就跟着整条那天 —— 表头里写着整条的日期，
		   所以占位符直接摆「11-14」，一眼看出留空等于哪天 */
		let date: HTMLInputElement | undefined;
		if (dated) {
			const base = EntryModal.saneDay(this.dateInput?.value || "") || this.date;
			const d = el("input", {
				cls: "lg-multi-date",
				attr: { type: "text", placeholder: base.slice(5, 10) || "同整条", autocomplete: "off", spellcheck: "false" }
			});
			d.value = row.date;
			d.setAttribute(
				"title",
				`这一项是哪天发生的。留空就是 ${base}；也可以写 11-10、2026-11-10，或者只写 10（这个月的 10 号）。只作记录，日历上整条还是落在 ${base} 这一格`
			);
			d.addEventListener("input", () => {
				row.date = d.value;
				d.removeClass("is-error");
			});
			// 离开时把「11-11」「13」这类写法补成完整日期，免得看着像没存进去；
			// 写的正好是整条那天就清空 —— 那等于没填，以后改整条它还能跟着走
			d.addEventListener("blur", () => {
				const typed = d.value.trim();
				if (!typed) return;
				const day = parseItemDate(typed, base);
				if (day === null) return;
				const next = day && day !== base.slice(0, 10) ? day : "";
				d.value = next;
				row.date = next;
			});
			d.addEventListener("keydown", (ev) => {
				if (ev.key !== "Enter") return;
				ev.preventDefault();
				if (ev.metaKey || ev.ctrlKey) {
					this.submitMulti(false);
					return;
				}
				this.focusNextMultiRow(i);
			});
			line.appendChild(d);
			date = d;
		}

		line.appendChild(del);
		box.appendChild(line);
		this.multiRowEls[i] = { name, amount, date };
	}

	private focusNextMultiRow(i: number): void {
		const next = this.multiRowEls[i + 1];
		if (next) {
			next.name.focus();
			return;
		}
		this.syncMulti();
		this.multiRows.push(emptyMultiRow());
		this.renderMultiRows();
		this.multiRowEls[this.multiRows.length - 1]?.name.focus();
	}

	/**
	 * 合计：只数算得出来的行，空行不参与。
	 *
	 * 正负一起加 —— 这是「净额」。打牌那种事一局一局有输有赢，
	 * 摆一堆绝对值再加起来，得到的既不是赢的也不是输的，是个没人要的数。
	 */
	private multiTotal(): { count: number; total: number; credit: boolean } {
		let count = 0;
		let total = 0;
		let credit = false;
		for (const row of this.multiRows) {
			const v = evalAmount(row.amount);
			if (v === null || Math.abs(v) < 0.005) continue;
			count++;
			total += v;
			if (v < 0) credit = true;
		}
		return { count, total: Math.round(total * 100) / 100, credit };
	}

	private paintMultiTotal(): void {
		const { count, total, credit } = this.multiTotal();
		const { decimal } = this.plugin.store.data.settings;
		const abs = Math.abs(total);
		// 总额在名称右边，和单笔的金额一个位置 —— 只是这里不给改，它是下面几行加出来的。
		// 净额是「赢」的时候整条会记成收入，数字跟着换颜色，别让人以为记反了
		if (this.multiSumEl) {
			this.multiSumEl.setText(fmtMoney(abs, "", decimal));
			// 收入那一侧正数就是进账，别让它顶着支出的颜色
			this.multiSumEl.toggleClass("is-credit", this.kind === "income" ? total > 0.005 : total < -0.005);
		}
		if (!this.multiTotalEl) return;
		if (!count) {
			this.multiTotalEl.setText("还没填金额");
			return;
		}
		// 没有进账行的时候别说什么「净输」—— 一串零碎就是花了这么多
		if (!credit) {
			this.multiTotalEl.setText(`共 ${count} 项`);
			return;
		}
		const net =
			Math.abs(total) < 0.005
				? "这一组正好抵平"
				: this.kind === "income"
					? // 收入这侧正数合计仍是收入，只有净流出才会翻成支出
						total < -0.005
						? `净付出 ${fmtMoney(abs, "", decimal)} → 记成支出`
						: `合计 ${fmtMoney(abs, "", decimal)}`
					: total > 0
						? `净输 ${fmtMoney(abs, "", decimal)} → 记成支出`
						: `净赢 ${fmtMoney(abs, "", decimal)} → 记成收入`;
		this.multiTotalEl.setText(`共 ${count} 项 · ${net}`);
	}

	/**
	 * 多项保存：一行都算不出来的直接跳过，但整条至少得有一项有钱。
	 *
	 * 注意这里写的是**一条**记录 —— 金额是几项之和，几项本身挂在 items 上。
	 * 不是一批记录：明细里只有一行，删一次全删，改分类也是整条一起改。
	 *
	 * 有负数行的时候金额取**净额**。方向听顶上选的类型：
	 * 收入那一侧正数合计还是收入（兼职一堆零碎、卖了几件东西），
	 * 只有支出侧净流出/净流入反过来时才跟着翻（打牌那种）。
	 * 分类跟着换到另一个方向去（支出分类和收入分类是两套 id，直接挂过去重载就丢了）。
	 */
	private submitMulti(keepOpen: boolean): void {
		this.syncMulti();
		// 同上：框里可能是个敲了一半的年份，认不出来就用记住的那个日子
		const typed = (this.dateInput?.value || "").trim();
		const typedOk = this.dayPrecision ? EntryModal.saneDay(typed) : EntryModal.saneMonth(typed);
		if (typed && !typedOk) {
			this.dateInput.addClass("is-error");
			this.dateInput.focus();
			new Notice("日期看着不对 —— 年份写四位，比如 2026-11-14");
			return;
		}
		const rawDate = typedOk || this.date;
		const date = this.dayPrecision ? rawDate.slice(0, 10) : rawDate.slice(0, 7);
		if (!this.categoryId) {
			new Notice("请选择一个分类");
			return;
		}
		if (!date) {
			new Notice("请选择日期");
			return;
		}
		const rows: { note: string; amount: number; date?: string }[] = [];
		for (const row of this.multiRows) {
			const v = evalAmount(row.amount);
			if (v === null) {
				// 写了字却算不出钱（比如「12+」），拦下来，别悄悄丢掉这一项
				if (row.amount.trim()) {
					new Notice(`「${row.note || row.amount}」的金额看不懂`);
					return;
				}
				continue;
			}
			// 0 元的行留着只会让明细多一行「0 元」；负数是进账，得留着
			if (Math.abs(v) < 0.005) continue;
			// 行日期是选填的，但写了就得认得出是哪天 —— 认不出别猜，让人改
			const day = this.dayPrecision ? parseItemDate(row.date, date) : undefined;
			if (day === null) {
				new Notice(`「${row.note || fmtMoney(v)}」的日期看不懂（写成 11-10 或 2026-11-10）`);
				const idx = this.multiRows.indexOf(row);
				this.multiRowEls[idx]?.date?.addClass("is-error");
				this.multiRowEls[idx]?.date?.focus();
				return;
			}
			const one: { note: string; amount: number; date?: string } = { note: row.note.trim(), amount: v };
			// 和整条同一天 = 没填，不存 —— 以后改整条日期时它该跟着走
			if (day && day !== date) one.date = day;
			rows.push(one);
		}
		if (!rows.length) {
			new Notice("至少填一行金额");
			return;
		}
		const sum = Math.round(rows.reduce((s, r) => s + r.amount, 0) * 100) / 100;
		if (Math.abs(sum) < 0.005) {
			new Notice("这几项加起来正好是 0，输赢抵平了 —— 这条不用记");
			return;
		}
		/**
		 * 方向以顶上选的「支出 / 收入」为准，明细的正负只在支出侧表达净额（打牌有输有赢）。
		 * 以前这里一律 `sum > 0 ? 支出 : 收入`，收入明细几乎都是正数，于是编辑一次就被翻成
		 * 支出 —— 点回「收入」再保存也一样，因为提交时根本没看用户选的是哪一边。
		 */
		const kind: Kind = this.kind === "income" ? "income" : sum > 0 ? "expense" : "income";
		const amount = Math.abs(sum);
		// 分类交给 store 兜底换边：支出分类和收入分类是两套 id，翻了方向直接挂过去
		// 重载一次就成「未分类」了。store 会找同名的那一个，没有就照原样建一个
		const categoryId = this.categoryId;
		this.plugin.store.upsertEntry({
			id: this.editingId,
			kind,
			amount,
			date,
			categoryId,
			note: this.multiAutoNote(rows),
			items: rows,
			// 多项表格里没有备注框：没写过就别拿空串把原来的备注抹掉
			memo: this.memo.trim() || undefined,
			pendingReimb: kind === "expense" ? this.wantPending : false
		});
		const { currency, decimal } = this.plugin.store.data.settings;
		const flipped = kind !== this.kind;
		// 方向被明细的净额扳过去的那条：不说清楚「记哪去了」，用户回到列表会以为这笔丢了
		const tail = !flipped
			? ""
			: kind === "income"
				? `净赢 ${fmtMoney(amount, currency, decimal)}，记成收入了`
				: `净付出 ${fmtMoney(amount, currency, decimal)}，记成支出了`;
		if (this.editingId) {
			new Notice(tail ? `已保存 · ${tail}` : "已保存");
			this.close();
			return;
		}
		new Notice(tail ? `${tail} · ${rows.length} 项明细` : `已记 ${fmtMoney(amount, currency, decimal)} · ${rows.length} 项明细`);
		if (keepOpen) {
			this.multiRows = [emptyMultiRow(), emptyMultiRow(), emptyMultiRow()];
			this.date = date;
			this.note = "";
			this.renderForm();
			return;
		}
		this.close();
	}

	/**
	 * 这一条叫什么。自己写了就用自己写的；没写就拿第一项顶上，
	 * 一项都没有名字就写「N 项零碎」—— 明细里总得有个能认出来的标题。
	 */
	private multiAutoNote(rows: { note: string; amount: number }[]): string {
		const typed = this.note.trim();
		if (typed) return typed;
		return autoNoteOf(rows);
	}

	/* ---------------- 分次 ---------------- */

	/** 分次的开关 + 展开的三行小表单（只给支出用） */
	private buildSpreadBlock(): HTMLElement {
		const wrap = el("div", { cls: "lg-spread" });
		const head = el("label", { cls: "lg-check-chip lg-spread-toggle" + (this.spreadOn ? " is-on" : "") });
		head.setAttribute("title", "一次付掉、按次摊开：网球班、房租、年卡这类。账本里只留一笔整的，日历上按次出现");
		const cb = el("input", { cls: "lg-checkbox", attr: { type: "checkbox" } });
		cb.checked = this.spreadOn;
		cb.addEventListener("change", () => {
			this.spreadOn = cb.checked;
			head.toggleClass("is-on", cb.checked);
			this.paintSpread();
			this.updateHint();
		});
		head.appendChild(cb);
		head.appendChild(el("span", { cls: "lg-check-chip-ico", text: "⟳" }));
		head.appendChild(el("span", { text: "分次" }));
		wrap.appendChild(head);

		this.spreadPane = el("div", { cls: "lg-spread-pane" });
		wrap.appendChild(this.spreadPane);
		this.paintSpread();
		return wrap;
	}

	private spreadCountNum(): number {
		const digits = (this.spreadCount || "").replace(/[^\d]/g, "");
		const n = digits ? Number(digits) : 0;
		return Number.isFinite(n) ? clamp(n, 0, 999) : 0;
	}

	/** 从结束日期反推次数（改「到几号结束」时用） */
	private countFromUntil(until: string): number {
		const from = this.date.slice(0, 10);
		if (!until || until <= from) return 0;
		if (this.spreadFreq === "month") {
			const months =
				(Number(until.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + (Number(until.slice(5, 7)) - Number(from.slice(5, 7)));
			return clamp(months + 1, 0, 999);
		}
		const step = this.spreadFreq === "day" ? 1 : this.spreadFreq === "week" ? 7 : 14;
		return clamp(Math.floor(gapDays(from, until) / step) + 1, 0, 999);
	}

	private paintSpread(): void {
		const pane = this.spreadPane;
		if (!pane) return;
		clear(pane);
		pane.toggleClass("is-off", !this.spreadOn);
		this.spreadRepaint = undefined;
		if (!this.spreadOn) return;

		const cur = this.plugin.store.data.settings.currency;
		const dec = this.plugin.store.data.settings.decimal;
		const from = this.date.slice(0, 10);

		/* 第一行：一共几次 + 节奏 */
		const row1 = el("div", { cls: "lg-spread-row" });
		row1.appendChild(el("span", { cls: "lg-spread-label", text: "一共" }));
		const countInput = el("input", {
			cls: "lg-input lg-spread-count",
			attr: { type: "number", min: "2", max: "999", step: "1", inputmode: "numeric" }
		});
		countInput.value = this.spreadCount;
		row1.appendChild(countInput);
		row1.appendChild(el("span", { cls: "lg-spread-label", text: "次，节奏" }));
		const freqSel = el("select", { cls: "lg-input lg-spread-freq" });
		(
			[
				["week", "每周"],
				["biweek", "每两周"],
				["month", "每月"],
				["day", "每天"]
			] as [SpreadFreq, string][]
		).forEach(([v, t]) => {
			const opt = createEl("option");
			opt.value = v;
			opt.textContent = t;
			if (v === this.spreadFreq) opt.selected = true;
			freqSel.appendChild(opt);
		});
		row1.appendChild(freqSel);
		pane.appendChild(row1);

		/* 第二行：第一次 / 结束日期 */
		const row2 = el("div", { cls: "lg-spread-row" });
		row2.appendChild(el("span", { cls: "lg-spread-label", text: "从" }));
		row2.appendChild(el("span", { cls: "lg-spread-from", text: from }));
		row2.appendChild(el("span", { cls: "lg-spread-label", text: "到" }));
		const untilInput = el("input", { cls: "lg-input lg-spread-until", attr: { type: "date" } });
		row2.appendChild(untilInput);
		pane.appendChild(row2);

		const sumEl = el("div", { cls: "lg-spread-sum" });
		pane.appendChild(sumEl);

		const paintSum = () => {
			const n = this.spreadCountNum();
			const total = evalAmount(this.amountRaw) ?? 0;
			sumEl.removeClass("is-error");
			if (n < 2) {
				sumEl.setText("至少 2 次才算分次；1 次就是普通一笔");
				sumEl.addClass("is-error");
				return;
			}
			if (!(total > 0)) {
				sumEl.setText(`共 ${n} 次 —— 上面填的是整笔金额，比如网球班一共 2600`);
				return;
			}
			const each = total / n;
			sumEl.setText(`每次 ${fmtMoney(each, cur, dec)} · 整笔 ${fmtMoney(total, cur, dec)} · 到 ${untilInput.value || "—"} 结束`);
		};

		const syncUntil = () => {
			const n = this.spreadCountNum();
			untilInput.value = n >= 2 ? spreadDate(from, n - 1, this.spreadFreq) : "";
			paintSum();
		};

		countInput.addEventListener("input", () => {
			this.spreadCount = countInput.value;
			syncUntil();
			this.updateHint();
		});
		freqSel.addEventListener("change", () => {
			this.spreadFreq = freqSel.value as SpreadFreq;
			syncUntil();
		});
		untilInput.addEventListener("change", () => {
			// 改「到几号结束」= 反推次数，两边任何一边改，另一边跟着走
			const n = this.countFromUntil(untilInput.value);
			if (n >= 2) {
				this.spreadCount = String(n);
				countInput.value = this.spreadCount;
			}
			paintSum();
			this.updateHint();
		});

		if (this.spreadCountNum() >= 2) untilInput.value = spreadDate(from, this.spreadCountNum() - 1, this.spreadFreq);
		paintSum();
		// 金额输入时摘要要跟着变
		this.spreadRepaint = paintSum;
	}

	/** 一个带勾选框的小胶囊。勾上以后变成主题色，比一个裸复选框更容易扫到 */
	private buildCheckChip(icon: string, label: string, checked: boolean, title: string, onChange: (v: boolean) => void): HTMLElement {
		const chip = el("label", { cls: "lg-check-chip" + (checked ? " is-on" : "") });
		chip.setAttribute("title", title);
		const cb = el("input", { cls: "lg-checkbox", attr: { type: "checkbox" } });
		cb.checked = checked;
		cb.addEventListener("change", () => {
			chip.toggleClass("is-on", cb.checked);
			onChange(cb.checked);
		});
		chip.appendChild(cb);
		chip.appendChild(el("span", { cls: "lg-check-chip-ico", text: icon }));
		chip.appendChild(el("span", { text: label }));
		return chip;
	}

	/**
	 * 记号胶囊，挂进已经有的那一排（和大件、出差待报销同一行）。
	 *
	 * 从设置里的 marks 取这一侧的全部记号，单选 —— 一条记录只挂一个，
	 * 勾一个就把别的清掉，否则同一笔钱会在两张卡里各算一次。
	 * 一个记号都没有时给一句指路的文案，不摆一排空胶囊。
	 *
	 * 为什么没有「追问原因」那一栏了：想问什么直接写进上面那格备注。
	 * 单开一个输入框等于逼人写两句备注，还多一栏要收起。
	 */
	private mountMarkChips(host: HTMLElement): void {
		// display: contents 的壳：重画记号时只清自己的，不动大件、出差那两个
		const holder = el("span", { cls: "lg-mark-cells" });
		host.appendChild(holder);

		const paint = (): void => {
			clear(holder);
			const defs = marksFor(this.plugin.store.data.settings, this.kind);
			for (const def of defs) {
				holder.appendChild(
					this.buildCheckChip(def.icon, def.name, this.mark === def.id, "打上这个记号", (v) => {
						this.mark = v ? def.id : "";
						paint();
					})
				);
			}
			if (!defs.length) {
				holder.appendChild(
					el("span", { cls: "lg-field-note", text: "还没有记号 —— 设置 → 常规 里可以加一个。" })
				);
			}
		};
		paint();
	}

	/**
	 * 订阅 / 回收：分成两栏。
	 *
	 * 订阅回答的是「多久扣一次」，一辈子可能都不卖；
	 * 回收回答的是「这笔钱以后能收回多少」，跟周期没关系。
	 * 以前四个按钮挤一排，等于暗示「回收」是第四种扣费周期 ——
	 * 第一次用的人会以为选了它就变成订阅，逻辑说不清。
	 */
	private buildSubBlock(): HTMLElement {
		const wrap = el("div", { cls: "lg-sub-pick" });
		const row = el("div", { cls: "lg-field" });
		row.appendChild(el("label", { cls: "lg-field-label", text: "订阅" }));

		const seg = el("div", { cls: "lg-seg lg-seg-sm" });
		const subNoteEl = el("div", { cls: "lg-field-note is-block" });
		const btns: { v: "" | SubCycle; btn: HTMLElement }[] = [];

		const paint = () => {
			const mode = this.mode();
			btns.forEach(({ v, btn }) => btn.toggleClass("is-active", mode === v));
			subNoteEl.setText(this.subNoteText());
			subNoteEl.toggleClass("is-hidden", !this.sub);
		};
		this.subRepaint = paint;

		const opts: { v: "" | SubCycle; label: string; tip: string }[] = [
			{ v: "", label: "不是", tip: "普通的一笔，不进订阅卡片" },
			{ v: "month", label: "每月扣", tip: "视频会员、音乐会员这种月付" },
			{ v: "year", label: "每年扣", tip: "88VIP、域名、各类年费" }
		];
		opts.forEach((o) => {
			const btn = el("button", {
				cls: "lg-seg-btn",
				attr: { type: "button" },
				text: o.label
			});
			btn.setAttribute("title", o.tip);
			btn.addEventListener("click", () => {
				if (this.mode() === o.v) return;
				this.amountRaw = this.amountInput?.value ?? this.amountRaw;
				this.sub = o.v;
				// 选了周期就等于不再「回收」：回收那一块要跟着收起，整表重画一次
				if (this.temp) {
					this.temp = false;
					this.renderForm();
					return;
				}
				paint();
			});
			btns.push({ v: o.v, btn });
			seg.appendChild(btn);
		});

		row.appendChild(seg);
		wrap.appendChild(row);
		wrap.appendChild(subNoteEl);
		paint();
		return wrap;
	}

	/**
	 * 回收：独立一栏。
	 *
	 * 订阅回答「多久扣一次」，回收回答「这笔钱以后能收回多少」—— 两件事，
	 * 所以各占一栏、各有各的开关：勾了回收，订阅周期就清掉；选了周期，回收就收起。
	 * 回收价只在这笔确实要卖时才出现，空着表示还没卖、先按买价算。
	 */
	private buildResaleBlock(): HTMLElement {
		const wrap = el("div", { cls: "lg-sub-pick" });
		const row = el("div", { cls: "lg-field" });
		row.appendChild(el("label", { cls: "lg-field-label", text: "回收" }));

		const cur0 = this.plugin.store.data.settings.currency;
		const resaleRow = el("div", { cls: "lg-field lg-resale is-hidden" });
		resaleRow.appendChild(el("label", { cls: "lg-field-label", text: "回收价" }));
		resaleRow.appendChild(el("span", { cls: "lg-resale-cur", text: cur0 }));
		const resaleInput = el("input", {
			cls: "lg-input lg-resale-input",
			attr: { type: "text", inputmode: "decimal", autocomplete: "off", placeholder: "能收回多少，可先空着" }
		});
		resaleInput.value = this.resaleRaw;
		this.resaleInput = resaleInput;

		const resaleNoteEl = el("div", { cls: "lg-field-note is-block is-hidden" });

		const paint = () => {
			resaleRow.toggleClass("is-hidden", !this.temp);
			resaleNoteEl.toggleClass("is-hidden", !this.temp);
			resaleNoteEl.setText(this.resaleNoteText());
		};
		// 清掉订阅周期之后，订阅那一栏的按钮高亮也得跟着回来
		const subRepaintSafe = () => this.subRepaint?.();

		resaleInput.addEventListener("input", () => {
			this.resaleRaw = resaleInput.value;
			paint();
		});

		const chip = this.buildCheckChip(
			"♻️",
			"以后会卖掉，能收回一部分",
			this.temp,
			"钱先垫出去，二手卖掉抵回来一部分，实际只花差价",
			(v) => {
				this.amountRaw = this.amountInput?.value ?? this.amountRaw;
				this.resaleRaw = resaleInput.value;
				this.temp = v;
				// 互斥：勾了回收，订阅周期就该清掉
				if (v) this.sub = "";
				// 回收要顺手把「大件」摘掉，勾选框状态也得跟着变 —— 直接重绘最省事
				if (v && this.wantService) {
					this.wantService = false;
					this.renderForm();
					return;
				}
				subRepaintSafe();
				paint();
			}
		);

		row.appendChild(chip);
		wrap.appendChild(row);
		wrap.appendChild(resaleRow);
		wrap.appendChild(resaleNoteEl);
		paint();
		return wrap;
	}

	/** 这一栏现在是哪一种：会出掉优先，其次才是扣费周期 */
	private mode(): SubMode {
		return this.temp ? "temp" : this.sub;
	}

	private buildServiceOffNote(): HTMLElement {
		const note = el("div", { cls: "lg-field-note is-block lg-mod-off-note" });
		const bits: string[] = [];
		// 编辑一条以前标过订阅/刷卡/会出掉的记录：得说一句，不然金额对不上像是算错了
		if (this.sub || this.temp || this.cardId) {
			bits.push("这条以前记过订阅 / 充值 / 回收，标签先收起来了，数字照旧按当时算的走");
		}
		bits.push("订阅 / 充值、大件属于进阶模块，激活后这些格子会回到这里");
		note.setText(bits.join("；") + "。");
		return note;
	}

	/** 订阅那句折算。金额改了要跟着变，所以在 updateHint 里也会调 */
	private subNoteText(): string {
		const amount = evalAmount(this.amountRaw);
		const cur = this.plugin.store.data.settings.currency;
		const dec = this.plugin.store.data.settings.decimal;
		if (!this.sub) return "";
		if (amount === null || amount <= 0) return "填上金额，就能看到折合每月多少。";
		const perMonth = this.sub === "month" ? amount : amount / 12;
		const perYear = this.sub === "month" ? amount * 12 : amount;
		return this.sub === "year"
			? `一年扣一次，折合每月 ${fmtMoney(perMonth, cur, dec)}、每年 ${fmtMoney(perYear, cur, dec)}。会进顶部「订阅」卡片。`
			: `一个月扣一次，折合每年 ${fmtMoney(perYear, cur, dec)}。会进顶部「订阅」卡片。`;
	}

	/** 回收那句折算：和订阅分开，免得「折合每年多少」跑到回收价下面去 */
	private resaleNoteText(): string {
		const amount = evalAmount(this.amountRaw);
		const cur = this.plugin.store.data.settings.currency;
		const dec = this.plugin.store.data.settings.decimal;
		if (amount === null || amount <= 0) return "填上买价，这儿会算出实际花了多少。";
		const back = evalAmount(this.resaleInput?.value ?? "");
		if (back === null || back <= 0) {
			return `还没填回收价，先按买价 ${fmtMoney(amount, cur, dec)} 算。卖掉了回来把回收价补上就行。`;
		}
		const net = Math.round((amount - back) * 100) / 100;
		// 净额为负不是错：卡带、显卡这种东西行情好真能卖回原价甚至更多
		if (net < 0) return `买 ${fmtMoney(amount, cur, dec)}、回收 ${fmtMoney(back, cur, dec)} —— 卖得比买价高，等于倒赚 ${fmtMoney(-net, cur, dec)}。`;
		return `买 ${fmtMoney(amount, cur, dec)} − 回收 ${fmtMoney(back, cur, dec)} ＝ 实际花了 ${fmtMoney(net, cur, dec)}。会列进「订阅/充值」的「回收」。`;
	}

	/**
	 * 从储值卡里扣：选一张卡，这笔钱就从那张卡的余额里出。
	 *
	 * 卡里有赠金的话再多一格「赠金抵消」：赠金是买卡时白送的，花掉它不算支出，
	 * 所以金额那栏照旧只写真金白银（从本金里扣的那部分），赠金抵掉多少单独填。
	 * 两笔加起来才是这张卡实际少掉的钱。
	 */
	private buildCardBlock(): HTMLElement {
		const wrap = el("div", { cls: "lg-card-pick" });
		// 编辑一笔已有的刷卡消费时，余额里已经扣过它了。
		// 算「刷完还剩多少」必须先把它加回来，否则同一笔会被扣两次。
		const data = this.plugin.store.data;
		const rows = cardRows(this.editingId ? { ...data, entries: data.entries.filter((e) => e.id !== this.editingId) } : data);
		if (!rows.length) return wrap;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;

		const row = el("div", { cls: "lg-field" });
		row.appendChild(el("label", { cls: "lg-field-label", text: "充值" }));
		const sel = el("select", { cls: "lg-input lg-select lg-card-select" });
		const none = el("option", { attr: { value: "" }, text: "不关联（现金 / 其他）" });
		sel.appendChild(none);
		rows.forEach((r) => {
			const opt = el("option", {
				attr: { value: r.card.id },
				text: `${r.card.icon ? r.card.icon + " " : ""}${r.card.name} · ${cardBalanceLabel(r, (n) => fmtMoney(n, cur, dec))}`
			});
			sel.appendChild(opt);
		});
		// 卡已经不在了（被删掉）就当没关联，别显示一个空选项
		sel.value = rows.some((r) => r.card.id === this.cardId) ? this.cardId : "";
		this.cardId = sel.value;
		row.appendChild(sel);
		wrap.appendChild(row);

		/* 赠金抵消：挑的这张卡没有赠金就整格不出现 */
		const bonusRow = el("div", { cls: "lg-field is-hidden" });
		bonusRow.appendChild(el("label", { cls: "lg-field-label", text: "赠金抵消" }));
		const bonusInput = el("input", {
			cls: "lg-input lg-card-bonus",
			attr: { type: "text", inputmode: "decimal", autocomplete: "off", placeholder: "这笔用赠金抵了多少" }
		});
		bonusInput.value = this.cardBonusRaw;
		this.bonusInput = bonusInput;
		bonusInput.addEventListener("input", () => {
			this.cardBonusRaw = bonusInput.value;
			paint();
		});
		bonusRow.appendChild(bonusInput);
		wrap.appendChild(bonusRow);

		const note = el("div", { cls: "lg-field-note is-block" });
		const paint = () => {
			const picked = rows.find((r) => r.card.id === sel.value);
			if (!picked) {
				bonusRow.addClass("is-hidden");
				note.setText("");
				note.addClass("is-hidden");
				return;
			}
			const amount = evalAmount(this.amountInput?.value ?? "") ?? 0;
			// 卡里一分赠金都没有就别摆这一格 —— 摆出来只会让人以为还有得抵
			const canBonus = picked.bonus > 0;
			bonusRow.toggleClass("is-hidden", !canBonus);
			if (!canBonus) {
				this.cardBonusRaw = "";
				bonusInput.value = "";
			}
			const bonus = canBonus ? (evalAmount(bonusInput.value) ?? 0) : 0;
			bonusInput.placeholder = canBonus
				? `最多 ${fmtMoney(Math.max(0, picked.bonusLeft), cur, dec)}（赠金还剩这些）`
				: "这笔用赠金抵了多少";
			bonusInput.toggleClass("is-over", bonus > picked.bonusLeft);

			const spent = amount + bonus;
			const after = picked.remaining - spent;
			const parts: string[] = [];
			// 两笔钱合起来才是这卡少了多少，拆开说清楚，不然余额看着对不上
			if (amount > 0 && bonus > 0) {
				parts.push(`本金扣 ${fmtMoney(amount, cur, dec)} ＋ 赠金抵 ${fmtMoney(bonus, cur, dec)} ＝ 实际花了 ${fmtMoney(spent, cur, dec)}`);
			}
			parts.push(
				after >= 0
					? `这张卡刷完还剩 ${fmtMoney(after, cur, dec)}`
					: `这张卡只剩 ${fmtMoney(picked.remaining, cur, dec)}，这次刷超了余额`
			);
			if (bonus > picked.bonusLeft) parts.push(`赠金只剩 ${fmtMoney(Math.max(0, picked.bonusLeft), cur, dec)}`);
			if (picked.expired) parts.push("卡已过期");
			note.removeClass("is-hidden");
			note.setText(parts.join(" · "));
		};
		this.cardRepaint = paint;

		sel.addEventListener("change", () => {
			this.cardId = sel.value;
			const picked = rows.find((r) => r.card.id === sel.value);
			// 换到一张没有赠金的卡：「用掉多少赠金」就不成立了，别把上一张卡的数带过去
			if (!picked || picked.bonus <= 0) {
				this.cardBonusRaw = "";
				bonusInput.value = "";
			}
			paint();
		});
		wrap.appendChild(note);
		paint();
		return wrap;
	}

	/** 图标按钮：空着是虚线方框，选了就显示那个表情 */
	private buildIconButton(): HTMLButtonElement {		const btn = el("button", { cls: "lg-icon-pick", attr: { type: "button" } });
		const paint = () => {
			btn.setText(this.icon || "＋");
			btn.toggleClass("is-set", !!this.icon);
			btn.setAttribute("title", this.icon ? "换个图标" : "给这一笔加个图标");
			btn.setAttribute("aria-label", this.icon ? "换个图标" : "给这一笔加个图标");
		};
		paint();
		btn.addEventListener("click", (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			openIconPicker(btn, this.icon, (icon) => {
				this.icon = icon;
				paint();
			});
		});
		return btn;
	}

	/** 本周日期快捷条：一周集中记账时不用反复点日期 */
	private buildWeekStrip(): HTMLElement {
		const weekStart = this.plugin.store.data.settings.weekStart;
		const base = new Date(this.date + "T00:00:00");
		if (Number.isNaN(base.getTime())) base.setTime(Date.now());
		const offset = (base.getDay() - weekStart + 7) % 7;
		const monday = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset);
		const labels = weekdayLabel(weekStart);
		const strip = el("div", { cls: "lg-week-strip" });
		for (let i = 0; i < 7; i++) {
			const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
			const iso = todayISO(d);
			const active = iso === this.date;
			const isToday = iso === todayISO();
			const pill = el("button", {
				cls: "lg-week-pill" + (active ? " is-active" : "") + (isToday ? " is-today" : ""),
				attr: { type: "button", title: iso },
				on: {
					click: () => {
						// 还是同一周里的某天，只挪高亮就够了 —— 整张表重画反而把焦点弄丢
						this.setDate(iso);
					}
				}
			});
			pill.appendChild(el("span", { cls: "lg-week-pill-label", text: labels[i] }));
			pill.appendChild(el("span", { cls: "lg-week-pill-day", text: String(d.getDate()) }));
			strip.appendChild(pill);
		}
		return strip;
	}

	private buildCategoryCreator(): HTMLElement {
		const wrap = el("div", { cls: "lg-cat-chip lg-cat-creator" });
		const input = el("input", { cls: "lg-cat-creator-input", attr: { type: "text", placeholder: t("分类名") } });
		const commit = () => {
			const name = input.value.trim();
			if (!name) {
				this.renderForm();
				return;
			}
			// 重名不新建：两个「餐饮」只会把统计劈成两半，还会让跨支出/收入换类时认错人
			const existing = this.plugin.store.categoriesOf(this.kind, true).find((c) => c.name.trim() === name);
			if (existing) {
				this.categoryId = existing.id;
				new Notice(`已经有「${name}」了，直接用这个`);
				this.renderForm();
				return;
			}
			const used = this.plugin.store.categoriesOf(this.kind, true).map((c) => c.color);
			const cat = this.plugin.store.addCategory(name, this.kind, nextPaletteColor(used));
			this.categoryId = cat.id;
			this.renderForm();
		};
		input.addEventListener("keydown", (ev) => {
			if (ev.key === "Enter") {
				ev.preventDefault();
				ev.stopPropagation();
				commit();
			}
			if (ev.key === "Escape") {
				ev.stopPropagation();
				this.renderForm();
			}
		});
		input.addEventListener("blur", () => {
			if (input.value.trim()) commit();
		});
		wrap.appendChild(input);
		window.setTimeout(() => input.focus(), 20);
		return wrap;
	}

	private updateHint(): void {
		// 多项录入里没有金额行，也没有这条提示；这时候点分类芯片会调到这里，得先挡住
		if (this.multi || !this.hintEl || !this.amountInput) return;
		const raw = this.amountInput.value;
		const value = evalAmount(raw);
		const parts: string[] = [];
		if (raw && /[+\-*/]/.test(raw) && value !== null) parts.push(`= ${fmtMoney(value, this.plugin.store.data.settings.currency)}`);
		const cat = this.plugin.store.category(this.categoryId);
		if (cat) {
			// 分类本身会解释「这笔钱进不计入总额」—— 标了兼职的分类，记完就能抵超支
			parts.push(cat.kind === "income" && cat.extra ? `${cat.name}（算进预算池）` : cat.name);
		}
		if (this.savedHint) parts.push(this.savedHint);
		this.hintEl.setText(parts.join(" · "));
		this.hintEl.toggleClass("is-saved", !!this.savedHint);
		// 分次开着的时候，改金额要顺手把「每次多少」重算一下
		this.spreadRepaint?.();
		this.subRepaint?.();
		this.cardRepaint?.();
		// 金额改了，「早买贵多少」也得跟着重算
		this.priceRepaint?.();
	}

	/**
	 * 收入分类选中「出差 / 差旅」：这笔钱不是普通进账，里面混着垫付的交通住宿。
	 * 不在这儿存一条光秃秃的收入 —— 直接把界面换成报销单（行程、垫付、到账、净收入），
	 * 刚填的金额 / 日期 / 备注带过去，保存时收入和单子一起落地。
	 */
	private switchToTrip(categoryId: string): void {
		const amount = evalAmount(this.amountInput?.value ?? this.amountRaw) ?? 0;
		const typed = (this.dateInput?.value || "").trim();
		// 日期原样带过去：收入本来就只记到月份（7 位），别在报销单里硬添成某一天；
		// 报销单那边只在拿到完整日期时才预填到账日，否则默认今天
		const date = typed.length >= 10 ? typed.slice(0, 10) : this.date;
		const note = this.note.trim();
		const memo = this.memo.trim();
		this.close();
		// 编辑一条早就记好的收入：带着 id 过去，保存时改这一条，不会多出一条
		this.plugin.openTripDraft({ amount: Math.max(0, amount), date, note, memo, categoryId, editingId: this.editingId });
	}

	private submit(keepOpen: boolean): void {
		const amount = evalAmount(this.amountInput.value);
		// ¥0 是合法记录（赠送、押金、抵扣），只拦「空」和「负数」
		if (amount === null || amount < 0) {
			this.amountInput.addClass("is-error");
			this.amountInput.focus();
			new Notice("请输入金额（可以是 0）");
			return;
		}
		if (!this.categoryId) {
			new Notice("请选择一个分类");
			return;
		}
		// 日期框里可能还留着敲了一半的年份（0002），这种值绝不能拿去落库
		const typedDate = (this.dateInput?.value || "").trim();
		const day = this.kind === "expense" ? EntryModal.saneDay(typedDate) : EntryModal.saneMonth(typedDate);
		if (typedDate && !day) {
			this.dateInput.addClass("is-error");
			this.dateInput.focus();
			new Notice(this.kind === "expense" ? "日期看着不对 —— 年份写四位，比如 2026-11-14" : "月份看着不对 —— 写成 2026-11");
			return;
		}
		const date = this.kind === "expense" ? day || this.date : (day || this.date).slice(0, 7);
		if (!date) {
			new Notice("请选择日期");
			return;
		}
		if (this.kind === "expense" && this.spreadOn && this.spreadCountNum() < 2) {
			new Notice("分次至少要 2 次；只想记一笔就把「分次」的勾去掉");
			return;
		}
		const saved = this.plugin.store.upsertEntry({
			id: this.editingId,
			kind: this.kind,
			amount,
			date,
			categoryId: this.categoryId,
			note: this.note.trim(),
			// 单笔表单里没有明细：一条带明细的记录切回这里保存，就等于并成一笔整的
			items: [],
			memo: this.memo.trim(),
			icon: this.icon,
			// 空串 = 明确清掉记号；这里不用 undefined，否则取消勾选不会生效
			mark: this.mark || "",
			// 空串 = 变回普通一笔（把分次拆掉），undefined 只是「没改」——新建时两者都等于没有
			spread:
				this.kind === "expense"
					? this.spreadOn
						? { count: this.spreadCountNum(), freq: this.spreadFreq, from: date.slice(0, 10) }
						: ""
					: undefined,
			// 订阅：空串 = 取消标记（收入一律没有）。会出掉的时候让位给 temp
			sub: this.kind === "expense" ? (this.temp ? "" : this.sub) : "",
			// 临时支出：买了还会二手卖掉。取消勾选要明确传 false，不然取消不掉
			temp: this.kind === "expense" ? this.temp : false,
			// 回收价：只有会出掉才有意义。空 = 0（一分钱收不回来），store 那边会清掉
			// 模块关着的时候这一格没画出来，得退回去用打开时读到的原值，否则一保存就清零
			resale:
				this.kind === "expense" && this.temp ? (evalAmount(this.resaleInput?.value ?? this.resaleRaw) ?? 0) : 0,
			// 现在多少钱：只做提醒，不进任何合计。空 = 没标过（store 会清掉）
			priceNow:
				this.kind === "expense" ? (evalAmount(this.priceNowInput?.value ?? this.priceNowRaw) ?? 0) : 0,
			// 本该多少：收入侧的亏损基准
			shouldBe:
				this.kind === "income" ? (evalAmount(this.shouldBeInput?.value ?? this.shouldBeRaw) ?? 0) : 0,
			cardId: this.kind === "expense" ? this.cardId : "",
			// 赠金抵掉多少：空 = 一分没用，传 0 让 store 清掉（同样有「没画出来就用原值」这回事）
			cardBonus:
				this.kind === "expense" ? (evalAmount(this.bonusInput?.value ?? this.cardBonusRaw) ?? 0) : 0,
			// 出差待报销：明确传 false 才能取消勾选
			pendingReimb: this.kind === "expense" ? this.wantPending : false,
			// 自定义属性：整体替换，空值在 store 里会被丢掉
			custom: this.custom
		});
		if (this.kind === "expense") {
			// 分次记录也能当大件：它自己就知道「一共 16 次」，收编后直接按次计价（网球班就是这种情况）。
			// 以前这里写了 !this.spreadOn 才收编，结果勾了「大件」的分次记录反而被 removeService 掉，
			// 表现就是「网球怎么都加不进大件」。
			// 大件收编跟着模块开关走：模块关着时勾选框根本没画出来，
			// wantService 是从旧记录读来的 true —— 这时候去 removeService 会把已有的大件悄悄踢掉
			if (this.plugin.moduleOn("service")) {
				if (this.wantService) this.plugin.store.addServices([saved.id]);
				else this.plugin.store.removeService(saved.id);
			}
		}
		if (this.editingId) {
			new Notice("已保存");
			this.close();
			return;
		}
		if (keepOpen) {
			this.savedHint = `已记 ${fmtMoney(amount, this.plugin.store.data.settings.currency)}`;
			this.amountRaw = "";
			this.note = "";
			this.memo = "";
			this.icon = "";
			this.sub = "";
			this.temp = false;
			this.resaleRaw = "";
			this.priceNowRaw = "";
			this.shouldBeRaw = "";
			this.cardBonusRaw = "";
			this.date = date;
			this.renderForm({ focus: true });
			return;
		}
		new Notice("已记账");
		this.close();
	}
}

export class ConfirmModal extends Modal {
	constructor(
		app: App,
		private opts: {
			title: string;
			message: string;
			confirmText?: string;
			danger?: boolean;
			onConfirm: () => void | Promise<void>;
			/** 额外的一个次要按钮，比如「查看被跳过的行」 */
			extraAction?: { text: string; onClick: () => void };
		}
	) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.titleEl.setText(this.opts.title);
		this.contentEl.appendChild(el("div", { cls: "lg-confirm-msg", text: this.opts.message }));
		const footer = el("div", { cls: "lg-modal-footer" });
		const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "取消" });
		cancel.addEventListener("click", () => this.close());
		footer.appendChild(cancel);
		if (this.opts.extraAction) {
			const extra = el("button", { cls: "lg-btn lg-btn-link", attr: { type: "button" }, text: this.opts.extraAction.text });
			extra.addEventListener("click", () => this.opts.extraAction?.onClick());
			footer.appendChild(extra);
		}
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const ok = el("button", {
			cls: "lg-btn " + (this.opts.danger === false ? "lg-btn-primary" : "lg-btn-danger"),
			attr: { type: "button" },
			text: this.opts.confirmText || "确定"
		});
		ok.addEventListener("click", () => {
			void this.opts.onConfirm();
			this.close();
		});
		footer.appendChild(ok);
		this.contentEl.appendChild(footer);
		window.setTimeout(() => ok.focus(), 30);
	}

	onClose(): void {
		clear(this.contentEl);
	}
}

/** 文件选择框被系统拦掉时的兜底：直接粘贴表格 */
export class CsvPasteModal extends Modal {
	private textarea!: HTMLTextAreaElement;

	constructor(app: App, private onSubmit: (text: string) => void) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.titleEl.setText("粘贴表格");
		const c = this.contentEl;
		c.appendChild(
			el("div", {
				cls: "lg-field-note",
				text: "从 Excel / Numbers / Notion 里连表头一起复制，粘贴到下面。支持逗号或 Tab 分隔。"
			})
		);
		this.textarea = el("textarea", {
			cls: "lg-textarea",
			attr: {
				rows: "10",
				spellcheck: "false",
				placeholder: "name,money,date,type\n租房,CN¥2,300.-,2025/05/3,Rent"
			}
		});
		c.appendChild(this.textarea);

		const footer = el("div", { cls: "lg-modal-footer" });
		const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "取消" });
		cancel.addEventListener("click", () => this.close());
		footer.appendChild(cancel);
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "解析" });
		ok.addEventListener("click", () => {
			const text = this.textarea.value.trim();
			if (!text) {
				new Notice("先粘贴点内容");
				return;
			}
			this.close();
			this.onSubmit(text);
		});
		footer.appendChild(ok);
		c.appendChild(footer);
		window.setTimeout(() => this.textarea.focus(), 40);
	}

	onClose(): void {
		clear(this.contentEl);
	}
}

