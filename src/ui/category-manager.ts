import { App, Modal, Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { Category, GoodsCategory, Kind } from "../types";
import { clear, el, iconBtn } from "./dom";
import { openIconPicker } from "./icon-picker";
import { MigrateCategoryModal } from "./migrate-modal";
import { t } from "../i18n";

/**
 * 新建分类时自动挑颜色：先找这套调色板里还没人用的，都用过了就按顺序轮。
 *
 * 之前新建一律给 #9AA0A6 + ✨，连着建三个分类在芯片上完全分不出来 ——
 * 分类是拿来一眼认的，颜色不能凑合。
 */
const PALETTE = [
	"#E8836B",
	"#5B9BD5",
	"#C77DBB",
	"#E0B44A",
	"#8E7CC3",
	"#4FB3A8",
	"#E06C75",
	"#6FA8DC",
	"#D98BA0",
	"#52A675",
	"#7F8C9B",
	"#9AA0A6"
];

export function nextPaletteColor(used: string[]): string {
	const taken = new Set(used.map((c) => (c || "").toLowerCase()));
	const free = PALETTE.find((c) => !taken.has(c.toLowerCase()));
	if (free) return free;
	return PALETTE[used.length % PALETTE.length];
}

export interface CategoryManagerOptions {
	/** 管理哪一边的收支分类（物品分类不用传） */
	kind?: Kind;
	/** 管的是「物品分类」而不是收支分类 */
	goods?: boolean;
	/** 打开后把这一行滚进来并高亮 */
	focusId?: string;
	/** 关掉之后通知调用方重画自己的芯片 */
	onChange?: () => void;
}

/** 删除确认。不复用弹窗里那个，免得和 modals.ts 互相 import */
class AskDeleteModal extends Modal {
	constructor(app: App, private message: string, private onYes: () => void) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.titleEl.setText(t("删除分类"));
		this.contentEl.createEl("p", { text: this.message });
		const row = el("div", { cls: "lg-modal-footer" });
		const no = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: t("取消") });
		no.addEventListener("click", () => this.close());
		const yes = el("button", { cls: "lg-btn lg-btn-danger", attr: { type: "button" }, text: t("删除") });
		yes.addEventListener("click", () => {
			this.close();
			this.onYes();
		});
		row.appendChild(no);
		row.appendChild(yes);
		this.contentEl.appendChild(row);
	}

	onClose(): void {
		clear(this.contentEl);
	}
}

/**
 * 分类管理浮层：从记账 / 物品弹窗右侧那个铅笔进来，也可以从物品页的「管理分类」进来。
 *
 * 关键一点：它是**同层浮层**，进来之前那个弹窗还开着，填了一半的金额、多项表格都不会丢。
 * 之前那个「管理分类」是 openSettings() + close()，等于把用户正在填的东西直接扔了。
 */
export class CategoryManagerModal extends Modal {
	private listEl!: HTMLElement;

	constructor(app: App, private plugin: FinanceLedgerPlugin, private opts: CategoryManagerOptions = {}) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-catm-modal");
		this.titleEl.setText(this.opts.goods ? t("物品分类") : t("分类"));
		this.body();
	}

	onClose(): void {
		clear(this.contentEl);
		this.opts.onChange?.();
	}

	private get isGoods(): boolean {
		return this.opts.goods === true;
	}

	private body(): void {
		const lead = el("div", {
			cls: "lg-catm-lead",
			text: this.isGoods
				? "这里的单位决定「物品」页怎么比价：同类同单位才比得了。改完回原页面继续填，不会丢。"
				: "改完回原页面继续填，不会丢。双击分类芯片也能直接进到这里。"
		});
		this.contentEl.appendChild(lead);

		this.listEl = el("div", { cls: "lg-catm-list" });
		this.contentEl.appendChild(this.listEl);

		this.contentEl.appendChild(this.buildAddRow());
		this.paint();
	}

	private paint(): void {
		const store = this.plugin.store;
		clear(this.listEl);
		const counts = this.countMap();

		const rows: { id: string; name: string; color: string; icon?: string; unit?: string; archived?: boolean }[] = this.isGoods
			? store.goodsCategoriesOf(true).map((c) => ({ id: c.id, name: c.name, color: c.color, icon: c.icon, unit: c.unit, archived: c.archived }))
			: store
					.categoriesOf(this.opts.kind || "expense", true)
					.map((c) => ({ id: c.id, name: c.name, color: c.color, icon: c.icon, archived: c.archived }));

		if (!rows.length) {
			this.listEl.appendChild(el("div", { cls: "lg-field-note", text: t("还没有分类。下面起个名字就能加一个。") }));
		}

		rows.forEach((cat, idx) => {
			const row = el("div", { cls: "lg-catm-row" + (cat.id === this.opts.focusId ? " is-focus" : "") });
			const count = counts.get(cat.id) || 0;

			const ico = el("button", {
				cls: "lg-set-ico" + (cat.icon ? "" : " is-empty"),
				attr: { type: "button", title: cat.icon ? "换图标" : "给这个分类挑个图标" },
				text: cat.icon || "＋"
			});
			ico.addEventListener("click", (ev) => {
				ev.preventDefault();
				openIconPicker(ico, cat.icon || "", (icon) => {
					this.patch(cat.id, { icon: icon || undefined });
					this.paint();
				});
			});

			const color = el("input", { cls: "lg-set-color", attr: { type: "color", title: "颜色" } }) as HTMLInputElement;
			color.value = cat.color;
			color.addEventListener("change", () => {
				this.patch(cat.id, { color: color.value });
				this.opts.onChange?.();
			});

			const name = el("input", { cls: "lg-input lg-set-name", attr: { type: "text", placeholder: "分类名称" } }) as HTMLInputElement;
			name.value = cat.name;
			name.addEventListener("change", () => {
				const v = name.value.trim();
				if (!v) {
					name.value = cat.name;
					return;
				}
				if (this.duplicateOf(v, cat.id)) {
					new Notice(`已经有叫「${v}」的分类了`);
					name.value = cat.name;
					return;
				}
				this.patch(cat.id, { name: v });
				this.opts.onChange?.();
			});

			row.appendChild(ico);
			row.appendChild(color);
			row.appendChild(name);

			if (this.isGoods) {
				const unit = el("input", { cls: "lg-input lg-set-unit", attr: { type: "text", placeholder: "单位（g / ml / 包）", autocomplete: "off" } }) as HTMLInputElement;
				unit.value = cat.unit || "";
				unit.addEventListener("change", () => {
					this.patch(cat.id, { unit: unit.value.trim() || undefined });
					this.opts.onChange?.();
				});
				row.appendChild(unit);
			}

			row.appendChild(
				el("span", {
					cls: "lg-set-count" + (cat.archived ? " is-archived" : ""),
					text: cat.archived ? `已归档 · ${count}` : `${count}`
				})
			);

			const up = iconBtn("chevron-up", "上移", () => this.move(cat.id, -1), "lg-icon-btn lg-icon-btn-sm");
			const down = iconBtn("chevron-down", "下移", () => this.move(cat.id, 1), "lg-icon-btn lg-icon-btn-sm");
			if (idx === 0) up.disabled = true;
			if (idx === rows.length - 1) down.disabled = true;
			row.appendChild(up);
			row.appendChild(down);

			const arch = el("button", {
				cls: "lg-link-btn",
				attr: { type: "button", title: cat.archived ? "取消归档，记账时重新出现" : "归档：保留历史，记账时不再出现" },
				text: cat.archived ? t("取消归档") : t("归档")
			});
			arch.addEventListener("click", () => {
				this.patch(cat.id, { archived: !cat.archived });
				this.paint();
			});
			row.appendChild(arch);

			if (!this.isGoods && count > 0) {
				const move = el("button", { cls: "lg-link-btn", attr: { type: "button", title: "把这个分类下的记录整批挪到另一个分类" }, text: t("合并") });
				move.addEventListener("click", () => {
					const full = this.plugin.store.category(cat.id);
					if (!full) return;
					new MigrateCategoryModal(this.app, this.plugin, full, () => {
						this.paint();
						this.opts.onChange?.();
					}).open();
				});
				row.appendChild(move);
			}

			const del = iconBtn(
				"trash-2",
				"删除分类",
				() => this.askDelete(cat.id, cat.name, count),
				"lg-icon-btn lg-icon-btn-sm"
			);
			row.appendChild(del);

			this.listEl.appendChild(row);
		});
	}

	private buildAddRow(): HTMLElement {
		const wrap = el("div", { cls: "lg-catm-add" });
		const name = el("input", { cls: "lg-input", attr: { type: "text", placeholder: this.isGoods ? "新分类名称（宠物 / 护肤 / 日用）" : "新分类名称", autocomplete: "off" } }) as HTMLInputElement;
		const unit = this.isGoods
			? (el("input", { cls: "lg-input lg-set-unit", attr: { type: "text", placeholder: "单位（g / ml）", autocomplete: "off" } }) as HTMLInputElement)
			: null;
		const add = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: t("添加") });

		const commit = () => {
			const v = name.value.trim();
			if (!v) {
				name.focus();
				return;
			}
			const existing = this.duplicateOf(v);
			if (existing) {
				new Notice(`已经有叫「${v}」的分类了，直接用那个就行`);
				this.opts.focusId = existing;
				this.paint();
				return;
			}
			const used = this.isGoods
				? this.plugin.store.goodsCategoriesOf(true).map((c) => c.color)
				: this.plugin.store.categoriesOf(this.opts.kind || "expense", true).map((c) => c.color);
			const color = nextPaletteColor(used);
			const created = this.isGoods
				? this.plugin.store.addGoodsCategory(v, color, "✨", unit?.value || "")
				: this.plugin.store.addCategory(v, this.opts.kind || "expense", color, "✨");
			name.value = "";
			if (unit) unit.value = "";
			this.opts.focusId = created.id;
			this.opts.onChange?.();
			this.paint();
			// 新建的这一行滚进视野，省得自己往下找
			window.setTimeout(() => this.listEl.querySelector(".is-focus")?.scrollIntoView({ block: "nearest" }), 30);
		};

		add.addEventListener("click", commit);
		name.addEventListener("keydown", (ev) => {
			if (ev.key === "Enter") {
				ev.preventDefault();
				commit();
			}
		});

		wrap.appendChild(name);
		if (unit) wrap.appendChild(unit);
		wrap.appendChild(add);
		return wrap;
	}

	private duplicateOf(name: string, exceptId?: string): string | null {
		const key = name.trim();
		if (!key) return null;
		const list = this.isGoods
			? this.plugin.store.goodsCategoriesOf(true)
			: this.plugin.store.categoriesOf(this.opts.kind || "expense", true);
		const hit = list.find((c) => c.id !== exceptId && c.name.trim() === key);
		return hit ? hit.id : null;
	}

	private countMap(): Map<string, number> {
		const map = new Map<string, number>();
		if (this.isGoods) {
			for (const g of this.plugin.store.data.goods) {
				if (!g.categoryId) continue;
				map.set(g.categoryId, (map.get(g.categoryId) || 0) + 1);
			}
			return map;
		}
		for (const e of this.plugin.store.data.entries) {
			map.set(e.categoryId, (map.get(e.categoryId) || 0) + 1);
		}
		return map;
	}

	private patch(id: string, p: Partial<Category & GoodsCategory>): void {
		if (this.isGoods) this.plugin.store.updateGoodsCategory(id, p);
		else this.plugin.store.updateCategory(id, p);
	}

	private move(id: string, delta: number): void {
		if (this.isGoods) this.plugin.store.moveGoodsCategory(id, delta);
		else this.plugin.store.moveCategory(id, delta);
		this.opts.onChange?.();
		this.paint();
	}

	private askDelete(id: string, name: string, count: number): void {
		if (this.isGoods) {
			new AskDeleteModal(this.app, `删除「${name}」吗？${count ? `它下面 ${count} 次记录会变回「未分类」，记录本身不删。` : ""}`, () => {
				const n = this.plugin.store.deleteGoodsCategory(id);
				new Notice(n ? `已删除，${n} 次记录变回未分类` : "已删除");
				this.opts.onChange?.();
				this.paint();
			}).open();
			return;
		}
		if (count > 0) {
			new Notice(`「${name}」下有 ${count} 笔记录，不能直接删除。先用「合并」把记录挪走，或者改成归档。`);
			return;
		}
		new AskDeleteModal(this.app, `确定删除「${name}」吗？`, () => {
			this.plugin.store.deleteCategory(id);
			this.opts.onChange?.();
			this.paint();
		}).open();
	}
}


