import { App, ItemView, Modal, WorkspaceLeaf, setIcon } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import { VIEW_TYPE_MONTH, VIEW_TYPE_TRIP } from "../constants";
import { tripRows, tripSummary } from "../selectors";
import type { TripRow } from "../selectors";
import type { TripDayMode } from "../types";
import { fmtMoney } from "../utils";
import {capturePageScroll, clear, el } from "./dom";
import { TripModal } from "./trip-modal";
import { buildToolbar } from "./toolbar";
import { viewCanUse } from "../paid-lock";

type Filter = "all" | "pending" | "settled";

/**
 * 「出差」：一张张报销单。
 *
 * 这一页回答两个问题：这次出差自己到底花了多少（垫付核销掉），
 * 以及到账的钱里有多少是补贴（净收入）。
 * 账本上的月/年数字也跟着这里走 —— 已核销的垫付不算支出，到账只算净额。
 */
export class TripView extends ItemView {
	private unsub?: () => void;
	private filter: Filter = "all";
	private expanded = new Set<string>();

	constructor(leaf: WorkspaceLeaf, private plugin: FinanceLedgerPlugin) {
		super(leaf);
	}

	getViewType(): string {
		return VIEW_TYPE_TRIP;
	}

	getDisplayText(): string {
		return "出差";
	}

	getIcon(): string {
		return "plane";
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

	render(): void {
		// 没解锁就当场回月视图：不留提示卡，也不留一个点不进去的空页签
		if (!viewCanUse("trip", this.plugin)) {
			void this.plugin.switchView(this.leaf, VIEW_TYPE_MONTH);
			return;
		}
		const c = this.contentEl;
		const restoreScroll = capturePageScroll(c);
		clear(c);
		const data = this.plugin.store.data;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;
		const rows = tripRows(data);
		const sum = tripSummary(rows);
		const pendingCount = rows.filter((r) => !r.settled).length;

		const seg = el("div", { cls: "lg-seg lg-seg-sm" });
		(
			[
				["all", `全部 ${rows.length}`],
				["pending", `待报销 ${pendingCount}`],
				["settled", `已核销 ${rows.length - pendingCount}`]
			] as [Filter, string][]
		).forEach(([k, label]) => {
			const b = el("button", { cls: "lg-seg-btn" + (this.filter === k ? " is-active" : ""), attr: { type: "button" }, text: label });
			b.addEventListener("click", () => {
				this.filter = k;
				this.render();
			});
			seg.appendChild(b);
		});

		c.appendChild(
			buildToolbar(this.plugin, this.leaf, "trip", {
				title: rows.length ? `${rows.length} 张报销单` : "出差报销",
				extra: [seg, this.buildDefaultsBtn()],
				onAdd: () => this.openTrip(),
				addLabel: "新建报销单",
				onSearch: () => this.plugin.openSearch()
			})
		);

		const page = el("div", { cls: "lg-page" });
		if (!rows.length) {
			page.appendChild(this.buildEmpty());
			c.appendChild(page); restoreScroll();
			return;
		}

		page.appendChild(this.buildKpis(sum, cur, dec));
		const shown = rows.filter((r) => (this.filter === "all" ? true : this.filter === "settled" ? r.settled : !r.settled));
		if (!shown.length) {
			page.appendChild(el("div", { cls: "lg-empty", children: [el("div", { cls: "lg-empty-desc", text: "这一类里还没有单子。" })] }));
			c.appendChild(page); restoreScroll();
			return;
		}
		const list = el("div", { cls: "lg-trip-list" });
		shown.forEach((r) => list.appendChild(this.buildCard(r, cur, dec)));
		page.appendChild(list);
		c.appendChild(page); restoreScroll();
	}

	private openTrip(trip?: TripRow["trip"]): void {
		new TripModal(this.app, this.plugin, trip).open();
	}

	/** 默认补贴标准：从设置页搬到报销单这一页来，新建单子时才用得上 */
	private buildDefaultsBtn(): HTMLElement {
		const s = this.plugin.store.data.settings;
		const perDay = s.travelPerDay || 180;
		const mode = s.travelDayMode === "workday" ? "按工作日" : "按自然日";
		const b = el("button", {
			cls: "lg-btn lg-btn-ghost lg-btn-sm",
			attr: { type: "button", title: "新建报销单时带出来的默认标准，点开可改" },
			text: `默认 ${perDay} / 天 · ${mode}`
		});
		b.addEventListener("click", () => new TripDefaultsModal(this.app, this.plugin).open());
		return b;
	}

	private buildEmpty(): HTMLElement {
		const box = el("div", { cls: "lg-empty-state" });
		const ico = el("div", { cls: "lg-empty-emoji" });
		setIcon(ico, "luggage");
		box.appendChild(ico);
		box.appendChild(el("h3", { text: "还没有出差报销单" }));
		box.appendChild(
			el("p", {
				text:
					"一张单子管一次（或一个月几次）出差：填上几号走、几号回，补贴按 180/天 自动算；\n" +
					"再挑上垫付的交通住宿，报销到账后关联进来 —— 垫付核销掉，剩下的才是净收入。"
			})
		);
		const row = el("div", { cls: "lg-empty-actions" });
		const add = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "新建报销单" });
		add.addEventListener("click", () => this.openTrip());
		row.appendChild(add);
		box.appendChild(row);
		return box;
	}

	private buildKpis(sum: ReturnType<typeof tripSummary>, cur: string, dec: number): HTMLElement {
		const row = el("div", { cls: "lg-kpi-row" });
		row.appendChild(kpi("累计垫付", fmtMoney(sum.cost, cur, dec), "", `${sum.count} 张单子 · 交通住宿`));
		row.appendChild(
			kpi(
				"累计到账",
				fmtMoney(sum.received, cur, dec),
				sum.received ? "is-income" : "",
				sum.pendingCount ? `还有 ${sum.pendingCount} 张没报回来` : "都报回来了"
			)
		);
		row.appendChild(
			kpi(
				"净收入（补贴）",
				fmtMoney(sum.netIncome, cur, dec),
				sum.netIncome > 0 ? "is-income" : "",
				sum.allowance ? `按标准一共 ${fmtMoney(sum.allowance, cur, dec)}` : "还没填行程"
			)
		);
		row.appendChild(
			kpi("待报销", fmtMoney(sum.pending, cur, dec), sum.pending > 0 ? "is-up" : "", sum.pendingCount ? `${sum.pendingCount} 张等钱到账` : "没有待报的")
		);
		return row;
	}

	private buildCard(r: TripRow, cur: string, dec: number): HTMLElement {
		const open = this.expanded.has(r.trip.id);
		const card = el("div", { cls: "lg-trip-card" + (open ? " is-open" : "") + (r.settled ? " is-settled" : "") });

		const head = el("div", { cls: "lg-trip-card-head" });
		head.appendChild(el("span", { cls: "lg-trip-caret", text: open ? "▾" : "▸" }));

		const main = el("div", { cls: "lg-trip-main" });
		const line = el("div", { cls: "lg-trip-title-line" });
		line.appendChild(el("span", { cls: "lg-trip-name", text: r.trip.name, attr: r.trip.note ? { title: r.trip.note } : undefined }));
		line.appendChild(
			el("span", {
				cls: "lg-trip-range",
				text: r.legs.length
					? `${r.from || ""}${r.to && r.to !== r.from ? ` → ${r.to}` : ""} · ${r.legs.length} 段 · ${r.days} 天`
					: "还没填行程"
			})
		);
		const badge = r.settled
			? el("span", { cls: "lg-trip-badge is-done", text: "已核销" })
			: r.received > 0
				? el("span", { cls: "lg-trip-badge is-part", text: "部分到账" })
				: el("span", { cls: "lg-trip-badge", text: "待报销" });
		line.appendChild(badge);
		main.appendChild(line);

		const money = el("div", { cls: "lg-trip-money" });
		money.appendChild(el("span", { cls: "is-expense", text: `垫付 ${fmtMoney(r.cost, cur, dec)}` }));
		money.appendChild(el("span", { cls: "lg-trip-muted", text: `补贴 ${fmtMoney(r.allowance, cur, dec)}` }));
		if (r.received) money.appendChild(el("span", { cls: "is-income", text: `到账 ${fmtMoney(r.received, cur, dec)}` }));
		main.appendChild(money);
		head.appendChild(main);

		const right = el("div", { cls: "lg-trip-right" });
		if (r.settled) {
			right.appendChild(el("span", { cls: "lg-trip-net-label", text: "净收入" }));
			right.appendChild(el("span", { cls: "lg-trip-net" + (r.netIncome < 0 ? " is-under" : ""), text: fmtMoney(r.netIncome, cur, dec) }));
			if (Math.abs(r.diff) >= 0.005) {
				right.appendChild(
					el("span", { cls: "lg-trip-diff " + (r.diff > 0 ? "is-over" : "is-under"), text: (r.diff > 0 ? "多报 " : "少报 ") + fmtMoney(Math.abs(r.diff), cur, dec) })
				);
			}
		} else {
			right.appendChild(el("span", { cls: "lg-trip-net-label", text: "待报" }));
			right.appendChild(el("span", { cls: "lg-trip-net is-pending", text: fmtMoney(Math.max(0, r.expected - r.received), cur, dec) }));
		}
		const edit = el("button", { cls: "lg-link-btn", attr: { type: "button", title: "改行程 / 挑垫付 / 关联到账" }, text: "编辑" });
		edit.addEventListener("click", (ev) => {
			ev.stopPropagation();
			this.openTrip(r.trip);
		});
		right.appendChild(edit);
		head.appendChild(right);

		head.addEventListener("click", () => {
			if (open) this.expanded.delete(r.trip.id);
			else this.expanded.add(r.trip.id);
			this.render();
		});
		card.appendChild(head);
		if (!open) return card;

		const body = el("div", { cls: "lg-trip-body" });

		/* 行程 */
		if (r.legs.length) {
			const legs = el("div", { cls: "lg-trip-legs-view" });
			r.legs.forEach((l) => {
				const row = el("div", { cls: "lg-trip-leg-view" });
				row.appendChild(el("span", { cls: "lg-trip-leg-date", text: `${l.from}${l.to !== l.from ? ` → ${l.to}` : ""}` }));
				row.appendChild(el("span", { cls: "lg-trip-leg-place", text: l.place ? (l.origin ? `${l.origin} → ${l.place}` : l.place) : "—" }));
				row.appendChild(el("span", { cls: "lg-trip-leg-days", text: `${l.days} 天 × ${fmtMoney(l.perDay, cur, dec)}` }));
				row.appendChild(el("span", { cls: "lg-trip-leg-allow", text: fmtMoney(l.allowance, cur, dec) }));
				legs.appendChild(row);
			});
			body.appendChild(legs);
		}

		/* 垫付 */
		body.appendChild(el("div", { cls: "lg-trip-sec", text: `垫付的交通住宿（${r.entries.length} 笔）` }));
		if (!r.entries.length) {
			body.appendChild(el("div", { cls: "lg-field-note is-block", text: "还没挑垫付的支出。点右上角「编辑」把酒店、车票挑进来。" }));
		} else {
			const list = el("div", { cls: "lg-trip-entry-list" });
			r.entries.forEach((e) => {
				const row = el("div", { cls: "lg-trip-entry-row", attr: { title: "点开这一笔" } });
				row.appendChild(el("span", { cls: "lg-trip-entry-date", text: e.date }));
				row.appendChild(el("span", { cls: "lg-trip-entry-name", text: e.note || "未命名" }));
				row.appendChild(el("span", { cls: "lg-trip-entry-amt", text: fmtMoney(e.amount, cur, dec) }));
				row.addEventListener("click", () => this.plugin.openEntry({ entry: e }));
				list.appendChild(row);
			});
			body.appendChild(list);
		}

		/* 到账 */
		body.appendChild(el("div", { cls: "lg-trip-sec", text: "到账" }));
		if (!r.incomes.length) {
			body.appendChild(el("div", { cls: "lg-field-note is-block", text: "钱还没到。到账之后在「编辑」里关联进来，垫付就会核销。" }));
		} else {
			const list = el("div", { cls: "lg-trip-entry-list" });
			r.incomes.forEach((e) => {
				const row = el("div", { cls: "lg-trip-entry-row is-income", attr: { title: "点开这一笔" } });
				row.appendChild(el("span", { cls: "lg-trip-entry-date", text: e.date }));
				row.appendChild(el("span", { cls: "lg-trip-entry-name", text: e.note || "出差报销" }));
				row.appendChild(el("span", { cls: "lg-trip-entry-amt is-income", text: "+" + fmtMoney(e.amount, cur, dec) }));
				row.addEventListener("click", () => this.plugin.openEntry({ entry: e }));
				list.appendChild(row);
			});
			body.appendChild(list);
		}

		/* 结账 */
		const foot = el("div", { cls: "lg-trip-foot" });
		foot.appendChild(el("span", { text: `垫付 ${fmtMoney(r.cost, cur, dec)} ＋ 补贴 ${fmtMoney(r.allowance, cur, dec)} ＝ 应报 ${fmtMoney(r.expected, cur, dec)}` }));
		if (r.settled) {
			foot.appendChild(
				el("b", {
					cls: r.netIncome < 0 ? "is-under" : "is-income",
					text: `到账 ${fmtMoney(r.received, cur, dec)} − 垫付 ${fmtMoney(r.cost, cur, dec)} ＝ 净收入 ${fmtMoney(r.netIncome, cur, dec)}`
				})
			);
			if (Math.abs(r.diff) >= 0.005) {
				foot.appendChild(
					el("span", {
						cls: r.diff > 0 ? "is-over" : "is-under",
						text: r.diff > 0 ? `比应报多 ${fmtMoney(r.diff, cur, dec)}` : `比应报少 ${fmtMoney(-r.diff, cur, dec)}`
					})
				);
			}
		} else if (r.received > 0) {
			foot.appendChild(el("span", { cls: "is-under", text: `还差 ${fmtMoney(Math.max(0, r.expected - r.received), cur, dec)} 到账才核销` }));
		} else {
			foot.appendChild(el("span", { cls: "lg-trip-muted", text: "还没到账：垫付现在仍算你的支出" }));
		}
		body.appendChild(foot);

		card.appendChild(body);
		return card;
	}
}

function kpi(label: string, value: string, cls: string, sub: string): HTMLElement {
	const card = el("div", { cls: "lg-kpi" });
	card.appendChild(el("div", { cls: "lg-kpi-label", text: label }));
	card.appendChild(el("div", { cls: `lg-kpi-value ${cls}`, text: value }));
	if (sub) card.appendChild(el("div", { cls: "lg-kpi-sub", text: sub }));
	return card;
}

/** 报销单的默认标准（每天补贴、天数怎么数）：留在报销单这一页，不再占插件设置 */
class TripDefaultsModal extends Modal {
	constructor(app: App, private plugin: FinanceLedgerPlugin) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal", "lg-modal-trip-defaults");
		this.titleEl.setText("报销单默认标准");
		const s = this.plugin.store.data.settings;
		const c = this.contentEl;

		c.appendChild(
			el("div", {
				cls: "lg-field-note",
				text: "新建报销单时带出来的值。某一单想不一样，在单子里改就行 —— 不会回头改已经建好的单。"
			})
		);

		let mode: TripDayMode = s.travelDayMode === "workday" ? "workday" : "natural";

		const perRow = el("div", { cls: "lg-field" });
		perRow.appendChild(el("div", { cls: "lg-field-label", text: "每天补贴" }));
		const perBox = el("div", { cls: "lg-trip-defaults-per" });
		const input = el("input", { cls: "lg-input lg-input-num", attr: { type: "number", min: "0", step: "any", placeholder: "180" } });
		input.value = String(s.travelPerDay || 180);
		perBox.appendChild(input);
		perBox.appendChild(el("span", { cls: "lg-field-suffix", text: "/ 天" }));
		perRow.appendChild(perBox);
		c.appendChild(perRow);

		const modeRow = el("div", { cls: "lg-field" });
		modeRow.appendChild(el("div", { cls: "lg-field-label", text: "天数怎么数" }));
		const seg = el("div", { cls: "lg-seg lg-seg-sm" });
		const btns: [TripDayMode, HTMLButtonElement][] = [];
		(
			[
				["natural", "按自然日"],
				["workday", "按工作日"]
			] as [TripDayMode, string][]
		).forEach(([k, label]) => {
			const b = el("button", { cls: "lg-seg-btn" + (mode === k ? " is-active" : ""), attr: { type: "button" }, text: label });
			b.addEventListener("click", () => {
				mode = k;
				btns.forEach(([mk, mb]) => mb.toggleClass("is-active", mk === k));
			});
			btns.push([k, b]);
			seg.appendChild(b);
		});
		modeRow.appendChild(seg);
		c.appendChild(modeRow);

		c.appendChild(
			el("div", { cls: "lg-field-note", text: "自然日：从走到回一天不落；工作日：只数周一到周五（不算法定节假日）。" })
		);

		const foot = el("div", { cls: "lg-modal-footer" });
		const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "取消" });
		cancel.addEventListener("click", () => this.close());
		const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "保存" });
		ok.addEventListener("click", () => {
			const n = Number(input.value);
			const perDay = Number.isFinite(n) && n > 0 ? n : 180;
			const st = this.plugin.store.data.settings;
			const changed = st.travelPerDay !== perDay || (st.travelDayMode || "natural") !== mode;
			if (changed) {
				st.travelPerDay = perDay;
				st.travelDayMode = mode;
				this.plugin.store.markChanged();
			}
			void this.plugin.savePluginSettings();
			this.close();
		});
		foot.appendChild(cancel);
		foot.appendChild(ok);
		c.appendChild(foot);
	}

	onClose(): void {
		clear(this.contentEl);
	}
}


