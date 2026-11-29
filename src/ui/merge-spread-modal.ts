import { App, Modal, Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { Entry, SpreadFreq } from "../types";
import { clamp, evalAmount, fmtMoney, gapDays, guessFreq, spreadDate } from "../utils";
import { clear, el } from "./dom";

const FREQ_LABEL: Record<SpreadFreq, string> = {
	day: "每天",
	week: "每周",
	biweek: "每两周",
	month: "每月"
};

/**
 * 把已经拆开的一堆记录并入成一笔「分次」。
 *
 * 典型场景：网球班 2600 分 16 次，当初一条一条记成 160，
 * 现在想把它当成一整笔看（顶部「糟糕的支出」里就是 2560，而不是 160）。
 *
 * 并入只做两件事：金额改成合计、日期改成第一次，其余记录删掉。
 * 之后日历仍按次出现、月度统计仍按月摊 —— 账面感觉几乎没变，只是「笔」变回一笔。
 */
export class MergeSpreadModal extends Modal {
	private totalRaw: string;
	private countRaw: string;
	private freq: SpreadFreq;
	private from: string;

	constructor(
		app: App,
		private plugin: FinanceLedgerPlugin,
		private entries: Entry[],
		private onDone?: () => void
	) {
		super(app);
		const sorted = entries.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
		const total = sorted.reduce((s, e) => s + e.amount, 0);
		this.totalRaw = String(Math.round(total * 100) / 100);
		this.countRaw = String(sorted.length);
		this.from = sorted[0]?.date.slice(0, 10) || "";
		// 节奏按相邻两次的间隔中位数猜：一周一次就猜「每周」，一月一次就猜「每月」
		const gaps: number[] = [];
		for (let i = 1; i < sorted.length; i++) {
			gaps.push(gapDays(sorted[i - 1].date.slice(0, 10), sorted[i].date.slice(0, 10)));
		}
		gaps.sort((a, b) => a - b);
		this.freq = gaps.length ? guessFreq(gaps[Math.floor(gaps.length / 2)]) : "week";
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-merge");
		this.titleEl.setText("并入成一笔分次支出");
		this.render();
	}

	private count(): number {
		const n = Number((this.countRaw || "").replace(/[^\d]/g, ""));
		return Number.isFinite(n) ? clamp(n, 0, 999) : 0;
	}

	private render(): void {
		const c = this.contentEl;
		clear(c);
		const data = this.plugin.store.data;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;
		const sorted = this.entries.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
		const first = sorted[0];
		const last = sorted[sorted.length - 1];
		const names = [...new Set(sorted.map((e) => e.note).filter(Boolean))];

		const sumEl = el("div", { cls: "lg-spread-sum" });
		const paint = () => {
			const n = this.count();
			const total = evalAmount(this.totalRaw) ?? 0;
			sumEl.removeClass("is-error");
			if (n < 2) {
				sumEl.setText("至少 2 次才算分次");
				sumEl.addClass("is-error");
				return;
			}
			if (!(total > 0)) {
				sumEl.setText("金额要大于 0");
				sumEl.addClass("is-error");
				return;
			}
			const until = spreadDate(this.from, n - 1, this.freq);
			sumEl.setText(`每次 ${fmtMoney(total / n, cur, dec)} · 整笔 ${fmtMoney(total, cur, dec)} · 从 ${this.from} 起，${FREQ_LABEL[this.freq]}一次，到 ${until} 结束`);
		};

		c.appendChild(
			el("div", {
				cls: "lg-merge-lead",
				text: `把这 ${sorted.length} 笔合成一笔，之后按次数摊回日历 —— 月度统计几乎不变，但「笔」变回一笔。`
			})
		);

		const list = el("div", { cls: "lg-merge-list" });
		list.appendChild(
			el("div", {
				cls: "lg-merge-list-head",
				text: `${names.length === 1 ? names[0] : names.slice(0, 3).join(" / ") || "未命名"} · ${first.date} → ${last.date}`
			})
		);
		sorted.slice(0, 5).forEach((e) => {
			list.appendChild(el("div", { cls: "lg-merge-row", text: `${e.date} ${e.note || "—"} ${fmtMoney(e.amount, cur, dec)}` }));
		});
		if (sorted.length > 5) list.appendChild(el("div", { cls: "lg-merge-more", text: `…还有 ${sorted.length - 5} 笔` }));
		c.appendChild(list);

		/* 整笔金额 */
		const totalRow = el("div", { cls: "lg-field" });
		totalRow.appendChild(el("label", { cls: "lg-field-label", text: "整笔金额" }));
		const totalInput = el("input", { cls: "lg-input", attr: { type: "text", inputmode: "decimal" } }) as HTMLInputElement;
		totalInput.value = this.totalRaw;
		totalInput.addEventListener("input", () => {
			this.totalRaw = totalInput.value;
			paint();
		});
		totalRow.appendChild(totalInput);
		totalRow.appendChild(el("div", { cls: "lg-field-note is-block", text: "默认是这些记录的合计，一般不用改；改了就按新金额摊。" }));
		c.appendChild(totalRow);

		/* 次数 + 节奏 */
		const countRow = el("div", { cls: "lg-spread-row lg-merge-row-line" });
		countRow.appendChild(el("span", { cls: "lg-spread-label", text: "一共" }));
		const countInput = el("input", { cls: "lg-input lg-spread-count", attr: { type: "number", min: "2", max: "999" } }) as HTMLInputElement;
		countInput.value = this.countRaw;
		countInput.addEventListener("input", () => {
			this.countRaw = countInput.value;
			paint();
		});
		countRow.appendChild(countInput);
		countRow.appendChild(el("span", { cls: "lg-spread-label", text: "次，节奏" }));
		const freqSel = el("select", { cls: "lg-input lg-spread-freq" }) as HTMLSelectElement;
		(["week", "biweek", "month", "day"] as SpreadFreq[]).forEach((f) => {
			const opt = document.createElement("option");
			opt.value = f;
			opt.textContent = FREQ_LABEL[f];
			if (f === this.freq) opt.selected = true;
			freqSel.appendChild(opt);
		});
		freqSel.addEventListener("change", () => {
			this.freq = freqSel.value as SpreadFreq;
			paint();
		});
		countRow.appendChild(freqSel);
		c.appendChild(countRow);

		/* 第一次 */
		const fromRow = el("div", { cls: "lg-field" });
		fromRow.appendChild(el("label", { cls: "lg-field-label", text: "第一次的日期" }));
		const fromInput = el("input", { cls: "lg-input", attr: { type: "date" } }) as HTMLInputElement;
		fromInput.value = this.from;
		fromInput.addEventListener("change", () => {
			this.from = fromInput.value || this.from;
			paint();
		});
		fromRow.appendChild(fromInput);
		c.appendChild(fromRow);

		c.appendChild(sumEl);

		/* 底部按钮 */
		const footer = el("div", { cls: "lg-modal-footer" });
		const cancel = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "取消" });
		cancel.addEventListener("click", () => this.close());
		footer.appendChild(cancel);
		footer.appendChild(el("div", { cls: "lg-spacer" }));
		const ok = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "并入成一笔" });
		ok.addEventListener("click", () => {
			const n = this.count();
			const total = evalAmount(this.totalRaw);
			if (n < 2) {
				new Notice("至少 2 次");
				return;
			}
			if (total === null || total <= 0) {
				new Notice("金额不对劲");
				return;
			}
			const made = this.plugin.store.mergeIntoSpread(
				this.entries.map((e) => e.id),
				{ count: n, freq: this.freq, from: this.from, total }
			);
			if (!made) {
				new Notice("并入失败：需要至少 2 笔支出");
				return;
			}
			new Notice(`已并入成一笔，分 ${n} 次`);
			this.onDone?.();
			this.close();
		});
		footer.appendChild(ok);
		c.appendChild(footer);

		paint();
	}
}
