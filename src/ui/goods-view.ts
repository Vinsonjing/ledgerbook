import { ItemView, WorkspaceLeaf } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import { VIEW_TYPE_GOODS, VIEW_TYPE_MONTH } from "../constants";
import { goodsGroups, goodsSummary } from "../selectors";
import type { GoodsGroup, GoodsRow } from "../selectors";
import { fmtMoney, fmtUnitPrice } from "../utils";
import {capturePageScroll, clear, el } from "./dom";
import { ExpensePickModal, GoodsModal, qtyLabel } from "./goods-modal";
import { CategoryManagerModal } from "./category-manager";
import { buildToolbar } from "./toolbar";
import { viewCanUse } from "../paid-lock";

/**
 * 「物品」= 长期要买的东西，一次一条：买了多少、花了多少，折成单位价。
 *
 * 和账本的关系只有一根线：一条支出可以顺手记成物品，但物品不参与任何收支统计 ——
 * 它只回答一个问题：这次买得比上次贵了没有。
 * 所以这一页不按月筛，按**东西**分组：要补货时先看它，别看月份。
 */
export class GoodsView extends ItemView {
	private unsub?: () => void;
	/** 分类筛选：all / none（未分类）/ GoodsCategory.id */
	private filter = "all";

	constructor(leaf: WorkspaceLeaf, private plugin: FinanceLedgerPlugin) {
		super(leaf);
	}

	getViewType(): string {
		return VIEW_TYPE_GOODS;
	}

	getDisplayText(): string {
		return "财务账本 · 物品";
	}

	getIcon(): string {
		return "package";
	}

	async onOpen(): Promise<void> {
		this.containerEl.addClass("lg-container");
		this.contentEl.addClass("lg-view");
		this.unsub = this.plugin.store.subscribe(() => this.render());
		this.render();
	}

	async onClose(): Promise<void> {
		this.unsub?.();
	}

	private openGoods(goods?: GoodsRow["goods"], prefill?: { name: string; unit: string; categoryId?: string }): void {
		new GoodsModal(this.app, this.plugin, goods ? { goods } : { prefill, categoryId: this.activeCategoryId() }).open();
	}

	/** 正筛着某个分类时新记的：默认就归这一类，省得每次重选 */
	private activeCategoryId(): string | undefined {
		return this.filter !== "all" && this.filter !== "none" ? this.filter : undefined;
	}

	render(): void {
		// 没解锁就当场回月视图：不留提示卡，也不留一个点不进去的空页签
		if (!viewCanUse("goods", this.plugin)) {
			void this.plugin.switchView(this.leaf, VIEW_TYPE_MONTH);
			return;
		}
		const c = this.contentEl;
		const restoreScroll = capturePageScroll(c);
		clear(c);
		const data = this.plugin.store.data;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;
		const groups = goodsGroups(data);
		// 分类在设置里被删了：筛选退回到「全部」，不然会卡在一片空白上
		if (this.filter !== "all" && this.filter !== "none" && !data.goodsCategories.some((c) => c.id === this.filter)) {
			this.filter = "all";
		}

		const pickBtn = el("button", {
			cls: "lg-btn lg-btn-ghost",
			attr: { type: "button", title: "从已经记过的支出里挑一笔，名称和金额自动带过去" },
			text: "选支出"
		});
		pickBtn.addEventListener("click", () =>
			new ExpensePickModal(this.app, this.plugin, (e) =>
				this.plugin.openGoods({ entry: e, categoryId: this.activeCategoryId() })
			).open()
		);

		c.appendChild(
			buildToolbar(this.plugin, this.leaf, "goods", {
				title: groups.length ? `物品 ${groups.length} 类` : "物品",
				extra: [pickBtn],
				onAdd: () => this.openGoods(),
				addLabel: "记一件",
				onSearch: () => this.plugin.openSearch()
			})
		);

		const page = el("div", { cls: "lg-page" });

		if (!groups.length) {
			page.appendChild(this.buildEmpty());
			c.appendChild(page); restoreScroll();
			return;
		}

		page.appendChild(this.buildKpis(cur, dec));
		page.appendChild(this.buildCategoryBar(groups));
		page.appendChild(this.buildList(groups, cur, dec));
		c.appendChild(page); restoreScroll();
	}

	private buildEmpty(): HTMLElement {
		const box = el("div", { cls: "lg-empty-state" });
		box.appendChild(el("div", { cls: "lg-empty-emoji", text: "🧴" }));
		box.appendChild(el("h3", { text: "还没有物品记录" }));
		box.appendChild(
			el("p", {
				text:
					"猫粮、水乳、猫砂、纸巾 —— 长期都要买的东西，记一次「多少 + 多少钱」，插件折成单价。\n" +
					"下次买之前瞄一眼，贵了还是便宜了一目了然。"
			})
		);
		const row = el("div", { cls: "lg-empty-actions" });
		const add = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "记第一件" });
		add.addEventListener("click", () => this.openGoods());
		row.appendChild(add);
		const pick = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "从支出里选" });
		pick.addEventListener("click", () =>
			new ExpensePickModal(this.app, this.plugin, (e) =>
				this.plugin.openGoods({ entry: e, categoryId: this.activeCategoryId() })
			).open()
		);
		row.appendChild(pick);
		box.appendChild(row);
		return box;
	}

	private buildKpis(cur: string, dec: number): HTMLElement {
		const s = goodsSummary(this.plugin.store.data);
		const row = el("div", { cls: "lg-kpi-row" });

		row.appendChild(kpi("跟踪中", `${s.count} 类`, "", `一共记过 ${s.records} 次`));

		const latest = s.latest;
		row.appendChild(
			kpi(
				"最近一次",
				latest ? fmtUnitPrice(latest.unitPrice, cur, dec) : "—",
				"",
				latest ? `${latest.goods.name} · ${fmtUnitPrice(latest.unitPrice, cur, dec)}/${latest.goods.unit} · ${latest.goods.date.slice(5)}` : ""
			)
		);

		if (s.pricier) {
			const worst = s.worst;
			row.appendChild(kpi("比上次贵", `${s.pricier} 类`, "is-up", worst ? `最狠 ${worst.name} +${pctText(worst.pct || 0)}` : ""));
		} else {
			row.appendChild(kpi("比上次贵", "没有", "", s.cheaper ? `${s.cheaper} 类比上次便宜了` : "还没到第二次，比不出来"));
		}

		row.appendChild(kpi("本月买入", fmtMoney(s.monthSpend, cur, dec), "", s.monthCount ? `${s.monthCount} 次` : "这个月还没买"));
		return row;
	}

	/**
	 * 分类筛选条。数字是「几种物品」不是「几次购买」——
	 * 一类一组之后，组数永远是 1，只有数着里面的品名才知道这类记了几样东西。
	 */
	private buildCategoryBar(groups: GoodsGroup[]): HTMLElement {
		const store = this.plugin.store;
		const bar = el("div", { cls: "lg-goods-cats" });

		const counts = new Map<string, number>();
		let none = 0;
		let total = 0;
		for (const g of groups) {
			const n = new Set(g.rows.map((r) => r.goods.name)).size;
			total += n;
			if (g.categoryId) counts.set(g.categoryId, (counts.get(g.categoryId) || 0) + n);
			else none += n;
		}

		const chip = (key: string, label: string, icon: string, color: string, count: number): void => {
			const btn = el("button", {
				cls: "lg-cat-chip lg-goods-cat" + (this.filter === key ? " is-active" : ""),
				attr: { type: "button", title: `${label} · ${count} 种物品` },
				style: { "--chip": color }
			});
			btn.appendChild(el("span", { cls: "lg-cat-emoji", text: icon }));
			btn.appendChild(el("span", { cls: "lg-cat-name", text: label }));
			btn.appendChild(el("span", { cls: "lg-goods-cat-n", text: String(count) }));
			btn.addEventListener("click", () => {
				this.filter = key;
				this.render();
			});
			bar.appendChild(btn);
		};

		chip("all", "全部", "🗂", "#9AA0A6", total);
		for (const cat of store.goodsCategoriesOf(true)) {
			const n = counts.get(cat.id) || 0;
			// 停用的分类不再占筛选条；正在筛它的话留着，不然会突然失去落点
			if (cat.archived && this.filter !== cat.id) continue;
			if (n === 0 && this.filter !== cat.id) continue;
			chip(cat.id, cat.name, cat.icon || "•", cat.color, n);
		}
		if (none > 0 || this.filter === "none") chip("none", "未分类", "•", "#9AA0A6", none);

		const add = el("button", { cls: "lg-cat-chip lg-cat-add lg-goods-cat-add", attr: { type: "button" } });
		add.appendChild(el("span", { cls: "lg-cat-emoji", text: "＋" }));
		add.appendChild(el("span", { cls: "lg-cat-name", text: "分类" }));
		add.addEventListener("click", () => add.replaceWith(this.buildCategoryCreator()));
		bar.appendChild(add);

		const manage = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "管理分类" });
		manage.addEventListener("click", () =>
			new CategoryManagerModal(this.app, this.plugin, {
				goods: true,
				onChange: () => this.render()
			}).open()
		);
		bar.appendChild(manage);
		return bar;
	}

	/** 在物品页直接建一个分类：建完就切过去，下一件记的就是它 */
	private buildCategoryCreator(): HTMLElement {
		const wrap = el("div", { cls: "lg-cat-chip lg-cat-creator lg-goods-cat-add" });
		const input = el("input", { cls: "lg-cat-creator-input", attr: { type: "text", placeholder: "分类名" } });
		let done = false;
		const commit = () => {
			if (done) return;
			done = true;
			const name = input.value.trim();
			if (!name) {
				this.render();
				return;
			}
			const cat = this.plugin.store.addGoodsCategory(name);
			this.filter = cat.id;
			this.render();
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
				this.render();
			}
		});
		input.addEventListener("blur", () => {
			if (!done) commit();
		});
		wrap.appendChild(input);
		window.setTimeout(() => input.focus(), 20);
		return wrap;
	}

	private matchesFilter(g: GoodsGroup): boolean {
		if (this.filter === "all") return true;
		if (this.filter === "none") return !g.categoryId;
		return g.categoryId === this.filter;
	}

	private buildList(groups: GoodsGroup[], cur: string, dec: number): HTMLElement {
		const card = el("div", { cls: "lg-card" });
		const head = el("div", { cls: "lg-card-head" });
		head.appendChild(el("h3", { text: "按分类看单价" }));
		const shown = groups.filter((g) => this.matchesFilter(g));
		const sub = this.filter === "all" ? "" : `筛出 ${shown.length} 类 · `;
		head.appendChild(el("span", { cls: "lg-card-sub", text: `${sub}同分类同单位才比得了 · 贵了红、便宜了绿 · 点一行改这次` }));
		card.appendChild(head);

		const list = el("div", { cls: "lg-goods-list" });
		if (!shown.length) {
			list.appendChild(el("div", { cls: "lg-goods-filter-empty", text: this.emptyFilterText() }));
		} else {
			for (const g of shown) list.appendChild(this.buildGroup(g, cur, dec));
		}
		card.appendChild(list);
		return card;
	}

	private emptyFilterText(): string {
		if (this.filter === "none") return "没有未分类的物品：每一件都归好类了。";
		const cat = this.plugin.store.goodsCategory(this.filter);
		return cat ? `「${cat.name}」下面还没有物品。点右上「记一件」，保存时选这一类。` : "这一类下面还没有物品。";
	}

	private buildGroup(g: GoodsGroup, cur: string, dec: number): HTMLElement {
		const box = el("div", { cls: "lg-goods-group" });
		const head = el("div", { cls: "lg-goods-ghead" });
		const cat = g.categoryId ? this.plugin.store.goodsCategory(g.categoryId) : undefined;

		// 组头是「类」不是「牌子」：猫粮、水乳。具体哪一桶看下面的行
		head.appendChild(el("span", { cls: "lg-goods-ico", text: cat?.icon || g.latest.goods.icon || "📦" }));
		const title = el("div", { cls: "lg-goods-title" });
		title.appendChild(el("span", { cls: "lg-goods-name", text: g.name }));
		title.appendChild(el("span", { cls: "lg-goods-unit-tag", text: `按${g.unit}` }));
		if (cat) title.setAttribute("title", `分类：${cat.name} · 最近一次：${g.productName}`);
		head.appendChild(title);

		// 单价是这一页的主角：单位跟在后头，小一号
		const price = el("div", { cls: "lg-goods-latest", attr: { title: `最近一次：${g.productName}` } });
		const num = el("span", { cls: "lg-goods-latest-num", text: fmtUnitPrice(g.latest.unitPrice, cur, dec) });
		if (g.diff !== undefined && g.diff > 0) num.addClass("is-up");
		else if (g.diff !== undefined && g.diff < 0) num.addClass("is-down");
		price.appendChild(num);
		price.appendChild(el("span", { cls: "lg-goods-latest-per", text: `/${g.latest.goods.unit}` }));
		head.appendChild(price);

		head.appendChild(this.trendBadge(g, cur, dec));
		head.appendChild(
			el("span", {
				cls: "lg-goods-meta",
				// 最低价只在同一个单位里找 —— 把「每 ml」和「每瓶」放一起取最小，是假消息
				text: `${g.count} 次 · 最低 ${fmtUnitPrice(g.low ? g.low.unitPrice : g.latest.unitPrice, cur, dec)}`
			})
		);

		const again = el("button", { cls: "lg-btn lg-btn-sm lg-goods-again", attr: { type: "button", title: `再记一次「${g.productName}」，容量和价格重新填` }, text: "再记一次" });
		again.addEventListener("click", (ev) => {
			ev.stopPropagation();
			this.openGoods(undefined, { name: g.productName, unit: g.unit, categoryId: g.categoryId });
		});
		head.appendChild(again);
		box.appendChild(head);

		if (g.units.length > 1) {
			// 单位混着的组：说清楚这里只比「最新那个单位」的那几行
			box.appendChild(
				el("div", {
					cls: "lg-goods-mixnote",
					text: `这组里还有按「${g.units.filter((u) => u !== g.unit).join("」「")}」记的 —— 单位不一样，各比各的`
				})
			);
		}

		const table = el("div", { cls: "lg-goods-table" });
		const header = el("div", { cls: "lg-goods-row is-head" });
		["日期", "名称", "容量", "价格", "单价", "较上次"].forEach((t, i) =>
			header.appendChild(el("span", { cls: i === 1 ? "lg-goods-note-head" : i ? "is-num" : "", text: t }))
		);
		table.appendChild(header);

		// 同一笔支出里记了好几项的：先一行「合计」，下面跟着各项明细 ——
		// 整笔不单独存一条记录，这一行是当场算的
		const sets = this.setsOf(g);
		const emitted = new Set<string>();
		for (const r of g.rows) {
			const eid = r.goods.entryId;
			const set = eid ? sets.get(eid) : undefined;
			if (!set) {
				table.appendChild(this.buildRow(r, g, cur, dec));
				continue;
			}
			if (!emitted.has(eid!)) {
				emitted.add(eid!);
				table.appendChild(this.buildSetRow(set, g, cur, dec));
			}
			table.appendChild(this.buildRow(r, g, cur, dec, true));
		}
		box.appendChild(table);
		return box;
	}

	/** 这一组里「一笔支出挂了 ≥2 项」的那些：entryId → 那几行 */
	private setsOf(g: GoodsGroup): Map<string, GoodsRow[]> {
		const map = new Map<string, GoodsRow[]>();
		for (const r of g.rows) {
			if (!r.goods.entryId || r.goods.itemIndex === undefined) continue;
			const list = map.get(r.goods.entryId);
			if (list) list.push(r);
			else map.set(r.goods.entryId, [r]);
		}
		for (const [id, list] of map) if (list.length < 2) map.delete(id);
		return map;
	}

	/** 一次「套装购买」的汇总行：容量、钱、均价按单位加起来，明细在下面 */
	private buildSetRow(set: GoodsRow[], g: GoodsGroup, cur: string, dec: number): HTMLElement {
		const row = el("div", { cls: "lg-goods-row is-set" });
		const entry = set[0].goods.entryId ? this.plugin.store.getEntry(set[0].goods.entryId) : undefined;
		const entryName = entry ? entry.note || this.plugin.store.category(entry.categoryId)?.name || "这一笔" : "这一笔";
		row.appendChild(el("span", { cls: "lg-goods-date", text: set[0].goods.date }));

		const note = el("span", { cls: "lg-goods-note is-linked" });
		note.appendChild(el("span", { text: entryName }));
		note.appendChild(el("span", { cls: "lg-goods-set-tag", text: `合计 ${set.length} 项` }));
		row.appendChild(note);

		// 单位不同就各加各的（ml 和片不能硬塞到一个数里）
		const byUnit = new Map<string, { qty: number; price: number }>();
		for (const r of set) {
			const acc = byUnit.get(r.goods.unit) || { qty: 0, price: 0 };
			acc.qty += r.goods.amount;
			acc.price += r.goods.price;
			byUnit.set(r.goods.unit, acc);
		}
		const units = [...byUnit.entries()];
		const totalPrice = set.reduce((s, r) => s + r.goods.price, 0);
		const totalQty = set.reduce((s, r) => s + r.goods.amount, 0);

		row.appendChild(
			el("span", { cls: "is-num", text: units.map(([u, v]) => qtyLabel(v.qty, u, dec)).join(" + ") })
		);
		row.appendChild(el("span", { cls: "is-num", text: fmtMoney(totalPrice, cur, dec) }));

		const priceCell = el("span", { cls: "is-num lg-goods-unitprice" });
		priceCell.setText(units.length === 1 ? fmtUnitPrice(totalPrice / totalQty, cur, dec) : "按单位看");
		row.appendChild(priceCell);
		row.appendChild(el("span", { cls: "is-num is-first", text: "—" }));

		row.setAttribute(
			"title",
			[
				`${entryName} · ${set.length} 项合计`,
				units.map(([u, v]) => `${qtyLabel(v.qty, u, dec)} · ${fmtMoney(v.price, cur, dec)} · 均价 ${fmtUnitPrice(v.price / v.qty, cur, dec)}/${u}`).join("\n"),
				"点一下打开这张明细表，逐项填容量"
			]
				.filter(Boolean)
				.join("\n")
		);
		row.addEventListener("click", () => {
			if (entry) this.plugin.openGoods({ entry, categoryId: g.categoryId });
			else this.openGoods(set[0].goods);
		});
		return row;
	}

	private trendBadge(g: GoodsGroup, cur: string, dec: number): HTMLElement {
		const badge = el("span", { cls: "lg-goods-trend" });
		if (g.diff === undefined) {
			badge.setText("第一次");
			badge.addClass("is-first");
			return badge;
		}
		if (g.diff === 0) {
			badge.setText("· 持平");
			badge.addClass("is-flat");
			return badge;
		}
		const up = g.diff > 0;
		badge.setText(g.pct !== undefined ? `${up ? "↑" : "↓"} ${pctText(g.pct)}` : `${up ? "贵了" : "便宜了"} ${fmtUnitPrice(Math.abs(g.diff), cur, dec)}`);
		badge.addClass(up ? "is-up" : "is-down");
		// 上次多少钱也写进 title：百分比是给眼睛的，金额是给判断的
		badge.setAttribute(
			"title",
			g.latest.prevUnitPrice !== undefined
				? `上次 ${fmtUnitPrice(g.latest.prevUnitPrice)}/${g.latest.goods.unit}（${g.latest.prevDate}）→ 这次 ${fmtUnitPrice(g.latest.unitPrice)}`
				: ""
		);
		return badge;
	}

	private buildRow(r: GoodsRow, g: GoodsGroup, cur: string, dec: number, sub = false): HTMLElement {
		const row = el("div", { cls: "lg-goods-row" + (sub ? " is-sub" : "") });
		row.appendChild(el("span", { cls: "lg-goods-date", text: r.goods.date }));

		// 名称：从支出收编来的写那笔支出的名字（「猫粮」只是归类，具体买的可能是「弗列加特猫粮」）；
		// 挂到某一项明细上的写那一项（一笔「欧莱雅水乳」里记的是「玻色因」）；
		// 手动记的没有对应支出，才退回自己填的名称 / 备注
		const linked = r.goods.entryId ? this.plugin.store.getEntry(r.goods.entryId) : undefined;
		const linkedName = linked ? linked.note || this.plugin.store.category(linked.categoryId)?.name || "" : "";
		const item =
			linked && r.goods.itemIndex !== undefined ? linked.items?.[r.goods.itemIndex] : undefined;
		const itemName = item ? item.note.trim() : "";
		const sourceTitle = linkedName
			? itemName
				? `来自支出：${linkedName} · ${itemName}`
				: `来自支出：${linkedName}`
			: "";
		const note = el("span", {
			cls: "lg-goods-note",
			// 汇总行下面那几行是这一套里的单项：缩一格、加个箭头，别和整笔购买混在一起
			text: (sub ? "↳ " : "") + (itemName || linkedName || r.goods.note || r.goods.name),
			attr: sourceTitle ? { title: sourceTitle } : {}
		});
		if (linkedName) note.addClass("is-linked");
		row.appendChild(note);

		const qty = el("span", { cls: "is-num" });
		qty.setText(qtyLabel(r.goods.amount, r.goods.unit, dec));
		// 组头按最新那个单位报价，别的单位在行里标一下，免得以为算错了
		if (r.goods.unit !== g.unit) qty.addClass("is-other-unit");
		row.appendChild(qty);

		row.appendChild(el("span", { cls: "is-num", text: fmtMoney(r.goods.price, cur, dec) }));

		const unitPrice = el("span", { cls: "is-num lg-goods-unitprice", text: fmtUnitPrice(r.unitPrice, cur, dec) });
		row.appendChild(unitPrice);

		const delta = el("span", { cls: "is-num" });
		if (r.diff === undefined) {
			delta.setText("第一次");
			delta.addClass("is-first");
		} else if (r.diff === 0) {
			delta.setText("持平");
			delta.addClass("is-first");
		} else {
			delta.setText(`${r.diff > 0 ? "+" : "−"}${r.pct !== undefined ? pctText(r.pct) : fmtUnitPrice(Math.abs(r.diff), cur, dec)}`);
			delta.addClass(r.diff > 0 ? "is-up" : "is-down");
		}
		row.appendChild(delta);

		row.setAttribute(
			"title",
			[
				`${r.goods.name} · ${qtyLabel(r.goods.amount, r.goods.unit, dec)} · ${fmtMoney(r.goods.price, cur, dec)}`,
				`单价 ${fmtUnitPrice(r.unitPrice, cur, dec)}/${r.goods.unit}`,
				r.prevUnitPrice !== undefined
					? `上次 ${r.prevDate} 是 ${fmtUnitPrice(r.prevUnitPrice, cur, dec)}/${r.goods.unit}`
					: "第一次记这个单位",
				linkedName ? sourceTitle : "",
				r.goods.note || "",
				"点一下改这次"
			]
				.filter(Boolean)
				.join("\n")
		);
		row.addEventListener("click", () => this.openGoods(r.goods));
		return row;
	}
}

/** 百分比：0.1123 → 11.2%，整数不带小数点 */
function pctText(p: number): string {
	const v = Math.round(Math.abs(p) * 1000) / 10;
	return `${v % 1 === 0 ? v.toFixed(0) : String(v)}%`;
}

function kpi(label: string, value: string, cls: string, sub: string): HTMLElement {
	const card = el("div", { cls: "lg-kpi" });
	card.appendChild(el("div", { cls: "lg-kpi-label", text: label }));
	card.appendChild(el("div", { cls: `lg-kpi-value ${cls}`, text: value }));
	if (sub) card.appendChild(el("div", { cls: "lg-kpi-sub", text: sub }));
	return card;
}



