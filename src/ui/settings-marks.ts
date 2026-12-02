import { Notice, Setting } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { MarkDef } from "../types";
import { allMarks } from "../marks";
import { clear, el } from "./dom";
import { openIconPicker } from "./icon-picker";
import { t } from "../i18n";

/**
 * 设置 → 常规 里的「记号」一节。
 *
 * 以前「糟糕的支出 / 好运多多」是写死在代码里的两个记号，这里把它们放开：
 * 支出侧、收入侧各能加若干个，每个记号自己决定要不要在月视图最上方占一张卡。
 * 不置顶的也不会消失 —— 记账弹窗里照样能勾，明细页能按它筛。
 *
 * 这只是个小功能，所以不单开一页，接在常规底下；
 * 首页卡片上的铅笔跳过来时靠 id 滚到这一节。
 *
 * 内置的两个（bad / lucky）只能改名、换图标、取消置顶，不能删：
 * 老账本里的记录还挂着这两个 id，删了名字容易让人以为数据丢了。
 */
export function renderMarks(plugin: FinanceLedgerPlugin, host: HTMLElement): void {
	// 和大标题同样的样式：「记号」。没有这行的话，说明文字像是从上一条设置里溢出来的
	new Setting(host).setName(t("记号")).setHeading();

	const wrapEl = el("div", { cls: "lg-marks-set", attr: { id: "lg-marks" } });
	host.appendChild(wrapEl);

	const paint = (): void => {
		clear(wrapEl);

		wrapEl.appendChild(
			el("p", {
				cls: "setting-item-description",
				text: t("记号是记账时顺手打的一个标签：这笔花得不值、这笔是意外之喜、这笔是给猫花的……不影响任何统计口径，只用来回头看。放在首页的会占一张卡，不放的也能在明细里按它筛。")
			})
		);

		section("支出记号", "expense");
		section("收入记号", "income");
	};

	const section = (title: string, kind: "expense" | "income"): void => {
		const defs = allMarks(plugin.store.data.settings).filter((m) => m.kind === kind);

		const head = el("div", { cls: "lg-mark-set-head" });
		head.appendChild(el("div", { cls: "lg-mark-set-title", text: t(title) }));
		const add = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: t("+ 新增记号") });
		add.addEventListener("click", () => {
			plugin.store.addMark(kind, kind === "expense" ? t("新支出记号") : t("新收入记号"), kind === "expense" ? "💸" : "🍀");
			paint();
		});
		head.appendChild(add);
		wrapEl.appendChild(head);

		if (!defs.length) {
			wrapEl.appendChild(el("div", { cls: "lg-mark-set-empty", text: t("还没有记号。") }));
			return;
		}

		const list = el("div", { cls: "lg-mark-set-list" });
		for (const def of defs) list.appendChild(row(def));
		wrapEl.appendChild(list);
	};

	const row = (def: MarkDef): HTMLElement => {
		const wrap = el("div", { cls: "lg-mark-set-row" });

		const ico = el("button", { cls: "lg-set-ico", attr: { type: "button", title: t("换图标") }, text: def.icon });
		ico.addEventListener("click", (ev) => {
			ev.preventDefault();
			openIconPicker(ico, def.icon, (icon) => {
				if (!icon) return;
				plugin.store.updateMark(def.id, { icon });
				paint();
			});
		});
		wrap.appendChild(ico);

		const name = el("input", { cls: "lg-input lg-mark-set-name", attr: { type: "text", placeholder: t("记号名字") } });
		name.value = def.name;
		let timer: number | null = null;
		name.addEventListener("input", () => {
			if (timer) window.clearTimeout(timer);
			timer = window.setTimeout(() => {
				plugin.store.updateMark(def.id, { name: name.value });
			}, 400);
		});
		name.addEventListener("blur", () => {
			if (timer) {
				window.clearTimeout(timer);
				timer = null;
			}
			plugin.store.updateMark(def.id, { name: name.value });
		});
		wrap.appendChild(name);

		wrap.appendChild(toggle(t("放在首页"), def.pinned, (v) => {
			plugin.store.updateMark(def.id, { pinned: v });
			paint();
		}));

		if (def.builtin) {
			wrap.appendChild(el("span", { cls: "lg-mark-set-builtin", text: t("内置") }));
		} else {
			const del = el("button", { cls: "lg-btn lg-btn-ghost lg-mark-set-del", attr: { type: "button", title: t("删除这个记号") }, text: t("删除") });
			del.addEventListener("click", () => {
				if (!plugin.store.deleteMark(def.id)) return;
				new Notice(t("已删除。历史记录上的这个记号还在，只是认不出来了。"));
				paint();
			});
			wrap.appendChild(del);
		}

		return wrap;
	};

	const toggle = (label: string, on: boolean, onChange: (v: boolean) => void): HTMLElement => {
		const box = el("label", { cls: "lg-mark-set-toggle" + (on ? " is-on" : "") });
		const cb = el("input", { cls: "lg-checkbox", attr: { type: "checkbox" } });
		cb.checked = on;
		cb.addEventListener("change", () => onChange(cb.checked));
		box.appendChild(cb);
		box.appendChild(el("span", { text: label }));
		return box;
	};

	paint();
}
