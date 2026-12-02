import type { WorkspaceLeaf } from "obsidian";
import { setIcon } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import { VIEW_TYPE_GOODS, VIEW_TYPE_LIST, VIEW_TYPE_MONTH, VIEW_TYPE_SAVING, VIEW_TYPE_SERVICE, VIEW_TYPE_STATS, VIEW_TYPE_TRIP, VIEW_TYPE_YEAR } from "../constants";
import { TAB_MODULE } from "../modules";
import { el, iconBtn } from "./dom";

export type TabKey = "month" | "year" | "stats" | "saving" | "goods" | "trip" | "list" | "service";

/**
 * 「大件」不在这里 —— 它不是并列的一页，而是月历顶上的一张卡片，
 * 点「全部 N 件」才进独立视图。所以 TABS 里没有它。
 *
 * 训练也不在这里：打卡在「训练日志」插件里，账本不给自己留第二个打卡入口。
 *
 * 出差也不在这里：报销单就是那笔「出差」收入本身（记收入时选这个分类，界面
 * 直接变成报销单），总览用命令面板打开就够了，不必占一个页签。
 */
const TABS: { key: TabKey; label: string; title: string }[] = [
	{ key: "month", label: "月", title: "按月记账" },
	{ key: "year", label: "年", title: "年度汇总" },
	{ key: "stats", label: "统计", title: "统计分析" },
	{ key: "saving", label: "储蓄", title: "储蓄：每月抄一次余额，看攒钱和投资涨跌" },
	{ key: "goods", label: "物品", title: "物品：长期要买的东西，折成单价和上次比" },
	{ key: "list", label: "明细", title: "全部记录，可筛选、可批量改" }
];

const TAB_VIEW: Record<TabKey, string> = {
	month: VIEW_TYPE_MONTH,
	year: VIEW_TYPE_YEAR,
	stats: VIEW_TYPE_STATS,
	saving: VIEW_TYPE_SAVING,
	goods: VIEW_TYPE_GOODS,
	trip: VIEW_TYPE_TRIP,
	list: VIEW_TYPE_LIST,
	service: VIEW_TYPE_SERVICE
};

export interface ToolbarConfig {
	title: string;
	onPrev?: () => void;
	onNext?: () => void;
	onToday?: () => void;
	onAdd?: () => void;
	addLabel?: string;
	onSearch?: () => void;
	extra?: HTMLElement[];
}

export function buildToolbar(plugin: FinanceLedgerPlugin, leaf: WorkspaceLeaf, active: TabKey, cfg: ToolbarConfig): HTMLElement {
	const bar = el("div", { cls: "lg-toolbar" });

	const nav = el("div", { cls: "lg-nav" });
	if (cfg.onPrev) nav.appendChild(iconBtn("chevron-left", "上一期", cfg.onPrev));
	nav.appendChild(el("div", { cls: "lg-title", text: cfg.title }));
	if (cfg.onNext) nav.appendChild(iconBtn("chevron-right", "下一期", cfg.onNext));
	if (cfg.onToday) {
		// 图标优先：日历形状就是「回到今天」，比一个「今天」的方块按钮省地方，也不会有歧义
		nav.appendChild(iconBtn("calendar-days", "回到今天", cfg.onToday));
	}
	bar.appendChild(nav);

	const tabs = el("div", { cls: "lg-tabs" });
	// 只画开着的模块的页签：设置里关掉「物品」，这里就不该还留着那一格
	TABS.filter((tab) => plugin.moduleOn(TAB_MODULE[tab.key] || "month")).forEach((t) => {
		const btn = el("button", {
			cls: "lg-tab" + (t.key === active ? " is-active" : ""),
			attr: { type: "button", title: t.title },
			text: t.label
		});
		btn.addEventListener("click", () => {
			if (t.key === active) return;
			void plugin.switchView(leaf, TAB_VIEW[t.key]);
		});
		tabs.appendChild(btn);
	});
	bar.appendChild(tabs);

	const actions = el("div", { cls: "lg-actions" });
	if (cfg.onSearch) actions.appendChild(iconBtn("search", "搜索账目（/）", () => cfg.onSearch?.()));
	(cfg.extra || []).forEach((node) => actions.appendChild(node));
	if (cfg.onAdd) {
		const add = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" } });
		const plus = el("span", { cls: "lg-plus" });
		setIcon(plus, "plus");
		add.appendChild(plus);
		add.appendChild(el("span", { text: cfg.addLabel || "记一笔" }));
		add.addEventListener("click", cfg.onAdd);
		actions.appendChild(add);
	}
	bar.appendChild(actions);

	return bar;
}
