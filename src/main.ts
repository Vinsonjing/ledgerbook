import { ItemView, Notice, Plugin, TFile, WorkspaceLeaf } from "obsidian";
import {
	LEGACY_VIEW_TYPES,
	PLUGIN_ICON,
	VIEW_TYPE_GOODS,
	VIEW_TYPE_LIST,
	VIEW_TYPE_MONTH,
	VIEW_TYPE_SAVING,
	VIEW_TYPE_SERVICE,
	VIEW_TYPE_STATS,
	VIEW_TYPE_TRIP,
	VIEW_TYPE_YEAR
} from "./constants";
import { LedgerStore } from "./store";
import type { Entry, Goods, ListFilter, PluginSettings, Project, Trip, Workout } from "./types";
import { fmtMoney, monthLabel, todayISO } from "./utils";
import { EntryModal, EntryModalOptions } from "./ui/modals";
import { LedgerSettingTab } from "./ui/settings-tab";
import { ListView } from "./ui/list-view";
import { MonthView } from "./ui/month-view";
import { SearchModal } from "./ui/search-modal";
import { SavingView } from "./ui/saving-view";
import { ServiceView, GoodsView, GoodsModal, TripPickerModal, TripModal, TripView } from "./advanced";
import type { TripIncomeDraft } from "./advanced";
import { ProjectModal, ProjectPickerModal } from "./ui/project-modal";
import { StatsView } from "./ui/stats-view";
import { setExternalWorkouts } from "./workout-bridge";
import { PERSONAL } from "./personal";
import { setUiLang, t } from "./i18n";
import { YearView } from "./ui/year-view";
import { MODULE_BY_ID, VIEW_MODULE, isPaidModule, moduleOn } from "./modules";
import { LITE } from "./edition";
import { accessState } from "./license";
import { actionCanUse, viewCanUse } from "./paid-lock";
import { clearDemo, hasDemo, seedDemo } from "./demo";

const DEFAULT_PLUGIN_SETTINGS: PluginSettings = {
	// 默认放一个中性的英文路径：社区版的用户多半不是中文用户，
	// 默认路径里带中文会让同步/命令行工具很别扭
	dataPath: "Ledgerbook/Ledger.md",
	autoBackup: true,
	uiLang: "auto",
	licenseKey: "",
		onboarded: false
};

const ALL_VIEWS = [
	VIEW_TYPE_MONTH,
	VIEW_TYPE_YEAR,
	VIEW_TYPE_STATS,
	VIEW_TYPE_LIST,
	VIEW_TYPE_SAVING,
	VIEW_TYPE_GOODS,
	VIEW_TYPE_TRIP,
	VIEW_TYPE_SERVICE
];

export default class FinanceLedgerPlugin extends Plugin {
	store!: LedgerStore;
	settings: PluginSettings = { ...DEFAULT_PLUGIN_SETTINGS };
	/** 设置面板实例：卡片上的铅笔要能直接跳过去 */
	settingTab?: LedgerSettingTab;
	ui = {
		month: todayISO().slice(0, 7),
		year: new Date().getFullYear(),
		list: undefined as ListFilter | undefined
	};

	async onload(): Promise<void> {
		// 三个 id 是三份产物，vault 里可以同时躺着，但能开的只能有一个
		this.settleEditionConflict();
		// 换 id 后设置不会自动跟过来，第一次启动先抄一份
		await this.migrateSettingsFromLite();
		await this.loadPluginSettings();
		// 语言要在任何界面渲染之前定下来：后面所有 t() 都读这个缓存值
		setUiLang(this.settings.uiLang);

		// 先建 store（空数据），真正的读取放到 onLayoutReady 里做
		this.store = new LedgerStore(this.app, this);

		// 视图工厂只写一份，新旧两套 ID 共用 —— 改名后老标签页必须还能被认出来
		const baseFactories: Array<[string, (leaf: WorkspaceLeaf) => ItemView]> = [
			[VIEW_TYPE_MONTH, (leaf) => new MonthView(leaf, this)],
			[VIEW_TYPE_YEAR, (leaf) => new YearView(leaf, this)],
			[VIEW_TYPE_STATS, (leaf) => new StatsView(leaf, this)],
			[VIEW_TYPE_LIST, (leaf) => new ListView(leaf, this)],
			[VIEW_TYPE_SAVING, (leaf) => new SavingView(leaf, this)]
		];
		// 进阶视图整段在 lite 里不存在。这里刻意写成条件数组，而不是
		// 「全量数组 + 运行时 filter」—— 后者会让 esbuild 认为这些类都被引用，
		// 一个字节都摇不掉；写成 `LITE ? [] : [...]`，折叠之后连带依赖一起消失。
		const proFactories: Array<[string, (leaf: WorkspaceLeaf) => ItemView]> = LITE
			? []
			: [
					[VIEW_TYPE_GOODS, (leaf) => new GoodsView(leaf, this)],
					[VIEW_TYPE_TRIP, (leaf) => new TripView(leaf, this)],
					[VIEW_TYPE_SERVICE, (leaf) => new ServiceView(leaf, this)]
				];
		const factories = [...baseFactories, ...proFactories];
		for (const [type, make] of factories) this.registerView(type, make);
		// 旧 ID 也注册一遍：workspace.json 里存的是旧 ID，不注册就还原成一块空白，
		// 等 onLayoutReady 时再把它们换成新 ID。
		for (const [oldType, newType] of Object.entries(LEGACY_VIEW_TYPES)) {
			const make = factories.find(([type]) => type === newType)?.[1];
			if (make) this.registerView(oldType, make);
		}

		this.addRibbonIcon(PLUGIN_ICON, t("财务账本"), () => void this.activateView(VIEW_TYPE_MONTH));

		this.addCommand({ id: "open-ledger", name: t("打开财务账本"), callback: () => void this.activateView(VIEW_TYPE_MONTH) });
		this.addCommand({ id: "open-year", name: t("打开年度汇总"), callback: this.whenOn("year", () => this.activateView(VIEW_TYPE_YEAR)) });
		this.addCommand({ id: "open-list", name: t("打开明细（筛选 / 批量修改）"), callback: this.whenOn("list", () => this.activateView(VIEW_TYPE_LIST)) });
		this.addCommand({ id: "open-saving", name: t("打开储蓄（每月抄一次余额）"), callback: this.whenOn("saving", () => this.activateView(VIEW_TYPE_SAVING)) });

		// lite 版里进阶命令整条不注册：注册了也只会点出一句「去填授权码」，
		// 而那一版根本没有输入框 —— 不如让命令面板里干干净净
		const addAdvanced = (spec: Parameters<FinanceLedgerPlugin["addCommand"]>[0]) => {
			if (!LITE) this.addCommand(spec);
		};
		addAdvanced({ id: "open-service", name: t("打开大件（服役中的耐用品）"), callback: this.whenOn("service", () => this.activateView(VIEW_TYPE_SERVICE)) });
		addAdvanced({ id: "open-goods", name: t("打开物品（比单价）"), callback: this.whenOn("goods", () => this.activateView(VIEW_TYPE_GOODS)) });
		addAdvanced({ id: "open-trip", name: t("打开出差报销单（总览）"), callback: this.whenOn("trip", () => this.activateView(VIEW_TYPE_TRIP)) });
		addAdvanced({ id: "add-trip", name: t("新建出差报销单"), callback: this.whenOn("trip", () => this.openTrip()) });
		addAdvanced({ id: "add-goods", name: t("记一件物品（容量 + 价格）"), callback: this.whenOn("goods", () => this.openGoods()) });
		this.addCommand({ id: "add-entry", name: t("记一笔"), callback: () => this.openEntry({}) });
		this.addCommand({ id: "add-income", name: t("记一笔收入"), callback: () => this.openEntry({ kind: "income" }) });
		this.addCommand({ id: "search-ledger", name: t("搜索账目"), callback: () => this.openSearch() });
		this.addCommand({
			id: "reload-ledger",
			name: t("从磁盘重新读取账本（数据不显示时用）"),
			callback: async () => {
				await this.store.load();
				new Notice(`已重新读取账本：${this.store.data.entries.length} 条记录`);
			}
		});
		this.addCommand({
			id: "backup-ledger",
			name: t("立即备份账本"),
			callback: async () => {
				const path = await this.store.backup("手动");
				new Notice(path ? `已备份到 ${path}` : "没有可备份的内容");
			}
		});

		// 想再看一遍首装那套东西（换电脑、想给买家演示、或者自己把示例删了想找回来）
		this.addCommand({
			id: "replay-guide",
			name: t("重新播放新手指引"),
			callback: async () => {
				this.settings.onboarded = false;
				await this.savePluginSettings();
				await this.activateView(VIEW_TYPE_MONTH);
				this.refreshAllViews();
			}
		});
		this.addCommand({
			id: "seed-demo",
			name: t("塞一版示例数据（每个功能一条）"),
			callback: () => {
				const n = seedDemo(this.store);
				new Notice(`已放进 ${n} 条示例，看完点月视图顶上的「清空示例」就能删干净`);
			}
		});
		this.addCommand({
			id: "clear-demo",
			name: t("清空示例数据（不动真实记录）"),
			callback: () => {
				if (!hasDemo(this.store)) {
					new Notice("账本里没有示例数据");
					return;
				}
				const n = clearDemo(this.store);
				new Notice(`已清掉 ${n} 条示例，真实记录一条没动`);
			}
		});

		this.settingTab = new LedgerSettingTab(this.app, this);
		this.addSettingTab(this.settingTab);

		this.registerEvent(
			this.app.vault.on("modify", (file) => {
				if (!(file instanceof TFile)) return;
				if (this.store.shouldReload(file.path)) void this.store.reloadFromDisk();
			})
		);

		// 训练日志改了打卡，账本的大件单价要跟着变。
		// 插件改名后叫「生活日志」，新旧事件名都听 —— 旧版生活日志发 fit-log:changed，新版两个都发。
		// 只有个人版才听：发行版没有「按活跃天」，用不上打卡，也就不该去挂别人的事件（见 src/personal.ts）
		if (PERSONAL) {
			const ws = this.app.workspace as unknown as { on(name: string, cb: () => void): import("obsidian").EventRef };
			for (const evt of ["life-log:changed", "fit-log:changed"]) {
				this.registerEvent(ws.on(evt, () => this.syncWorkouts()));
			}
		}

		this.app.workspace.onLayoutReady(() => {
			this.migrateLegacyViews();
			void this.bootUp();
		});
	}

	/**
	 * 改名前的视图 ID 是 finance-ledger-*，改名后统一成 ledgerbook-*。
	 * 老标签页如果不换，重开时会变成一块「找不到视图」的空壳，所以在这里原地换掉。
	 * 只换 type，state 原样带过去，滚动位置和筛选都还在。
	 */
	private migrateLegacyViews(): void {
		for (const [oldType, newType] of Object.entries(LEGACY_VIEW_TYPES)) {
			for (const leaf of this.app.workspace.getLeavesOfType(oldType)) {
				const prev = leaf.getViewState();
				void leaf.setViewState({ type: newType, state: prev.state, active: true });
			}
		}
	}

	/**
	 * 等 vault 索引就绪之后再读账本。
	 * 之前是在 onload 里直接 await store.load()，那时 getAbstractFileByPath 可能还查不到文件，
	 * 会被误判成「没有账本」而写一份空的，把几万条记录盖掉（表现为打开后白屏无数据）。
	 */
	private async bootUp(): Promise<void> {
		try {
			await this.store.load();
			this.syncWorkouts();
		} catch (err) {
			console.error("[ledgerbook] 载入账本失败", err);
			new Notice("账本载入失败，请查看开发者控制台");
		}
		await this.firstRun();
	}

	onunload(): void {
		setExternalWorkouts(null);
		if (this.store) void this.store.flush();
	}

	/**
	 * 只读地接上「生活日志」（原训练日志）的打卡。
	 *
	 * 这个口子只服务「按活跃天」一个分母，而那个基准只有个人版才有（见 src/personal.ts）——
	 * 发行版里不读别的插件的 store，也不 import 任何东西，整段摇掉。
	 */
	private syncWorkouts(): void {
		if (!PERSONAL) return;
		try {
			const plugins = (
				this.app as unknown as {
					plugins?: { plugins?: Record<string, { store?: { data?: { workouts?: unknown; migratedFromLedger?: boolean } } }> };
				}
			).plugins?.plugins;
			// 新名字优先，旧 id 兼容
			const fit = plugins?.["life-log"] ?? plugins?.["fit-log"];
			const data = fit?.store?.data;
			if (!data || !Array.isArray(data.workouts)) {
				setExternalWorkouts(null);
				return;
			}
			// fit-log 存的是 paidEntryId，账本读的是 serviceEntryId —— 这里是唯一要做的翻译。
			// 别在 fit-log 里改名（它自己的历史都写好了），也别在账本里硬读 paidEntryId（老账本记录用 serviceEntryId）。
			const raw = data.workouts as Array<Workout & { paidEntryId?: string }>;
			const list = raw.map((w) => {
				if (w.serviceEntryId || !w.paidEntryId) return w;
				return { ...w, serviceEntryId: w.paidEntryId };
			});
			setExternalWorkouts(data.migratedFromLedger === true || list.length > 0 ? list : null);
			this.store.notify();
		} catch (err) {
			console.error("[ledgerbook] 读训练日志失败", err);
			setExternalWorkouts(null);
		}
	}

	private async firstRun(): Promise<void> {
		if (this.settings.lastBackup !== todayISO()) {
			if (this.settings.autoBackup) await this.store.backup("每日");
			this.settings.lastBackup = todayISO();
			await this.savePluginSettings();
		}
		// 顺序要紧：先把示例塞进去，再写 seen —— 塞的时候还要看 seen 是不是第一次
		this.seedDemoOnce();
		if (!this.settings.seen) {
			this.settings.seen = true;
			await this.savePluginSettings();
			await this.activateView(VIEW_TYPE_MONTH);
		}
	}

	/**
	 * 第一次启用、账本还是空的：直接塞一版示例。
	 *
	 * 空日历对着一个「今天还没有记录」的格子，新用户根本不知道这插件能干什么 ——
	 * 示例里每个功能各一条，月视图上有条横幅一键清掉，不污染真账。
	 * 只要账本里已经有东西（哪怕是他自己记的一条），就一概不动。
	 */
	private seedDemoOnce(): void {
		if (this.settings.seen || this.settings.onboarded) return;
		const d = this.store.data;
		if (d.entries.length || d.cards.length || d.services.length || d.trips.length || d.goods.length) return;
		if (hasDemo(this.store)) return;
		const n = seedDemo(this.store);
		console.log(`[ledgerbook] 首装示例数据：${n} 条`);
	}

	/**
	 * 免费版和完整版是两个 id，vault 里能同时装着。
	 * 两边盯的是同一个账本文件，同时开就会互相覆盖 —— 完整版一启用就把免费版关掉。
	 *
	 * 免费版这边只提醒、不自动关：它被手动启用，多半是用户自己想退回免费版看看。
	 */
	settleEditionConflict(): void {
		const pm = (this.app as any).plugins;
		if (!pm?.enabledPlugins) return;
		if (this.manifest.id !== "ledgerbook") {
			if (pm.enabledPlugins.has("ledgerbook")) {
				void pm.disablePlugin("ledgerbook");
				new Notice("已停用免费版 —— 账本还是原来那个文件，数据都在。", 6000);
			}
			return;
		}
		if (pm.enabledPlugins.has("ledgerbook-full")) {
			new Notice("检测到 Ledgerbook Pro 正在用。两个一起开会让账本互相覆盖，建议在第三方插件里停用免费版。", 9000);
		}
	}

	/**
	 * 完整版是另一个 id，Obsidian 去它自己的 data.json 里读设置，那份是空的 ——
	 * 账本路径、语言、模块开关全丢。首次启动时把免费版那份抄过来。
	 *
	 * 只搬设置不搬账本：账本在 vault 的 md 里，路径抄过来就还是同一个文件。
	 */
	async migrateSettingsFromLite(): Promise<void> {
		if (this.manifest.id === "ledgerbook") return;
		const adapter = this.app.vault.adapter;
		const mine = `${(this.manifest as any).dir ?? `${this.app.vault.configDir}/plugins/${this.manifest.id}`}/data.json`;
		if (await adapter.exists(mine)) return;
		const theirs = `${this.app.vault.configDir}/plugins/ledgerbook/data.json`;
		if (!(await adapter.exists(theirs))) return;
		try {
			await this.saveData(JSON.parse(await adapter.read(theirs)));
			new Notice("已继承免费版的设置 —— 账本还是原来那个文件。", 6000);
		} catch (err) {
			console.error("[ledgerbook] 继承免费版设置失败", err);
		}
	}

	async loadPluginSettings(): Promise<void> {
		const raw = (await this.loadData()) as Partial<PluginSettings> | null;
		this.settings = Object.assign({}, DEFAULT_PLUGIN_SETTINGS, raw || {});
	}

	async savePluginSettings(): Promise<void> {
		await this.saveData(this.settings);
	}

	async changeDataPath(path: string): Promise<void> {
		await this.store.flush();
		this.settings.dataPath = path.replace(/^\/+/, "");
		await this.savePluginSettings();
		await this.store.load();
		this.store.notify();
	}

	async switchView(leaf: WorkspaceLeaf, type: string): Promise<void> {
		await leaf.setViewState({ type, active: true });
	}

	async activateView(type: string): Promise<void> {
		// 模块关掉了就别把人送进一个空壳：说一声去哪儿打开，比直接开一页空白强
		const mod = VIEW_MODULE[type];
		if (mod && !this.moduleOn(mod)) {
			this.noticeModuleOff(mod);
			return;
		}
		const workspace = this.app.workspace;
		// 已经开着账本相关视图的话，直接在那个 leaf 上切换，不重复开 tab
		const existing = ALL_VIEWS.flatMap((t) => workspace.getLeavesOfType(t));
		if (existing.length) {
			const leaf = existing[0];
			await leaf.setViewState({ type, active: true });
			await workspace.revealLeaf(leaf);
			return;
		}
		const leaf = workspace.getLeaf("tab");
		await leaf.setViewState({ type, active: true });
		await workspace.revealLeaf(leaf);
	}

	/**
	 * 打开设置面板并停在某一页。
	 *
	 * 卡片上的铅笔走这里：记号已经并进「常规」最底下，传 marks 就是切到常规再滚到那一节，
	 * 不再为每张卡单独做一个弹窗。
	 * `app.setting` 不是 Obsidian 的公开 API，取不到就退化成普通打开 —— 不能因为跳转失败就打不开设置。
	 */
	openSettings(tab: "general" | "modules" | "about" | "marks" = "general"): void {
		const setting = (
			this.app as unknown as {
				setting?: { open?: () => void; openTabById?: (id: string) => void };
			}
		).setting;
		setting?.open?.();
		setting?.openTabById?.(this.manifest.id);
		const page = tab === "marks" ? "general" : tab;
		// 面板刚打开时 containerEl 还没画完，等一拍再切页
		window.setTimeout(() => {
			this.settingTab?.openTab(page);
			if (tab !== "marks") return;
			// 记号那一节在常规最底下，不滚过去等于没跳
			window.setTimeout(() => {
				this.settingTab?.containerEl.querySelector("#lg-marks")?.scrollIntoView({ behavior: "smooth", block: "start" });
			}, 60);
		}, 40);
	}

	openEntry(opts: EntryModalOptions): void {
		// 已经挂到某张报销单上的收入（出差到账），点开就是那张单子 ——
		// 金额、日期在单子里的到账那一行「改」，统计口径也才对得上
		const entry = opts.entry;
		if (entry && entry.kind === "income" && !opts.kind) {
			const trip = this.store.tripOfEntry(entry.id);
			if (trip) {
				this.openTrip(trip, entry);
				return;
			}
		}
		new EntryModal(this.app, this, opts).open();
	}

	/**
	 * 打开「记一件物品」。从一条支出进来时：
	 * - 没拆明细的，已经记过就直接改那一条 —— 否则同一笔支出会在物品页里出现两次；
	 * - 拆了明细的直接铺一张表：每项一行填容量，已经记过的那项带回来原位更新。
	 */
	openGoods(opts: { goods?: Goods; entry?: Entry; categoryId?: string } = {}): void {
		if (opts.entry && !opts.goods && !opts.entry.items?.length) {
			const existing = this.store.goodsOfEntry(opts.entry.id);
			if (existing) {
				new GoodsModal(this.app, this, { goods: existing }).open();
				return;
			}
		}
		new GoodsModal(this.app, this, opts).open();
	}

	openSearch(): void {
		new SearchModal(this.app, this).open();
	}

	/** 新建 / 编辑一件事。项目只引用记录，自己不存支出和日期 */
	openProject(project?: Project): void {
		new ProjectModal(this.app, this, project).open();
	}

	/**
	 * 一条记录「归到项目」的入口：还没有任何项目时直接去新建，
	 * 否则先让他挑一件已有的事 —— 大多数人是从记录这边开始归的。
	 */
	openProjectPicker(entry: Entry): void {
		if (!this.store.projectOfEntry(entry.id) && !this.store.data.projects.length) {
			new ProjectModal(this.app, this, undefined, entry).open();
			return;
		}
		new ProjectPickerModal(this.app, this, entry).open();
	}

	/**
	 * 新建 / 编辑一张出差报销单。seed 是一笔记录：支出当垫付、收入当到账，
	 * 从右键菜单进来时不用再挑一次。
	 */
	openTrip(trip?: Trip, seed?: Entry): void {
		new TripModal(this.app, this, trip, seed).open();
	}

	/**
	 * 从「记一笔收入」切过来：分类选了「出差」，金额 / 日期 / 备注都带过去，
	 * 保存单子时这笔收入一起写 —— 一颗入口，两种身份。
	 */
	openTripDraft(draft: TripIncomeDraft): void {
		new TripModal(this.app, this, undefined, undefined, undefined, draft).open();
	}

	/**
	 * 一笔记录「归到出差」：已经挂了单子就直接改那张；
	 * 一张单子都没有就新建（记录顺手带上）；否则先挑一张。
	 */
	openTripForEntry(entry: Entry): void {
		const trip = this.store.tripOfEntry(entry.id);
		if (trip) {
			this.openTrip(trip);
			return;
		}
		if (!this.store.data.trips.length) {
			this.openTrip(undefined, entry);
			return;
		}
		new TripPickerModal(this.app, this, entry, () => this.openTrip(undefined, entry)).open();
	}

	/**
	 * 搜索结果的落点：切到那条记录所在的月份，把日历上对应的格子圈出来。
	 * 收入没有「日」的概念，会高亮右侧「本月收入」里的那一行。
	 */
	async revealEntry(entry: Entry): Promise<void> {
		this.ui.month = entry.month;
		await this.activateView(VIEW_TYPE_MONTH);
		const view = this.app.workspace.getLeavesOfType(VIEW_TYPE_MONTH)[0]?.view;
		if (view instanceof MonthView) view.focusEntry(entry.id);

		const cat = this.store.category(entry.categoryId);
		const { currency, decimal } = this.store.data.settings;
		const when =
			entry.precision === "month"
				? monthLabel(entry.month)
				: `${monthLabel(entry.month)}${Number(entry.date.slice(8, 10))}日`;
		new Notice(`已定位：${when} · ${entry.note || cat?.name || "记录"} ${fmtMoney(entry.amount, currency, decimal)}`);
	}

	/* ---------------- 模块开关 ---------------- */

	/** 这个模块开着没（没设置过就走 modules.ts 的默认值） */
	moduleOn(id: string): boolean {
		// 进阶模块没解锁就当它关着：页签、视图、月视图里的卡一起收起来，
		// 而不是留一堆点进去只有锁的入口
		// 订阅 / 储值卡 / 回收是三个开关，但共用「订阅」那枚授权（perm）
		const perm = MODULE_BY_ID.get(id)?.perm ?? id;
		if (isPaidModule(id) && !viewCanUse(perm, this)) return false;
		return moduleOn(this.settings.modules, id);
	}

	/** 现在算不算有权限用进阶模块（有码 → 能用，没码 → 没有） */
	access() {
		return accessState(this.settings.licenseKey);
	}

	/**
	 * 授权状态变了之后（填码 / 清码），把开着的账本视图重画一遍。
	 *
	 * 不重画的话，用户在设置里填完码、切回月视图，看到的还是「进阶模块已收起」的旧样子 ——
	 * 除了以为没激活成功，还会以为数据丢了。这里只调各视图自己的 render()：
	 * 页签、右栏订阅板、大件卡按新的 access() 重新长出来，账本数据一条都不动。
	 */
	refreshAllViews(): void {
		for (const type of ALL_VIEWS) {
			for (const leaf of this.app.workspace.getLeavesOfType(type)) {
				const view = leaf.view as unknown as { render?: () => void };
				try {
					view.render?.();
				} catch (err) {
					console.error("[ledgerbook] 视图重绘失败", type, err);
				}
			}
		}
	}

	/**
	 * 命令面板里的守卫：模块关着就提示一句，而不是让人点了没反应。
	 * 命令本身不能撤销注册（Obsidian 没有这个 API），所以在回调里拦。
	 */
	private whenOn(id: string, run: () => void | Promise<void>): () => void {
		return () => {
			if (!this.moduleOn(id)) {
				this.noticeModuleOff(id);
				return;
			}
			void run();
		};
	}

	private noticeModuleOff(id: string): void {
		const name = MODULE_BY_ID.get(id)?.label ?? id;
		const perm = MODULE_BY_ID.get(id)?.perm ?? id;
		if (isPaidModule(id) && !actionCanUse(perm, this)) {
			new Notice(t("「{name}」是进阶模块，填上授权码后可用。设置 → Ledgerbook → 模块，最上面就是授权码。", { name }), 6000);
			return;
		}
		new Notice(t("「{name}」在设置里关掉了。设置 → Ledgerbook → 模块，打开就能用。", { name }), 6000);
	}

	/**
	 * 改一个模块的开关。
	 *
	 * 关掉的时候顺手把它的标签页合上 —— 不然页面还开着，用户以为设置没生效。
	 * 数据一律不动：关模块只是不展示，不是删。
	 */
	async setModule(id: string, on: boolean): Promise<void> {
		const def = MODULE_BY_ID.get(id);
		if (!def || def.locked) return;
		this.settings.modules = { ...(this.settings.modules || {}), [id]: on };
		await this.savePluginSettings();
		if (!on && def.views?.length) {
			for (const type of def.views) {
				for (const leaf of this.app.workspace.getLeavesOfType(type)) leaf.detach();
			}
		}
	}

}




