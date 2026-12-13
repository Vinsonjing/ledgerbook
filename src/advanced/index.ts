/**
 * 付费界面的空壳 —— lite 构建和公开仓库用的就是这份。
 *
 * 效果：
 * - `node build.mjs --lite` 时，build.mjs 的 lite-strip 插件把 `advanced` 这个
 *   入口整个解析到本文件，那 11 个实现连一行都不进包（实测省 140KB）。
 * - 公开仓库里那份 `src/advanced/index.ts` 写的就是本文件的内容，实现文件
 *   根本不存在 —— 没人能靠 clone 一份仓库编出完整版。
 *
 * 只兜底、不实现：免费版里这些入口靠 `moduleOn()` 收口，正常路径走不到这里。
 * 万一走到了，弹出来是个空窗，总比抛错把整个插件带崩强。
 *
 * 类型检查（tsc）不看这个文件 —— 它走真实入口，签名对不上会当场报错。
 */
import { ItemView, Modal } from "obsidian";

class DeadModal extends Modal {
	/** 空壳要接受任意实参：调用方传的是 (app, plugin, year, key...)，这里一个都不接 */
	constructor(...args: unknown[]) {
		super(args[0] as never);
	}
	onOpen(): void {
		/* 免费版没有这块界面 */
	}
}

class DeadView extends ItemView {
	constructor(...args: unknown[]) {
		super(args[0] as never);
	}
	getViewType(): string {
		return "ledgerbook-dead";
	}
	getDisplayText(): string {
		return "Ledgerbook";
	}
	async onOpen(): Promise<void> {
		/* 免费版没有这块界面 */
	}
}

export class GoodsModal extends DeadModal {}
export class ExpensePickModal extends DeadModal {}
export function qtyLabel(): string {
	return "";
}

export class BudgetTableModal extends DeadModal {}
export class CardModal extends DeadModal {}
export class CardDetailModal extends DeadModal {}
export class ServicePickerModal extends DeadModal {}
export class RetireModal extends DeadModal {}
export class ServiceConfigModal extends DeadModal {}

export class GoodsView extends DeadView {}
export class TripView extends DeadView {}
export class ServiceView extends DeadView {}

export class TripModal extends DeadModal {}
export class TripPickerModal extends DeadModal {}
export class TripEntryPickerModal extends DeadModal {}
export class TripIncomePickerModal extends DeadModal {}

/** 只是类型，运行时不存在 */
export type TripIncomeDraft = Record<string, unknown>;
