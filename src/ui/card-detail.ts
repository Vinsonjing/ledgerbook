import { App, Modal } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { Entry, PrepaidCard } from "../types";
import { cardRows } from "../selectors";
import { fmtMoney, todayISO } from "../utils";
import { clear, el } from "./dom";
import { CardModal } from "./card-modal";

/**
 * 一张卡的账单：这张卡刷过哪些、一共刷了多少、还剩多少。
 *
 * 「已用 N 笔」在侧栏只是一句话，点进来才看得到具体是哪几笔 ——
 * 对不上账的时候（余额跟自己印象里不一样）就是来这儿一笔笔核的。
 */
export class CardDetailModal extends Modal {
	private unsub?: () => void;

	constructor(app: App, private plugin: FinanceLedgerPlugin, private card: PrepaidCard) {
		super(app);
	}

	onOpen(): void {
		this.modalEl.addClass("lg-modal");
		this.modalEl.addClass("lg-modal-cd");
		// 记账弹窗是叠在这一层上面开的，存完得让这里跟着变
		this.unsub = this.plugin.store.subscribe(() => this.render());
		this.render();
	}

	onClose(): void {
		this.unsub?.();
		this.unsub = undefined;
		clear(this.contentEl);
	}

	private render(): void {
		const data = this.plugin.store.data;
		const cur = data.settings.currency;
		const dec = data.settings.decimal;
		const row = cardRows(data).find((r) => r.card.id === this.card.id);
		// 卡被删了就别留个空壳
		if (!row) {
			this.close();
			return;
		}

		const c = this.contentEl;
		clear(c);
		this.titleEl.setText("卡片明细");

		/* 顶上：还剩多少 / 当初买了多少 */
		const top = el("div", { cls: "lg-cd-top" });
		const idBox = el("div", { cls: "lg-cd-id" });
		idBox.appendChild(el("div", { cls: "lg-cd-name", text: `${row.card.icon || "🎫"} ${row.card.name}` }));
		const meta = el("div", { cls: "lg-cd-meta" });
		meta.appendChild(el("span", { text: `买于 ${row.card.purchasedAt}` }));
		if (row.daysLeft === null) {
			meta.appendChild(el("span", { cls: "lg-cd-dim", text: "不过期" }));
		} else if (row.expired) {
			meta.appendChild(el("span", { cls: "lg-cd-dead", text: `已过期 ${row.card.expiresAt}` }));
		} else {
			meta.appendChild(
				el("span", { cls: row.soon ? "lg-cd-soon" : "lg-cd-dim", text: `${row.card.expiresAt} 到期 · 还剩 ${row.daysLeft} 天` })
			);
		}
		idBox.appendChild(meta);
		// 备注单独一行：跟日期挤在一行时整个 meta 会被压得很窄
		if (row.card.note) idBox.appendChild(el("div", { cls: "lg-cd-note", text: row.card.note }));
		top.appendChild(idBox);

		const amt = el("div", { cls: "lg-cd-amt" + (row.expired ? " is-dead" : "") });
		amt.appendChild(el("b", { text: fmtMoney(Math.max(0, row.remaining), cur, dec) }));
		amt.appendChild(el("i", { text: "/" + fmtMoney(row.total, cur, dec) }));
		top.appendChild(amt);
		c.appendChild(top);

		// 过期了余额还在账上，但花不出去 —— 不说一句容易被当成「还有 700 能用」
		if (row.expired && row.remaining > 0) {
			c.appendChild(
				el("div", {
					cls: "lg-cd-warn",
					text: `已经过期了，剩下的 ${fmtMoney(Math.max(0, row.remaining), cur, dec)} 用不出来`
				})
			);
		}

		/* 花掉多少的进度条 */
		if (row.total > 0) {
			const bar = el("div", { cls: "lg-cd-bar" });
			const fill = el("i");
			fill.style.width = `${Math.round(row.ratio * 100)}%`;
			bar.appendChild(fill);
			c.appendChild(bar);
		}

		/* 本金 / 赠金 / 已刷：把「余额为什么是这个数」摊开 */
		const tiles = el("div", { cls: "lg-cd-tiles" });
		const tile = (k: string, v: string, sub: string, cls = "") => {
			const box = el("div", { cls: "lg-cd-tile" });
			box.appendChild(el("div", { cls: "lg-cd-tile-k", text: k }));
			box.appendChild(el("div", { cls: "lg-cd-tile-v" + (cls ? " " + cls : ""), text: v }));
			if (sub) box.appendChild(el("div", { cls: "lg-cd-tile-s", text: sub }));
			tiles.appendChild(box);
		};
		// 分录是两本：本金扣的、赠金抵的。余额为什么是这个数，一眼要对得上
		tile("本金", fmtMoney(row.principal, cur, dec), `还剩 ${fmtMoney(row.principalLeft, cur, dec)}`);
		tile(
			"赠金",
			row.bonus ? "+" + fmtMoney(row.bonus, cur, dec) : "—",
			row.bonus ? `还剩 ${fmtMoney(row.bonusLeft, cur, dec)}` : "这张卡没有赠金",
			row.bonus ? "is-bonus" : "is-dim"
		);
		tile(
			"已刷",
			fmtMoney(row.consumed, cur, dec),
			row.bonusUsed > 0 ? `本金 ${fmtMoney(row.used, cur, dec)} · 赠金 ${fmtMoney(row.bonusUsed, cur, dec)}` : `${row.usedCount} 笔`,
			row.consumed ? "is-used" : "is-dim"
		);
		c.appendChild(tiles);

		/* 明细 */
		const list = data.entries.filter((e) => e.kind === "expense" && e.cardId === row.card.id);
		const sec = el("div", { cls: "lg-cd-sec" });
		sec.appendChild(el("span", { cls: "lg-cd-sec-k", text: "这张卡花的钱" }));
		sec.appendChild(
			el("span", {
				cls: "lg-cd-sec-v",
				text: list.length
					? `${list.length} 笔 · 卡里少了 ${fmtMoney(row.consumed, cur, dec)}${row.bonusUsed > 0 ? `（含赠金 ${fmtMoney(row.bonusUsed, cur, dec)}）` : ""}`
					: "还没有记录"
			})
		);
		c.appendChild(sec);

		if (!list.length) {
			c.appendChild(
				el("div", { cls: "lg-empty-desc", text: "还没从这张卡里刷过。记账时把「从卡里扣」选成这张卡，明细就会出现在这儿。" })
			);
		} else {
			const sorted = list.slice().sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1));
			const box = el("div", { cls: "lg-cd-list" });
			sorted.forEach((e) => box.appendChild(this.buildRow(e, cur, dec)));
			c.appendChild(box);
		}

		/* 底下：直接拿这张卡记一笔，或者去改卡本身 */
		const foot = el("div", { cls: "lg-cd-foot" });
		const addBtn = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "用这张卡记一笔" });
		addBtn.addEventListener("click", () => this.plugin.openEntry({ date: todayISO(), cardId: row.card.id }));
		foot.appendChild(addBtn);
		const editBtn = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: "改这张卡" });
		editBtn.addEventListener("click", () => {
			const card = row.card;
			this.close();
			new CardModal(this.app, this.plugin, card).open();
		});
		foot.appendChild(editBtn);
		c.appendChild(foot);
	}

	/** 一笔刷卡记录：日期、买了什么、多少钱。点一下就进去改 */
	private buildRow(e: Entry, cur: string, dec: number): HTMLElement {
		const cat = this.plugin.store.category(e.categoryId);
		const row = el("div", { cls: "lg-cd-row" });

		const thisYear = todayISO().slice(0, 4);
		const short = e.precision === "month" ? e.date : e.date.startsWith(thisYear) ? e.date.slice(5) : e.date;
		row.appendChild(el("span", { cls: "lg-cd-date", text: short }));

		const mid = el("div", { cls: "lg-cd-mid" });
		mid.appendChild(el("span", { cls: "lg-cd-ico", text: e.icon || cat?.icon || "💸" }));
		const what = el("div", { cls: "lg-cd-what" });
		what.appendChild(el("span", { cls: "lg-cd-what-main", text: e.note || cat?.name || "支出" }));
		const tags: string[] = [];
		if (cat?.name && e.note && cat.name !== e.note) tags.push(cat.name);
		if (e.spread) tags.push(`分 ${e.spread.count} 期`);
		if (e.sub) tags.push(e.sub === "year" ? "年订阅" : "月订阅");
		// 会出掉：这里写的是从卡里扣掉的买价（余额要跟它对得上），
		// 所以「实际只花了多少」得单独标一句，不然会以为这个月真花了这么多
		if (e.temp) tags.push(e.resale && e.resale > 0 ? `会出掉 · 回收 ${fmtMoney(e.resale, cur, dec)}` : "会出掉 · 回收价待填");
		// 金额那栏写的是本金，赠金抵掉多少得单独说一句，否则这一行的钱加起来对不上余额
		if (e.cardBonus) tags.push(`赠金抵 ${fmtMoney(e.cardBonus, cur, dec)}`);
		if (tags.length) what.appendChild(el("span", { cls: "lg-cd-what-sub", text: tags.join(" · ") }));
		mid.appendChild(what);
		row.appendChild(mid);

		row.appendChild(el("span", { cls: "lg-cd-num", text: fmtMoney(e.amount, cur, dec) }));
		row.setAttribute("title", "点一下改这一笔");
		row.addEventListener("click", () => this.plugin.openEntry({ entry: e }));
		return row;
	}
}
