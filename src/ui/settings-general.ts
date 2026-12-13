import { Notice, Setting } from "obsidian";
import type { TextComponent } from "obsidian";
import type { LedgerSettingTab } from "./settings-tab";
import { t } from "../i18n";
import { el } from "./dom";
import { fileStamp } from "../utils";
import { exportRows, toCSV } from "../csv";
import { createDefaultData } from "../defaults";
import { ConfirmModal, CsvPasteModal } from "./modals";
import { CategoryManagerModal } from "./category-manager";
import { accessState, licenseOwner, licenseState, PRICE_ALL } from "../license";
import type { AccessState, LicenseState } from "../license";
import { MODULE_BY_ID } from "../modules";
import { LITE } from "../edition";
import { renderMarks } from "./settings-marks";

/** 小红书号与售卖入口。号和链接都写死在设置页里，买家不用去别处找 */
const XHS_ID = "95293285222";
const BUY_URL =
	"https://www.xiaohongshu.com/discovery/item/6af1cec500000000340228c9?source=webshare&xhsshare=pc_web&xsec_token=AB5_iRhEeMwJfxjcIC6c6SOXKuLfAZrpPDBrIJT5yLjpw=&xsec_source=pc_share";

/**
 * 「常规」这一页的设置项，用一份表描述一次，两个渲染器共用。
 *
 * 为什么不用两份代码：Obsidian 1.13 起设置页可以声明式描述（getSettingDefinitions），
 * 但 1.13 以前的版本只会调 display()。两份实现各写一遍必然走样（文档里也专门警告了），
 * 所以这里只留一份「表」：
 *   - 1.13+ 由 settings-tab 把表翻译成 SettingDefinitionItem
 *   - 1.13 以下由 renderGeneral 把表翻译成一排 Setting 行
 * 加设置项只改这张表。
 */

export type CtrlSpec =
	| { type: "text"; key: string; placeholder?: string; validate?: (v: string) => string | void }
	| { type: "number"; key: string; placeholder?: string; min?: number; max?: number; step?: number | "any" }
	| { type: "toggle"; key: string }
	| { type: "dropdown"; key: string; options: Record<string, string>; defaultValue?: string }
	| { type: "folder"; key: string; placeholder?: string };

export type ItemSpec =
	| { kind: "heading"; name: string }
	| { kind: "marks" }
	| { kind: "control"; name: string; desc?: string; control: CtrlSpec; disabled?: boolean }
	| { kind: "render"; name: string; desc?: string; render: (setting: Setting, tab: LedgerSettingTab) => void }
	| { kind: "action"; name: string; desc?: string; button?: string; danger?: boolean; action: (tab: LedgerSettingTab) => void };

export function generalSpec(tab: LedgerSettingTab): ItemSpec[] {
	const plugin = tab.plugin;
	const store = plugin.store;

	return [
		{ kind: "heading", name: "界面" },
		{
			kind: "control",
			name: "界面语言",
			desc: "跟随 Obsidian 走，或者单独指定。切换后这一页会立刻重画。",
			control: {
				type: "dropdown",
				key: "uiLang",
				defaultValue: "auto",
				options: { auto: "跟随 Obsidian", zh: "中文", en: "English" }
			}
		},

		{ kind: "heading", name: "数据" },
		{
			kind: "render",
			name: "数据文件",
			desc: "账本存放在 vault 里的相对路径，切换后会读取新文件（不会删除旧文件）。改完按回车或点别处生效。",
			render: (setting) => {
				setting.addText((text) => {
					text.setPlaceholder("Ledgerbook/Ledger.md").setValue(plugin.settings.dataPath);
					const commit = async () => {
						const next = text.getValue().trim();
						if (!next || next === plugin.settings.dataPath) return;
						await plugin.changeDataPath(next);
						new Notice(t("已切换数据文件"));
					};
					text.inputEl.addEventListener("blur", () => void commit());
					text.inputEl.addEventListener("keydown", (ev) => {
						if (ev.key === "Enter") {
							ev.preventDefault();
							void commit();
						}
					});
				});
				setting.addExtraButton((btn) =>
					btn
						.setIcon("file-text")
						.setTooltip(t("打开数据文件"))
						.onClick(() => {
							void tab.app.workspace.openLinkText(plugin.settings.dataPath, "", false);
						})
				);
			}
		},
		{
			kind: "control",
			name: "每天自动备份",
			desc: "每天第一次写入前留一份备份，最多保留 12 份。",
			control: { type: "toggle", key: "autoBackup" }
		},
		{
			kind: "control",
			name: "备份放在哪",
			desc: "留空就跟账本放一起。建议单独一个文件夹，数据归数据、历史归历史。",
			control: { type: "folder", key: "backupFolder", placeholder: "Ledgerbook/_backups" }
		},
		{
			kind: "action",
			name: "立即备份",
			desc: "手动生成一份当前账本的快照。",
			button: "备份",
			action: () => {
				void (async () => {
					const path = await plugin.store.backup("手动");
					new Notice(path ? t("已备份到 {p}", { p: path }) : t("备份失败"));
				})();
			}
		},

		{ kind: "heading", name: "记账" },
		{
			kind: "control",
			name: "货币符号",
			desc: "显示在金额前面，比如 ¥ 或 $。",
			control: { type: "text", key: "currency", placeholder: "¥" }
		},
		{
			kind: "control",
			name: "每周从哪天开始",
			desc: "影响日历表头和记账弹窗里的本周日期条。",
			control: { type: "dropdown", key: "weekStart", options: { "1": "周一", "0": "周日" } }
		},
		{
			kind: "control",
			name: "默认月预算",
			desc: "0 表示不设预算。某个月想单独设，在月视图点「预算」按钮。",
			control: { type: "number", key: "defaultBudget", min: 0, step: "any", placeholder: "0" }
		},
		{
			kind: "control",
			name: "小数位",
			desc: "金额展示保留几位小数。",
			control: { type: "dropdown", key: "decimal", options: { "0": "0 位", "1": "1 位", "2": "2 位" } }
		},
		{
			kind: "control",
			name: "日历里显示收入",
			desc: "关闭后月历只显示支出，收入仍然计入汇总。",
			control: { type: "toggle", key: "showIncomeInCalendar" }
		},
		{
			kind: "control",
			name: "高亮超日均的日期",
			desc: "某天支出超过「月预算 ÷ 当月天数」时，把当天合计标红。",
			control: { type: "toggle", key: "dailyBudgetHint" }
		},
		{
			kind: "control",
			name: "首页记号卡摆几条",
			desc: "首页那张记号卡最多列几条记录。手动挑过的优先，没挑就按最近的排。",
			control: { type: "number", key: "markHomeCount", min: 1, max: 9, step: 1, placeholder: "3" }
		},
		{
			kind: "control",
			name: "订阅提前几天提醒",
			desc: "离续费日还剩几天时，那条订阅标成「快到期」，并把「续了」按钮常显。",
			control: { type: "number", key: "subSoonDays", min: 0, max: 60, step: 1, placeholder: "7" }
		},
		{
			kind: "control",
			name: "亏损",
			desc: "记账时多一栏「亏了多少」：买贵了、被多收、退税少拿。默认关 —— 平日记账用不上，摆着只是噪声。",
			control: { type: "toggle", key: "lossOn" }
		},
		{
			kind: "control",
			name: "亏损计入预算",
			desc: "先打开上面的「亏损」。开着：亏的钱算进当月支出和预算，分类里单列一格「亏损」。关掉：只留一条记录，不占预算。",
			control: { type: "toggle", key: "lossInBudget" },
			// 主开关关着的时候这一项没意义：灰掉、显示为关，点了也不该生效
			disabled: store.data.settings.lossOn !== true
		},

		{ kind: "heading", name: "分类与单位" },
		{
			kind: "action",
			name: "支出分类",
			desc: "改名、换色、图标、排序、停用、并入其他分类 —— 都在浮层里改。",
			button: "管理",
			action: () => new CategoryManagerModal(tab.app, plugin, { kind: "expense" }).open()
		},
		{
			kind: "action",
			name: "收入分类",
			desc: "「计入总额」在这里改 —— 勾上之后，这类收入会拿去抵当月超支。",
			button: "管理",
			action: () => new CategoryManagerModal(tab.app, plugin, { kind: "income" }).open()
		},
		{
			kind: "action",
			name: "物品分类",
			desc: "单位决定物品页怎么比价：同类同单位才比得了。",
			button: "管理",
			action: () => new CategoryManagerModal(tab.app, plugin, { goods: true }).open()
		},

		// 记号排在导入导出之前：它是「记账时怎么打标签」，属于天天用的设置；
		// 导入导出、清空账本是一年碰一回的工具，往后放
		{ kind: "marks" },

		{ kind: "heading", name: "导入与导出" },
		{
			kind: "render",
			name: "从 CSV 导入",
			desc: "支持 Notion / Excel 导出的 CSV。需要「日期」和「金额」两列，其余列会自动识别。",
			render: (setting) => {
				setting.addButton((btn) =>
					btn.setButtonText(t("选择文件")).onClick(() => tab.pickCsvFile())
				);
				setting.addButton((btn) =>
					btn
						.setButtonText(t("粘贴文本"))
						.onClick(() => new CsvPasteModal(tab.app, (text) => tab.handleImport(text)).open())
				);
			}
		},
		{
			kind: "action",
			name: "导出 CSV",
			desc: "导出成表格，方便在 Excel / Numbers 里看。",
			button: "导出",
			action: () => {
				void (async () => {
					const path = await tab.writeExport(`账本导出-${fileStamp()}.csv`, toCSV(exportRows(store)));
					if (path) new Notice(t("已导出到 {p}", { p: path }));
				})();
			}
		},
		{
			kind: "action",
			name: "导出 JSON",
			desc: "完整数据结构，可用于迁移或自己写脚本分析。",
			button: "导出",
			action: () => {
				void (async () => {
					const path = await tab.writeExport(`账本导出-${fileStamp()}.json`, JSON.stringify(store.data, null, 2));
					if (path) new Notice(t("已导出到 {p}", { p: path }));
				})();
			}
		},
		{
			kind: "action",
			name: "清空账本",
			desc: "删除所有记录、分类和账户设置，恢复成初始模板。操作不可撤销，会先自动备份一份。",
			button: "清空",
			danger: true,
			action: () =>
				new ConfirmModal(tab.app, {
					title: t("清空账本"),
					message: t("所有记录都会被删除，且无法恢复。确定要继续吗？"),
					confirmText: t("确认清空"),
					onConfirm: async () => {
						await store.backup("清空前");
						store.replaceAll(createDefaultData());
						new Notice(t("账本已清空"));
						tab.refresh();
					}
				}).open()
		},

	];
}

/**
 * 授权区。挂在「模块」页最上面 —— 那一页本来就是「哪些能开」，
 * 解锁靠什么（一枚码）就该长在这句话旁边，而不是压在「常规」最底下。
 *
 * 返回输入框，调用方（模块卡上的按钮）拿它做定位与聚焦。
 */
export function renderLicenseBlock(container: HTMLElement, tab: LedgerSettingTab): HTMLInputElement | null {
	// lite 版里没有「授权」这件事：进阶模块连视图都没注册，
	// 摆一个填码框只会让人以为自己买漏了什么
	if (LITE) return null;
	new Setting(container).setName(t("授权")).setHeading();
	const setting = new Setting(container).setName(t("授权码"));
	const plugin = tab.plugin;
	const saved = (plugin.settings.licenseKey || "").trim();
	const state = licenseState(saved);
	const access = accessState(saved);
	setting.setDesc(licenseDesc(state, access, saved));

	// 用一层对象拿输入框：addText 的回调里才建组件，闭包改的是属性不是变量，
	// 这样 return 的时候 TS 也认得它可能已经被赋值过
	const box: { input: TextComponent | null } = { input: null };
	setting.addText((text) => {
		box.input = text;
		text.setPlaceholder("LB1.…").setValue(saved);
		text.inputEl.spellcheck = false;
		text.inputEl.addClass("lg-license-input");
	});

	setting.addButton((btn) => {
		btn.setButtonText(t("激活"))
			.setCta()
			.onClick(async () => {
				const code = (box.input?.getValue() || "").trim();
				if (!code) {
					new Notice(t("先把授权码粘进来"));
					return;
				}
				plugin.settings.licenseKey = code;
				await plugin.savePluginSettings();
				const st = licenseState(code);
				if (st.info) new Notice(t("已激活：{e}", { e: licenseOwner(st.info) }));
				else if (st.mode === "preview") new Notice(t("已保存（预览模式，暂不校验）"));
				else new Notice(t("这个码验不过，检查一下有没有抄漏"));
				tab.display();
				// 填完码立刻把开着的账本视图重画：进阶模块该当场回来，别等用户切页签
				if (st.info) plugin.refreshAllViews();
			});
	});

	if (saved) {
		setting.addExtraButton((btn) =>
			btn
				.setIcon("trash-2")
				.setTooltip(t("清除授权码"))
				.onClick(async () => {
					plugin.settings.licenseKey = "";
					await plugin.savePluginSettings();
					tab.display();
					// 清掉码同理：进阶入口当场收起，数据留在账本里
					plugin.refreshAllViews();
				})
		);
	}

	// 没码（或码被停了）才把买法摆出来，已激活的人不用看这块
	if (access.reason === "unpaid" || access.reason === "revoked") renderBuyCard(container);

	return box.input ? box.input.inputEl : null;
}

function licenseDesc(state: LicenseState, access: AccessState, raw: string): string {
	if (access.reason === "licensed") {
		// 码是真的，但当前这些模块都比它新（跨了大版本）：说清楚，别让人以为码坏了
		if (access.unlocked !== "all" && access.unlocked.length === 0) {
			return t("这枚码是 {m}.x 签的，还没有模块能开。原来能用的话照旧能用，换一枚新码即可。", {
				m: String(access.info?.m ?? "")
			});
		}
		const base = t("已激活：{e} · 签发 {d} · 大版本 {m}", {
			e: licenseOwner(access.info!),
			d: access.info!.d,
			m: String(access.info!.m)
		});
		// 单独买的码要写清楚「这份买的是哪几个」—— 不然他以为全开了
		const what =
			access.unlocked === "all"
				? t(" · 全部进阶模块")
				: t(" · 已解锁：{list}", { list: unlockList(access.unlocked) });
		return base + what;
	}
	if (access.reason === "revoked") {
		return t("这枚码已停用。记账、月视图、明细、年度、统计、储蓄照旧免费，数据一条没动。");
	}
	if (access.reason === "preview") {
		return raw
			? t("已填写，但还没开始校验（预览模式）。")
			: t("还没填。现在是预览模式：暂不校验，全部功能都能用。");
	}
	// 没码：码填了但验不过，或者压根没填
	if (raw && !state.info) {
		return t("这个码验不过：可能抄漏了字符，或者不是这个插件的码。");
	}
	return t("还没激活。记账、月视图、明细、年度、统计、储蓄一直免费；五个进阶模块要授权码。");
}

/**
 * 免费版 vs 高级版 —— 一行一项，三列对齐。
 *
 * 顺序是故意的：先把免费版能干的四件事摆满，再列高级版多出来的五块。
 * 人不是被「锁住」说服的，是被「免费这半边已经够用，多这几块更省事」说服的。
 */
const PLAN_ROWS: Array<[string, boolean]> = [
	["月视图 · 记账 · 改删", true],
	["明细 · 筛选 · 批量改 · CSV", true],
	["年度汇总 · 统计分析", true],
	["储蓄快照", true],
	["预算与年度结转", false],
	["订阅 · 储值卡 · 回收", false],
	["大件摊销（每天多少钱）", false],
	["物品比价（同单位单价）", false],
	["出差报销单", false]
];

/**
 * 买法单独一块，不塞进设置项那行小字里 ——
 * 那一栏窄、字号也小，「小红书号」埋在里面根本看不见。
 */
function renderBuyCard(container: HTMLElement): void {
	const card = el("div", { cls: "lg-buy-card" });

	card.appendChild(el("div", { cls: "lg-buy-title", text: t("解锁高级版") }));
	card.appendChild(
		el("div", {
			cls: "lg-buy-lead",
			text: t("免费版已经能记完一整年的账。高级版把预算、订阅、摊销、比价、出差这五块补上。")
		})
	);

	const table = el("div", { cls: "lg-plan" });
	const head = el("div", { cls: "lg-plan-row is-head" });
	head.appendChild(el("span", { cls: "lg-plan-name", text: t("功能") }));
	head.appendChild(el("span", { cls: "lg-plan-cell", text: t("免费版") }));
	head.appendChild(el("span", { cls: "lg-plan-cell", text: t("高级版") }));
	table.appendChild(head);

	for (const [name, free] of PLAN_ROWS) {
		const row = el("div", { cls: "lg-plan-row" });
		row.appendChild(el("span", { cls: "lg-plan-name", text: t(name) }));
		// 免费版那一列：免费有的打勾，付费的留一道横线 —— 别用叉，叉看着像「你这也没有」
		row.appendChild(
			el("span", { cls: "lg-plan-cell" + (free ? " is-yes" : " is-no"), text: free ? "✓" : "—" })
		);
		row.appendChild(el("span", { cls: "lg-plan-cell is-yes", text: "✓" }));
		table.appendChild(row);
	}
	card.appendChild(table);

	card.appendChild(
		el("div", {
			cls: "lg-buy-price",
			text: t("¥{p} 一次买断 · 后续更新不再收费 · 换机免费重发", { p: String(PRICE_ALL) })
		})
	);

	const row = el("div", { cls: "lg-buy-row" });
	row.appendChild(el("span", { cls: "lg-buy-label", text: t("小红书「刻漏 Cieu」") }));
	row.appendChild(el("span", { cls: "lg-buy-id", text: XHS_ID }));

	// 设置页里拦外链的行为不一致（button 里 window.open、a 标签都试过，有的环境就是没反应），
	// 索性只做一件事：把链接塞进剪贴板，再用 Notice 告诉人去浏览器粘贴
	const buyBtn = el("button", { cls: "lg-buy-btn is-primary", attr: { type: "button" }, text: t("去购买") });
	buyBtn.addEventListener("click", () => {
		void copyBuyLink();
	});
	row.appendChild(buyBtn);

	const copyBtn = el("button", { cls: "lg-buy-btn", attr: { type: "button" }, text: t("复制号") });
	copyBtn.addEventListener("click", () => {
		void copyXhsId(t("号已复制，贴到小红书搜索框就行"));
	});
	row.appendChild(copyBtn);

	card.appendChild(row);
	card.appendChild(
		el("div", {
			cls: "lg-buy-note",
			text: t("下单后商家发码，粘到上面点「激活」。验签在本地做，插件不联网。")
		})
	);
	container.appendChild(card);
}

async function copyXhsId(okText: string): Promise<void> {
	try {
		await navigator.clipboard.writeText(XHS_ID);
		new Notice(okText);
	} catch {
		new Notice(t("复制不了，手动记一下：{id}", { id: XHS_ID }));
	}
}

/** 购买链接进剪贴板：比在设置页里硬开新窗口可靠，任何环境都不会被吞 */
async function copyBuyLink(): Promise<void> {
	try {
		await navigator.clipboard.writeText(BUY_URL);
		new Notice(t("链接已复制，去浏览器粘贴打开"), 6000);
	} catch {
		new Notice(t("复制不了，手动记一下：{id}", { id: XHS_ID }));
	}
}

/** 把解锁的模块 id 翻成中文名：budget、recur → 预算与年度结转、订阅（订阅 / 储值卡 / 回收共用这一枚） */
function unlockList(ids: string[]): string {
	return ids.map((id) => t(MODULE_BY_ID.get(id)?.label ?? id)).join("、");
}


/**
 * 1.13 以前的 Obsidian 用这个把同一张表画成设置行。
 * 用 `el` 手写周边结构，控件仍然交给 Obsidian 的 Setting 组件，保证和原生一致。
 */
export function renderGeneral(tab: LedgerSettingTab, container: HTMLElement): void {
	for (const item of generalSpec(tab)) {
		if (item.kind === "heading") {
			new Setting(container).setName(t(item.name)).setHeading();
			continue;
		}
		if (item.kind === "marks") {
			renderMarks(tab.plugin, container);
			continue;
		}
		if (item.kind === "render") {
			const row = new Setting(container).setName(t(item.name));
			if (item.desc) row.setDesc(t(item.desc));
			item.render(row, tab);
			continue;
		}
		if (item.kind === "action") {
			const row = new Setting(container).setName(t(item.name));
			if (item.desc) row.setDesc(t(item.desc));
			const btn = el("button", { cls: "lg-set-action" + (item.danger ? " mod-warning" : ""), attr: { type: "button" } });
			btn.setText(t(item.button || "打开"));
			btn.addEventListener("click", () => void item.action(tab));
			row.controlEl.appendChild(btn);
			continue;
		}
		const row = new Setting(container).setName(t(item.name));
		if (item.desc) row.setDesc(t(item.desc));
		const control = item.control;
		if (item.disabled) row.settingEl.addClass("lg-setting-off");
		if (control.type === "toggle") {
			row.addToggle((toggle) => {
				// 被上一级开关管着的项：锁死在「关」，点了没反应
				toggle.setValue(item.disabled ? false : Boolean(tab.getControlValue(control.key)));
				if (item.disabled) {
					toggle.setDisabled(true);
					toggle.toggleEl.setAttribute("title", t("先打开上面的「亏损」"));
				}
				toggle.onChange((v) => void tab.setControlValue(control.key, v));
			});
		} else if (control.type === "dropdown") {
			row.addDropdown((dd) => {
				for (const [k, label] of Object.entries(control.options)) dd.addOption(k, t(label));
				dd.setValue(String(tab.getControlValue(control.key) ?? control.defaultValue ?? ""));
				dd.onChange((v) => void tab.setControlValue(control.key, v));
			});
		} else {
			row.addText((text) => {
				if (control.placeholder) text.setPlaceholder(t(control.placeholder));
				const cur = tab.getControlValue(control.key);
				text.setValue(cur === undefined || cur === null ? "" : String(cur));
				if (control.type === "number") text.inputEl.type = "text";
				const commit = () => {
					const raw = text.getValue().trim();
					if (control.type === "number") {
						const n = Number.parseFloat(raw);
						void tab.setControlValue(control.key, Number.isFinite(n) ? n : 0);
					} else {
						void tab.setControlValue(control.key, raw);
					}
				};
				text.inputEl.addEventListener("blur", commit);
				text.inputEl.addEventListener("keydown", (ev) => {
					if (ev.key === "Enter") {
						ev.preventDefault();
						commit();
					}
				});
			});
		}
	}
}
