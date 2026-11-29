import { App, Modal, Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { Entry, Goods, GoodsCategory } from "../types";
import { evalAmount, fmtMoney, fmtQty, fmtUnitPrice, todayISO } from "../utils";
import { clear, el, iconBtn } from "./dom";
import { openIconPicker } from "./icon-picker";
import { CategoryManagerModal, nextPaletteColor } from "./category-manager";

/**
 * 一笔支出拆了明细时，一行一项：名称和金额是现成的，只需要把容量填上。
 * 整笔不单独记 —— 容量、钱和均价按单位汇总在表尾，明细照样各记各的。
 */
interface BatchRow {
	/** 对的是第几项明细 */
	index: number;
	name: string;
	/** 这一项花了多少 */
	amount: number;
	date: string;
	/** 负数项（钱回来）记不了单价 */
	negative?: boolean;
	/** 这一项之前记过的那条 */
	recorded?: Goods;
	categoryId?: string;
	qty: string;
	unit: string;
}

/**
 * 记一次「买了多少、花了多少」。
 *
 * 拼的是单价：猫粮 200 块 10 斤 → ¥20/斤。下次 220 块 10 斤 → ¥22/斤，
 * 下面立刻写「比上次贵 10%」。所以这个弹窗里最要紧的不是金额，是**单位**：
 * 两次单位不一样就不比（斤 和 kg 硬换算是给自己挖坑）。
 */
export class GoodsModal extends Modal {
	private name = "";
	private qty = "";
	private unit = "";
	private price = "";
	private date = todayISO();
	private note = "";
	private entryId?: string;
	/** 对的是那条支出的第几项明细。空 = 对整笔 */
	private itemIndex?: number;
	/** 物品分类。空 = 未分类 */
	private categoryId?: string;
	/** 正在改的那一条 */
	private editing?: Goods;
	/** 一笔支出拆了明细：不逐条点开，一张表全填 */
	private batch?: BatchRow[];

	private calcEl!: HTMLElement;
	private nameInput!: HTMLInputElement;
	private qtyInput!: HTMLInputElement;
	private unitInput!: HTMLInputElement;
	private unitNoteEl!: HTMLElement;
	private priceInput!: HTMLInputElement;
	private sourceEl!: HTMLElement;
	private catGrid?: HTMLElement;
	private batchEls: { row: BatchRow; qty: HTMLInputElement; unit: HTMLInputElement; price: HTMLElement }[] = [];
	private batchSummaryEl?: HTMLElement;
	private batchTotalEl?: HTMLElement;
	private batchSaveBtn?: HTMLButtonElement;


	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		opts: {
			goods?: Goods;
			entry?: Entry;
			prefill?: { name: string; unit: string; categoryId?: string };
			/** 从物品页某个分类里点的「记一件」/「选支出」：整张表默认归这一类 */
			categoryId?: string;
		} = {}
	) {
		super(app);
		const g = opts.goods;
		if (g) {
			this.editing = g;
			this.name = g.name;
			this.qty = String(g.amount);
			this.unit = g.unit;
			this.price = String(g.price);
			this.date = g.date;
			this.note = g.note || "";
			this.entryId = g.entryId;
			this.itemIndex = g.itemIndex;
			this.categoryId = g.categoryId;
			// 从支出收编的：名称、价格、日期以那笔支出为准 ——
			// 老记录里可能还留着当年手写的名字，别把它当这一次买的
			const src = this.linkedSource();
			if (src) {
				this.name = src.name;
				this.price = src.price;
				this.date = src.date;
			}
			return;
		}
		// 从某个分类里进来的（水乳筛选条下的「记一件」/「选支出」）：先归到这一类
		this.categoryId = opts.categoryId;
		// 「再记一次」：名称、单位和分类照着上次垫上，容量和价格留空 —— 正是这次要看的两个数
		if (opts.prefill) {
			this.name = opts.prefill.name;
			this.unit = opts.prefill.unit;
			this.categoryId = opts.prefill.categoryId || this.categoryId;
			return;
		}
		// 从一条支出过来：名称、金额、日期先垫上，容量和单位只能人来填
		const e = opts.entry;
		if (e) {
			this.entryId = e.id;
			// 拆了明细的：直接铺一张表，每项一个容量输入框，不用一项项点
			if (e.items?.length) {
				this.setupBatch(e);
				return;
			}
			this.name = e.note || this.plugin.store.category(e.categoryId)?.name || "";
			this.price = String(e.amount);
			this.date = e.precision === "day" ? e.date : `${e.date}-01`;
		}
	}

	/** 把一笔支出的明细铺成表。已经记过的那条把容量、单位、分类带回来，改了就是改那一条 */
	private setupBatch(entry: Entry): void {
		const recorded = this.plugin.store.goodsOfEntryItems(entry.id);
		const entryDate = entry.precision === "day" ? entry.date : `${entry.date}-01`;

		// 一笔里的几项通常是同一类东西（一单水乳套装不会一半猫粮）：没记过的先跟着上级分类走，
		// 从哪儿点进来的就归哪一类，逐行还能再改
		this.batch = (entry.items || []).map((it, i) => {
			const rec = recorded.get(i);
			const last = rec ? undefined : this.lastOfNameFor(it.note);
			const categoryId = rec?.categoryId || this.categoryId || last?.categoryId;
			return {
				index: i,
				name: (it.note || "").trim() || `第 ${i + 1} 项`,
				amount: it.amount,
				date: it.date || entryDate,
				negative: it.amount < 0,
				recorded: rec,
				categoryId,
				// 记过的接着上次的容量；没记过的照同名上次的规格垫上，不对再改
				qty: rec ? String(rec.amount) : last ? String(last.amount) : "",
				unit: rec?.unit || this.catUnitOf(categoryId) || last?.unit || ""
			};
		});
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-goods");
		this.titleEl.setText(this.editing ? "改这一次" : this.batch ? "记这笔的明细" : "记一件物品");
		// 新记一条时，容量和单位先照上次的垫上：同一样东西，规格很少变，变的只是价格
		if (!this.editing && !this.batch) this.seedFromHistory();
		this.render();
	}

	private seedFromHistory(): void {
		const name = this.name.trim();
		if (!name || (this.qty.trim() && this.unit.trim())) return;
		const list = this.plugin.store.data.goods
			.filter((g) => g.name === name && (!this.unit.trim() || g.unit === this.unit.trim()))
			.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
		const last = list[list.length - 1];
		if (!last) return;
		this.unit = this.unit.trim() || last.unit;
		this.qty = this.qty.trim() || String(last.amount);
		// 同一个东西很少换分类：跟上次走，省得每次重选
		if (!this.categoryId && last.categoryId) this.categoryId = last.categoryId;
		// 分类定过单位，就按分类的来
		this.unit = this.catUnit() || this.unit;
	}

	/** 当前分类定下的单位。空 = 还没定，这次填的单位会成为它的单位 */
	private catUnit(): string {
		return this.catUnitOf(this.categoryId);
	}

	private catUnitOf(categoryId?: string): string {
		const cat = categoryId ? this.plugin.store.goodsCategory(categoryId) : undefined;
		return (cat?.unit || "").trim();
	}

	/**
	 * 单位输入框该锁成什么。空 = 不锁。
	 * 分类定过单位就锁在分类单位上；改的是老记录（当年按别的单位记的）则锁在老单位上 ——
	 * 容量是按那个单位填的数，悄悄换成新单位，单价就变成假的了。
	 */
	private lockedUnit(): string {
		const u = this.catUnit();
		if (!u) return "";
		if (this.editing && this.editing.unit !== u) return this.editing.unit;
		return u;
	}

	/** 批量表里某一行的单位锁：分类定了单位就锁，老记录留在自己的单位上 */
	private lockedBatchUnit(row: BatchRow): string {
		const u = this.catUnitOf(row.categoryId);
		if (!u) return "";
		if (row.recorded && row.recorded.categoryId === row.categoryId && row.recorded.unit !== u) return row.recorded.unit;
		return u;
	}

	/**
	 * 挂着的这笔支出：名称、价格、日期都从它身上取，不读物品记录里存的那份。
	 * 对的是某一项明细就用那一项；明细没了 / 对的是整笔就用整笔。
	 */
	private linkedSource(): { name: string; price: string; date: string } | undefined {
		const entry = this.entryId ? this.plugin.store.data.entries.find((e) => e.id === this.entryId) : undefined;
		if (!entry) return undefined;
		const item = entry.items && this.itemIndex !== undefined ? entry.items[this.itemIndex] : undefined;
		const name = (item?.note || "").trim() || entry.note || this.plugin.store.category(entry.categoryId)?.name || "";
		const price = item ? Math.abs(item.amount) : entry.amount;
		const date = item?.date || (entry.precision === "day" ? entry.date : `${entry.date}-01`);
		return { name, price: String(Math.round(price * 100) / 100), date };
	}

	/**
	 * 从支出收编的：名称、价格、日期跟着那笔账走，锁住不给改 ——
	 * 要自己起名字、单独定价，先在来源条上点 ✕ 断开，断开后三个框就恢复可编辑。
	 */
	private applyLinkedLock(): void {
		const src = this.linkedSource();
		const lock = !!src;
		if (src) {
			this.name = src.name;
			this.price = src.price;
			this.date = src.date;
		}

		const marks: [HTMLInputElement | undefined, string][] = [
			[this.nameInput, "名称跟着支出走 —— 要自己起名，先在来源条上点 ✕ 断开这一笔"],
			[this.priceInput, "价格跟着支出走 —— 要改金额，先去改那笔支出"]
		];
		for (const [input, tip] of marks) {
			if (!input) continue;
			input.readOnly = lock;
			input.setAttribute("title", lock ? tip : "");
			if (lock) input.addClass("is-locked");
			else input.removeClass("is-locked");
			if (lock && input === this.nameInput) input.value = this.name;
			if (lock && input === this.priceInput) input.value = this.price;
		}

		const dateInput = this.contentEl.querySelector<HTMLInputElement>(".lg-goods-date");
		if (dateInput) {
			dateInput.readOnly = lock;
			dateInput.setAttribute("title", lock ? "日期跟着支出走 —— 要改日期，先去改那笔支出" : "");
			if (lock) {
				dateInput.addClass("is-locked");
				dateInput.value = this.date;
			} else {
				dateInput.removeClass("is-locked");
			}
		}

		if (lock) this.paintCalc();
	}

	onClose(): void {
		clear(this.contentEl);
	}

	/* ---------------- 渲染 ---------------- */

	private render(): void {
		const c = this.contentEl;
		clear(c);

		// 拆了明细的支出：一张表全填，不逐项点开
		if (this.batch) {
			this.renderBatch();
			return;
		}

		c.appendChild(
			el("div", {
				cls: "lg-field-note lg-goods-lead",
				text: "长期要买的东西记一次容量和价格，自动折成单价 —— 下次买的时候一眼看出贵了还是便宜了。"
			})
		);

		/* 来源：从支出收编的显示一条，手动记的给个入口 */
		this.sourceEl = el("div", { cls: "lg-goods-source" });
		c.appendChild(this.sourceEl);
		this.paintSource();

		/* 名称 */
		const nameRow = el("div", { cls: "lg-field" });
		nameRow.appendChild(el("label", { cls: "lg-field-label", text: "物品" }));
		const nameWrap = el("div", { cls: "lg-goods-name-wrap" });
		this.nameInput = el("input", {
			cls: "lg-input",
			attr: { type: "text", placeholder: "猫粮 / 水乳 / 猫砂", autocomplete: "off", list: "lg-goods-names" }
		}) as HTMLInputElement;
		this.nameInput.value = this.name;
		this.nameInput.addEventListener("input", () => {
			this.name = this.nameInput.value;
			// 单位还空着就拿上次记的那个垫上：同一个东西，人不会每次换单位
			const last = this.lastOfName();
			if (!this.unit.trim() && last) {
				this.unit = last.unit;
				this.unitInput.value = last.unit;
			}
			if (!this.categoryId && last?.categoryId) {
				this.categoryId = last.categoryId;
				this.paintCategoryChips();
			}
			this.applyCategoryUnit();
			this.paintCalc();
		});
		nameWrap.appendChild(this.nameInput);
		nameWrap.appendChild(this.buildNameList());
		nameRow.appendChild(nameWrap);
		c.appendChild(nameRow);

		/* 分类 */
		c.appendChild(this.buildCategoryBlock());

		/* 容量 + 单位 + 价格 */
		const line = el("div", { cls: "lg-goods-line" });
		line.appendChild(this.buildQtyBox());
		line.appendChild(this.buildPriceBox());
		c.appendChild(line);

		/* 折出来的单价 + 和上次比 */
		this.calcEl = el("div", { cls: "lg-goods-calc" });
		c.appendChild(this.calcEl);

		/* 日期 */
		const dateRow = el("div", { cls: "lg-field" });
		dateRow.appendChild(el("label", { cls: "lg-field-label", text: "日期" }));
		const dateInput = el("input", { cls: "lg-input lg-goods-date", attr: { type: "date" } }) as HTMLInputElement;
		dateInput.value = this.date;
		dateInput.addEventListener("change", () => {
			if (this.linkedSource()) return;
			this.date = dateInput.value || todayISO();
			this.paintCalc();
		});
		// 锁住时别让日期选择器弹出来（readOnly 只挡键盘）
		dateInput.addEventListener("click", (ev) => {
			if (this.linkedSource()) ev.preventDefault();
		});
		dateRow.appendChild(dateInput);
		c.appendChild(dateRow);

		/* 备注 */
		const noteRow = el("div", { cls: "lg-field" });
		noteRow.appendChild(el("label", { cls: "lg-field-label", text: "备注" }));
		const noteInput = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "哪个平台、有没有优惠（选填）" } }) as HTMLInputElement;
		noteInput.value = this.note;
		noteInput.addEventListener("input", () => {
			this.note = noteInput.value;
		});
		noteRow.appendChild(noteInput);
		c.appendChild(noteRow);

		c.appendChild(
			el("div", {
				cls: "lg-modal-tip",
				text: this.linkedSource()
					? "名称、价格、日期跟着来源支出走，这里只填容量、单位和分类 · 不会重复生成支出"
					: "容量按分类的单位填（猫粮按 g、水乳按 ml）· 单位在分类里定，这里不用改 · 不会生成支出，也不参与收支统计"
			})
		);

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
				this.plugin.store.deleteGoods(this.editing!.id);
				new Notice("这次记录删了（对应的支出还在）");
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

		c.addEventListener("keydown", (ev) => {
			if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) {
				ev.preventDefault();
				this.save();
			}
		});

		// 挂支出的只有容量能改，光标直接落在容量上；手填的还是名称 → 容量 → 价格
		window.setTimeout(() => {
			if (this.linkedSource()) {
				this.qtyInput.focus();
				this.qtyInput.select();
				return;
			}
			if (!this.nameInput.value.trim()) {
				this.nameInput.focus();
				return;
			}
			if (!this.qtyInput.value.trim()) {
				this.qtyInput.focus();
				return;
			}
			if (!this.unitInput.value.trim()) {
				this.unitInput.focus();
				return;
			}
			this.priceInput.focus();
			this.priceInput.select();
		}, 30);

		this.applyLinkedLock();
		this.paintCalc();
	}

	private buildNameList(): HTMLElement {
		const list = el("datalist", { attr: { id: "lg-goods-names" } });
		for (const n of this.plugin.store.goodsNames()) {
			// 值写名称，标签带上次的单位和次数：输入框下拉里能看出「这个记过几次」
			list.appendChild(el("option", { attr: { value: n.name, label: `${n.unit} · ${n.count} 次` } }));
		}
		return list;
	}

	/* ---------------- 分类 ---------------- */

	private buildCategoryBlock(): HTMLElement {
		const block = el("div", { cls: "lg-field lg-field-block lg-goods-cat-block" });
		const head = el("div", { cls: "lg-field-head" });
		head.appendChild(el("label", { cls: "lg-field-label", text: "分类" }));
		// 同层浮层，不关这个弹窗 —— 容量、价格填了一半也不会丢
		head.appendChild(
			iconBtn(
				"pencil",
				"管理物品分类：改名、颜色、图标、单位、排序、停用",
				() =>
					new CategoryManagerModal(this.app, this.plugin, {
						goods: true,
						onChange: () => {
							this.paintCategoryChips();
							this.applyCategoryUnit();
							this.paintCalc();
						}
					}).open(),
				"lg-group-edit"
			)
		);
		head.appendChild(
			el("span", { cls: "lg-field-note", text: "单位在分类里定 —— 同类同单位才比得了价" })
		);
		block.appendChild(head);

		this.catGrid = el("div", { cls: "lg-cat-grid lg-goods-cat-grid" });
		block.appendChild(this.catGrid);
		this.paintCategoryChips();
		return block;
	}

	/** 重画分类芯片。新建分类、右键换图标之后都走这里，不动其他输入框 */
	private paintCategoryChips(): void {
		if (!this.catGrid) return;
		clear(this.catGrid);

		// 「未分类」永远在第一个：分类是可选的，别逼人二选一
		this.catChip("", "•", "未分类", "#9AA0A6", !this.categoryId);

		// 停用的分类只在「这条记录本来就在那一类」时露出来，否则选不回自己
		const cats = this.plugin.store.goodsCategoriesOf(true).filter((c) => !c.archived || c.id === this.categoryId);
		for (const cat of cats) this.catChip(cat.id, cat.icon || "•", cat.name, cat.color, this.categoryId === cat.id, cat);

		const add = el("button", { cls: "lg-cat-chip lg-cat-add", attr: { type: "button" } });
		add.appendChild(el("span", { cls: "lg-cat-emoji", text: "＋" }));
		add.appendChild(el("span", { cls: "lg-cat-name", text: "新建" }));
		add.addEventListener("click", () => add.replaceWith(this.buildCategoryCreator()));
		this.catGrid.appendChild(add);
	}

	private catChip(id: string, icon: string, name: string, color: string, active: boolean, cat?: GoodsCategory): void {
		const chip = el("button", {
			cls: "lg-cat-chip" + (active ? " is-active" : ""),
			attr: { type: "button" },
			style: { "--chip": color }
		});
		chip.appendChild(el("span", { cls: "lg-cat-emoji", text: icon }));
		chip.appendChild(el("span", { cls: "lg-cat-name", text: name }));
		chip.addEventListener("click", () => {
			this.categoryId = id || undefined;
			this.paintCategoryChips();
			// 换类就跟着换单位：单位是分类的属性，不是这一条记录的
			this.applyCategoryUnit();
			this.paintCalc();
		});
		if (cat) {
			chip.setAttribute("title", `${cat.name}${cat.unit ? ` · 按${cat.unit}` : ""}${cat.archived ? "（已停用）" : ""} · 选它记账；改名或换色点「管理物品分类」`);
			chip.addEventListener("dblclick", (ev) => {
				ev.preventDefault();
				ev.stopPropagation();
				new CategoryManagerModal(this.app, this.plugin, {
					goods: true,
					focusId: cat.id,
					onChange: () => {
						this.paintCategoryChips();
						this.applyCategoryUnit();
						this.paintCalc();
					}
				}).open();
			});
			chip.addEventListener("contextmenu", (ev) => {
				ev.preventDefault();
				ev.stopPropagation();
				openIconPicker(chip, cat.icon || "", (next) => {
					this.plugin.store.updateGoodsCategory(cat.id, { icon: next || undefined });
					this.paintCategoryChips();
				});
			});
		}
		this.catGrid!.appendChild(chip);
	}

	private buildCategoryCreator(): HTMLElement {
		const wrap = el("div", { cls: "lg-cat-chip lg-cat-creator" });
		const input = el("input", { cls: "lg-cat-creator-input", attr: { type: "text", placeholder: "分类名" } }) as HTMLInputElement;
		let done = false;
		const commit = () => {
			if (done) return;
			done = true;
			const name = input.value.trim();
			if (!name) {
				this.paintCategoryChips();
				return;
			}
			// 重名不新建 —— 同一类记两遍，物品页会出现两条互不相干的比价线
			const existing = this.plugin.store.goodsCategoriesOf(true).find((c) => c.name.trim() === name);
			if (existing) {
				this.categoryId = existing.id;
				new Notice(`已经有「${name}」这个分类了`);
				this.paintCategoryChips();
				this.applyCategoryUnit();
				this.paintCalc();
				return;
			}
			const color = nextPaletteColor(this.plugin.store.goodsCategoriesOf(true).map((c) => c.color));
			const cat = this.plugin.store.addGoodsCategory(name, color);
			this.categoryId = cat.id;
			this.paintCategoryChips();
			this.applyCategoryUnit();
			this.paintCalc();
		};
		input.addEventListener("keydown", (ev) => {
			if (ev.key === "Enter") {
				ev.preventDefault();
				ev.stopPropagation();
				commit();
			}
			if (ev.key === "Escape") {
				ev.stopPropagation();
				done = true;
				this.paintCategoryChips();
			}
		});
		input.addEventListener("blur", () => {
			if (!done) commit();
		});
		wrap.appendChild(input);
		window.setTimeout(() => input.focus(), 20);
		return wrap;
	}

	private buildQtyBox(): HTMLElement {
		const box = el("div", { cls: "lg-goods-box" });
		box.appendChild(el("label", { cls: "lg-field-label", text: "容量" }));
		const row = el("div", { cls: "lg-goods-qty" });
		this.qtyInput = el("input", {
			cls: "lg-input lg-goods-qty-input",
			attr: { type: "text", inputmode: "decimal", placeholder: "10", autocomplete: "off" }
		}) as HTMLInputElement;
		this.qtyInput.value = this.qty;
		this.qtyInput.addEventListener("input", () => {
			this.qty = this.qtyInput.value;
			this.qtyInput.removeClass("is-error");
			this.paintCalc();
		});
		row.appendChild(this.qtyInput);

		this.unitInput = el("input", {
			cls: "lg-input lg-goods-unit",
			attr: { type: "text", placeholder: "斤", autocomplete: "off", list: "lg-goods-units" }
		}) as HTMLInputElement;
		this.unitInput.value = this.unit;
		this.unitInput.addEventListener("input", () => {
			this.unit = this.unitInput.value;
			this.unitInput.removeClass("is-error");
			this.paintCalc();
		});
		row.appendChild(this.unitInput);
		box.appendChild(row);

		this.unitNoteEl = el("div", { cls: "lg-field-note lg-goods-unit-note" });
		box.appendChild(this.unitNoteEl);
		// 分类已经定了单位就锁上 —— 单位是分类的属性，记具体物品时不给改
		this.applyCategoryUnit();

		const units = el("datalist", { attr: { id: "lg-goods-units" } });
		for (const u of ["斤", "kg", "g", "ml", "L", "个", "包", "瓶", "片", "张"]) {
			units.appendChild(el("option", { attr: { value: u } }));
		}
		box.appendChild(units);
		return box;
	}

	/** 分类的「单位」落到输入框上：定了就锁，没定就让这次填写的定下来 */
	private applyCategoryUnit(): void {
		const lock = this.lockedUnit();
		if (lock) {
			this.unit = lock;
			if (this.unitInput) this.unitInput.value = lock;
		}
		if (this.unitInput) {
			this.unitInput.readOnly = !!lock;
			if (lock) this.unitInput.addClass("is-locked");
			else this.unitInput.removeClass("is-locked");
			this.unitInput.setAttribute("title", lock ? "单位跟着分类走，要换去设置里改分类" : "");
		}
		this.paintUnitNote();
	}

	private paintUnitNote(): void {
		if (!this.unitNoteEl) return;
		const cat = this.categoryId ? this.plugin.store.goodsCategory(this.categoryId) : undefined;
		const lock = this.lockedUnit();
		if (lock && cat) {
			this.unitNoteEl.setText(`单位跟着分类走：「${cat.name}」按「${lock}」，要换去「管理分类」改`);
			this.unitNoteEl.removeClass("is-warn");
		} else if (cat) {
			this.unitNoteEl.setText(`「${cat.name}」还没定单位 —— 这次填的单位就定成它的单位`);
			this.unitNoteEl.addClass("is-warn");
		} else {
			this.unitNoteEl.setText("单位要一致才比得了；归了类之后，单位就跟着分类走");
			this.unitNoteEl.removeClass("is-warn");
		}
	}

	private buildPriceBox(): HTMLElement {
		const box = el("div", { cls: "lg-goods-box" });
		box.appendChild(el("label", { cls: "lg-field-label", text: "一共花了" }));
		this.priceInput = el("input", {
			cls: "lg-input",
			attr: { type: "text", inputmode: "decimal", placeholder: "200", autocomplete: "off" }
		}) as HTMLInputElement;
		this.priceInput.value = this.price;
		this.priceInput.addEventListener("input", () => {
			this.price = this.priceInput.value;
			this.priceInput.removeClass("is-error");
			this.paintCalc();
		});
		box.appendChild(this.priceInput);
		return box;
	}

	/* ---------------- 来源（从支出收编） ---------------- */

	private paintSource(): void {
		clear(this.sourceEl);
		const cur = this.plugin.store.data.settings.currency;
		const dec = this.plugin.store.data.settings.decimal;
		const entry = this.entryId ? this.plugin.store.data.entries.find((e) => e.id === this.entryId) : undefined;

		if (entry) {
			const total = entry.items?.length || 0;
			const chip = el("div", { cls: "lg-goods-src" });
			chip.appendChild(el("span", { cls: "lg-goods-src-tag", text: "来自支出" }));
			chip.appendChild(el("span", { cls: "lg-goods-src-name", text: entry.note || this.plugin.store.category(entry.categoryId)?.name || "这笔" }));
			if (total) chip.appendChild(el("span", { cls: "lg-goods-src-items", text: `${total} 项` }));
			chip.appendChild(el("span", { cls: "lg-goods-src-amt", text: fmtMoney(entry.amount, cur, dec) }));
			chip.appendChild(el("span", { cls: "lg-goods-src-date", text: entry.date }));
			const off = el("button", { cls: "lg-goods-src-x", attr: { type: "button", title: "不挂这条支出，只记物品" }, text: "✕" });
			off.addEventListener("click", () => {
				this.entryId = undefined;
				this.itemIndex = undefined;
				// 断开之后名称、价格、日期归自己填，值留着当起点
				this.paintSource();
				this.applyLinkedLock();
			});
			chip.appendChild(off);
			this.sourceEl.appendChild(chip);
			return;
		}

		const pick = el("button", { cls: "lg-btn lg-btn-ghost lg-goods-pick", attr: { type: "button" }, text: "从支出里选一笔" });
		pick.setAttribute("title", "已经记过账的，直接挑过来，名称和金额就不用再打一遍");
		pick.addEventListener("click", () => {
			new ExpensePickModal(this.app, this.plugin, (e) => {
				this.entryId = e.id;
				this.itemIndex = undefined;
				// 拆了明细的直接换成一张表：每项一个容量框，一次填完
				if (e.items?.length) {
					this.setupBatch(e);
					this.render();
					return;
				}
				// 名称、价格、日期都换成这笔支出的，不沿用弹窗里之前填的
				this.applyLinkedLock();
				const last = this.lastOfName();
				if (!this.unit.trim() && last) {
					this.unit = last.unit;
					this.unitInput.value = last.unit;
				}
				if (!this.categoryId && last?.categoryId) {
					this.categoryId = last.categoryId;
					this.paintCategoryChips();
				}
				this.applyCategoryUnit();
				this.paintSource();
				this.paintCalc();
				this.qtyInput.focus();
			}).open();
		});
		this.sourceEl.appendChild(pick);
		this.sourceEl.appendChild(el("span", { cls: "lg-field-note", text: "也可以直接手填" }));
	}

	/* ---------------- 折算 / 比价 ---------------- */

	private lastOfName(): Goods | undefined {
		return this.lastOfNameFor(this.name, this.editing?.id);
	}

	/** 按名称找最近一次（可能是别的单位），专门用来垫单位、分类和规格 */
	private lastOfNameFor(name: string, excludeId?: string): Goods | undefined {
		const n = name.trim();
		if (!n) return undefined;
		const list = this.plugin.store.data.goods
			.filter((g) => g.name === n && g.id !== excludeId)
			.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
		return list[list.length - 1];
	}

	/** 上一次同类同单位的购买。归了类就在类里比 —— 换个牌子也还是一条线 */
	private previous(): Goods | undefined {
		const unit = this.unit.trim();
		if (!unit) return undefined;
		if (this.categoryId && this.catUnit()) {
			return this.plugin.store.lastGoodsOfCategory(this.categoryId, unit, this.date, this.editing?.id);
		}
		return this.plugin.store.lastGoods(this.name, unit, this.date, this.editing?.id);
	}

	/** 这次 vs 上一次（同单位、更早）。单位不同就不算，返回 null 让界面说实话 */
	private compare(): { unitPrice: number; prev?: { price: number; date: string }; diff?: number; pct?: number } | null {
		const qty = evalAmount(this.qty);
		const price = evalAmount(this.price);
		const unit = this.unit.trim();
		if (qty === null || price === null || !(qty > 0) || !unit) return null;
		const unitPrice = Math.round((price / qty) * 10000) / 10000;
		const prev = this.previous();
		if (!prev) return { unitPrice };
		const prevPrice = Math.round((prev.price / prev.amount) * 10000) / 10000;
		const diff = Math.round((unitPrice - prevPrice) * 10000) / 10000;
		return { unitPrice, prev: { price: prevPrice, date: prev.date }, diff, pct: prevPrice > 0 ? diff / prevPrice : undefined };
	}

	private paintCalc(): void {
		if (!this.calcEl) return;
		const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
		clear(this.calcEl);
		const unit = this.unit.trim() || "单位";
		const cmp = this.compare();

		const main = el("div", { cls: "lg-goods-calc-main" });
		main.appendChild(el("span", { cls: "lg-goods-calc-label", text: "折合单价" }));
		const num = el("span", { cls: "lg-goods-calc-num", text: cmp ? fmtUnitPrice(cmp.unitPrice, cur, dec) : "—" });
		if (cmp && cmp.diff !== undefined && cmp.diff !== 0) num.addClass(cmp.diff > 0 ? "is-up" : "is-down");
		main.appendChild(num);
		main.appendChild(el("span", { cls: "lg-goods-calc-per", text: `/ ${unit}` }));
		this.calcEl.appendChild(main);

		const sub = el("div", { cls: "lg-goods-calc-sub" });
		if (!cmp) {
			sub.setText("填上容量、单位和花的钱，这里就折出单价");
		} else if (!cmp.prev) {
			// 名称写过但单位对不上：说清楚是不比，不是没记过
			const other = this.lastOfName();
			sub.setText(
				other && other.unit !== unit
					? `上次是按「${other.unit}」记的（${other.date}），单位不同就不比了 —— 想比的话把单位改成「${other.unit}」`
					: "第一次记这个 · 下次再记就能比了"
			);
		} else if (cmp.diff === undefined || cmp.diff === 0) {
			sub.setText(`和上次一样 · 上次 ${fmtUnitPrice(cmp.prev.price, cur, dec)}/${unit}（${cmp.prev.date}）`);
		} else {
			const up = cmp.diff! > 0;
			const pct = cmp.pct !== undefined ? `（${up ? "+" : "−"}${Math.abs(Math.round(cmp.pct * 100))}%）` : "";
			const badge = el("span", { cls: "lg-goods-calc-trend " + (up ? "is-up" : "is-down") });
			badge.setText(`${up ? "贵了" : "便宜了"} ${fmtUnitPrice(Math.abs(cmp.diff!), cur, dec)}${pct}`);
			sub.appendChild(badge);
			sub.appendChild(
				el("span", { text: `· 上次 ${fmtUnitPrice(cmp.prev.price, cur, dec)}/${unit}（${cmp.prev.date}）` })
			);
		}
		this.calcEl.appendChild(sub);

	}

	/* ---------------- 拆了明细：一张表全填 ---------------- */

	private renderBatch(): void {
		const c = this.contentEl;
		const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
		const entry = this.entryId ? this.plugin.store.data.entries.find((e) => e.id === this.entryId) : undefined;
		const rows = this.batch || [];
		this.batchEls = [];

		c.appendChild(
			el("div", {
				cls: "lg-field-note lg-goods-lead",
				text: "这笔分了明细：每行填一个容量就行，填了哪行记哪行 —— 金额和日期已经在上面了。"
			})
		);

		/* 来源：这几行都挂在这笔支出上，不用再挑 */
		const src = el("div", { cls: "lg-goods-src lg-batch-src" });
		src.appendChild(el("span", { cls: "lg-goods-src-tag", text: "来自支出" }));
		src.appendChild(
			el("span", {
				cls: "lg-goods-src-name",
				text: entry ? entry.note || this.plugin.store.category(entry.categoryId)?.name || "这笔" : "这笔"
			})
		);
		if (rows.length) src.appendChild(el("span", { cls: "lg-goods-src-items", text: `${rows.length} 项` }));
		if (entry) src.appendChild(el("span", { cls: "lg-goods-src-amt", text: fmtMoney(entry.amount, cur, dec) }));
		if (entry) src.appendChild(el("span", { cls: "lg-goods-src-date", text: entry.date }));
		c.appendChild(src);

		const list = el("div", { cls: "lg-batch" });
		for (const row of rows) list.appendChild(this.buildBatchRow(row, cur, dec));
		c.appendChild(list);

		// 整笔不单独记：填了的几行按单位汇总在表尾，容量、钱、均价一眼看全
		this.batchTotalEl = el("div", { cls: "lg-batch-total" });
		c.appendChild(this.batchTotalEl);

		const units = el("datalist", { attr: { id: "lg-batch-units" } });
		for (const u of ["斤", "kg", "g", "ml", "L", "个", "包", "瓶", "片", "张"]) {
			units.appendChild(el("option", { attr: { value: u } }));
		}
		c.appendChild(units);

		this.batchSummaryEl = el("div", { cls: "lg-field-note lg-batch-summary" });
		c.appendChild(this.batchSummaryEl);

		const footer = el("div", { cls: "lg-modal-footer" });
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "取消" });
		cancel.addEventListener("click", () => this.close());
		footer.appendChild(cancel);
		this.batchSaveBtn = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "保存" }) as HTMLButtonElement;
		this.batchSaveBtn.addEventListener("click", () => this.saveBatch());
		footer.appendChild(this.batchSaveBtn);
		c.appendChild(footer);

		c.addEventListener("keydown", (ev) => {
			if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) {
				ev.preventDefault();
				this.saveBatch();
			}
		});

		this.refreshBatchSummary();

		// 光标落在第一项还没填的明细上：打开就能直接打字
		window.setTimeout(() => {
			const next = this.batchEls.find((b) => !b.row.qty.trim()) || this.batchEls.find((b) => !b.row.negative);
			(next?.qty || this.batchEls[0]?.qty)?.focus();
		}, 30);
	}

	private buildBatchRow(row: BatchRow, cur: string, dec: number): HTMLElement {
		const wrap = el("div", {
			cls: "lg-batch-row" + (row.recorded ? " is-recorded" : "") + (row.negative ? " is-disabled" : "")
		});

		const head = el("div", { cls: "lg-batch-head" });
		head.appendChild(el("span", { cls: "lg-batch-date", text: row.date.slice(5) }));
		head.appendChild(el("span", { cls: "lg-batch-name", text: row.name }));
		head.appendChild(el("span", { cls: "lg-batch-amt", text: fmtMoney(Math.abs(row.amount), cur, dec) }));
		if (row.recorded) head.appendChild(el("span", { cls: "lg-batch-tag is-recorded", text: "已记" }));
		wrap.appendChild(head);

		if (row.negative) {
			head.appendChild(el("span", { cls: "lg-batch-skip", text: "钱回来的一项 · 不记单价" }));
			wrap.setAttribute("title", "这一项是负数（钱回来），不是一次购买，记不了单价");
			return wrap;
		}

		const fill = el("div", { cls: "lg-batch-fill" });

		/* 分类：每项可以不同类（水乳 / 防晒各归各的），单位跟着类走 */
		const catEl = el("select", { cls: "lg-input lg-batch-cat" }) as HTMLSelectElement;
		catEl.appendChild(new Option("未分类", ""));
		const cats = this.plugin.store.goodsCategoriesOf(true).filter((cat) => !cat.archived || cat.id === row.categoryId);
		for (const cat of cats) catEl.appendChild(new Option(cat.unit ? `${cat.name} · ${cat.unit}` : cat.name, cat.id));
		catEl.value = row.categoryId || "";
		catEl.setAttribute("title", "归了类才和同类比单价（不同牌子也能比）");
		fill.appendChild(catEl);

		const qtyEl = el("input", {
			cls: "lg-input lg-batch-qty",
			attr: { type: "text", inputmode: "decimal", placeholder: "容量", autocomplete: "off" }
		}) as HTMLInputElement;
		qtyEl.value = row.qty;
		fill.appendChild(qtyEl);

		const unitEl = el("input", {
			cls: "lg-input lg-batch-unit",
			attr: { type: "text", placeholder: "单位", autocomplete: "off", list: "lg-batch-units" }
		}) as HTMLInputElement;
		unitEl.value = row.unit;
		fill.appendChild(unitEl);

		const priceEl = el("span", { cls: "lg-batch-price" });
		fill.appendChild(priceEl);

		catEl.addEventListener("change", () => {
			row.categoryId = catEl.value || undefined;
			this.paintBatchUnit(row, unitEl);
			this.paintBatchPrice(row, priceEl);
			this.refreshBatchSummary();
		});
		qtyEl.addEventListener("input", () => {
			row.qty = qtyEl.value;
			qtyEl.removeClass("is-error");
			this.paintBatchPrice(row, priceEl);
			this.refreshBatchSummary();
		});
		unitEl.addEventListener("input", () => {
			if (unitEl.readOnly) return;
			row.unit = unitEl.value;
			unitEl.removeClass("is-error");
			this.paintBatchPrice(row, priceEl);
			this.refreshBatchSummary();
		});

		this.paintBatchUnit(row, unitEl);
		this.paintBatchPrice(row, priceEl);
		wrap.appendChild(fill);
		this.batchEls.push({ row, qty: qtyEl, unit: unitEl, price: priceEl });
		return wrap;
	}

	/** 分类定了单位就锁上；老记录留在自己当年的单位上 */
	private paintBatchUnit(row: BatchRow, unitEl: HTMLInputElement): void {
		const lock = this.lockedBatchUnit(row);
		if (lock) {
			row.unit = lock;
			unitEl.value = lock;
		}
		unitEl.readOnly = !!lock;
		if (lock) unitEl.addClass("is-locked");
		else unitEl.removeClass("is-locked");
		unitEl.setAttribute("title", lock ? "单位跟着分类走，要换去设置里改分类" : "");
	}

	private batchPrevious(row: BatchRow, unit: string): Goods | undefined {
		if (!unit) return undefined;
		const excludeId = row.recorded?.id;
		if (row.categoryId && this.catUnitOf(row.categoryId)) {
			return this.plugin.store.lastGoodsOfCategory(row.categoryId, unit, row.date, excludeId);
		}
		return this.plugin.store.lastGoods(row.name, unit, row.date, excludeId);
	}

	/** 行内实时折单价，顺带和上次同单位比一下 */
	private paintBatchPrice(row: BatchRow, priceEl: HTMLElement): void {
		const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
		clear(priceEl);
		const qty = evalAmount(row.qty);
		const unit = (this.lockedBatchUnit(row) || row.unit).trim();
		if (qty === null || !(qty > 0) || !unit) {
			priceEl.setText("—");
			priceEl.setAttribute("title", "填上容量就折出单价");
			return;
		}
		const unitPrice = Math.round((row.amount / qty) * 10000) / 10000;
		priceEl.appendChild(el("span", { cls: "lg-batch-num", text: fmtUnitPrice(unitPrice, cur, dec) }));
		priceEl.appendChild(el("span", { cls: "lg-batch-per", text: `/${unit}` }));

		const prev = this.batchPrevious(row, unit);
		if (!prev) {
			priceEl.setAttribute("title", "第一次按这个单位记 —— 下次就能比了");
			return;
		}
		const before = Math.round((prev.price / prev.amount) * 10000) / 10000;
		const diff = unitPrice - before;
		priceEl.setAttribute("title", `上次 ${fmtUnitPrice(before, cur, dec)}/${unit}（${prev.date}）`);
		if (Math.abs(diff) < 1e-9) return;
		const pct = before > 0 ? Math.abs(Math.round((diff / before) * 100)) : 0;
		const sign = diff > 0 ? "+" : "−";
		priceEl.appendChild(
			el("span", {
				cls: "lg-batch-trend " + (diff > 0 ? "is-up" : "is-down"),
				text: pct ? `${sign}${pct}%` : diff > 0 ? "贵了" : "便宜了"
			})
		);
	}

	private refreshBatchSummary(): void {
		if (!this.batchSummaryEl) return;
		const { currency: cur, decimal: dec } = this.plugin.store.data.settings;
		const ready = (this.batch || []).filter((r) => !r.negative && (evalAmount(r.qty) ?? 0) > 0);
		const recorded = ready.filter((r) => r.recorded).length;
		const total = ready.reduce((sum, r) => sum + r.amount, 0);

		// 同一笔里的东西单位可能不一样（一单里既有 ml 又有片）：容量不能硬加，均价各算各的
		const perUnit = new Map<string, { qty: number; price: number }>();
		for (const r of ready) {
			const unit = (this.lockedBatchUnit(r) || r.unit).trim();
			const qty = evalAmount(r.qty) ?? 0;
			if (!unit || !(qty > 0)) continue;
			const acc = perUnit.get(unit) || { qty: 0, price: 0 };
			acc.qty += qty;
			acc.price += r.amount;
			perUnit.set(unit, acc);
		}

		if (this.batchTotalEl) {
			clear(this.batchTotalEl);
			if (ready.length) {
				this.batchTotalEl.addClass("is-on");
				this.batchTotalEl.appendChild(el("span", { cls: "lg-batch-total-label", text: "合计" }));
				this.batchTotalEl.appendChild(el("span", { cls: "lg-batch-total-n", text: `${ready.length} 项` }));
				for (const [unit, v] of perUnit) {
					const seg = el("span", { cls: "lg-batch-total-seg" });
					seg.appendChild(el("span", { cls: "lg-batch-total-qty", text: `${fmtQty(v.qty, dec)} ${unit}` }));
					seg.appendChild(el("span", { cls: "lg-batch-total-amt", text: fmtMoney(v.price, cur, dec) }));
					if (v.qty > 0) {
						seg.appendChild(
							el("span", { cls: "lg-batch-total-per", text: `均价 ${fmtUnitPrice(v.price / v.qty, cur, dec)}/${unit}` })
						);
					}
					this.batchTotalEl.appendChild(seg);
				}
			} else {
				this.batchTotalEl.removeClass("is-on");
			}
		}

		if (!ready.length) {
			this.batchSummaryEl.setText("填了容量才会记 · 每项各记一条，表尾自动汇出总容量和均价");
		} else if (recorded === ready.length) {
			this.batchSummaryEl.setText(`已填 ${ready.length} 项 · 都是已记过的，改了会更新`);
		} else {
			this.batchSummaryEl.setText(
				`已填 ${ready.length} 项${recorded ? `（含已记 ${recorded} 项）` : ""} · 共 ${fmtMoney(total, cur, dec)}`
			);
		}
		if (this.batchSaveBtn) this.batchSaveBtn.setText(ready.length ? `保存 ${ready.length} 项` : "保存");
	}

	private saveBatch(): void {
		const store = this.plugin.store;
		const { currency: cur, decimal: dec } = store.data.settings;
		const ui = new Map(this.batchEls.map((b) => [b.row, b]));
		const ready: { row: BatchRow; qty: number; unit: string }[] = [];

		for (const row of this.batch || []) {
			if (row.negative) continue;
			const qty = evalAmount(row.qty);
			if (qty === null) {
				// 没填又没记过 = 这一项不记；已经记过的清空了就问一句，别悄悄跳过
				if (!row.recorded) continue;
				new Notice(`「${row.name}」的容量填一下 —— 这次改的是已经记过的那条`);
				ui.get(row)?.qty.addClass("is-error");
				ui.get(row)?.qty.focus();
				return;
			}
			if (!(qty > 0)) {
				new Notice(`「${row.name}」的容量要大于 0`);
				ui.get(row)?.qty.addClass("is-error");
				ui.get(row)?.qty.focus();
				return;
			}
			const unit = (this.lockedBatchUnit(row) || row.unit).trim();
			if (!unit) {
				new Notice(`「${row.name}」还缺单位（斤 / ml / 个）`);
				ui.get(row)?.unit.addClass("is-error");
				ui.get(row)?.unit.focus();
				return;
			}
			ready.push({ row, qty, unit });
		}

		if (!ready.length) {
			new Notice("每行填上容量再保存 —— 或者直接取消，什么都没记");
			return;
		}

		// 同一个分类里单位要一样，不然比价就分串了
		const seen = new Map<string, string>();
		for (const x of ready) {
			if (!x.row.categoryId) continue;
			const cat = store.goodsCategory(x.row.categoryId);
			const u = (cat?.unit || x.unit).trim();
			const before = seen.get(x.row.categoryId);
			if (before && before !== u) {
				new Notice(`「${cat?.name || "这个分类"}」里单位要一样：这里一个是 ${before}、一个是 ${u}`);
				return;
			}
			seen.set(x.row.categoryId, u);
		}

		let total = 0;
		for (const x of ready) {
			const rec = x.row.recorded;
			const saved = store.upsertGoods({
				id: rec?.id,
				name: x.row.name,
				amount: x.qty,
				unit: x.unit,
				price: x.row.amount,
				date: x.row.date,
				entryId: this.entryId ?? null,
				itemIndex: x.row.index,
				categoryId: x.row.categoryId ?? null,
				// 之前那条上的图标、备注别丢
				icon: rec?.icon,
				note: rec?.note
			});
			if (saved) total += x.row.amount;
		}

		new Notice(`已记 ${ready.length} 项 · 共 ${fmtMoney(total, cur, dec)}`, 5000);
		this.close();
	}

	/* ---------------- 保存 ---------------- */

	private save(): void {
		const store = this.plugin.store;
		// 挂支出的，名称/价格/日期以那笔账为准（输入框也锁着，这里再取一次防手滑）
		const src = this.linkedSource();
		if (src) {
			this.name = src.name;
			this.price = src.price;
			this.date = src.date;
		}
		const name = this.name.trim();
		const unit = this.lockedUnit() || this.unit.trim();
		const qty = evalAmount(this.qty);
		const price = evalAmount(this.price);

		if (!name) {
			new Notice("先写个物品名");
			this.nameInput.focus();
			return;
		}
		if (qty === null || !(qty > 0)) {
			new Notice("容量要填一个大于 0 的数（买了几斤、多少 ml）");
			this.qtyInput.addClass("is-error");
			this.qtyInput.focus();
			return;
		}
		if (!unit) {
			new Notice("单位填一下（斤 / ml / 个）—— 比价靠它认是不是同一串数");
			this.unitInput.addClass("is-error");
			this.unitInput.focus();
			return;
		}
		if (price === null || price < 0) {
			new Notice("价格看不懂");
			this.priceInput.addClass("is-error");
			this.priceInput.focus();
			return;
		}

		// 先算好「之前」的那一条：upsert 之后就会查到刚存的这条
		const prev = this.previous();
		const saved = store.upsertGoods({
			id: this.editing?.id,
			name,
			amount: qty,
			unit,
			price,
			date: this.date,
			// undefined = 保持原来的线；这里明确给值，没挂就是没挂
			entryId: this.entryId ?? null,
			// 对的是哪一项明细：null = 对整笔
			itemIndex: this.entryId ? (this.itemIndex ?? null) : null,
			// null = 明确选的是「未分类」，保存时把它清掉
			categoryId: this.categoryId ?? null,
			note: this.note
		});
		if (!saved) {
			new Notice("存不下来：容量得大于 0");
			return;
		}

		const { currency: cur, decimal: dec } = store.data.settings;
		const now = Math.round((saved.price / saved.amount) * 10000) / 10000;
		const unitPrice = fmtUnitPrice(now, cur, dec);
		let tail = "";
		if (prev) {
			const before = Math.round((prev.price / prev.amount) * 10000) / 10000;
			const pct = before > 0 ? Math.round(((now - before) / before) * 100) : 0;
			tail = now > before + 1e-9 ? ` · 比上次贵 ${pct ? Math.abs(pct) + "%" : fmtUnitPrice(now - before, cur, dec)}` : now < before - 1e-9 ? ` · 比上次便宜 ${pct ? Math.abs(pct) + "%" : fmtUnitPrice(before - now, cur, dec)}` : " · 和上次一个价";
		} else {
			tail = " · 第一次记，下次就能比了";
		}
		new Notice(`已记 ${saved.name} ${unitPrice}/${saved.unit}${tail}`, 6000);
		this.close();
	}
}

/**
 * 从账本里挑一笔支出来记成物品。
 *
 * 只列「支出 + 按天」的：收入没有容量这回事，按月的支出也说不清是哪天买的。
 * 已经记成物品的仍列出来（标一下），点进去就是改那一条，不会记出两份。
 */
export class ExpensePickModal extends Modal {
	private query = "";
	private listEl!: HTMLElement;

	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private onPick: (e: Entry) => void
	) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-picker");
		this.titleEl.setText("从支出里选一笔");
		this.render();
	}

	onClose(): void {
		clear(this.contentEl);
	}

	private rows(): Entry[] {
		const q = this.query.trim().toLowerCase();
		return this.plugin.store.data.entries
			.filter((e) => e.kind === "expense" && e.precision === "day")
			.filter((e) => {
				if (!q) return true;
				const cat = this.plugin.store.category(e.categoryId)?.name || "";
				return `${e.note} ${cat} ${e.amount} ${e.date}`.toLowerCase().includes(q);
			})
			.sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1))
			.slice(0, 200);
	}

	private render(): void {
		const c = this.contentEl;
		clear(c);

		c.appendChild(el("div", { cls: "lg-field-note", text: "挑这笔支出对应的东西，名称和金额会自动带过去，你只要补上容量（单位跟着分类走）。" }));

		const search = el("input", {
			cls: "lg-input",
			attr: { type: "search", placeholder: "搜名称、分类、金额、日期", autocomplete: "off" }
		}) as HTMLInputElement;
		search.value = this.query;
		search.addEventListener("input", () => {
			this.query = search.value;
			this.paint();
		});
		c.appendChild(search);

		this.listEl = el("div", { cls: "lg-pick-list" });
		c.appendChild(this.listEl);
		this.paint();

		window.setTimeout(() => search.focus(), 30);
		search.addEventListener("keydown", (ev) => {
			if (ev.key !== "Enter") return;
			ev.preventDefault();
			const first = this.listEl.querySelector<HTMLElement>(".lg-pick-row");
			first?.click();
		});

		const footer = el("div", { cls: "lg-modal-footer" });
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "取消" });
		cancel.addEventListener("click", () => this.close());
		footer.appendChild(cancel);
		c.appendChild(footer);
	}

	private paint(): void {
		clear(this.listEl);
		const cur = this.plugin.store.data.settings.currency;
		const dec = this.plugin.store.data.settings.decimal;
		const rows = this.rows();
		if (!rows.length) {
			this.listEl.appendChild(el("div", { cls: "lg-goods-pempty", text: "没找到支出。先去月历上记一笔，或者直接手填。" }));
			return;
		}
		for (const e of rows) {
			const cat = this.plugin.store.category(e.categoryId);
			const total = e.items?.length || 0;
			const recorded = total ? [...this.plugin.store.goodsOfEntryItems(e.id).keys()].filter((i) => i < total).length : 0;
			const linked = total ? undefined : this.plugin.store.goodsOfEntry(e.id);
			const row = el("div", { cls: "lg-goods-prow" });
			row.appendChild(el("span", { cls: "lg-pick-date", text: e.date.slice(5) }));
			const ico = el("span", { cls: "lg-pick-ico", text: cat?.icon || "✨" });
			row.appendChild(ico);
			row.appendChild(el("span", { cls: "lg-pick-name", text: e.note || cat?.name || "未命名" }));
			if (total && recorded) row.appendChild(el("span", { cls: "lg-goods-ptag", text: `${recorded}/${total} 项已记` }));
			if (linked) row.appendChild(el("span", { cls: "lg-goods-ptag", text: "已在物品里" }));
			row.appendChild(el("span", { cls: "lg-pick-amt", text: fmtMoney(e.amount, cur, dec) }));
			row.addEventListener("click", () => {
				this.onPick(e);
				this.close();
			});
			this.listEl.appendChild(row);
		}
	}
}

/** 容量 + 单位拼成一句能读的话：10 斤 / 500 ml */
export function qtyLabel(amount: number, unit: string, dec = 2): string {
	return `${fmtQty(amount, dec)} ${unit}`;
}
