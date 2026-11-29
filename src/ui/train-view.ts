import { ItemView, Notice, WorkspaceLeaf } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import { VIEW_TYPE_MONTH, VIEW_TYPE_SERVICE, VIEW_TYPE_TRAIN } from "../constants";
import { allWorkouts } from "../workout-bridge";
import { AttributablePickerModal } from "./attributable-modal";
import { el } from "./dom";

/**
 * 训练页已经搬到「生活日志」（life-log，原训练日志）插件。
 *
 * 这里留一个门牌号，而不是直接把视图删掉：
 * 以前的工作区里可能还存着 finance-ledger-train 这个标签，删了视图会变成一块空白，
 * 比留一张「搬到哪儿了、点这儿去」的卡片糟得多。
 */
export class TrainView extends ItemView {
	constructor(leaf: WorkspaceLeaf, private plugin: FinanceLedgerPlugin) {
		super(leaf);
	}

	getViewType(): string {
		return VIEW_TYPE_TRAIN;
	}

	getDisplayText(): string {
		return "训练（已搬家）";
	}

	getIcon(): string {
		return "activity";
	}

	async onOpen(): Promise<void> {
		this.containerEl.addClass("lg-container");
		this.contentEl.addClass("lg-view");
		this.render();
	}

	render(): void {
		const c = this.contentEl;
		c.empty();
		const page = el("div", { cls: "lg-page" });
		const card = el("div", { cls: "lg-moved" });

		card.appendChild(el("div", { cls: "lg-moved-title", text: "训练搬到了「生活日志」" }));
		card.appendChild(
			el("div", {
				cls: "lg-moved-desc",
				text: "打卡、体重、年度汇总现在都在独立插件里 —— 账本只剩钱的事。第一次打开训练日志时，会把这本账里的旧打卡自动接过去。"
			})
		);
		card.appendChild(
			el("div", {
				cls: "lg-moved-desc",
				text: "「可归属的支出」名单还在这儿维护：训练日志里记训练时也能直接挑一笔，两边改的是同一份名单。"
			})
		);

		const legacy = allWorkouts(this.plugin.store.data).length;
		card.appendChild(
			el("div", {
				cls: "lg-moved-meta",
				text: legacy
					? `账本里还有 ${legacy} 条旧打卡记录，只读：大件「按活跃天」的分母还在用它们。`
					: "这本账里没有旧打卡记录。"
			})
		);

		const actions = el("div", { cls: "lg-moved-actions" });
		const open = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: "打开生活日志" });
		open.addEventListener("click", () => {
			const plugins = (this.app as unknown as { plugins?: { plugins?: Record<string, { activateView?: (t: string) => Promise<void> }> } })
				.plugins?.plugins;
			// 新名字优先，旧 id 兼容
			const fit = plugins?.["life-log"] ?? plugins?.["fit-log"];
			const view = plugins?.["life-log"] ? "life-log-calendar" : "fit-log-calendar";
			if (fit?.activateView) void fit.activateView(view);
			else new Notice("还没启用「生活日志」插件：设置 → 第三方插件 → 打开它。", 8000);
		});
		actions.appendChild(open);

		const back = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "回账本" });
		back.addEventListener("click", () => void this.plugin.activateView(VIEW_TYPE_MONTH));
		actions.appendChild(back);

		const svc = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "看大件单价" });
		svc.addEventListener("click", () => void this.plugin.activateView(VIEW_TYPE_SERVICE));
		actions.appendChild(svc);
		card.appendChild(actions);

		/* 训练页搬走之后这个入口一度没地方放，名单就再也没法新增 —— 补回来 */
		const pick = el("button", { cls: "lg-btn", attr: { type: "button" }, text: "挑可归属的支出" });
		pick.addEventListener("click", () => new AttributablePickerModal(this.app, this.plugin, () => this.render()).open());
		actions.appendChild(pick);

		page.appendChild(card);
		c.appendChild(page);
	}
}


