import { App, Notice, PluginSettingTab, Setting, TFile, normalizePath, setIcon } from "obsidian";
import type { SettingDefinitionItem } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { EntryInput } from "../store";
import type { ActivityKind, Kind } from "../types";
import { MODULES, moduleOn } from "../modules";
import { PRICE_ALL } from "../license";
import { actionCanUse, uiCanUse } from "../paid-lock";
import type { ModuleDef, ModuleGroup } from "../modules";
import { previewImport } from "../csv";
import { ACTIVITY_KIND_LABEL } from "../defaults";
import { fmtMoney, todayISO } from "../utils";
import { clear, el, iconBtn } from "./dom";
import { setUiLang, t } from "../i18n";
import { ConfirmModal } from "./modals";
import { SkippedRowsModal } from "./skipped-modal";
import { MigrateCategoryModal } from "./migrate-modal";
import { openIconPicker } from "./icon-picker";
import { QR_ALIPAY, QR_WECHAT } from "./maker-assets";
import { generalSpec, renderGeneral } from "./settings-general";

/**
 * 作者页上所有对外身份信息集中在这里 —— 换名字、换账号、换码都不用翻界面代码。
 * 名字定了就改这一处，GitHub / README / 商店页跟着统一。
 */
const MAKER = {
	name: "Cieu",
	brand: "粥记",
	alias: "CieuDziengx",
	role: "粥记 · 一个人的工具箱",
	works: [
		{ name: "Ledgerbook", desc: "Obsidian 记账插件" },
		{ name: "生活大盘", desc: "Obsidian 一屏总览" }
	],
	follow: [{ name: "今日喝什么粥", channels: ["公众号", "小红书", "B站"] }],
	contacts: [
		{ label: "小红书", value: "今日喝什么粥", copy: true, url: "" },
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
	private activeTab: "general" | "modules" | "about" = "general";

	constructor(app: App, public readonly plugin: FinanceLedgerPlugin) {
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

		// 设置页不放插件名当大标题：Obsidian 的指南要求分区用 setHeading()，
		// 顶级标题只在有多个分区时才加，而且别写插件名
		body.createEl("p", {
			cls: "setting-item-description",
			text: t("按日记录支出、按月记录收入，自动汇总月/年开销。所有数据保存在下面这个 Markdown 文件里，可以直接备份、同步、diff。分类、单位这类东西也能在记账弹窗里就地改，这里只是批量管理台。")
		});

		// 常规页的每一项都写在 settings-general.ts 的同一张表里，
		// 这张表同时供 1.13 的声明式回退口和这里的 classic 渲染使用
		renderGeneral(this, body);
	}

	/** 1.13+ 有 update()，老版本没有；统一从这里走 */
	refresh(): void {
		const maybe = this as unknown as { update?: () => void };
		if (typeof maybe.update === "function") maybe.update();
		else this.display();
	}


	/** 顶上三个胶囊 tab：常规 / 模块 / 关于。只重画 body，不重开设置页 */
	private renderTabs(containerEl: HTMLElement): void {
		const bar = el("div", { cls: "lg-set-tabs" });
		(
			[
				["general", "常规", "sliders-horizontal"],
				["modules", "模块", "layout-grid"],
				["about", "关于", "info"]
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
	 * 再打开就全回来了。这一页只管「显不显示」，收不收费看授权，不在这里分。
	 */
	renderModules(body: HTMLElement): void {
		body.createEl("p", {
			cls: "setting-item-description",
			text: t("只控制「界面里出不出现」，不动任何数据。关掉的模块，记录仍然留在账本里，重新打开就回来。带「进阶」标的模块要授权码才能打开。")
		});

		// 五张卡共用一个价：不再逐张写「¥2」，否则用户要在「买哪个」上做一次
		// 比钱更贵的决策。这里写一次全包价，卡上只留「进阶」两个字
		const acc = this.plugin.access();
		const lockedCount = MODULES.filter((m) => m.paid === true && !actionCanUse(m.id, this.plugin)).length;
		if (lockedCount > 0) {
			const bar = el("div", { cls: "lg-price-bar" });
			bar.appendChild(
				el("div", {
					cls: "lg-price-text",
					text: t("五个进阶模块 ¥{p}：预算、订阅/储值卡、大件摊销、物品比价、出差报销 —— 一次买断，不订阅，以后更新都包含。", { p: String(PRICE_ALL) })
				})
			);
			const go = el("button", { cls: "lg-btn lg-btn-primary", attr: { type: "button" }, text: t("¥{p} 全包解锁", { p: String(PRICE_ALL) }) });
			go.addEventListener("click", () => {
				this.activeTab = "general";
				this.display();
			});
			bar.appendChild(go);
			body.appendChild(bar);
		}

		const groups: { key: ModuleGroup; title: string; note: string }[] = [
			{ key: "daily", title: "记账", note: "每天要用的，建议都开着。" },
			{ key: "review", title: "看账", note: "翻旧账、找规律时用。" },
			{ key: "pro", title: "重度工具", note: "记账之外的专项：预算、订阅、摊销、比价、报销。" }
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
		// 开关状态看用户自己的偏好；进阶模块没解锁时另外画成「未解锁」
		const pref = moduleOn(this.plugin.settings.modules, m.id);
		const acc = this.plugin.access();
		// 逐模块判：单独买一个的码只该点亮那一个
		const entitled = m.paid === true ? actionCanUse(m.id, this.plugin) : true;
		const lockedPaid = m.paid === true && !entitled;
		const on = lockedPaid ? false : pref;
		const card = el("div", { cls: "lg-mod-card" + (on ? " is-on" : "") + (lockedPaid ? " is-locked" : "") });

		const setting = new Setting(card);
		const name = setting.setName(t(m.label)).setDesc(t(m.desc));

		const head = name.nameEl;
		if (m.locked) head.appendChild(el("span", { cls: "lg-mod-badge is-core", text: t("核心") }));
		else if (m.paid) {
			// 卡上只写「进阶」，价格统一写在上面那条 —— 五张卡各写一遍「¥6.6」，
			// 看着像要买五次
			head.appendChild(
				el("span", {
					cls: "lg-mod-badge is-paid" + (entitled ? " is-on" : ""),
					text: entitled ? t("进阶 · 已解锁") : t("进阶")
				})
			);
		}

		setting.addToggle((toggle) => {
			toggle.setValue(on);
			if (m.locked) {
				toggle.setDisabled(true);
				toggle.toggleEl.setAttribute("title", t("这一页就是账本本身，关不掉"));
				return;
			}
			if (lockedPaid) {
				toggle.setDisabled(true);
				toggle.toggleEl.setAttribute("title", t("进阶模块：填上授权码就能打开"));
				return;
			}
			toggle.onChange(async (value) => {
				await this.plugin.setModule(m.id, value);
				card.toggleClass("is-on", value);
			});
		});

		if (lockedPaid) {
			setting.addButton((btn) =>
				btn
					.setButtonText(t("¥{p} 全包解锁", { p: String(PRICE_ALL) }))
					.setCta()
					.onClick(() => {
						this.activeTab = "general";
						this.display();
					})
			);
		}

		return card;
	}

	/** 「关于」页：只讲这个插件背后的人。版本、数据路径这些归 Obsidian 的插件列表和「常规」页管 */
	renderAbout(body: HTMLElement): void {
		this.renderMaker(body);
	}

	/**
	 * 「作者」页：我是谁、在做什么、去哪找我、怎么支持。
	 *
	 * 原则是「不推销」：不弹窗、不打扰、不放在首屏，只在设置里留一页，
	 * 想看的人自己点进来。收款码也是同理 —— 放在最下面，写清楚自愿。
	 */
	renderMaker(body: HTMLElement): void {
		const wrap = el("div", { cls: "lg-maker" });

		// 头像位不放照片，用品牌首字做标记：换风格时不用换图
		const hero = el("div", { cls: "lg-maker-hero" });
		hero.appendChild(el("div", { cls: "lg-maker-mark", text: MAKER.brand.slice(0, 1) }));
		hero.appendChild(el("div", { cls: "lg-maker-name", text: MAKER.name }));
		hero.appendChild(el("div", { cls: "lg-maker-role", text: t(MAKER.role) }));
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

		// 关注我：一个名字 + 一串平台，不写「这个号发什么」那种自夸
		const follow = section("关注我");
		for (const f of MAKER.follow) {
			const row = el("div", { cls: "lg-maker-follow" });
			row.appendChild(el("div", { cls: "lg-maker-follow-name", text: f.name }));
			row.appendChild(
				el("div", { cls: "lg-maker-follow-ch", text: f.channels.map((c) => t(c)).join(" · ") })
			);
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

		// 支持开发：一句话，别搞得像付费墙
		const support = section("支持开发");
		support.appendChild(
			el("div", {
				cls: "lg-maker-note",
				text: t("如果这个插件帮到了你，欢迎请我喝杯咖啡。")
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

		body.appendChild(wrap);
	}

	/**
	 * 声明式设置（Obsidian 1.13+）。
	 *
	 * 这里故意返回空数组 —— 不是没做，是做了之后发现这条路和本插件的设置页冲突：
	 * 1.13 只把 page 渲染成「一行一页、点进去看」的导航列表，插件自己的三个 tab
	 * 就会被替换成三行，打开设置要先点一次才看到内容，页面还被压成一列窄条。
	 *
	 * 空数组是官方留的回退口：定义为空时 Obsidian 照旧调 display()，
	 * 也就是下面那套 tab 界面，宽度和 layout 都由插件自己说了算。
	 * 设置项本来就没有多到需要全局搜索索引的程度，换来的是少一次点击。
	 */
	getSettingDefinitions(): SettingDefinitionItem[] {
		return [];
	}

	getControlValue(key: string): unknown {
		const s = this.plugin.store?.data?.settings;
		switch (key) {
			case "uiLang":
				return this.plugin.settings.uiLang || "auto";
			case "dataPath":
				return this.plugin.settings.dataPath;
			case "autoBackup":
				return Boolean(this.plugin.settings.autoBackup);
			case "backupFolder":
				return this.plugin.settings.backupFolder || "";
			default:
				return s ? (s as unknown as Record<string, unknown>)[key] : undefined;
		}
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		const s = this.plugin.store.data.settings;
		switch (key) {
			case "uiLang": {
				this.plugin.settings.uiLang = (value as "auto" | "zh" | "en") || "auto";
				await this.plugin.savePluginSettings();
				setUiLang(this.plugin.settings.uiLang);
				// 语言一换整页都得重画：已经渲染出去的标题不会自己变
				this.refresh();
				return;
			}
			case "dataPath": {
				const next = String(value ?? "").trim();
				if (!next || next === this.plugin.settings.dataPath) return;
				await this.plugin.changeDataPath(next);
				new Notice(t("已切换数据文件"));
				return;
			}
			case "autoBackup":
				this.plugin.settings.autoBackup = Boolean(value);
				await this.plugin.savePluginSettings();
				return;
			case "backupFolder":
				this.plugin.settings.backupFolder = String(value ?? "").trim();
				await this.plugin.savePluginSettings();
				return;
			case "currency":
				s.currency = String(value ?? "").trim() || "¥";
				break;
			case "weekStart":
				s.weekStart = String(value) === "0" ? 0 : 1;
				break;
			case "decimal":
				s.decimal = Number(value) || 0;
				break;
			case "defaultBudget": {
				const n = Number(value);
				s.defaultBudget = Number.isFinite(n) && n > 0 ? n : 0;
				break;
			}
			case "travelPerDay": {
				const n = Number(value);
				s.travelPerDay = Number.isFinite(n) && n >= 0 ? n : 180;
				break;
			}
			case "showIncomeInCalendar":
				s.showIncomeInCalendar = Boolean(value);
				break;
			case "dailyBudgetHint":
				s.dailyBudgetHint = Boolean(value);
				break;
			default:
				return;
		}
		this.plugin.store.notify();
		await this.plugin.store.save();
	}

	/** 选 CSV 文件：必须挂到 DOM 上，Electron 里游离的 input 有时弹不出选择框 */
	pickCsvFile(): void {
		const input = createEl("input");
		input.type = "file";
		input.accept = ".csv,text/csv,.txt";
		// 样式走 CSS 类，不写内联 —— 社区指南不允许硬编码样式
		input.className = "lg-file-input";
		activeDocument.body.appendChild(input);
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
	}

	handleImport(text: string): void {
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

	async writeExport(name: string, content: string): Promise<string | null> {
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




