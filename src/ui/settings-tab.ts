import { App, Notice, PluginSettingTab, Setting, TFile, normalizePath, setIcon } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { EntryInput } from "../store";
import type { ActivityKind, Kind } from "../types";
import { MODULES } from "../modules";
import type { ModuleDef, ModuleGroup } from "../modules";
import { exportRows, previewImport, toCSV } from "../csv";
import { ACTIVITY_KIND_LABEL, createDefaultData } from "../defaults";
import { fileStamp, fmtMoney, todayISO } from "../utils";
import { clear, el, iconBtn } from "./dom";
import { setUiLang, t } from "../i18n";
import { ConfirmModal, CsvPasteModal } from "./modals";
import { SkippedRowsModal } from "./skipped-modal";
import { MigrateCategoryModal } from "./migrate-modal";
import { CategoryManagerModal } from "./category-manager";
import { openIconPicker } from "./icon-picker";
import { QR_ALIPAY, QR_WECHAT } from "./maker-assets";

/**
 * 作者页上所有对外身份信息集中在这里 —— 换名字、换账号、换码都不用翻界面代码。
 * 名字定了就改这一处，GitHub / README / 商店页跟着统一。
 */
const MAKER = {
	name: "Cieu",
	alias: "CieuDziengx",
	role: "一个人做的记账工具",
	tagline: "代码是自己写的，账是自己记的。现在开的这个插件，我每天在用。",
	works: [
		{ name: "Ledgerbook", desc: "Obsidian 记账插件 —— 就是你现在打开的这一个" },
		{ name: "生活大盘", desc: "Obsidian 一屏总览：这个月花了多少、练了几天" }
	],
	follow: [{ label: "公众号", value: "今日喝什么粥", desc: "插件更新、记账方法、一些没处放的碎念" }],
	contacts: [
		{ label: "微信", value: "CieuDziengx", copy: true, url: "" },
		{ label: "GitHub", value: "Vinsonjing", copy: false, url: "https://github.com/Vinsonjing" },
		{ label: "邮箱", value: "zjv8324@163.com", copy: true, url: "" }
	]
};

const MAP_LABEL: Record<string, string> = {
	date: "日期",
	amount: "金额",
	kind: "类型",
	category: "分类",
	note: "备注",
};

export class LedgerSettingTab extends PluginSettingTab {
	private timer: number | null = null;
	/** 当前在哪个 tab 上：常规 / 模块 / 关于。切 tab 就整页重画，逻辑简单不易错 */
	private activeTab: "general" | "modules" | "about" | "maker" = "general";

	constructor(app: App, private plugin: FinanceLedgerPlugin) {
		super(app, plugin);
	}

	/** 输入框里的改动稍微等一拍再落盘，避免每敲一个字都重绘 */
	private debounced(fn: () => void): void {
		if (this.timer) window.clearTimeout(this.timer);
		this.timer = window.setTimeout(fn, 400);
	}

	hide(): void {
		if (this.timer) {
			window.clearTimeout(this.timer);
			this.timer = null;
		}
	}

	display(): void {
		const { containerEl } = this;
		clear(containerEl);
		containerEl.addClass("lg-settings");

		this.renderTabs(containerEl);
		const body = containerEl.createDiv({ cls: "lg-set-body" });

		if (this.activeTab === "modules") {
			this.renderModules(body);
			return;
		}
		if (this.activeTab === "about") {
			this.renderAbout(body);
			return;
		}
		if (this.activeTab === "maker") {
			this.renderMaker(body);
			return;
		}

		// 设置页不放插件名当大标题：Obsidian 的指南要求分区用 setHeading()，
		// 顶级标题只在有多个分区时才加，而且别写插件名
		body.createEl("p", {
			cls: "setting-item-description",
			text: "按日记录支出、按月记录收入，自动汇总月/年开销。所有数据保存在下面这个 Markdown 文件里，可以直接备份、同步、diff。分类、单位这类东西也能在记账弹窗里就地改，这里只是批量管理台。"
		});

		this.renderDataSection(body);
		this.renderPrefsSection(body);
		// 分类不再占设置页：它们已经能在记账 / 物品弹窗里点铅笔就地改，
		// 这里只留两个入口，需要批量收拾的时候再进浮层
		this.renderTaxonomySection(body);
		this.renderDataActions(body);

		new Setting(body).setName(t("使用提示")).setHeading();
		const tips = body.createDiv({ cls: "lg-set-tips" });
		[
			"月视图点任意一天即可记账，点已有记录可以修改或删除。",
			"「保存并继续」适合一周集中补记：日期条可以直接点本周的某一天。",
			"金额框支持 12+8 这种算式，不用自己算。",
			"收入只需要选月份，不用精确到某一天。",
			"分类是独立对象，改名后所有历史记录自动跟着变（相当于 Notion 的 relation）。",
			"「大件」摊大件有三种基准：买了就一直用的按天，有打卡记录的按活跃天，一次买多次的按次。",
			"东西搁置了就去「大件」设置里暂停，并补上那段闲置区间 —— 那段时间不进分母，均价不会被稀释得虚低。",
			"大件按「活跃天」算均价时，分母来自「训练日志」插件的打卡天数 —— 练得越多越便宜。",
			"想看「这个月花了多少、练了几天」的那种一屏总览，装另一个插件「生活大盘」——账本只记账。",
			"有记录的分类不能删除，但可以停用，停用后不再出现在记账弹窗里。"
		].forEach((t) => tips.createDiv({ cls: "lg-set-tip", text: "· " + t }));
	}

	/** 顶上三个胶囊 tab。只重画 body，不重开设置页 */
	private renderTabs(containerEl: HTMLElement): void {
		const bar = el("div", { cls: "lg-set-tabs" });
		(
			[
				["general", "常规", "sliders-horizontal"],
				["modules", "模块", "layout-grid"],
				["about", "关于", "info"],
				["maker", "作者", "user-round"]
			] as const
		).forEach(([key, label, icon]) => {
			const btn = el("button", {
				cls: "lg-set-tab" + (this.activeTab === key ? " is-active" : ""),
				attr: { type: "button" }
			});
			const glyph = el("span", { cls: "lg-set-tab-ico" });
			setIcon(glyph, icon);
			btn.appendChild(glyph);
			btn.appendChild(el("span", { text: t(label) }));
			btn.addEventListener("click", () => {
				if (this.activeTab === key) return;
				this.activeTab = key;
				this.display();
				containerEl.scrollTo({ top: 0 });
			});
			bar.appendChild(btn);
		});
		containerEl.appendChild(bar);
	}

	/**
	 * 「模块」页：决定界面长什么样，不决定数据长什么样。
	 *
	 * 关掉一个模块只是把入口收起来 —— 记录、分类、卡里的余额一条都不动，
	 * 再打开就全回来了。这一页也是以后分免费/付费的落点：标签上的「付费」
	 * 直接来自 modules.ts 的登记表。
	 */
	private renderModules(body: HTMLElement): void {
		body.createEl("p", {
			cls: "setting-item-description",
			text: t("只控制「界面里出不出现」，不动任何数据。关掉的模块，记录仍然留在账本里，重新打开就回来。")
		});

		const groups: { key: ModuleGroup; title: string; note: string }[] = [
			{ key: "daily", title: "记账", note: "每天要用的，建议都开着。" },
			{ key: "review", title: "看账", note: "翻旧账、找规律时用。" },
			{ key: "pro", title: "重度工具", note: "记账之外的专项：预算、订阅、摊销、比价、报销。" },
			{ key: "extra", title: "扩展", note: "要和别的插件配合才用得上。" }
		];

		for (const g of groups) {
			const mods = MODULES.filter((m) => m.group === g.key);
			if (!mods.length) continue;
			new Setting(body).setName(t(g.title)).setHeading();
			body.createEl("p", { cls: "setting-item-description", text: t(g.note) });
			const wrap = el("div", { cls: "lg-mod-list" });
			for (const m of mods) wrap.appendChild(this.moduleCard(m));
			body.appendChild(wrap);
		}
	}

	private moduleCard(m: ModuleDef): HTMLElement {
		const on = this.plugin.moduleOn(m.id);
		const card = el("div", { cls: "lg-mod-card" + (on ? " is-on" : "") });

		const setting = new Setting(card);
		const name = setting.setName(t(m.label)).setDesc(t(m.desc));

		// 名字后面挂两个小牌：付费标识 + 不可关闭说明
		const head = name.nameEl;
		const badge = el("span", { cls: "lg-mod-badge" + (m.tier === "paid" ? " is-paid" : ""), text: m.tier === "paid" ? t("付费") : t("免费") });
		head.appendChild(badge);
		if (m.locked) head.appendChild(el("span", { cls: "lg-mod-badge is-core", text: t("核心") }));

		setting.addToggle((toggle) => {
			toggle.setValue(on);
			if (m.locked) {
				toggle.setDisabled(true);
				toggle.toggleEl.setAttribute("title", t("这一页就是账本本身，关不掉"));
				return;
			}
			toggle.onChange(async (value) => {
				await this.plugin.setModule(m.id, value);
				card.toggleClass("is-on", value);
			});
		});

		return card;
	}

	/** 「关于」页：版本、数据在哪、出了事去哪找。不放广告，不放二维码 */
	private renderAbout(body: HTMLElement): void {
		const version = this.plugin.manifest?.version || "";
		new Setting(body).setName(t("Ledgerbook")).setDesc(`v${version}`).setHeading();

		body.createEl("p", {
			cls: "setting-item-description",
			text: t("一本用 Markdown 存的私人账本：记一笔、看月度、算大件摊下来每天多少钱。数据全部在你自己库里，插件不联网、不上传、不埋点。")
		});

		new Setting(body).setName(t("数据存在哪")).setDesc(this.plugin.settings.dataPath).addButton((btn) =>
			btn.setButtonText(t("打开")).onClick(() => {
				this.app.workspace.openLinkText(this.plugin.settings.dataPath, "", false);
			})
		);

		new Setting(body)
			.setName(t("数据格式"))
			.setDesc(t("一个 Markdown 文件，正文里一个 JSON 代码块，一条记录一行。所以能 git diff、能同步盘、能被别的脚本读。"));

		new Setting(body)
			.setName(t("查看源码 / 反馈"))
			.setDesc(t("github.com/Vinsonjing/ledgerbook"))
			.addButton((btn) =>
				btn.setButtonText(t("打开仓库")).onClick(() => {
					window.open("https://github.com/Vinsonjing/ledgerbook", "_blank");
				})
			);

		const stats = this.plugin.store?.data;
		if (stats) {
			const box = el("div", { cls: "lg-set-stats" });
			box.setText(
				t("当前：{n} 笔记录 · {c} 个分类 · {p} 个大件", {
					n: stats.entries.length,
					c: stats.categories.length,
					p: (stats.services || []).length
				})
			);
			body.appendChild(box);
		}
	}

	/**
	 * 「作者」页：我是谁、在做什么、去哪找我、怎么支持。
	 *
	 * 原则是「不推销」：不弹窗、不打扰、不放在首屏，只在设置里留一页，
	 * 想看的人自己点进来。收款码也是同理 —— 放在最下面，写清楚自愿。
	 */
	private renderMaker(body: HTMLElement): void {
		const wrap = el("div", { cls: "lg-maker" });

		// 头像位不放照片，用首字母做标记：换风格时不用换图
		const hero = el("div", { cls: "lg-maker-hero" });
		hero.appendChild(el("div", { cls: "lg-maker-mark", text: MAKER.name.slice(0, 1) }));
		hero.appendChild(el("div", { cls: "lg-maker-name", text: MAKER.name }));
		hero.appendChild(el("div", { cls: "lg-maker-role", text: t(MAKER.role) }));
		hero.appendChild(el("div", { cls: "lg-maker-line", text: t(MAKER.tagline) }));
		wrap.appendChild(hero);

		const section = (title: string): HTMLElement => {
			const sec = el("div", { cls: "lg-maker-sec" });
			const pill = el("div", { cls: "lg-maker-pill" });
			pill.appendChild(el("span", { text: t(title) }));
			sec.appendChild(pill);
			wrap.appendChild(sec);
			return sec;
		};

		// 我在做：列出自己的作品，本插件排第一
		const works = section("我在做");
		for (const w of MAKER.works) {
			const row = el("div", { cls: "lg-maker-work" });
			row.appendChild(el("span", { cls: "lg-maker-work-name", text: w.name }));
			row.appendChild(el("span", { cls: "lg-maker-work-desc", text: t(w.desc) }));
			works.appendChild(row);
		}

		// 关注我：公众号
		const follow = section("关注我");
		for (const f of MAKER.follow) {
			const row = el("div", { cls: "lg-maker-work" });
			row.appendChild(el("span", { cls: "lg-maker-work-name", text: f.value }));
			row.appendChild(el("span", { cls: "lg-maker-work-desc", text: t(f.desc) }));
			follow.appendChild(row);
		}

		// 联系我：账号 + 一键复制，GitHub 直接开页面
		const contact = section("联系我");
		const list = el("div", { cls: "lg-maker-list" });
		for (const c of MAKER.contacts) {
			const row = el("div", { cls: "lg-maker-row" });
			row.appendChild(el("span", { cls: "lg-maker-row-k", text: t(c.label) }));
			const val = el("span", { cls: "lg-maker-row-v", text: c.value });
			val.setAttribute("title", c.value);
			row.appendChild(val);
			const btns = el("span", { cls: "lg-maker-row-btns" });
			if (c.copy) {
				const btn = iconBtn("copy", t("复制"), async () => {
					try {
						await navigator.clipboard.writeText(c.value);
						new Notice(t("已复制：{v}", { v: c.value }));
					} catch {
						new Notice(t("复制失败，请手动选中复制"));
					}
				});
				btns.appendChild(btn);
			}
			if (c.url) {
				btns.appendChild(iconBtn("external-link", t("打开"), () => window.open(c.url, "_blank")));
			}
			row.appendChild(btns);
			list.appendChild(row);
		}
		contact.appendChild(list);

		// 支持开发：写清楚是自愿，别搞得像付费墙
		const support = section("支持开发");
		support.appendChild(
			el("div", {
				cls: "lg-maker-note",
				text: t("插件是免费的，日常记账这部分不会变成收费的。如果你觉得它省了你的时间，可以请我喝杯咖啡；不请也完全没关系，用得顺手就是最好的回报。")
			})
		);
		const qrs = el("div", { cls: "lg-maker-qrs" });
		(
			[
				["支付宝", QR_ALIPAY, "alipay"],
				["微信", QR_WECHAT, "wechat"]
			] as const
		).forEach(([label, src, kind]) => {
			const card = el("div", { cls: "lg-qr is-" + kind });
			const img = el("img", { cls: "lg-qr-img" });
			img.src = src;
			img.alt = t("{p}收款码", { p: t(label) });
			img.draggable = false;
			card.appendChild(img);
			card.appendChild(el("div", { cls: "lg-qr-tag", text: t(label) }));
			qrs.appendChild(card);
		});
		support.appendChild(qrs);
		support.appendChild(
			el("div", {
				cls: "lg-maker-foot",
				text: t("扫之前看一眼收款人：{n}（{a}）。除了这两个码，我不会用任何方式向你要钱。", {
					n: MAKER.name,
					a: MAKER.alias
				})
			})
		);

		body.appendChild(wrap);
	}

	private renderDataSection(containerEl: HTMLElement): void {
		new Setting(containerEl).setName(t("界面")).setHeading();
		new Setting(containerEl)
			.setName(t("界面语言"))
			.setDesc(t("界面语言。跟随 Obsidian 走；英文目前只翻了外壳、首页卡片和记账表单。"))
			.addDropdown((dd) =>
				dd
					.addOption("auto", t("跟随 Obsidian"))
					.addOption("zh", t("中文"))
					.addOption("en", t("English"))
					.setValue(this.plugin.settings.uiLang || "auto")
					.onChange(async (v) => {
						this.plugin.settings.uiLang = v as "auto" | "zh" | "en";
						await this.plugin.savePluginSettings();
						setUiLang(this.plugin.settings.uiLang);
						// 语言一换整页都得重画：已经渲染出去的标题不会自己变
						this.display();
					})
			);

		new Setting(containerEl).setName(t("数据")).setHeading();

		new Setting(containerEl)
			.setName(t("数据文件"))
			.setDesc(t("账本存放在 vault 里的相对路径，切换后会读取新文件（不会删除旧文件）。改完按回车或点别处生效。"))
			.addText((text) => {
				text.setPlaceholder(t("Ledgerbook/Ledger.md")).setValue(this.plugin.settings.dataPath);
				const commit = async () => {
					const next = text.getValue().trim();
					if (!next || next === this.plugin.settings.dataPath) return;
					await this.plugin.changeDataPath(next);
					new Notice("已切换数据文件");
				};
				text.inputEl.addEventListener("blur", () => void commit());
				text.inputEl.addEventListener("keydown", (ev) => {
					if (ev.key === "Enter") {
						ev.preventDefault();
						void commit();
					}
				});
			})
			.addExtraButton((btn) =>
				btn
					.setIcon("file-text")
					.setTooltip("打开数据文件")
					.onClick(() => {
						this.app.workspace.openLinkText(this.plugin.settings.dataPath, "", false);
					})
			);

		new Setting(containerEl)
			.setName(t("每天自动备份"))
			.setDesc(t("每天第一次写入前留一份 账本备份-*.md，最多保留 12 份。"))
			.addToggle((toggle) =>
				toggle.setValue(this.plugin.settings.autoBackup).onChange(async (value) => {
					this.plugin.settings.autoBackup = value;
					await this.plugin.savePluginSettings();
				})
			);

		new Setting(containerEl)
			.setName(t("备份放在哪"))
			.setDesc(t("留空就跟账本放一起。建议单独一个文件夹，数据归数据、历史归历史，翻起来不打架。"))
			.addText((text) => {
				text.setPlaceholder(t("Ledgerbook/_backups")).setValue(this.plugin.settings.backupFolder || "");
				const commit = async () => {
					const next = text.getValue().trim();
					if (next === (this.plugin.settings.backupFolder || "")) return;
					this.plugin.settings.backupFolder = next;
					await this.plugin.savePluginSettings();
				};
				text.inputEl.addEventListener("blur", () => void commit());
				text.inputEl.addEventListener("keydown", (ev) => {
					if (ev.key === "Enter") {
						ev.preventDefault();
						void commit();
					}
				});
			});

		new Setting(containerEl)
			.setName(t("立即备份"))
			.setDesc(t("手动生成一份当前账本的快照。"))
			.addButton((btn) =>
				btn.setButtonText("备份").onClick(async () => {
					const path = await this.plugin.store.backup("手动");
					new Notice(path ? `已备份到 ${path}` : "备份失败");
				})
			);
	}

	private renderPrefsSection(containerEl: HTMLElement): void {
		const s = this.plugin.store.data.settings;
		new Setting(containerEl).setName(t("记账")).setHeading();

		new Setting(containerEl)
			.setName(t("货币符号"))
			.setDesc(t("显示在金额前面，比如 ¥ 或 $。"))
			.addText((text) =>
				text.setValue(s.currency).onChange((v) => {
					s.currency = v.trim() || "¥";
					this.debounced(() => {
						this.plugin.store.notify();
						this.plugin.store.save();
					});
				})
			);

		new Setting(containerEl)
			.setName(t("每周从哪天开始"))
			.setDesc(t("影响日历表头和记账弹窗里的本周日期条。"))
			.addDropdown((dd) =>
				dd
					.addOption("1", t("周一"))
					.addOption("0", t("周日"))
					.setValue(String(s.weekStart))
					.onChange((v) => {
						s.weekStart = v === "0" ? 0 : 1;
						this.plugin.store.notify();
						this.plugin.store.save();
					})
			);

		new Setting(containerEl)
			.setName(t("默认月预算"))
			.setDesc(t("0 表示不设预算。某个月想单独设，可以在月视图点「预算」按钮。"))
			.addText((text) =>
				text.setValue(s.defaultBudget ? String(s.defaultBudget) : "").onChange((v) => {
					const n = Number.parseFloat(v);
					s.defaultBudget = Number.isFinite(n) && n > 0 ? n : 0;
					this.debounced(() => {
						this.plugin.store.notify();
						this.plugin.store.save();
					});
				})
			);

		new Setting(containerEl)
			.setName(t("出差补贴 / 天"))
			.setDesc(t("新建报销单时带出来的默认标准，按自然日算。某一段想单独改，在单子里改就行。"))
			.addText((text) =>
				text.setValue(String(s.travelPerDay || 180)).onChange((v) => {
					const n = Number.parseFloat(v);
					s.travelPerDay = Number.isFinite(n) && n >= 0 ? n : 180;
					this.debounced(() => {
						this.plugin.store.notify();
						this.plugin.store.save();
					});
				})
			);

		new Setting(containerEl)
			.setName(t("小数位"))
			.setDesc(t("金额展示保留几位小数。"))
			.addDropdown((dd) =>
				dd
					.addOption("0", t("0 位"))
					.addOption("1", t("1 位"))
					.addOption("2", t("2 位"))
					.setValue(String(s.decimal))
					.onChange((v) => {
						s.decimal = Number(v);
						this.plugin.store.notify();
						this.plugin.store.save();
					})
			);

		new Setting(containerEl)
			.setName(t("日历里显示收入"))
			.setDesc(t("关闭后月历只显示支出，收入仍然计入汇总。"))
			.addToggle((t) =>
				t.setValue(s.showIncomeInCalendar).onChange((v) => {
					s.showIncomeInCalendar = v;
					this.plugin.store.notify();
					this.plugin.store.save();
				})
			);

		new Setting(containerEl)
			.setName(t("高亮超日均的日期"))
			.setDesc(t("某天支出超过「月预算 ÷ 当月天数」时，把当天合计标红。"))
			.addToggle((t) =>
				t.setValue(s.dailyBudgetHint).onChange((v) => {
					s.dailyBudgetHint = v;
					this.plugin.store.notify();
					this.plugin.store.save();
				})
			);
	}

	/**
	 * 分类只剩入口，不再是设置项。
	 *
	 * 名字、颜色、图标、单位、排序、停用、并入、删除全在浮层里 ——
	 * 和记账弹窗里那把铅笔是同一个界面，学一次就够。
	 */
	private renderTaxonomySection(containerEl: HTMLElement): void {
		new Setting(containerEl).setName(t("分类与单位")).setHeading();

		const link = (name: string, desc: string, open: () => void): void => {
			new Setting(containerEl)
				.setName(name)
				.setDesc(desc)
				.addButton((btn) => btn.setButtonText(t("管理")).onClick(open));
		};

		link(t("支出分类"), t("记账时点「支出分类」右边的「管理」，就能改名、换色、停用；这一页适合批量收拾和调整顺序。"), () =>
			new CategoryManagerModal(this.app, this.plugin, { kind: "expense" }).open()
		);
		link(t("收入分类"), t("「计入总额」在这里改 —— 勾上之后，这类收入会拿去抵当月超支。"), () =>
			new CategoryManagerModal(this.app, this.plugin, { kind: "income" }).open()
		);
		link(t("物品分类"), t("单位决定物品页怎么比价：同类同单位才比得了。"), () =>
			new CategoryManagerModal(this.app, this.plugin, { goods: true }).open()
		);
	}

	private renderCategories(containerEl: HTMLElement): void {
		const store = this.plugin.store;
		new Setting(containerEl).setName(t("收支分类")).setHeading();
		containerEl.createEl("p", {
			cls: "setting-item-description",
			text: "分类决定颜色和图标，改名会自动同步到所有历史记录。收入分类可以标成「计入总额」：里面的钱会拿去抵超支（默认只打开了「兼职」）。"
		});

		(["expense", "income"] as Kind[]).forEach((kind) => {
			const block = el("div", { cls: "lg-set-block" });
			block.appendChild(el("div", { cls: "lg-set-sub", text: kind === "expense" ? "支出分类" : "收入分类" }));

			const list = el("div", { cls: "lg-set-list" });
			store.categoriesOf(kind, true).forEach((cat) => {
				const row = el("div", { cls: "lg-set-row" });

				const ico = el("button", {
					cls: "lg-set-ico" + (cat.icon ? "" : " is-empty"),
					attr: { type: "button", title: cat.icon ? "换图标" : "给这个分类挑个图标" },
					text: cat.icon || "＋"
				});
				ico.addEventListener("click", (ev) => {
					ev.preventDefault();
					openIconPicker(ico, cat.icon || "", (icon) => {
						store.updateCategory(cat.id, { icon: icon || undefined });
						this.display();
					});
				});

				const color = el("input", { cls: "lg-set-color", attr: { type: "color", title: "颜色" } });
				color.value = cat.color;
				color.addEventListener("change", () => store.updateCategory(cat.id, { color: color.value }));

				const name = el("input", { cls: "lg-input lg-set-name", attr: { type: "text" } });
				name.value = cat.name;
				name.addEventListener("change", () => {
					const v = name.value.trim();
					if (!v) {
						name.value = cat.name;
						return;
					}
					store.updateCategory(cat.id, { name: v });
				});

				const count = store.countEntriesOfCategory(cat.id);
				const meta = el("span", { cls: "lg-set-count" + (cat.archived ? " is-archived" : ""), text: cat.archived ? `已停用 · ${count} 笔` : `${count} 笔` });

				const arch = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: cat.archived ? "恢复启用" : "停用" });
				arch.addEventListener("click", () => {
					store.updateCategory(cat.id, { archived: !cat.archived });
					this.display();
				});

				const del = iconBtn(
					"trash-2",
					"删除分类",
					() => {
						if (count > 0) {
							new Notice(`「${cat.name}」下有 ${count} 笔记录，不能直接删除。先用「迁移」把记录挪走，或者改为停用。`);
							return;
						}
						new ConfirmModal(this.app, {
							title: "删除分类",
							message: `确定删除「${cat.name}」吗？`,
							onConfirm: () => {
								store.deleteCategory(cat.id);
								this.display();
							}
						}).open();
					},
					"lg-icon-btn lg-icon-btn-sm"
				);

				row.appendChild(ico);
				row.appendChild(color);
				row.appendChild(name);
				row.appendChild(meta);
				// 收入分类才有「计入总额」这一说：支出分类不产生收入，工资也不该拿来抵超支
				if (cat.kind === "income") {
					const pool = el("button", {
						cls: "lg-link-btn lg-pool-toggle" + (cat.extra ? " is-on" : ""),
						attr: {
							type: "button",
							title: "这个分类的收入算进年度预算池 —— 花超了的月份能靠它抵回来。工资别打开"
						},
						text: cat.extra ? "计入总额 ✓" : "计入总额"
					});
					pool.addEventListener("click", () => {
						// 明确写 true / false：读盘时「没有这个字段」会被当成没设过，又默认打开
						store.updateCategory(cat.id, { extra: !cat.extra });
						this.display();
					});
					row.appendChild(pool);
				}
				if (count > 0) {
					const move = el("button", {
						cls: "lg-link-btn",
						attr: { type: "button", title: "把这个分类下的记录整批挪到另一个分类" },
						text: "迁移"
					});
					move.addEventListener("click", () => {
						new MigrateCategoryModal(this.app, this.plugin, cat, () => this.display()).open();
					});
					row.appendChild(move);
				}
				row.appendChild(arch);
				row.appendChild(del);
				list.appendChild(row);
			});
			block.appendChild(list);

			/* 新增 */
			const addRow = el("div", { cls: "lg-set-row lg-set-add" });
			const newName = el("input", { cls: "lg-input lg-set-name", attr: { type: "text", placeholder: "新分类名称" } });
			const newColor = el("input", { cls: "lg-set-color", attr: { type: "color" } });
			newColor.value = "#8FA6C0";
			const addBtn = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: "添加分类" });
			const commit = () => {
				const v = newName.value.trim();
				if (!v) return;
				store.addCategory(v, kind, newColor.value);
				this.display();
			};
			addBtn.addEventListener("click", commit);
			newName.addEventListener("keydown", (ev) => {
				if (ev.key === "Enter") commit();
			});
			addRow.appendChild(newColor);
			addRow.appendChild(newName);
			addRow.appendChild(addBtn);
			block.appendChild(addRow);

			containerEl.appendChild(block);
		});
	}

	/** 物品分类和收支分类是两套：只给「物品」页归类，不进账本统计 */
	private renderGoodsCategories(containerEl: HTMLElement): void {
		const store = this.plugin.store;
		new Setting(containerEl).setName(t("物品分类")).setHeading();
		containerEl.createEl("p", {
			cls: "setting-item-description",
			text: "给「物品」页归类：宠物、护肤、日用、食品…… 和上面的收支分类互不影响。每类带一个计价单位（猫粮按 g、水乳按 ml、纸巾按包）—— 同类同单位才比得了，记物品时单位就锁成这里的。改名会同步到已有记录；删掉分类时，它下面的物品会变回「未分类」，记录本身不删。"
		});

		const block = el("div", { cls: "lg-set-block" });
		block.appendChild(el("div", { cls: "lg-set-sub", text: "物品分类" }));

		const list = el("div", { cls: "lg-set-list" });
		if (!store.goodsCategoriesOf(true).length) {
			list.appendChild(el("div", { cls: "lg-field-note", text: "还没有分类。在下面起个名字就能加，比如「宠物」「护肤」「日用」。" }));
		}

		store.goodsCategoriesOf(true).forEach((cat) => {
			const row = el("div", { cls: "lg-set-row" });

			const ico = el("button", {
				cls: "lg-set-ico" + (cat.icon ? "" : " is-empty"),
				attr: { type: "button", title: cat.icon ? "换图标" : "给这个分类挑个图标" },
				text: cat.icon || "＋"
			});
			ico.addEventListener("click", (ev) => {
				ev.preventDefault();
				openIconPicker(ico, cat.icon || "", (icon) => {
					store.updateGoodsCategory(cat.id, { icon: icon || undefined });
					this.display();
				});
			});

			const color = el("input", { cls: "lg-set-color", attr: { type: "color", title: "颜色" } });
			color.value = cat.color;
			color.addEventListener("change", () => store.updateGoodsCategory(cat.id, { color: color.value }));

			const name = el("input", { cls: "lg-input lg-set-name", attr: { type: "text" } });
			name.value = cat.name;
			name.addEventListener("change", () => {
				const v = name.value.trim();
				if (!v) {
					name.value = cat.name;
					return;
				}
				store.updateGoodsCategory(cat.id, { name: v });
			});

			// 单位是分类的属性：同类的东西只按这个单位比，记物品时不给改
			const unit = el("input", {
				cls: "lg-input lg-set-unit",
				attr: { type: "text", placeholder: "单位（g / ml / 包）", autocomplete: "off" }
			});
			unit.value = cat.unit || "";
			unit.addEventListener("change", () => {
				store.updateGoodsCategory(cat.id, { unit: unit.value.trim() || undefined });
			});

			const count = store.countGoodsOfCategory(cat.id);
			const meta = el("span", {
				cls: "lg-set-count" + (cat.archived ? " is-archived" : ""),
				text: cat.archived ? `已停用 · ${count} 次` : `${count} 次`
			});

			const arch = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: cat.archived ? "恢复启用" : "停用" });
			arch.addEventListener("click", () => {
				store.updateGoodsCategory(cat.id, { archived: !cat.archived });
				this.display();
			});

			const del = iconBtn(
				"trash-2",
				"删除分类",
				() => {
					new ConfirmModal(this.app, {
						title: "删除物品分类",
						message: count
							? `确定删除「${cat.name}」吗？它下面的 ${count} 次记录会变回「未分类」，记录本身不会删。`
							: `确定删除「${cat.name}」吗？`,
						confirmText: "删除",
						onConfirm: () => {
							const n = store.deleteGoodsCategory(cat.id);
							new Notice(n ? `已删除，${n} 次记录变回未分类` : "已删除");
							this.display();
						}
					}).open();
				},
				"lg-icon-btn lg-icon-btn-sm"
			);

			row.appendChild(ico);
			row.appendChild(color);
			row.appendChild(name);
			row.appendChild(unit);
			row.appendChild(meta);
			row.appendChild(arch);
			row.appendChild(del);
			list.appendChild(row);
		});
		block.appendChild(list);

		const addRow = el("div", { cls: "lg-set-row lg-set-add" });
		const newName = el("input", { cls: "lg-input lg-set-name", attr: { type: "text", placeholder: "新分类名称（宠物 / 护肤 / 日用）" } });
		const newUnit = el("input", { cls: "lg-input lg-set-unit", attr: { type: "text", placeholder: "单位（g / ml）", autocomplete: "off" } });
		const newColor = el("input", { cls: "lg-set-color", attr: { type: "color" } });
		newColor.value = "#8FA6C0";
		const addBtn = el("button", { cls: "lg-btn lg-btn-ghost", attr: { type: "button" }, text: "添加分类" });
		const commit = () => {
			const v = newName.value.trim();
			if (!v) return;
			store.addGoodsCategory(v, newColor.value, undefined, newUnit.value);
			this.display();
		};
		addBtn.addEventListener("click", commit);
		newName.addEventListener("keydown", (ev) => {
			if (ev.key === "Enter") commit();
		});
		addRow.appendChild(newColor);
		addRow.appendChild(newName);
		addRow.appendChild(newUnit);
		addRow.appendChild(addBtn);
		block.appendChild(addRow);
		containerEl.appendChild(block);
	}

	private renderDataActions(containerEl: HTMLElement): void {
		const store = this.plugin.store;
		new Setting(containerEl).setName(t("导入与导出")).setHeading();

		new Setting(containerEl)
			.setName(t("从 CSV 导入"))
			.setDesc(t("支持 Notion / Excel 导出的 CSV。需要「日期」和「金额」两列，其余列会自动识别。"))
			.addButton((btn) =>
				btn.setButtonText("选择文件").onClick(() => {
					const input = createEl("input");
					input.type = "file";
					input.accept = ".csv,text/csv,.txt";
					// 必须挂到 DOM 上，Electron 里游离的 input 有时弹不出选择框。
					// 样式走 CSS 类，不写内联 —— 社区指南不允许硬编码样式
					input.className = "lg-file-input";
					document.body.appendChild(input);
					const cleanup = () => window.setTimeout(() => input.remove(), 1000);
					input.addEventListener("change", async () => {
						const file = input.files?.[0];
						if (!file) {
							cleanup();
							return;
						}
						const text = await file.text();
						cleanup();
						this.handleImport(text);
					});
					input.addEventListener("cancel", cleanup);
					input.click();
				})
			)
			.addButton((btn) =>
				btn.setButtonText("粘贴文本").onClick(() => {
					new CsvPasteModal(this.app, (text) => this.handleImport(text)).open();
				})
			);

		new Setting(containerEl)
			.setName(t("导出 CSV"))
			.setDesc(t("导出成表格，方便在 Excel / Numbers 里看。"))
			.addButton((btn) =>
				btn.setButtonText("导出").onClick(async () => {
					const path = await this.writeExport(`账本导出-${fileStamp()}.csv`, toCSV(exportRows(store)));
					if (path) new Notice(`已导出到 ${path}`);
				})
			);

		new Setting(containerEl)
			.setName(t("导出 JSON"))
			.setDesc(t("完整数据结构，可用于迁移或自己写脚本分析。"))
			.addButton((btn) =>
				btn.setButtonText("导出").onClick(async () => {
					const path = await this.writeExport(`账本导出-${fileStamp()}.json`, JSON.stringify(store.data, null, 2));
					if (path) new Notice(`已导出到 ${path}`);
				})
			);

		const stats = el("div", { cls: "lg-set-stats" });
		const total = store.data.entries.reduce((s, e) => s + (e.kind === "expense" ? e.amount : 0), 0);
		stats.setText(`当前账本：${store.data.entries.length} 笔记录 · 累计支出 ${fmtMoney(total, store.data.settings.currency)} · ${store.data.categories.length} 个分类`);
		containerEl.appendChild(stats);

		new Setting(containerEl)
			.setName(t("清空账本"))
			.setDesc(t("删除所有记录、分类和账户设置，恢复成初始模板。操作不可撤销，建议先备份。"))
			.addButton((btn) =>
				btn
					.setButtonText("清空")
					.setWarning()
					.onClick(() => {
						new ConfirmModal(this.app, {
							title: "清空账本",
							message: "所有记录都会被删除，且无法恢复。确定要继续吗？",
							confirmText: "确认清空",
							onConfirm: async () => {
								await store.backup("清空前");
								store.replaceAll(createDefaultData());
								new Notice("账本已清空");
								this.display();
							}
						}).open();
					})
			);
	}

	private handleImport(text: string): void {
		const store = this.plugin.store;
		const preview = previewImport(text, store);
		if (!preview.rows.length) {
			const hint = preview.headers.length ? `识别到的表头：${preview.headers.join(" / ")}` : "文件里没有可用数据";
			const miss = preview.missing.length ? `缺少「${preview.missing.join("、")}」列。` : "";
			new Notice(`没有解析到记录。${miss}${hint}`, 10000);
			// 一行都没成，但知道卡在哪几行 —— 直接摊开给用户看
			if (preview.skipped > 0) new SkippedRowsModal(this.app, preview.skippedRows, preview.skipped).open();
			return;
		}
		const cur = store.data.settings.currency;
		const dec = store.data.settings.decimal;
		const mapText = Object.entries(preview.mapping)
			.filter(([, v]) => v)
			.map(([k, v]) => `${MAP_LABEL[k] || k}←${v}`)
			.join(" · ");
		const rangeText = preview.range ? `${preview.range[0].slice(0, 7)} ~ ${preview.range[1].slice(0, 7)}` : "";
		const catNames = [...new Set(preview.rows.map((r) => r.categoryName).filter(Boolean))];
		const sums = [
			preview.total > 0 ? `支出合计 ${fmtMoney(preview.total, cur, dec)}` : "",
			preview.incomeTotal > 0 ? `收入合计 ${fmtMoney(preview.incomeTotal, cur, dec)}` : ""
		].filter(Boolean);
		const pureIncome = preview.incomeTotal > 0 && preview.total === 0;
		const lines = [
			`解析到 ${preview.rows.length} 条记录${rangeText ? `，时间跨度 ${rangeText}` : ""}${sums.length ? `，其中${sums.join("，")}` : ""}。`,
			pureIncome ? "这份文件整份按「收入」导入，日期只保留到月份（收入不记到天）。" : "",
			`列对应：${mapText}`,
			catNames.length ? `分类：${catNames.slice(0, 10).join("、")}${catNames.length > 10 ? ` 等 ${catNames.length} 个` : ""}` : "",
			preview.skipped ? `有 ${preview.skipped} 行读不出日期或金额，会被跳过（点左下「查看这 ${preview.skipped} 行」可以逐条核对）。` : "",
			preview.unknownCategories.length ? `会新建 ${preview.unknownCategories.length} 个分类：${preview.unknownCategories.slice(0, 6).map((u) => u.name).join("、")}${preview.unknownCategories.length > 6 ? "…" : ""}` : "",
			"记录会追加到现有账本，重复的（日期+金额+备注相同）会自动跳过。"
		].filter(Boolean);

		new ConfirmModal(this.app, {
			title: "导入确认",
			message: lines.join("\n"),
			confirmText: "开始导入",
			danger: false,
			extraAction:
				preview.skipped > 0
					? {
							text: `查看这 ${preview.skipped} 行`,
							onClick: () => new SkippedRowsModal(this.app, preview.skippedRows, preview.skipped).open()
						}
					: undefined,
			onConfirm: async () => {
				// 导入前先留一份，导错了能退回去
				await store.backup("导入前");
				const created = new Map<string, string>();
				preview.unknownCategories.forEach((u) => {
					const existing = store.data.categories.find((c) => c.kind === u.kind && c.name === u.name);
					const cat = existing || store.addCategory(u.name, u.kind);
					created.set(`${u.kind}|${u.name}`, cat.id);
				});

				const seen = new Set(store.data.entries.map((e) => `${e.date}|${e.amount}|${e.kind}|${e.note}`));
				let dup = 0;
				const entries: EntryInput[] = [];
				for (const r of preview.rows) {
					const key = `${r.date}|${r.amount}|${r.kind}|${r.note}`;
					if (seen.has(key)) {
						dup++;
						continue;
					}
					seen.add(key);
					const cat =
						created.get(`${r.kind}|${r.categoryName}`) ||
						store.data.categories.find((c) => c.kind === r.kind && c.name === r.categoryName)?.id ||
						store.categoriesOf(r.kind)[0]?.id;
					if (!cat) continue;
					entries.push({ kind: r.kind, amount: r.amount, date: r.date, categoryId: cat, note: r.note, memo: r.memo });
				}
				const n = store.addMany(entries);
				new Notice(`已导入 ${n} 条记录${dup ? `，跳过 ${dup} 条重复` : ""}`);
				this.display();
			}
		}).open();
	}

	private async writeExport(name: string, content: string): Promise<string | null> {
		const folder = this.plugin.settings.dataPath.split("/").slice(0, -1).join("/");
		const path = normalizePath(folder ? `${folder}/${name}` : name);
		try {
			const existing = this.app.vault.getAbstractFileByPath(path);
			if (existing instanceof TFile) await this.app.vault.modify(existing, content);
			else await this.app.vault.create(path, content);
			return path;
		} catch (err) {
			console.error(err);
			new Notice("导出失败");
			return null;
		}
	}
}


