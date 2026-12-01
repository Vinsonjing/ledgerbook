import { App, Modal, Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { ServiceBasis, ServiceRow, UsagePeriod } from "../types";
import { todayISO } from "../utils";
import { PERSONAL } from "../personal";
import { clear, el } from "./dom";

/**
 * 分母的三种落法。
 *
 * 「按活跃天」只在个人版里出现 —— 它的分母来自生活日志插件的训练打卡，
 * 发行版装不到那个数，摆出来只会一直退化成自然日（详见 src/personal.ts）。
 * 用条件展开而不是 filter：PERSONAL 是常量，打包时整段被摇掉，
 * 发行版的 main.js 里连这条选项的文案都不会剩。
 */
const BASIS_OPTIONS: { key: ServiceBasis; title: string; desc: string }[] = [
	{ key: "calendar", title: "按天", desc: "买了就一直在用：订阅、房租、宽带" },
	...(PERSONAL
		? [{ key: "active" as ServiceBasis, title: "按活跃天", desc: "只有真练过才算：健身房、网球私教" }]
		: []),
	{ key: "count", title: "按次", desc: "一共用几次：次卡、网球班、洗车卡" }
];

/**
 * 大件的计价设置。
 *
 * 这里最要紧的是「使用区间」：它决定分母什么时候停止增长。
 * 老账本里的大件是「买了就一直在摊」，如果某件东西其实早就搁置了，
 * 把最后一段的结束日填成搁置那天，均价立刻回到真实的水平。
 */
export class ServiceConfigModal extends Modal {
	private basis: ServiceBasis;
	private periods: UsagePeriod[];
	private totalCount: string;
	private target: string;
	private soldPrice: string;
	private extras: string[];

	constructor(app: App, private plugin: FinanceLedgerPlugin, private row: ServiceRow, private onDone?: () => void) {
		super(app);
		// 发行版里没有「按活跃天」这一档：老账本里真存着 active 的，按「按天」显示与保存，
		// 数据字段不动，只是不再暴露这个只有个人版能用上的基准
		this.basis = !PERSONAL && row.basis === "active" ? "calendar" : row.basis;
		this.periods = row.item.periods.length ? row.item.periods.map((p) => ({ ...p })) : [{ from: row.startDate }];
		this.totalCount = row.countTotal ? String(row.countTotal) : "";
		this.target = row.item.target ? String(row.item.target) : "";
		this.soldPrice = row.item.soldPrice ? String(row.item.soldPrice) : "";
		this.extras = row.item.extraEntryIds ? [...row.item.extraEntryIds] : [];
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-service");
		this.titleEl.setText(`设置 · ${this.row.entry.note || "大件"}`);
		this.render();
	}

	onClose(): void {
		clear(this.contentEl);
	}

	private render(): void {
		const c = this.contentEl;
		clear(c);
		const cur = this.plugin.store.data.settings.currency;
		const amount = this.row.entry.amount;

		c.appendChild(
			el("div", {
				cls: "lg-field-note is-block",
				text: `均价 = 净成本 ÷ 用量。用量只统计「真的用过」的部分，所以先选分母是什么，再说什么时候在用。`
			})
		);

		/* 现在是暂停着的话，先把这件事说清楚，并给一条一键继续的路 */
		// 用本地的 periods 判断，别用 row.active —— 点了「继续」之后要立刻变样
		const isPaused = !this.row.retiredAt && !!this.periods.length && !!this.periods[this.periods.length - 1].to;
		if (isPaused) {
			const lastTo = this.periods[this.periods.length - 1].to;
			const bar = el("div", { cls: "lg-cfg-paused" });
			const txt = el("div", { cls: "lg-cfg-paused-text" });
			txt.setText(
				`现在是暂停状态${lastTo ? `（最后一段停在 ${lastTo.replace(/-/g, "/")}）` : ""} —— 分母就停在那儿，不会继续涨。`
			);
			bar.appendChild(txt);
			const go = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "从现在继续用" });
			go.addEventListener("click", () => {
				const day = todayISO();
				const last = this.periods[this.periods.length - 1];
				if (last && !last.to) return;
				// 新开一段，历史那一段留着 —— 均价才不会被「暂停期」冲淡
				this.periods.push({ from: day });
				this.render();
			});
			bar.appendChild(go);
			c.appendChild(bar);
		}

		/* 计价基准 */
		c.appendChild(el("div", { cls: "lg-cfg-label", text: "分母按什么算" }));
		const seg = el("div", { cls: "lg-cfg-seg" });
		BASIS_OPTIONS.forEach((opt) => {
			const btn = el("button", {
				cls: "lg-cfg-opt" + (this.basis === opt.key ? " is-on" : ""),
				attr: { type: "button" }
			});
			btn.appendChild(el("span", { cls: "lg-cfg-opt-title", text: opt.title }));
			btn.appendChild(el("span", { cls: "lg-cfg-opt-desc", text: opt.desc }));
			btn.addEventListener("click", () => {
				this.basis = opt.key;
				this.render();
			});
			seg.appendChild(btn);
		});
		c.appendChild(seg);

		/* 按次：总次数 */
		if (this.basis === "count") {
			const source = this.row.entry.spread ? `这笔记录本身是分次的，一共 ${this.row.entry.spread.count} 次` : "填你买的次数，比如 16 次";
			const row = el("div", { cls: "lg-field" });
			row.appendChild(el("label", { cls: "lg-field-label", text: "一共几次" }));
			const input = el("input", { cls: "lg-input lg-cfg-num", attr: { type: "number", min: "1", max: "999", placeholder: "16" } });
			input.value = this.totalCount;
			input.addEventListener("input", () => (this.totalCount = input.value));
			row.appendChild(input);
			row.appendChild(el("div", { cls: "lg-field-note is-block", text: source }));
			c.appendChild(row);
		}

		/* 回本线 + 卖出价 */
		const two = el("div", { cls: "lg-field-pair" });
		const targetRow = el("div", { cls: "lg-field" });
		targetRow.appendChild(el("label", { cls: "lg-field-label", text: "回本线" }));
		const targetInput = el("input", {
			cls: "lg-input",
			attr: { type: "number", min: "1", step: "1", placeholder: `每${this.basis === "count" ? "次" : "天"}多少算值` }
		});
		targetInput.value = this.target;
		targetInput.addEventListener("input", () => (this.target = targetInput.value));
		targetRow.appendChild(targetInput);
		targetRow.appendChild(
			el("div", {
				cls: "lg-field-note is-block",
				text: this.target && Number(this.target) > 0 ? `到线需要 ${Math.ceil(amount / Number(this.target))} ${this.basis === "count" ? "次" : "天"}` : "设一个心理价位，卡片上会显示「还差几次回本」"
			})
		);
		two.appendChild(targetRow);

		const soldRow = el("div", { cls: "lg-field" });
		soldRow.appendChild(el("label", { cls: "lg-field-label", text: "卖出回收的钱" }));
		const soldInput = el("input", { cls: "lg-input", attr: { type: "number", min: "0", step: "1", placeholder: "还没卖就留空" } });
		soldInput.value = this.soldPrice;
		soldInput.addEventListener("input", () => (this.soldPrice = soldInput.value));
		soldRow.appendChild(soldInput);
		soldRow.appendChild(
			el("div", {
				cls: "lg-field-note is-block",
				text: Number(this.soldPrice) > 0 ? `净成本 ${cur}${Math.max(0, amount - Number(this.soldPrice)).toFixed(2)}` : "卖了、转手了填这里，成本会跟着降"
			})
		);
		two.appendChild(soldRow);
		c.appendChild(two);

		/* 额外支出：配件、维修、加装 —— 从账本里挑，并入进净成本 */
		c.appendChild(el("div", { cls: "lg-cfg-label", text: "额外支出（配件 / 维修 / 加装）" }));
		const extraList = el("div", { cls: "lg-extra-list" });
		this.extras.forEach((id, i) => {
			const e = this.plugin.store.getEntry(id);
			if (!e) return;
			const line = el("div", { cls: "lg-extra-row" });
			line.appendChild(el("span", { cls: "lg-extra-name", text: e.note || "未命名" }));
			line.appendChild(el("span", { cls: "lg-extra-amt", text: `${cur}${e.amount}` }));
			const del = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "删" });
			del.addEventListener("click", () => {
				this.extras.splice(i, 1);
				this.render();
			});
			line.appendChild(del);
			extraList.appendChild(line);
		});
		if (!this.extras.length) extraList.appendChild(el("div", { cls: "lg-field-note is-block", text: "没有就不用填。加了硬盘、换过电池、买过配件的话从账本里挑进来，净成本才算得准。" }));
		c.appendChild(extraList);
		const addExtra = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "+ 从账本挑一笔" });
		addExtra.addEventListener("click", () => {
			new ExtraPickerModal(this.app, this.plugin, [this.row.entry.id, ...this.extras], (id) => {
				if (!this.extras.includes(id)) this.extras.push(id);
				this.render();
			}).open();
		});
		c.appendChild(addExtra);

		/* 使用区间 */
		c.appendChild(
			el("div", {
				cls: "lg-cfg-label",
				text: this.basis === "count" ? "用了几段时间（对按次不影响，记录一下也行）" : "什么时候真的在用"
			})
		);
		c.appendChild(
			el("div", {
				cls: "lg-field-note is-block",
				text: "留在用的那几段，中间的搁置期不要包进来 —— 那段时间不计价。结束日期留空 = 到现在还在用。以前就搁置了的，把结束日填到搁置那天。"
			})
		);

		const list = el("div", { cls: "lg-period-list" });
		this.periods.forEach((p, i) => {
			const row = el("div", { cls: "lg-period-row" });
			row.appendChild(el("span", { cls: "lg-period-idx", text: String(i + 1) }));
			const from = el("input", { cls: "lg-input", attr: { type: "date" } });
			from.value = p.from;
			from.addEventListener("change", () => (this.periods[i].from = from.value));
			row.appendChild(from);
			row.appendChild(el("span", { cls: "lg-period-dash", text: "→" }));
			const to = el("input", { cls: "lg-input", attr: { type: "date" } });
			to.value = p.to || "";
			to.addEventListener("change", () => {
				this.periods[i].to = to.value || undefined;
			});
			row.appendChild(to);
			const del = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "删" });
			del.addEventListener("click", () => {
				if (this.periods.length <= 1) {
					new Notice("至少要留一段");
					return;
				}
				this.periods.splice(i, 1);
				this.render();
			});
			row.appendChild(del);
			list.appendChild(row);
		});
		c.appendChild(list);

		const add = el("button", { cls: "lg-btn lg-btn-ghost lg-btn-sm", attr: { type: "button" }, text: "+ 加一段（比如后来又开始用了）" });
		add.addEventListener("click", () => {
			const last = this.periods[this.periods.length - 1];
			// 新的一段从上一段结束的第二天开始，省得自己算
			const start = last?.to ? nextDay(last.to) : todayISO();
			this.periods.push({ from: start });
			this.render();
		});
		c.appendChild(add);

		/* footer */
		const footer = el("div", { cls: "lg-modal-footer" });
		const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "取消" });
		cancel.addEventListener("click", () => this.close());
		footer.appendChild(cancel);
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "保存" });
		ok.addEventListener("click", () => this.save());
		footer.appendChild(ok);
		c.appendChild(footer);
	}

	private save(): void {
		const periods = this.periods
			.filter((p) => p.from)
			.map((p) => (p.to && p.to >= p.from ? { from: p.from, to: p.to } : { from: p.from }));
		if (!periods.length) {
			new Notice("至少要有一段在使用的时间");
			return;
		}
		const count = Number(this.totalCount);
		const target = Number(this.target);
		const sold = Number(this.soldPrice);
		this.plugin.store.updateService(this.row.entry.id, {
			basis: this.basis,
			periods,
			totalCount: this.basis === "count" && count > 0 ? Math.round(count) : undefined,
			target: target > 0 ? target : undefined,
			soldPrice: sold > 0 ? sold : undefined,
			extraEntryIds: this.extras.length ? this.extras : undefined
		});
		new Notice("已保存");
		this.onDone?.();
		this.close();
	}
}

function nextDay(date: string): string {
	const d = new Date(date + "T00:00:00");
	if (!Number.isFinite(d.getTime())) return todayISO();
	d.setDate(d.getDate() + 1);
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * 从账本里挑一笔支出当「额外支出」。
 * 只列最近 60 笔支出：配件、维修一般就在买它的那段时间，翻太远反而找不到。
 *
 * 搜索框**只建一次**，输入时只换下面的列表。
 * 早先的写法是每次按键把整个弹窗重建一遍，输入框跟着被销毁 ——
 * 中文输入法正拼着拼音时节点没了，组合直接断开：只能打英文、还卡住。
 */
export class ExtraPickerModal extends Modal {
	private query = "";
	private listEl!: HTMLElement;

	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private exclude: string[],
		private onPick: (entryId: string) => void
	) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-extra");
		this.titleEl.setText("挑一笔算进成本");
		this.render();
	}

	onClose(): void {
		clear(this.contentEl);
	}

	private render(): void {
		const c = this.contentEl;
		clear(c);
		c.appendChild(el("div", { cls: "lg-field-note is-block", text: "加装硬盘、换电池、买配件这类花在它身上的钱，挑进来会算进净成本。" }));

		const search = el("input", { cls: "lg-input", attr: { type: "text", placeholder: "搜备注…" } });
		search.value = this.query;

		// 拼音正在拼的时候先别刷列表：一刷列表跟着闪，候选词也容易被抢焦点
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
		// 输入法里按 Esc 是「取消候选」，不该被弹窗当成「关掉」，也别让它冒泡到 Obsidian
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
		const cur = this.plugin.store.data.settings.currency;
		const q = this.query.trim().toLowerCase();
		const rows = this.plugin.store.data.entries
			.filter((e) => e.kind === "expense")
			.filter((e) => !this.exclude.includes(e.id))
			.filter((e) => !q || (e.note || "").toLowerCase().includes(q))
			.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
			.slice(0, 60);

		if (!rows.length) {
			list.appendChild(el("div", { cls: "lg-field-note is-block", text: q ? "没有匹配的支出" : "没有可挑的支出了" }));
			return;
		}
		rows.forEach((e) => {
			const row = el("button", { cls: "lg-pick-row is-extra", attr: { type: "button" } });
			row.appendChild(el("span", { cls: "lg-pick-date", text: e.date.slice(0, 10) }));
			row.appendChild(el("span", { cls: "lg-pick-name", text: e.note || "未命名" }));
			row.appendChild(el("span", { cls: "lg-pick-amt", text: `${cur}${e.amount}` }));
			row.addEventListener("click", () => {
				this.onPick(e.id);
				this.close();
			});
			list.appendChild(row);
		});
	}
}
