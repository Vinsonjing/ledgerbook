import { App, Notice, TFile, TFolder, normalizePath } from "obsidian";
import type FinanceLedgerPlugin from "./main";
import { allWorkouts } from "./workout-bridge";
import { PERSONAL } from "./personal";
import { DATA_VERSION, DEFAULT_ACCOUNTS, DEFAULT_ACTIVITIES, DEFAULT_HABITS, DEFAULT_SETTINGS, createDefaultData } from "./defaults";
import { markById, markList, newMarkId, normalizeMarks } from "./marks";
import type {
	Account,
	Activity,
	ActivityKind,
	Category,
	CardKey,
	CardLabel,
	CustomField,
	CustomFieldType,
	CustomValue,
	DailyNote,
	Entry,
	EntryItem,
	Goods,
	GoodsCategory,
	Habit,
	HabitDay,
	Kind,
	LedgerData,
	Mark,
	MarkDef,
	PrepaidCard,
	Project,
	SavingLine,
	SavingSnapshot,
	ServiceBasis,
	ServiceItem,
	Spread,
	SubCycle,
	Trip,
	UsagePeriod,
	Workout
} from "./types";
import { addDays, gapDays, hasCreditItem, monthKeyOf, netOfItems, parseItemDate, spreadDate, timestampLabel, todayISO, uid } from "./utils";

const FENCE = "```";
const BACKUP_PREFIX = "账本备份-";

const BASIS_KINDS: ServiceBasis[] = ["calendar", "active", "count"];
const ACTIVITY_KINDS: ActivityKind[] = ["strength", "cardio", "ball", "other"];
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

/**
 * 项目：老账本没有这一层；读进来只清理明显不合法的成员引用，
 * 指向已删记录的会在 records 重建完之后统一摘掉。
 */
function normalizeProject(raw: Partial<Project> & { id: string }): Project {
	const refund = Math.round(Number(raw.refund) * 100) / 100;
	return {
		id: raw.id,
		name: (raw.name || "").trim() || "未命名项目",
		entryIds: Array.isArray(raw.entryIds) ? raw.entryIds.filter((x): x is string => typeof x === "string") : [],
		refund: Number.isFinite(refund) && refund > 0 ? refund : undefined,
		refundDate: isDate(raw.refundDate) ? raw.refundDate : undefined,
		note: raw.note || undefined,
		archived: raw.archived === true ? true : undefined,
		createdAt: Number(raw.createdAt) || Date.now()
	};
}

/**
 * 出差报销单：老账本没有这一层。行程段里认不出的日期直接丢掉；
 * to 早于 from 的按一天算（手改账本写反了，不至于整段消失）。
 * 指向已删记录的引用，等 entries 重建完之后统一摘掉。
 */
function normalizeTrip(raw: Partial<Trip> & { id: string }): Trip {
	const legs = Array.isArray(raw.legs)
		? raw.legs
				.filter((l) => l && isDate(l.from) && isDate(l.to))
				.map((l) => {
					const perDay = Math.round(Number(l.perDay) * 100) / 100;
					const days = Math.round(Number(l.days));
					return {
						from: l.from,
						to: l.to < l.from ? l.from : l.to,
						perDay: Number.isFinite(perDay) && perDay >= 0 ? perDay : undefined,
						days: Number.isFinite(days) && days > 0 ? days : undefined,
						origin: String(l.origin || "").trim() || undefined,
						place: String(l.place || "").trim() || undefined
					};
				})
				.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0))
		: [];
	return {
		id: raw.id,
		name: (raw.name || "").trim() || "未命名出差",
		legs,
		// 认不出的模式按自然日读 —— 老单子没有这一格，语义正好就是自然日
		dayMode: raw.dayMode === "workday" ? "workday" : undefined,
		entryIds: Array.isArray(raw.entryIds) ? raw.entryIds.filter((x): x is string => typeof x === "string") : [],
		incomeEntryIds: Array.isArray(raw.incomeEntryIds)
			? raw.incomeEntryIds.filter((x): x is string => typeof x === "string")
			: [],
		note: raw.note || undefined,
		createdAt: Number(raw.createdAt) || Date.now()
	};
}

/**
 * 把盘上的大件配置收敛成当前结构。
 * 老版本只存了 {entryId, retiredAt}，那时候的语义就是「买了就一直摊」，所以升级成日历天基准，
 * periods 留空表示「从购买日到退役日/今天」，聚合时兜底，不用在这里反查记录日期。
 */
function normalizeService(raw: Partial<ServiceItem> & { entryId: string }): ServiceItem {
	const basis: ServiceBasis = BASIS_KINDS.includes(raw.basis as ServiceBasis) ? (raw.basis as ServiceBasis) : "calendar";
	const periods: UsagePeriod[] = Array.isArray(raw.periods)
		? raw.periods
				.filter((p) => p && isDate(p.from))
				.map((p) => (isDate(p.to) ? { from: p.from, to: p.to } : { from: p.from }))
				.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0))
		: [];
	return {
		entryId: raw.entryId,
		basis,
		periods,
		totalCount: typeof raw.totalCount === "number" && raw.totalCount > 0 ? Math.round(raw.totalCount) : undefined,
		target: typeof raw.target === "number" && raw.target > 0 ? raw.target : undefined,
		retiredAt: isDate(raw.retiredAt) ? raw.retiredAt : undefined,
		soldPrice: typeof raw.soldPrice === "number" && raw.soldPrice > 0 ? raw.soldPrice : undefined,
		extraEntryIds: Array.isArray(raw.extraEntryIds) ? raw.extraEntryIds.filter((x) => typeof x === "string") : undefined,
		createdAt: raw.createdAt || Date.now()
	};
}

/**
 * 老数据里的大件没有 basis。如果它对应的记录本来就是「分次买的」（比如 2560 分 16 次的网球班），
 * 那它的天然基准就是按次 —— 升级时直接认下来，省得每件都手动改一遍。
 */
function migrateServices(raw: unknown, entries: Entry[]): ServiceItem[] {
	const byId = new Map(entries.map((e) => [e.id, e]));
	return (raw as (Partial<ServiceItem> & { entryId: string })[])
		.filter((s) => s && typeof s.entryId === "string")
		.map((s) => {
			const item = normalizeService(s);
			const entry = byId.get(s.entryId);
			if (!BASIS_KINDS.includes(s.basis as ServiceBasis) && entry?.spread && entry.spread.count > 1) {
				item.basis = "count";
				item.totalCount = entry.spread.count;
			}
			return item;
		});
}

export interface EntryInput {
	id?: string;
	kind: Kind;
	amount: number;
	date: string;
	categoryId: string;
	note?: string;
	/** 明细：这条其实是几个小项加起来的。不传 = 保持原样，传 [] = 清掉 */
	items?: EntryItem[];
	/** 备注：一行纯文本。不传 = 保持原样，传空串 = 清掉 */
	memo?: string;
	icon?: string;
	/** 记号：不传 = 保持原样，传空串 = 清掉 */
	mark?: Mark | "";
	/** 分次：不传 = 保持原样，传 "" = 变回普通一笔 */
	spread?: Spread | "";
	/** 订阅周期：不传 = 保持原样，传 "" = 取消订阅标记 */
	sub?: SubCycle | "";
	/** 临时支出（买了还会出掉）：不传 = 保持原样，false = 取消标记 */
	temp?: boolean;
	/** 回收价：不传 = 保持原样，传 0 = 清掉（不是临时支出时一律清掉） */
	resale?: number;
	/** 亏损：这笔实际亏了多少。不传 = 保持原样，传 0 = 清掉 */
	loss?: number;
	/** 从哪张卡里扣：不传 = 保持原样，传 "" = 取消关联 */
	cardId?: string;
	/** 这笔用掉多少赠金：不传 = 保持原样，传 0 = 清掉（没关联卡时一律清掉） */
	cardBonus?: number;
	/** 出差待报销（先不计入支出）：不传 = 保持原样，false = 取消标记 */
	pendingReimb?: boolean;
	/** 自定义属性：不传 = 保持原样，传 {} = 清空 */
	custom?: Record<string, CustomValue>;
}

export interface GoodsInput {
	/** 有 id = 改已有的，没有 = 新建 */
	id?: string;
	name: string;
	/** 容量 / 净含量，必须大于 0 */
	amount: number;
	unit: string;
	price: number;
	date: string;
	/** 从哪条支出收编来的。改的时候传 undefined = 保留原来的线，传 null = 断开 */
	entryId?: string | null;
	/** 对的是那条支出的第几项明细。undefined = 保留原来的，null = 改成对整笔 */
	itemIndex?: number | null;
	/** 物品分类。改的时候传 undefined = 保留原来的，传 null = 变成未分类 */
	categoryId?: string | null;
	icon?: string;
	note?: string;
}

export interface CardInput {
	/** 有 id = 改已有的，没有 = 新建 */
	id?: string;
	name: string;
	icon?: string;
	purchasedAt: string;
	/** 充值本金 */
	amount: number;
	/** 赠金，可以为 0 */
	bonus?: number;
	/** 过期日，留空 = 不过期 */
	expiresAt?: string;
	note?: string;
}

/**
 * 把外面传进来的 spread 收拾干净：
 * - 次数必须是 2 ~ 999 的整数（1 次就是普通记录，直接当没有）
 * - 频率不认识就按每周
 * - from 缺省用这条记录自己的日期；until 一律按 count 重算，不信外面传的值
 * 只给「支出 + 按天」的记录用 —— 收入是按月记的，没有「第几次」这回事。
 */
export function normalizeSpread(raw: Spread | "" | undefined | null, baseDate: string): Spread | undefined {
	if (!raw) return undefined;
	const count = Math.floor(Number(raw.count));
	if (!Number.isFinite(count) || count < 2 || count > 999) return undefined;
	const freq = raw.freq === "day" || raw.freq === "biweek" || raw.freq === "month" ? raw.freq : "week";
	const from = /^\d{4}-\d{2}-\d{2}$/.test(raw.from || "") ? raw.from : baseDate.slice(0, 10);
	if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) return undefined;
	return { count, freq, from, until: spreadDate(from, count - 1, freq) };
}

/** 明细和是 0 的时候不算「一条账」—— 一分钱没动，记下来只是噪音 */
const ZERO = 0.005;

/**
 * 明细里带负数 = 这条是按**净额**记的账（打牌有输有赢、跑单有收有退）。
 *
 * 方向由各项代数和定：净流出记支出、净流入记收入，金额一律存绝对值。
 * 让用户自己在「支出 / 收入」之间来回切，等于每记一场都要先心算这次是赢是输 ——
 * 而他其实只想把输赢摆在一张表里，月底看个总账。
 *
 * **但收入侧不按符号推**：收入明细里的负数只是这一项打了个折（收了 500、退了 50），
 * 代数和还是正的，整条仍然是收入。以前这里一律按符号定方向，收入一存就翻成支出，
 * 还顺手在支出侧造出一个同名分类 —— 编辑一次「看广告」那种收入就变成支出，改都改不回来。
 *
 * 净额正好是 0 的时候不动手：那种情况该由调用方拦下来，而不是悄悄记一笔 0 元。
 */
function normalizeNetEntry(input: EntryInput): EntryInput {
	const items = input.items;
	if (!items?.length || !hasCreditItem(items)) return input;
	const sum = netOfItems(items);
	if (Math.abs(sum) < ZERO) return input;
	// 收入侧正数合计就是收入，只把金额对上，别翻方向
	if (input.kind === "income" && sum > 0) return { ...input, amount: Math.abs(sum) };
	return { ...input, kind: sum > 0 ? "expense" : "income", amount: Math.abs(sum) };
}

/**
 * 一条「攒起来」的记录该叫什么：自己写了就用自己写的，没写就拿第一项顶上。
 * 弹窗和并入都用这一套，免得同一件事在三个地方三种叫法。
 */
export function autoNoteOf(items: EntryItem[]): string {
	const named = items.filter((it) => (it.note || "").trim());
	if (named.length === 1) return named[0].note.trim();
	if (named.length > 1) return `${named[0].note.trim()} 等 ${named.length} 项`;
	return `${items.length} 项零碎`;
}

/**
 * 把几条记录摊成明细项：本身带明细的就展开，否则一项就是它的名字和钱。
 *
 * 「会出掉」的按**实际支出**（买价 − 回收价）算 —— 合成一条之后那条记录不再有「会出掉」标记，
 * 所以预览和真正存进去的必须是同一个数，否则用户看到的合计和落库的对不上。
 *
 * 明细一律按「钱出去的方向」记：收入那几笔写成负数。这样并完之后代数和的正负
 * 就是整条的方向，跟单独记一条净额账的规则是同一套。
 */
export function itemsFromRecords(list: Entry[]): EntryItem[] {
	const out: EntryItem[] = [];
	// 只有「这几笔本来就不在同一天」时才给每一项写日期 —— 同一天的并进来就别留一串
	// 和整条一模一样的日期，否则以后改整条日期，里面那几项还赖在原地
	const days = new Set(list.map((e) => (e.precision === "day" ? e.date : "")));
	const keepDay = days.size > 1;
	for (const e of list) {
		if (e.items?.length) {
			// 明细项自己带日期的原样带过来。里面的金额已经是「出去的方向」，符号别再翻一次
			for (const it of e.items) {
				const one: EntryItem = { note: it.note, amount: it.amount };
				const d = it.date || (keepDay && e.precision === "day" ? e.date : undefined);
				if (d) one.date = d;
				out.push(one);
			}
			continue;
		}
		const net = e.temp && e.resale && e.resale > 0 ? Math.round((e.amount - e.resale) * 100) / 100 : e.amount;
		const one: EntryItem = { note: e.note, amount: Math.round((e.kind === "income" ? -net : net) * 100) / 100 };
		if (keepDay && e.precision === "day" && e.date) one.date = e.date;
		out.push(one);
	}
	return out;
}

export class LedgerStore {
	data: LedgerData;
	private listeners = new Set<() => void>();
	private saveTimer: number | null = null;
	private writing = false;
	/** load() 成功读到磁盘内容后置 true。没置 true 之前一律不许写盘 —— 防止拿空数据盖掉真账本 */
	private hydrated = false;
	/**
	 * 这次会话里账本有过记录。
	 *
	 * 用来区分两种「要写一份空账本」：
	 * - 启动时读盘失败 / 文件还没索引到 → 空数据是假的，拦住（hadEntries 还是 false）；
	 * - 人把最后一条删了、把示例清了 → 空得有理，放行（hadEntries 早就是 true）。
	 */
	private hadEntries = false;
	/** 文件在，但解析不了：进只读模式，绝不让一次保存把坏文件换成空账本 */
	private degraded = false;
	/** 我们自己最后写进磁盘的原文，用来分辨「盘上的变化是不是别人改的」 */
	private lastWritten: string | null = null;
	/**
	 * 上次写完时磁盘上的 (大小, mtime)。
	 *
	 * 用途只有一个：判断「盘上有没有别人动过」。以前是每次保存都把整个文件读回来比字符串，
	 * 一万条账本（约 1.8MB）就是每敲一次字多读 1.8MB。先比大小和 mtime，对不上才去读全文，
	 * 省掉的是最贵的那一步 I/O。
	 */
	private lastStat: { size: number; mtime: number } | null = null;

	constructor(private app: App, private plugin: FinanceLedgerPlugin) {
		this.data = createDefaultData();
	}

	get path(): string {
		return normalizePath(this.plugin.settings.dataPath);
	}

	/* ---------------- 载入 / 保存 ---------------- */

	async load(): Promise<void> {
		// 注意：不能用 getAbstractFileByPath 判断「文件在不在」。
		// 插件 onload 时 vault 可能还没索引完（大 vault 尤其明显），
		// 那时它会返回 null，旧逻辑就会当成「没有账本」→ 写一份空账本把真数据盖掉。
		// readRaw 直接问磁盘，不依赖索引。
		const raw = await this.readRaw();
		// 已经问过磁盘了，后面允许写盘
		this.hydrated = true;

		if (raw == null) {
			// 读不到就当空账本先渲染着，**绝不在这里写盘**。
			// 万一是索引/权限的临时问题（启动初期很常见），一写就把真账本盖成空的了。
			// 文件只在用户真的记了一笔时才创建。
			this.data = createDefaultData();
			this.notify();
			return;
		}

		const parsed = this.parseContent(raw);
		if (parsed) {
			const migrated = this.migrate(parsed);
			this.data = migrated;
			if (migrated.entries.length) this.hadEntries = true;
			this.lastWritten = raw;
			this.lastStat = await this.statPath();
			if ((parsed.version || 0) !== DATA_VERSION) {
				await this.backup("升级前");
				await this.writeNow();
			}
		} else if (raw.trim().length > 0) {
			// 解析不了：备份一份，进只读模式 —— **绝不写空账本覆盖原文件**
			this.degraded = true;
			await this.backup("无法解析");
			new Notice("账本文件读不出来，已另存一份备份，原文件保持不动。当前为只读模式，改动不会写盘。", 12000);
			this.data = createDefaultData();
		} else {
			// 空文件：也只渲染空账本，不写盘（同上，能少一次写就少一次风险）
			this.data = createDefaultData();
		}
		this.notify();
	}

	parseContent(raw: string): LedgerData | null {
		const fence = raw.match(/```(?:json)?\s*\r?\n([\s\S]*?)\r?\n```/);
		const candidates = [fence ? fence[1] : "", raw.trim().startsWith("{") ? raw.trim() : ""];
		for (const c of candidates) {
			if (!c) continue;
			try {
				const parsed: unknown = JSON.parse(c);
				if (parsed && typeof parsed === "object" && Array.isArray((parsed as { entries?: unknown }).entries)) {
					return parsed as LedgerData;
				}
			} catch {
				/* 忽略，尝试下一个 */
			}
		}
		return null;
	}

	migrate(raw: LedgerData): LedgerData {
		const data: LedgerData = {
			version: DATA_VERSION,
			entries: Array.isArray(raw.entries) ? raw.entries : [],
			categories: Array.isArray(raw.categories) && raw.categories.length ? raw.categories : createDefaultData().categories,
			budgets: raw.budgets && typeof raw.budgets === "object" ? raw.budgets : {},
			// 超支原因：老账本没有这一层，空着就行。下面会按超支与否清一遍
			budgetNotes: raw.budgetNotes && typeof raw.budgetNotes === "object" ? raw.budgetNotes : {},
			// 已经跳过结算的月份，老账本没有这一层
			budgetSkip: raw.budgetSkip && typeof raw.budgetSkip === "object" ? raw.budgetSkip : {},
			services: Array.isArray(raw.services) ? migrateServices(raw.services, raw.entries || []) : [],
			// 项目：老账本没有这一层。指向已删记录的成员引用在下面统一清
			projects: Array.isArray(raw.projects)
				? raw.projects.filter((p) => p && typeof p.id === "string").map((p) => normalizeProject(p))
				: [],
			// 出差报销单：老账本没有这一层，空表。垫付 / 到账的引用同样在下面清
			trips: Array.isArray(raw.trips)
				? raw.trips.filter((t) => t && typeof t.id === "string").map((t) => normalizeTrip(t))
				: [],
			// 字段不存在 = 老数据，给一套默认；字段在但是空的 = 你自己删光了，别给塞回来
			activities: Array.isArray(raw.activities)
				? raw.activities.filter((a) => a && a.id && a.name).map((a) => ({ ...a, kind: ACTIVITY_KINDS.includes(a.kind) ? a.kind : "other" }))
				: DEFAULT_ACTIVITIES.map((a) => ({ ...a })),
			workouts: Array.isArray(raw.workouts) ? raw.workouts.filter((w) => w && w.date && typeof w.minutes === "number" && w.activityId).map((w) => ({ ...w, month: w.month || monthKeyOf(w.date), minutes: Math.max(0, Math.round(w.minutes)), createdAt: w.createdAt || Date.now() })) : [],
			habits: Array.isArray(raw.habits) ? raw.habits.filter((h) => h && h.id && h.name) : DEFAULT_HABITS.map((h) => ({ ...h })),
			habitLogs: Array.isArray(raw.habitLogs) ? raw.habitLogs.filter((l) => l && l.date && Array.isArray(l.habitIds)).map((l) => ({ date: l.date, habitIds: l.habitIds })) : [],
			daily: Array.isArray(raw.daily) ? raw.daily.filter((d) => d && d.date).map((d) => ({ date: d.date, focus: Array.isArray(d.focus) ? d.focus.slice(0, 3) : [], line: d.line || undefined })) : [],
			// 字段不存在 = 老账本，下面按已有打卡推断；存在但空 = 你自己清空了，别塞回来
			attributableEntryIds: Array.isArray(raw.attributableEntryIds) ? raw.attributableEntryIds.filter((x) => typeof x === "string") : [],
			// 储值卡：老账本没有这一层，走空数组（真正的清洗在 readData 里做，那儿能拿到今天）
			cards: Array.isArray(raw.cards) ? raw.cards : [],
			// 放钱的地方：字段不存在 = 老账本，给一套默认（中行/支付宝/天猫/其他 + 几个投资）；
			// 存在但是空的 = 你自己删光了，别给塞回来
			accounts: Array.isArray(raw.accounts)
				? raw.accounts
						.filter((a) => a && a.id && a.name)
						.map((a) => ({
							id: a.id,
							name: String(a.name).trim(),
							icon: a.icon || undefined,
							// 投资标记：漏了这一行，重载一次就变成「普通卡」，总储蓄凭空多出一笔
							invest: a.invest === true ? true : undefined,
							archived: a.archived === true ? true : undefined,
							createdAt: Number(a.createdAt) || Date.now()
						}))
				: DEFAULT_ACCOUNTS.map((a) => ({ ...a, createdAt: Date.now() })),
			// 储蓄快照：老账本没有这一层，空着就行
			savings: Array.isArray(raw.savings) ? raw.savings : [],
			// 物品：老账本没有这一层，空着就行（真正的清洗在下面逐字段重建）
			goods: Array.isArray(raw.goods) ? raw.goods : [],
			// 物品分类：和收支分类一样是独立对象，改名靠 id 同步；老账本先给空表
			goodsCategories: Array.isArray(raw.goodsCategories) ? raw.goodsCategories : [],
			// 自定义属性：老账本没有这一层，空表即可。定义和值分开存，见 CustomField
			customFields: Array.isArray(raw.customFields)
				? raw.customFields
						.filter((f) => f && typeof f.id === "string" && f.name)
						.map((f) => ({
							id: f.id,
							name: String(f.name).trim(),
							type: normalizeCustomType(f.type),
							options: Array.isArray(f.options) ? f.options.map((o) => String(o)).filter(Boolean).slice(0, 30) : undefined,
							scope: f.scope === "expense" || f.scope === "income" ? f.scope : undefined,
							createdAt: Number(f.createdAt) || Date.now()
						}))
				: [],
			settings: Object.assign({}, DEFAULT_SETTINGS, raw.settings || {})
		};

		// 补齐缺失字段，保证聚合稳定
		if (!data.settings.goals || typeof data.settings.goals !== "object") data.settings.goals = {};
		// 自定义记号：老账本没有这一格，补上内置的「糟糕 / 好运」；
		// 记录上的 mark 原样留着，不迁移
		normalizeMarks(data.settings);
		// 早期的「食物开销联动」已经下线了，老账本里可能还留着这段配置和记录上的 foodMealId。
		// 记录上的会在下面逐字段重建时自然丢掉，设置这段得主动清掉，不然会一直跟着账本文件走。
		delete (data.settings as unknown as Record<string, unknown>).foodSync;
		for (const c of data.categories) {
			if (!c.id) c.id = uid("c");
			if (c.kind !== "income") c.kind = "expense";
			if (!c.color) c.color = "#9AA0A6";
			// 「算进预算池」只对收入分类有意义。老账本没有这个字段：默认把「兼职」认下来，
			// 其余收入一概不算 —— 工资不该拿来抵超支。写死过一次的（包括明确关掉的 false）
			// 一律以账本里的为准，别每次读盘又给打开。
			if (c.kind !== "income") c.extra = undefined;
			else if (typeof c.extra !== "boolean") c.extra = c.id === "i-parttime" ? true : undefined;
		}
		const catById = new Map(data.categories.map((c) => [c.id, c]));
		// 兜底：每种类型至少保留一个分类，避免记账时无处可归
		(["expense", "income"] as Kind[]).forEach((kind) => {
			if (!data.categories.some((c) => c.kind === kind)) {
				data.categories.push({
					id: uid("c"),
					name: kind === "expense" ? "其他" : "其他收入",
					kind,
					color: "#9AA0A6",
					icon: "✨"
				});
			}
		});
		// 14 = 补一个「出差」收入分类。只在老账本升级那一次补：自己删掉的人，
		// 版本号已经是 14，下次读盘不会再被硬塞回来。
		if ((Number(raw.version) || 0) < 14) {
			const hasTripIncome = data.categories.some(
				(c) => c.kind === "income" && (c.id === "i-trip" || /出差|差旅|business\s*trip/i.test(c.name))
			);
			const fresh = createDefaultData().categories.find((c) => c.id === "i-trip");
			if (!hasTripIncome && fresh) data.categories.push({ ...fresh });
		}
		// 物品分类：逐字段重建。字段不存在 = 老账本 → 空表（不替人编分类）；
		// 存在但是空 = 你自己删光了，也别塞回来。
		data.goodsCategories = data.goodsCategories
			.filter((c) => c && typeof c === "object")
			.map((c) => {
				const src = c as Partial<GoodsCategory>;
				return {
					id: src.id || uid("gc"),
					name: String(src.name || "").trim(),
					color: src.color || "#9AA0A6",
					icon: src.icon || undefined,
					// 单位：分类定单位，记录跟着走
					unit: String(src.unit || "").trim() || undefined,
					archived: src.archived === true ? true : undefined
				};
			})
			.filter((c) => !!c.name);
		const goodsCatIds = new Set(data.goodsCategories.map((c) => c.id));

		const fallback: Record<Kind, string> = {
			expense: data.categories.find((c) => c.kind === "expense")!.id,
			income: data.categories.find((c) => c.kind === "income")!.id
		};
		data.entries = data.entries
			.filter((e) => e && typeof e.amount === "number" && !!e.date)
			.map((e) => {
				const kind: Kind = e.kind === "income" ? "income" : "expense";
				const precision = e.precision === "month" || e.date.length === 7 ? "month" : "day";
				let categoryId = e.categoryId;
				const cat = catById.get(categoryId);
				if (!cat || cat.kind !== kind) categoryId = fallback[kind];
				// 记号：以前只认写死的 bad / lucky，现在记号是用户自己定义的，
				// 读盘时原样保留 id —— 认不认得出交给后面的 marks 表，
				// 删掉某个记号也不清记录上的字段，数据不丢
				const mark: Mark | undefined = typeof e.mark === "string" && e.mark.trim() ? e.mark.trim() : undefined;
				const date = precision === "month" ? e.date.slice(0, 7) : e.date.slice(0, 10);
				// 关联的储值卡先原样留着，等 cards 读出来之后再清掉指向已删卡的
				const cardId = kind === "expense" && typeof e.cardId === "string" ? e.cardId : undefined;
				// 分次只对「支出 + 按天」有意义，别的类型读盘时直接丢掉
				const spread = kind === "expense" && precision === "day" ? normalizeSpread(e.spread, date) : undefined;
				// 明细：一串零碎并成的一笔。这里同样是一个字段一个字段重建的，
				// 漏了它重载 Obsidian 就只剩总额，小项全没了
				const items: EntryItem[] | undefined = Array.isArray(e.items)
					? (e.items)
							.map((it) => {
								const one: EntryItem = {
									note: typeof it?.note === "string" ? it.note.trim() : "",
									amount: Math.round(Number(it?.amount) * 100) / 100
								};
								// 行日期漏了就等于重载一次全丢 —— 明细会从好几天缩回一天
								const day = precision === "day" ? parseItemDate(String(it?.date || ""), date) : undefined;
								if (typeof day === "string" && day !== date) one.date = day;
								return one;
							})
							// 负数留着：那是「赢了的那几行」，抹掉之后净额账就只剩输的场次
							.filter((it) => Number.isFinite(it.amount) && Math.abs(it.amount) >= ZERO)
					: undefined;
				// 名称只放「这一笔叫什么」。上一版把「糟糕的原因」拼进了名称（用「 · 」隔开），
				// 编辑框里的标题就成了「空气净化器 · 用了几次就吃灰」—— 这里拆回备注。
				// 幂等：拆过一次 memo 就有值，条件不再成立，重载不会重复拆
				const rawNote = String(e.note || "").trim();
				const sepAt = rawNote.indexOf(" · ");
				const splitBad = mark === "bad" && sepAt > 0 && !String(e.memo || "").trim();
				const noteText = splitBad ? rawNote.slice(0, sepAt).trim() : rawNote;
				// 老账本里「糟糕的原因」是单独一栏（badReason），一并并进备注
				const memoText = [
					String(e.memo || "").trim(),
					splitBad ? rawNote.slice(sepAt + 3).trim() : "",
					String(e.badReason || "").trim()
				]
					.filter(Boolean)
					.join(" · ");
				return {
					id: e.id || uid("e"),
					kind,
					amount: Math.round(Number(e.amount) * 100) / 100,
					date: precision === "month" ? e.date.slice(0, 7) : e.date.slice(0, 10),
					month: monthKeyOf(e.date),
					precision,
					categoryId,
					note: noteText,
					// 这里是一个字段一个字段重建的，漏一个就等于读盘时把它抹掉
					items: items && items.length ? items : undefined,
					memo: memoText || undefined,
					icon: e.icon || undefined,
					mark,
					spread,
					// 订阅标记：漏了这一行，每次重载 Obsidian 都会把「按月/按年」抹掉
					// 临时支出和订阅互斥，手改账本写串了就以「会出掉」为准
					sub: kind === "expense" && e.temp !== true && (e.sub === "month" || e.sub === "year") ? e.sub : undefined,
					// 临时支出（会出掉）：漏了这行，重载一次就当成普通开销，净额全算回原价
					temp: kind === "expense" && e.temp === true ? true : undefined,
					// 回收价：没有临时支出标记就没有它 —— 普通开销没有「以后能卖钱」这回事
					resale:
						kind === "expense" && e.temp === true && typeof e.resale === "number" && e.resale > 0
							? Math.round(e.resale * 100) / 100
							: undefined,
					cardId,
					// 亏损：直接存填的数。老版本短暂存过 priceNow / shouldBe，
					// 这儿折算成亏损，读一次就搬过来，之后不再写那两个字段
					loss: legacyLossOf(kind, Number(e.amount), e),
					// 用掉的赠金：漏了这行，重载一次就变成「全从本金扣的」
					// 没挂卡就不该有赠金 —— 没有卡，这钱是白抵给谁了
					cardBonus:
						cardId && typeof e.cardBonus === "number" && e.cardBonus > 0 ? Math.round(e.cardBonus * 100) / 100 : undefined,
					// 自定义属性：漏了这行，改个金额就会把用户自己加的字段全抹掉
					custom: normalizeCustomValues(e.custom),
					// 出差待报销：漏了这行，重载一次垫付又变回支出，当月账单凭空多一截
					pendingReimb: kind === "expense" && e.pendingReimb === true ? true : undefined,
					createdAt: e.createdAt || Date.now(),
					updatedAt: e.updatedAt || e.createdAt || Date.now()
				};
			});
		// 清掉指向已不存在记录的「大件」
		const alive = new Set(data.entries.map((e) => e.id));
		const entryById = new Map(data.entries.map((e) => [e.id, e]));
		data.services = data.services.filter((s) => alive.has(s.entryId));
		// 项目成员：只留还在的记录；一笔只归一个项目（手改账本写重了，以先出现的为准）
		const claimed = new Set<string>();
		data.projects = data.projects.map((p) => {
			const ids = p.entryIds.filter((id) => alive.has(id) && !claimed.has(id));
			ids.forEach((id) => claimed.add(id));
			return { ...p, entryIds: ids };
		});
		// 出差单：垫付只认还在的支出，到账只认还在的收入；
		// 一笔最多挂一张单子 —— 挂两张的话，垫付会被核销两次、到账会被算两次
		const claimedAdvance = new Set<string>();
		const claimedIncome = new Set<string>();
		data.trips = data.trips.map((t) => {
			const costs = t.entryIds.filter((id) => {
				const e = entryById.get(id);
				return !!e && e.kind === "expense" && !claimedAdvance.has(id);
			});
			costs.forEach((id) => claimedAdvance.add(id));
			const incomes = t.incomeEntryIds.filter((id) => {
				const e = entryById.get(id);
				return !!e && e.kind === "income" && !claimedIncome.has(id);
			});
			incomes.forEach((id) => claimedIncome.add(id));
			return { ...t, entryIds: costs, incomeEntryIds: incomes };
		});

		// 老账本没有「可归属的支出」这一层。已经有打卡挂在某些支出上的，那就是事实上的可归属对象，
		// 直接认下来，省得重新挑一遍。顺带把它们的计价基准从「按天」挪到「按活跃天」——
		// 挂了训练的支出，本来就该按真去练过的天数摊，否则 777 的健身卡会被 51 个自然日除成 ¥15/天，
		// 看起来像「只去了一次也天天摊钱」。只在这一步做一次，之后以你的手动设置为准。
		// 个人版才有「按活跃天」（见 src/personal.ts）：发行版没有训练打卡可用，保持按天。
		if (!Array.isArray(raw.attributableEntryIds)) {
			const seeded = new Set<string>();
			for (const w of data.workouts) if (w.serviceEntryId && alive.has(w.serviceEntryId)) seeded.add(w.serviceEntryId);
			data.attributableEntryIds = [...seeded];
			for (const s of data.services) {
				if (PERSONAL && seeded.has(s.entryId) && s.basis === "calendar") s.basis = "active";
			}
		}
		data.attributableEntryIds = data.attributableEntryIds.filter((id) => alive.has(id));

		// 储值卡：老账本没有这一层，没有就是空数组。
		// 读的时候把认不出来的字段收拾干净 —— 金额必须是正数，日期必须是 YYYY-MM-DD。
		data.cards = (Array.isArray(raw.cards) ? raw.cards : [])
			.map((c) => {
				const src = (c || {}) as Partial<PrepaidCard>;
				const amount = Math.round(Number(src.amount) * 100) / 100;
				const bonus = Math.round(Number(src.bonus) * 100) / 100;
				return {
					id: src.id || uid("card"),
					name: (src.name || "").trim() || "未命名卡",
					icon: src.icon || undefined,
					purchasedAt: isDate(src.purchasedAt) ? src.purchasedAt : todayISO(),
					amount: Number.isFinite(amount) && amount > 0 ? amount : 0,
					bonus: Number.isFinite(bonus) && bonus > 0 ? bonus : undefined,
					expiresAt: isDate(src.expiresAt) ? src.expiresAt : undefined,
					note: src.note || undefined,
					createdAt: Number(src.createdAt) || Date.now(),
					updatedAt: Number(src.updatedAt) || Number(src.createdAt) || Date.now()
				};
			})
			.filter((c) => c.amount > 0);
		// 卡被删了的话，挂在它身上的记录要把关系断掉，否则列表里会留个空名字
		const cardIds = new Set(data.cards.map((c) => c.id));
		for (const e of data.entries) {
			if (e.cardId && !cardIds.has(e.cardId)) {
				e.cardId = undefined;
				// 卡都没了，「用掉多少它的赠金」也就没地方算了
				e.cardBonus = undefined;
			}
		}

		// 储蓄快照：逐字段重建。这里漏一个字段，重载一次就只剩个日期 ——
		// 总额、投资、行明细全没了，而且看不出来是丢了（页面只是变空）。
		const accountIds = new Set(data.accounts.map((a) => a.id));
		data.savings = (Array.isArray(raw.savings) ? raw.savings : [])
			.map((s) => {
				const src = (s || {}) as Partial<SavingSnapshot>;
				const date = isDate(src.date) ? src.date : "";
				const lines: SavingLine[] = Array.isArray(src.lines)
					? src.lines
							.filter((l) => l && accountIds.has(l.accountId))
							.map((l) => ({ accountId: l.accountId, amount: Math.round(Number(l.amount) * 100) / 100 }))
							.filter((l) => Number.isFinite(l.amount))
					: [];
				const investIn = Math.round(Number(src.investIn) * 100) / 100;
				return {
					id: src.id || uid("sv"),
					date,
					month: monthKeyOf(date),
					lines,
					investIn: Number.isFinite(investIn) && investIn !== 0 ? investIn : undefined,
					note: (src.note || "").replace(/[\r\n]+/g, " ").trim() || undefined,
					createdAt: Number(src.createdAt) || Date.now(),
					updatedAt: Number(src.updatedAt) || Number(src.createdAt) || Date.now()
				};
			})
			.filter((s) => !!s.date)
			.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));

		// 物品：同样逐字段重建。这里漏了 amount / unit 就等于重载一次单价除不出来 ——
		// 而「容量 0」和「没记过」长得一模一样，用户只会以为自己的记录被吞了。
		data.goods = (Array.isArray(raw.goods) ? raw.goods : [])
			.map((g) => {
				const src = (g || {}) as Partial<Goods>;
				// 容量保留三位小数：500.5 ml 这种是正常的，再细也没人记
				const amount = Math.round(Number(src.amount) * 1000) / 1000;
				const price = Math.round(Number(src.price) * 100) / 100;
				const name = String(src.name || "").trim();
				const unit = String(src.unit || "").trim();
				// 支出那条已经没了就把线断掉，价格本身留着（历史价格还是历史价格）
				const entryId = typeof src.entryId === "string" && alive.has(src.entryId) ? src.entryId : undefined;
				// 明细对不上就当「对整笔」：支出后来被改短了，下标可能指向另一项甚至越界 ——
				// 宁可退回整笔，也不能让一条价格史悄悄挂到别人的名字下面
				const items = entryId ? entryById.get(entryId)?.items : undefined;
				const itemIndex =
					items && typeof src.itemIndex === "number" && Number.isInteger(src.itemIndex) && src.itemIndex >= 0 && src.itemIndex < items.length
						? src.itemIndex
						: undefined;
				return {
					id: src.id || uid("g"),
					name,
					amount: Number.isFinite(amount) && amount > 0 ? amount : 0,
					// 单位没写就记成「份」：比价靠它分组，空着等于每次都是新物品
					unit: unit || "份",
					price: Number.isFinite(price) && price >= 0 ? price : 0,
					date: isDate(src.date) ? src.date : "",
					entryId,
					itemIndex,
					// 分类被删了就当未分类 —— 比留一个查不到的 id 强（界面会显示成空白）
					categoryId: typeof src.categoryId === "string" && goodsCatIds.has(src.categoryId) ? src.categoryId : undefined,
					icon: src.icon || undefined,
					note: (src.note || "").replace(/[\r\n]+/g, " ").trim() || undefined,
					createdAt: Number(src.createdAt) || Date.now(),
					updatedAt: Number(src.updatedAt) || Number(src.createdAt) || Date.now()
				};
			})
			// 没有名字、没有日期、容量为 0 的都算不出一条能比的记录，丢掉
			.filter((g) => !!g.name && !!g.date && g.amount > 0)
			.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));

		// 分类单位：老账本每一类都还没定单位，用这一类里最近一次记过的单位补上。
		// 只往分类上写，记录自己的单位原样留着 —— 历史单价不会因为升级就变。
		for (const cat of data.goodsCategories) {
			if (cat.unit) continue;
			const list = data.goods.filter((g) => g.categoryId === cat.id);
			const latest = list[list.length - 1];
			if (latest) cat.unit = latest.unit;
		}

		// 预算和超支原因：键必须是 YYYY-MM。手改账本写歪的键会让月度预算悄悄失效，
		// 与其留着不如丢掉。原因要不要留，交给保存那一刻按「是否超支」判断，读盘只清格式。
		const budgets: Record<string, number> = {};
		for (const [k, v] of Object.entries(data.budgets || {})) {
			const n = Math.round(Number(v) * 100) / 100;
			if (/^\d{4}-\d{2}$/.test(k) && Number.isFinite(n) && n > 0) budgets[k] = n;
		}
		data.budgets = budgets;
		const budgetNotes: Record<string, string> = {};
		for (const [k, v] of Object.entries(data.budgetNotes || {})) {
			if (!/^\d{4}-\d{2}$/.test(k)) continue;
			const text = typeof v === "string" ? v.replace(/[\r\n]+/g, " ").trim() : "";
			if (text) budgetNotes[k] = text.slice(0, 200);
		}
		data.budgetNotes = budgetNotes;
		// 跳过结算的月份：只认 true，歪键丢掉
		const budgetSkip: Record<string, boolean> = {};
		for (const [k, v] of Object.entries(data.budgetSkip || {})) {
			if (/^\d{4}-\d{2}$/.test(k) && v === true) budgetSkip[k] = true;
		}
		data.budgetSkip = budgetSkip;
		return data;
	}

	serialize(): string {
		const payload = compactJson(this.data);
		return [
			"---",
			"ledger: true",
			`updated: "${timestampLabel()}"`,
			`entries: ${this.data.entries.length}`,
			"---",
			"",
			"# Ledgerbook 账本数据",
			"",
			"> 这个文件由 Obsidian「Ledgerbook」插件自动读写。",
			"> 平时不用打开它：记录多了以后下面这个代码块会很长，编辑器会卡。",
			"> 想翻记录请用插件顶部的「明细」页签，那里能筛选、能批量改。",
			"> 真要手动改，先在设置里点一次「立即备份」。",
			"",
			FENCE + "json",
			payload,
			FENCE,
			""
		].join("\n");
	}

	save(): void {
		if (this.saveTimer) window.clearTimeout(this.saveTimer);
		this.saveTimer = window.setTimeout(() => {
			this.saveTimer = null;
			void this.writeNow();
		}, 350);
	}

	async flush(): Promise<void> {
		if (this.saveTimer) {
			window.clearTimeout(this.saveTimer);
			this.saveTimer = null;
		}
		await this.writeNow();
	}

	private async writeNow(): Promise<void> {
		if (!this.hydrated) {
			console.warn("[ledgerbook] 账本还没载入完成，跳过这次写入以免覆盖数据");
			return;
		}
		if (this.degraded) {
			new Notice("账本文件读不出来，当前是只读模式，这次改动没有保存。先修好文件（或从备份恢复）再记。", 12000);
			return;
		}
		// 盘上的内容如果既不是我们上次写的、也不是这次要写的 → 有别的程序（同步盘、另一个窗口）动过它。
		// 这种情况宁可停下来让人看一眼，也不要两边互相覆盖。
		//
		// 判断分两步：先比 (大小, mtime) —— 便宜；对不上才把全文读回来比 —— 贵但极少发生。
		// 一万条账本 1.8MB，写完一次就整份读回一次的话，光是这份 I/O 就比序列化本身贵几十倍。
		const st = await this.statPath();
		if (st && this.lastStat && (st.size !== this.lastStat.size || st.mtime !== this.lastStat.mtime)) {
			const onDisk = await this.readRaw();
			if (onDisk != null && this.lastWritten != null && onDisk !== this.lastWritten) {
				console.error("[ledgerbook] 磁盘内容被外部修改，取消这次写入");
				new Notice("账本文件被其他程序改过了（可能是同步盘或另一个窗口）。为免覆盖，这次没有保存。重开一下这个库再记。", 12000);
				return;
			}
		}
		// 最后一道保险：不许用「0 条记录」覆盖一个本来有记录的文件
		if (!this.data.entries.length) {
			const existing = await this.readRaw();
			if (existing && /"entries"\s*:\s*\[\s*\{/.test(existing)) {
				// 这次会话里本来有记录，现在一条不剩 —— 那是人一条条删的（删最后一条、清空示例），
				// 该让他删。清空前先留一份「清空」备份，后悔还捞得回来。
				if (!this.hadEntries) {
					console.error("[ledgerbook] 拦下一次空数据覆盖");
					new Notice("这次要保存的内容是空的，但磁盘上的账本有记录，已拦下，原文件没有改动。", 12000);
					return;
				}
				await this.backup("清空");
			}
		} else {
			this.hadEntries = true;
		}
		const content = this.serialize();
		// 内容一模一样就别写：一次多余的写入 = 同步盘传 1.8MB + 编辑器整篇重排 + 一次 diff 噪音
		// （典型场景：只点开了弹窗按取消、或者改了又改回原值）
		if (content === this.lastWritten) return;
		this.writing = true;
		try {
			const adapter = this.app.vault.adapter;
			const file = this.app.vault.getAbstractFileByPath(this.path);
			if (file instanceof TFile) {
				await this.app.vault.modify(file, content);
			} else if (await adapter.exists(this.path)) {
				// 文件在盘上但还没进索引（启动初期），直接写盘，别去 create 撞「已存在」
				await adapter.write(this.path, content);
			} else {
				await this.ensureFolder();
				await this.app.vault.create(this.path, content);
			}
			this.lastWritten = content;
			// 记下自己写完后的指纹，下次保存才有得比
			this.lastStat = (await this.statPath()) ?? this.lastStat;
		} catch (err) {
			console.error("[ledgerbook] 写入失败", err);
			new Notice("账本保存失败，请检查数据文件路径");
		} finally {
			// 给 vault 事件一点时间，避免自己写入触发重载
			window.setTimeout(() => (this.writing = false), 600);
		}
	}

	private async ensureFolder(): Promise<void> {
		const parts = this.path.split("/");
		parts.pop();
		if (!parts.length) return;
		let cur = "";
		for (const p of parts) {
			cur = cur ? `${cur}/${p}` : p;
			const existing = this.app.vault.getAbstractFileByPath(cur);
			if (!existing) {
				try {
					await this.app.vault.createFolder(cur);
				} catch {
					/* 并发创建时忽略 */
				}
			}
		}
	}

	/** 外部修改（比如同步）后重新载入 */
	async reloadFromDisk(): Promise<void> {
		const raw = await this.readRaw();
		if (raw == null) return;
		const parsed = this.parseContent(raw);
		if (parsed) {
			this.data = this.migrate(parsed);
			this.lastWritten = raw;
			this.degraded = false;
			this.notify();
		}
	}

	/**
	 * 只问文件的大小和修改时间，不读内容。
	 * 拿来判断「盘上是不是被别人动过」—— 比读全文便宜三个数量级。
	 */
	private async statPath(): Promise<{ size: number; mtime: number } | null> {
		try {
			const st = await this.app.vault.adapter?.stat(this.path);
			return st ? { size: st.size, mtime: st.mtime } : null;
		} catch {
			return null;
		}
	}

	/** 直接问磁盘，不依赖 vault 索引（启动初期索引可能还没建好）。三条路都走一遍，再重试一次 */
	private async readRaw(): Promise<string | null> {		const attempt = async (): Promise<string | null> => {
			try {
				const adapter = this.app.vault.adapter;
				if (adapter && (await adapter.exists(this.path))) return await adapter.read(this.path);
			} catch (err) {
				console.error("[ledgerbook] adapter 读盘失败", err);
			}
			try {
				const file = this.app.vault.getAbstractFileByPath(this.path);
				if (file instanceof TFile) return await this.app.vault.read(file);
			} catch (err) {
				console.error("[ledgerbook] vault 读取失败", err);
			}
			return null;
		};

		let raw = await attempt();
		if (raw == null) {
			// 启动初期可能还没就绪，等一拍再试
			await new Promise((r) => window.setTimeout(r, 150));
			raw = await attempt();
		}
		return raw;
	}

	shouldReload(path: string): boolean {
		// 还有没落盘的改动时，绝不拿磁盘上的旧内容覆盖内存 —— 否则刚导入的记录会被悄悄吃掉
		return !this.writing && this.saveTimer === null && normalizePath(path) === this.path;
	}

	/* ---------------- 备份 ---------------- */

	async backup(tag = "手动"): Promise<string | null> {
		const raw = await this.readRaw();
		if (!raw || !raw.trim()) return null;
		// 备份别跟账本挤在同一个抽屉里 —— 一个月能攒出十几个文件，
		// 混在一起就分不清哪个是数据哪个是历史。设置里给了位置就听设置的
		const dataFolder = this.path.split("/").slice(0, -1).join("/");
		const folder = (this.plugin.settings.backupFolder || "").trim() || dataFolder;
		// 带秒，避免同一分钟里备份两次撞名（撞名会 create 失败 → 备份被静默跳过）
		const d = new Date();
		const p2 = (n: number) => String(n).padStart(2, "0");
		const stamp = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}-${p2(d.getHours())}-${p2(d.getMinutes())}-${p2(d.getSeconds())}`;
		const base = `${BACKUP_PREFIX}${tag}-${stamp}`;
		const folderPath = normalizePath(folder);
		try {
			let full = normalizePath(`${folder ? folderPath + "/" : ""}${base}.md`);
			for (let i = 2; (await this.app.vault.adapter.exists(full)) && i < 100; i++) {
				full = normalizePath(`${folder ? folderPath + "/" : ""}${base}-${i}.md`);
			}
			await this.app.vault.create(full, raw);
			await this.pruneBackups(folder);
			return full;
		} catch (err) {
			console.error("[ledgerbook] 备份失败", err);
			new Notice("账本备份失败，请检查目录权限");
			return null;
		}
	}

	private async pruneBackups(folder: string): Promise<void> {
		const dir = this.app.vault.getAbstractFileByPath(normalizePath(folder || "/"));
		if (!(dir instanceof TFolder)) return;
		const backups = dir.children
			.filter((c): c is TFile => c instanceof TFile && c.name.startsWith(BACKUP_PREFIX))
			.sort((a, b) => b.stat.mtime - a.stat.mtime);
		for (const old of backups.slice(12)) {
			try {
				await this.app.fileManager.trashFile(old);
			} catch {
				/* 忽略 */
			}
		}
	}

	/* ---------------- 订阅 ---------------- */

	subscribe(fn: () => void): () => void {
		this.listeners.add(fn);
		return () => this.listeners.delete(fn);
	}

	notify(): void {
		this.listeners.forEach((fn) => {
			try {
				fn();
			} catch (err) {
				console.error("[ledgerbook] 渲染失败", err);
			}
		});
	}

	private touch(): void {
		this.notify();
		this.save();
	}

	/** 外部模块（食物开销联动）改完 data 之后调一下，落盘 + 重绘 */
	markChanged(): void {
		this.touch();
	}

	/* ---------------- 记录 ---------------- */

	upsertEntry(raw: EntryInput, opts: { silent?: boolean } = {}): Entry {
		const now = Date.now();
		// 明细里混了负数就先把方向定下来：净输记支出、净赢记收入。
		// 放在最前面 —— 后面的 precision、mark、temp 全都跟着 kind 走
		const input = normalizeNetEntry(raw);
		const precision = input.kind === "income" ? (input.date.length === 7 ? "month" : "day") : "day";
		// 只有月份的那种日期（收入弹窗里选的）落到支出上时补成月初：
		// 净额账在收入那一侧填了负数、翻成支出之后，日期不能只剩「2026-11」这七个字
		const date = precision === "month" ? input.date.slice(0, 7) : input.date.length >= 10 ? input.date.slice(0, 10) : input.date.slice(0, 7) + "-01";
		const icon = (input.icon || "").trim();
		// 备注是「一行」纯文本，换行一律压成空格
		const memo = (input.memo || "").replace(/[\r\n]+/g, " ").trim();
		const markInput = input.mark;
		// 记号：必须是设置里真有、且方向对得上的那个 id。
		// 以前的写死校验（支出只认 bad）挡不住用户自己加的记号，改查表；
		// 表里没有的 id 一律当没填，别让界面认不出的字符串混进账本
		const markOf = (): Mark | undefined => {
			const def = markById(this.data.settings, markInput);
			if (!def || def.kind !== input.kind) return undefined;
			return def.id;
		};
		const existing = input.id ? this.data.entries.find((e) => e.id === input.id) : undefined;
		/**
		 * 分类必须落在记录自己的方向上。
		 * 支出分类和收入分类是两套 id —— 净额账翻边（赢了）之后，原来那个支出分类挂上去
		 * 谁都不认，重载一次就读成「未分类」。这里兜一道，任何调用方传错都不会丢分类。
		 */
		const categoryId = input.categoryId ? this.categoryForKind(input.categoryId, input.kind) : input.categoryId;
		/**
		 * 订阅标记：只有支出才谈得上订阅。
		 * 和 mark 一样的约定 —— 没传就保留原来的，传空串才是「取消订阅」。
		 * 标成临时支出（会出掉）的时候必须清掉：同一个东西不可能既每月扣又卖掉。
		 */
		const subOf = (prev?: SubCycle, temp?: boolean): SubCycle | undefined => {
			if (input.kind !== "expense" || temp) return undefined;
			if (input.sub === "month" || input.sub === "year") return input.sub;
			if (input.sub === "") return undefined;
			return prev;
		};
		/**
		 * 临时支出：买了还会二手出掉。没传就保留原来的，传 false 才是取消。
		 * 它和订阅互斥，谁在最后决定由 subOf 那边让路。
		 */
		const tempOf = (prev?: boolean): boolean | undefined => {
			if (input.kind !== "expense") return undefined;
			if (input.temp === undefined) return prev;
			return input.temp === true ? true : undefined;
		};
		/**
		 * 出差待报销：没传就保留原来的，false 才是取消。
		 * 只有支出才谈得上 —— 一笔收入不可能是「我先垫着的钱」。
		 */
		const pendingOf = (prev?: boolean): boolean | undefined => {
			if (input.kind !== "expense") return undefined;
			if (input.pendingReimb === undefined) return prev;
			return input.pendingReimb === true ? true : undefined;
		};
		/**
		 * 亏损：直接存填的数。0 / 空 = 没填，也就不会进预算。
		 * 收支都可能有 —— 支出是买贵了，收入是少拿了。
		 */
		const lossOf = (prev?: number): number | undefined => {
			const raw = input.loss === undefined ? prev : input.loss;
			const v = Math.round(Number(raw ?? 0) * 100) / 100;
			return Number.isFinite(v) && v > 0 ? v : undefined;
		};
		/**
		 * 回收价：只有临时支出才留得住。0 / 空 = 先按一分钱收不回来算，
		 * 存 undefined 而不是 0 —— 两种说法在界面上是一个意思，少一种状态少一种 bug。
		 */
		const resaleOf = (prev: number | undefined, temp: boolean | undefined): number | undefined => {
			if (input.kind !== "expense" || !temp) return undefined;
			const raw = input.resale === undefined ? prev : input.resale;
			const v = Math.round(Number(raw ?? 0) * 100) / 100;
			return Number.isFinite(v) && v > 0 ? v : undefined;
		};
		/**
		 * 关联的储值卡：只认支出，而且卡必须还在。
		 * 已经不存在的卡（被删了）就当没关联，免得列表里挂着一个空名字。
		 */
		const cardOf = (prev?: string): string | undefined => {
			if (input.kind !== "expense") return undefined;
			const id = input.cardId === undefined ? prev : input.cardId;
			if (!id) return undefined;
			return this.data.cards.some((c) => c.id === id) ? id : undefined;
		};
		/**
		 * 用掉多少赠金：赠金是买卡时白送的，花掉它不算支出，所以单独存一个数，
		 * amount 那边只记真金白银扣的本金。没关联卡的时候这个数没意义，一起清掉。
		 */
		const bonusOf = (prev: number | undefined, card: string | undefined, prevCard?: string): number | undefined => {
			if (input.kind !== "expense" || !card) return undefined;
			// 换了一张卡就别把上一张卡的赠金数带过来 —— 那是另一张卡的钱
			const keep = card === prevCard ? prev : undefined;
			const raw = input.cardBonus === undefined ? keep : input.cardBonus;
			const v = Math.round(Number(raw) * 100) / 100;
			return v > 0 ? v : undefined;
		};
		/**
		 * 明细：一条记录里的小项。没传就保留原来的，传空数组才是「这一笔没有明细」。
		 * 金额为 0 或者填不出数的行直接丢掉 —— 存着也只会让列表里多一行「0 元」。
		 *
		 * **负数要留着**：那是按净额记的账（赢了的那几行），丢了整条就只剩输的场次。
		 *
		 * 行日期是可选的：只有按天记的记录才谈得上哪一天（收入按月记）。
		 * 和整条同一天的行不存日期 —— 那等于没填，以后改整条日期时它该跟着走。
		 */
		const itemsOf = (prev?: EntryItem[]): EntryItem[] | undefined => {
			if (input.items === undefined) return prev;
			const list: EntryItem[] = [];
			for (const it of input.items) {
				const v = Math.round(Number(it?.amount) * 100) / 100;
				if (!Number.isFinite(v) || Math.abs(v) < ZERO) continue;
				const one: EntryItem = { note: (it?.note || "").trim(), amount: v };
				// 净额记录（收入）也可能按天摊 —— 它的 precision 同样是 day，别拿 kind 卡它
				const day = precision === "day" ? parseItemDate(String(it?.date || ""), date) : undefined;
				if (typeof day === "string" && day !== date) one.date = day;
				list.push(one);
			}
			return list.length ? list : undefined;
		};
		/**
		 * 分次的 from 默认跟着记录日期走：只改了日期（比如在日历里拖走）时，
		 * 起点也跟着挪；但如果用户手动设过一个不同的起点，就别动它。
		 */
		const spreadOf = (prev?: Spread): Spread | undefined => {
			if (input.kind !== "expense" || precision !== "day") return undefined;
			if (input.spread !== undefined) return normalizeSpread(input.spread, date);
			if (!prev) return undefined;
			const followDate = prev.from === (existing?.date || "").slice(0, 10);
			return normalizeSpread({ ...prev, from: followDate ? date : prev.from }, date);
		};
		if (existing) {
			// 卡换了，赠金也得跟着重新算：留着上一张卡的数会算到这张卡头上
			const nextCard = cardOf(existing.cardId);
			// 先定「是不是临时支出」，订阅要给它让路
			const nextTemp = tempOf(existing.temp);
			Object.assign(existing, {
				kind: input.kind,
				amount: Math.round(input.amount * 100) / 100,
				date,
				month: monthKeyOf(date),
				precision,
				categoryId,
				note: input.note || "",
				// 明细：漏了这一行，编辑一条多项记录就等于把里面的小项全删了
				items: itemsOf(existing.items),
				// 和 icon 一样的规矩：没传 memo 就保留原来的
				memo: input.memo === undefined ? existing.memo : memo || undefined,
				// 没传 icon 就保留原来的，别让「只改个金额」把图标抹掉
				icon: input.icon === undefined ? existing.icon : icon || undefined,
				mark: markInput === undefined ? existing.mark : markOf(),
				// 老记录上的 badReason 由读盘时并进备注，这里不再写这个字段
				badReason: undefined,
				spread: spreadOf(existing.spread),
				sub: subOf(existing.sub, nextTemp),
				temp: nextTemp,
				resale: resaleOf(existing.resale, nextTemp),
				loss: lossOf(existing.loss),
				cardId: nextCard,
				cardBonus: bonusOf(existing.cardBonus, nextCard, existing.cardId),
				// 自定义属性：没传就保留，传了就整体替换（空串的值在里面被丢掉）
				custom: input.custom === undefined ? existing.custom : normalizeCustomValues(input.custom),
				pendingReimb: pendingOf(existing.pendingReimb),
				updatedAt: now
			});
			// 明细被删短了：指向不到了的物品退回「对整笔」，别指到另一项头上
			this.pruneGoodsOfEntry(existing);
			// 方向改了（支出↔收入）：出差单里那一边就挂不住了
			this.reconcileTrips(existing);
			if (!opts.silent) this.touch();
			return existing;
		}
		const firstCard = cardOf(undefined);
		const firstTemp = tempOf(undefined);
		const entry: Entry = {
			id: uid("e"),
			kind: input.kind,
			amount: Math.round(input.amount * 100) / 100,
			date,
			month: monthKeyOf(date),
			precision,
			categoryId,
			note: input.note || "",
			items: itemsOf(undefined),
			memo: memo || undefined,
			icon: icon || undefined,
			mark: markOf(),
			spread: spreadOf(undefined),
			sub: subOf(undefined, firstTemp),
			temp: firstTemp,
			resale: resaleOf(undefined, firstTemp),
			loss: lossOf(undefined),
			cardId: firstCard,
			cardBonus: bonusOf(undefined, firstCard),
			custom: normalizeCustomValues(input.custom),
			pendingReimb: pendingOf(undefined),
			createdAt: now,
			updatedAt: now
		};
		this.data.entries.push(entry);
		if (!opts.silent) this.touch();
		return entry;
	}

	/**
	 * 一次记很多笔：攒了一堆的零碎（早上一杯、中午一份、路上买瓶水），
	 * 一条一条开弹窗太费劲，就一次性写成一串记录。
	 *
	 * 逐条调 upsertEntry 会重绘 + 排一次存盘 N 次 —— 二十行足够让界面卡一下，
	 * 所以每条都静默写，最后只 touch 一次。
	 */
	addEntries(inputs: EntryInput[]): Entry[] {
		const out: Entry[] = [];
		for (const input of inputs) out.push(this.upsertEntry(input, { silent: true }));
		if (out.length) this.touch();
		return out;
	}

	/**
	 * 标 / 取消「出差待报销」。
	 *
	 * 只动这一个字段，所以不走 upsertEntry —— 那条路会把没传的字段（名称、备注、记号）
	 * 一并重写，右键点一下就把备注抹了。
	 */
	setPendingReimb(id: string, on: boolean): boolean {
		const e = this.data.entries.find((x) => x.id === id);
		if (!e || e.kind !== "expense") return false;
		const next = on ? true : undefined;
		if (e.pendingReimb === next) return false;
		e.pendingReimb = next;
		e.updatedAt = Date.now();
		this.touch();
		return true;
	}

	/**
	 * 标 / 取消「这条上首页」。
	 *
	 * 首页顶部的记号卡最多摆三条，摆哪三条由用户自己挑 —— 不是替他取最近的。
	 * 和 setPendingReimb 一样只动一个字段，避免顺手抹掉备注。
	 */
	setHome(id: string, on: boolean): boolean {
		const e = this.data.entries.find((x) => x.id === id);
		if (!e) return false;
		const next = on ? true : undefined;
		if (e.home === next) return false;
		e.home = next;
		e.updatedAt = Date.now();
		this.touch();
		return true;
	}

	/** 已经挑上首页的条目（同一个记号下，按日期倒序） */
	homeEntries(markId: string): Entry[] {
		return this.data.entries
			.filter((e) => e.mark === markId && e.home === true)
			.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
	}

	/**
	 * 把一笔记录挪到另一天（日历里拖着走）。
	 * 只改日期和月份，其它字段一律不动 —— 特别是 icon 和金额，不能被一次拖动弄丢。
	 *
	 * 明细里各自带日期的行跟着整条一起平移：拖一下是「这一串零碎整体挪几天」，
	 * 不是「只挪外面那一格、里面几项留在原地」。
	 */
	moveEntryToDate(id: string, date: string): boolean {
		const e = this.data.entries.find((x) => x.id === id);
		if (!e) return false;
		const next = e.precision === "month" ? date.slice(0, 7) : date.slice(0, 10);
		if (next === e.date) return false;
		const delta = e.precision === "day" ? gapDays(e.date.slice(0, 10), next) : 0;
		e.date = next;
		e.month = monthKeyOf(next);
		this.shiftItemDates(e, delta);
		e.updatedAt = Date.now();
		this.touch();
		return true;
	}

	/** 明细里的行日期整体平移。没填日期的行不用动 —— 它们本来就跟着整条走 */
	private shiftItemDates(e: Entry, delta: number): void {
		if (!delta || !e.items?.length) return;
		e.items = e.items.map((it) => (it.date ? { ...it, date: addDays(it.date, delta) } : it));
	}

	deleteEntry(id: string): void {
		const idx = this.data.entries.findIndex((e) => e.id === id);
		if (idx >= 0) {
			this.data.entries.splice(idx, 1);
			this.data.services = this.data.services.filter((s) => s.entryId !== id);
			this.detachFromProjects([id]);
			this.detachFromTrips([id]);
			this.touch();
		}
	}

	/** 明细改短之后，物品里指向越界下标的那几格清掉（线还留着，退回对整笔） */
	private pruneGoodsOfEntry(entry: Entry): void {
		const n = entry.items?.length || 0;
		for (const g of this.data.goods) {
			if (g.entryId !== entry.id || g.itemIndex === undefined) continue;
			if (!(g.itemIndex >= 0 && g.itemIndex < n)) g.itemIndex = undefined;
		}
	}

	/** 批量改分类 / 改日期。收入保持「只到月」的精度，不会被塞进一个具体的天。 */
	updateMany(ids: string[], patch: { categoryId?: string; date?: string }): number {
		const set = new Set(ids);
		const now = Date.now();
		let n = 0;
		for (const e of this.data.entries) {
			if (!set.has(e.id)) continue;
			if (patch.categoryId) e.categoryId = patch.categoryId;
			if (patch.date) {
				const raw = patch.date.length === 7 ? `${patch.date}-01` : patch.date.slice(0, 10);
				const date = e.kind === "income" ? raw.slice(0, 7) : raw;
				const delta = e.precision === "day" ? gapDays(e.date.slice(0, 10), date) : 0;
				e.date = date;
				e.precision = e.kind === "income" ? "month" : "day";
				e.month = monthKeyOf(date);
				this.shiftItemDates(e, delta);
			}
			e.updatedAt = now;
			n++;
		}
		if (n) this.touch();
		return n;
	}

	/** 批量平移日期。收入按结果所在的月份归类，所以跨月是正常结果。 */
	shiftMany(ids: string[], days: number): number {
		if (!days) return 0;
		const set = new Set(ids);
		const now = Date.now();
		let n = 0;
		for (const e of this.data.entries) {
			if (!set.has(e.id)) continue;
			const base = e.date.length === 7 ? `${e.date}-01` : e.date;
			const d = new Date(`${base}T00:00:00`);
			if (Number.isNaN(d.getTime())) continue;
			d.setDate(d.getDate() + days);
			const next = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
			e.date = e.kind === "income" ? next.slice(0, 7) : next;
			e.precision = e.kind === "income" ? "month" : "day";
			e.month = monthKeyOf(e.date);
			this.shiftItemDates(e, days);
			e.updatedAt = now;
			n++;
		}
		if (n) this.touch();
		return n;
	}

	/** 只改月份，保留各自原本的「日」（31 号落到小月会自动收成月末） */
	setMonthMany(ids: string[], month: string): number {
		const set = new Set(ids);
		const [y, m] = month.split("-").map(Number);
		if (!y || !m) return 0;
		const lastDay = new Date(y, m, 0).getDate();
		const now = Date.now();
		let n = 0;
		for (const e of this.data.entries) {
			if (!set.has(e.id)) continue;
			if (e.kind === "income") {
				e.date = month;
				e.precision = "month";
			} else {
				const day = e.date.length === 10 ? Number(e.date.slice(8, 10)) : 1;
				e.date = `${month}-${String(Math.min(day || 1, lastDay)).padStart(2, "0")}`;
				e.precision = "day";
				// 明细行的日期跟着搬到同一个月，日子能留就留
				if (e.items?.length) {
					e.items = e.items.map((it) => {
						if (!it.date) return it;
						const d = Number(it.date.slice(8, 10)) || 1;
						return { ...it, date: `${month}-${String(Math.min(d, lastDay)).padStart(2, "0")}` };
					});
				}
			}
			e.month = month;
			e.updatedAt = now;
			n++;
		}
		if (n) this.touch();
		return n;
	}

	deleteMany(ids: string[]): number {
		const set = new Set(ids);
		const before = this.data.entries.length;
		this.data.entries = this.data.entries.filter((e) => !set.has(e.id));
		const gone = before - this.data.entries.length;
		if (gone) {
			this.data.services = this.data.services.filter((s) => !set.has(s.entryId));
			this.detachFromProjects(set);
			this.detachFromTrips(set);
			this.touch();
		}
		return gone;
	}

	/**
	 * 复制一笔（固定支出每周、每月都要记，复制比重新填快）。
	 * shift 用日期节奏：same 就是同一天再来一笔，week 是下周同一天，month 是下个月同一天。
	 * 分次记录整份复制（新的那份从新日期起算），记号也跟着走 —— 既然是「一样的再来一次」。
	 */
	/**
	 * 复制一笔记录。shift 是「日期往后挪多久」：
	 * same = 同一天；day/week/month = 往后挪一格；today = 就记成今天（续费用）。
	 */
	duplicateEntry(id: string, shift: "same" | "day" | "week" | "month" | "today" = "same"): Entry | undefined {
		const src = this.getEntry(id);
		if (!src) return undefined;
		const now = Date.now();
		const nextDate =
			shift === "today"
				? todayISO()
				: shift === "same" || src.precision === "month"
					? src.date
					: spreadDate(src.date.slice(0, 10), 1, shift === "week" ? "week" : shift === "month" ? "month" : "day");
		// 明细行的日期跟着整条平移：复制到下周，里面那几项也一起挪到下周，
		// 不然新的一条会落回原来的日子，统计上两份钱挤在同一天
		const itemShift = src.precision === "day" ? gapDays(src.date.slice(0, 10), nextDate) : 0;
		const copy: Entry = {
			id: uid("e"),
			kind: src.kind,
			amount: src.amount,
			date: src.precision === "month" ? src.date : nextDate,
			month: monthKeyOf(src.precision === "month" ? src.date : nextDate),
			precision: src.precision,
			categoryId: src.categoryId,
			note: src.note,
			// 明细跟着走：复制一笔「早饭+奶茶」的账，明细当然也是这几项
			items: src.items
				? src.items.map((it) => (it.date && itemShift ? { ...it, date: addDays(it.date, itemShift) } : { ...it }))
				: undefined,
			memo: src.memo,
			icon: src.icon,
			mark: src.mark,
			spread: src.spread ? normalizeSpread({ ...src.spread, from: nextDate }, nextDate) : undefined,
			// 复制的多半是「下个月的同一笔」，订阅标记要跟着走，否则新的一条就掉出订阅卡片了
			sub: src.sub,
			// 临时支出同理：又买了一张卡带，回收价大概率也差不多，先跟着，回头再改
			temp: src.temp,
			resale: src.resale,
			// 卡是「这张卡还能刷」的同一个钱包，复制出来也该是同一张
			cardId: src.cardId,
			// 复制同一笔时赠金抵消也跟着走，否则新的一条会凭空全算成本金
			cardBonus: src.cardBonus,
			// 下个月再垫一笔同样的：还是待报销，别因为复制就变回普通支出
			pendingReimb: src.pendingReimb,
			createdAt: now,
			updatedAt: now
		};
		this.data.entries.push(copy);
		this.touch();
		return copy;
	}

	/* ---------------- 放钱的地方 / 储蓄快照 ---------------- */

	account(id: string): Account | undefined {
		return this.data.accounts.find((a) => a.id === id);
	}

	addAccount(input: { name: string; icon?: string; invest?: boolean }): Account {
		const account: Account = {
			id: uid("acc"),
			name: (input.name || "").trim() || "新账户",
			icon: (input.icon || "").trim() || undefined,
			invest: input.invest ? true : undefined,
			createdAt: Date.now()
		};
		this.data.accounts.push(account);
		this.touch();
		return account;
	}

	updateAccount(id: string, patch: { name?: string; icon?: string; invest?: boolean; archived?: boolean }): void {
		const a = this.data.accounts.find((x) => x.id === id);
		if (!a) return;
		if (patch.name !== undefined) a.name = patch.name.trim() || a.name;
		if (patch.icon !== undefined) a.icon = patch.icon.trim() || undefined;
		// 改「是不是投资」会直接改历史快照的口径 —— 这不算错，正是改错了账号分类时该做的事
		if (patch.invest !== undefined) a.invest = patch.invest ? true : undefined;
		if (patch.archived !== undefined) a.archived = patch.archived ? true : undefined;
		this.touch();
	}

	/**
	 * 删账户：历史快照里它的那一行也一起删掉（否则那笔钱永远算在总储蓄里，又没名字可看）。
	 * 只是不想再填它、但历史要留住的话，用 archived。
	 */
	deleteAccount(id: string): void {
		this.data.accounts = this.data.accounts.filter((a) => a.id !== id);
		for (const s of this.data.savings) {
			const before = s.lines.length;
			s.lines = s.lines.filter((l) => l.accountId !== id);
			if (s.lines.length !== before) s.updatedAt = Date.now();
		}
		this.touch();
	}

	snapshot(id: string): SavingSnapshot | undefined {
		return this.data.savings.find((s) => s.id === id);
	}

	/** 上一次快照（按日期）。新建一次时用它预填余额 */
	lastSnapshot(before?: string): SavingSnapshot | undefined {
		const list = this.data.savings.slice().sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
		const pool = before ? list.filter((s) => s.date < before) : list;
		return pool[pool.length - 1];
	}

	/**
	 * 记一次储蓄（或改某一次）。
	 *
	 * 这里**不动 entries**：储蓄快照记的是「那天一共有多少钱」，和流水是两回事。
	 * 把工资再记一遍只会让收入翻倍，所以只在两处各记各的。
	 */
	upsertSnapshot(input: {
		id?: string;
		date: string;
		lines: SavingLine[];
		investIn?: number;
		note?: string;
	}): SavingSnapshot {
		const now = Date.now();
		const date = isDate(input.date) ? input.date : todayISO();
		const lines: SavingLine[] = input.lines
			.map((l) => ({ accountId: l.accountId, amount: Math.round(Number(l.amount) * 100) / 100 }))
			.filter((l) => l.accountId && Number.isFinite(l.amount));
		const investIn = Math.round(Number(input.investIn) * 100) / 100;
		const patch = {
			date,
			month: monthKeyOf(date),
			lines,
			investIn: Number.isFinite(investIn) && investIn !== 0 ? investIn : undefined,
			note: (input.note || "").replace(/[\r\n]+/g, " ").trim() || undefined,
			updatedAt: now
		};
		const existing = input.id ? this.data.savings.find((s) => s.id === input.id) : undefined;
		if (existing) {
			Object.assign(existing, patch);
			this.touch();
			return existing;
		}
		const snap: SavingSnapshot = { id: uid("sv"), ...patch, createdAt: now };
		this.data.savings.push(snap);
		this.data.savings.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
		this.touch();
		return snap;
	}

	deleteSnapshot(id: string): void {
		this.data.savings = this.data.savings.filter((s) => s.id !== id);
		this.touch();
	}

	/* ---------------- 物品（比单价） ---------------- */

	goodsById(id: string): Goods | undefined {
		return this.data.goods.find((g) => g.id === id);
	}

	/** 整笔支出对应的物品记录（分项记的那些不算 —— 它们各管一项） */
	goodsOfEntry(entryId: string): Goods | undefined {
		return this.data.goods.find((g) => g.entryId === entryId && g.itemIndex === undefined);
	}

	/** 这条支出的某一项明细对应的物品记录 */
	goodsOfEntryItem(entryId: string, itemIndex: number): Goods | undefined {
		if (!Number.isInteger(itemIndex) || itemIndex < 0) return undefined;
		return this.data.goods.find((g) => g.entryId === entryId && g.itemIndex === itemIndex);
	}

	/** 这条支出已经记过的各项：key 是明细下标 */
	goodsOfEntryItems(entryId: string): Map<number, Goods> {
		const map = new Map<number, Goods>();
		for (const g of this.data.goods) {
			if (g.entryId === entryId && g.itemIndex !== undefined) map.set(g.itemIndex, g);
		}
		return map;
	}

	/**
	 * 同一个物品、同一个单位的上一次购买（日期早于 before）。
	 *
	 * 比价只和「单位一样」的那几次比：450ml 和 0.45L 在账本里是两串数，
	 * 硬换算只会把人的记法改掉，不如分串记 —— 界面上说清楚「单位不同就不比」。
	 */
	lastGoods(name: string, unit: string, before?: string, excludeId?: string): Goods | undefined {
		const n = name.trim();
		const u = unit.trim();
		if (!n || !u) return undefined;
		const pool = this.data.goods
			.filter((g) => g.name === n && g.unit === u && g.id !== excludeId)
			.filter((g) => !before || g.date < before)
			.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
		return pool[pool.length - 1];
	}

	/** 同一分类里上一次同单位 —— 单价按类比，换个牌子也还比得了 */
	lastGoodsOfCategory(categoryId: string, unit: string, before?: string, excludeId?: string): Goods | undefined {
		const u = unit.trim();
		if (!categoryId || !u) return undefined;
		const pool = this.data.goods
			.filter((g) => g.categoryId === categoryId && g.unit === u && g.id !== excludeId)
			.filter((g) => !before || g.date < before)
			.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
		return pool[pool.length - 1];
	}

	/** 名称输入框的建议：记过的东西 + 它最近一次用的单位，最近买过的排前面 */
	goodsNames(): { name: string; unit: string; count: number; last: string }[] {
		const map = new Map<string, { name: string; unit: string; count: number; last: string }>();
		for (const g of this.data.goods) {
			const one = map.get(g.name);
			if (!one) map.set(g.name, { name: g.name, unit: g.unit, count: 1, last: g.date });
			else {
				one.count++;
				// 组头显示最新那次的单位；日期一样时按创建顺序取后来的
				if (g.date >= one.last) {
					one.unit = g.unit;
					one.last = g.date;
				}
			}
		}
		return [...map.values()].sort((a, b) => (a.last === b.last ? b.count - a.count : a.last < b.last ? 1 : -1));
	}

	/**
	 * 记一次物品（或改某一次）。
	 *
	 * 只写 goods，**不动 entries** —— 从支出收编过来的那条支出还在，这边只是多留一对
	 * 「容量 / 价格」，用来算单价。容量算不出来（0 或负数）就不存，返回 null 让弹窗提示。
	 */
	upsertGoods(input: GoodsInput): Goods | null {
		const now = Date.now();
		const name = (input.name || "").trim();
		let unit = (input.unit || "").trim() || "份";
		const amount = Math.round(Number(input.amount) * 1000) / 1000;
		const price = Math.round(Number(input.price) * 100) / 100;
		if (!name) return null;
		if (!(Number.isFinite(amount) && amount > 0)) return null;
		if (!(Number.isFinite(price) && price >= 0)) return null;
		const date = isDate(input.date) ? input.date : todayISO();

		const existing = input.id ? this.data.goods.find((g) => g.id === input.id) : undefined;
		// entryId：undefined = 保持原样，null = 明确断开
		const entryId = input.entryId === null ? undefined : input.entryId !== undefined ? input.entryId : existing?.entryId;
		// 分类同理：undefined = 保持原样，null = 变回未分类。得真存在才收，删掉的分类不能从旧记录里复活
		const wantedCategory = input.categoryId === null ? undefined : input.categoryId !== undefined ? input.categoryId : existing?.categoryId;
		const category = wantedCategory ? this.data.goodsCategories.find((c) => c.id === wantedCategory) : undefined;
		// 单位跟着分类走：新记的用分类的单位，这里传什么都盖不掉；
		// 分类还没定过单位，就把这次记的单位定成分类的单位。
		// 老记录留在原类里不动它 —— 容量是按老单位填的，换单位等于改历史单价；
		// 但明确挪到另一类了，就按新类的单位记（弹窗里看到的也是新单位）
		if (category) {
			if (!category.unit) category.unit = unit;
			else if (!existing || existing.unit === category.unit || existing.categoryId !== category.id) unit = category.unit;
		}
		const linkedEntry = entryId ? this.data.entries.find((e) => e.id === entryId) : undefined;
		// itemIndex：undefined = 保持原样，null = 改成对整笔。只有那条支出真有这一项才留得住
		const rawItem = input.itemIndex === null ? undefined : input.itemIndex !== undefined ? input.itemIndex : existing?.itemIndex;
		const itemIndex =
			rawItem !== undefined && linkedEntry?.items && Number.isInteger(rawItem) && rawItem >= 0 && rawItem < linkedEntry.items.length
				? rawItem
				: undefined;
		const patch = {
			name,
			amount,
			unit,
			price,
			date,
			// 线断了，明细下标也跟着没意义
			entryId: linkedEntry ? linkedEntry.id : undefined,
			itemIndex,
			categoryId: category?.id,
			icon: (input.icon || "").trim() || undefined,
			note: (input.note || "").replace(/[\r\n]+/g, " ").trim() || undefined,
			updatedAt: now
		};

		// 一条支出的同一项只能对上一次购买（没分项的那一格单独算一格）：
		// 挂到这一格上，原来占着同一格的那条自动松手
		if (patch.entryId) {
			for (const g of this.data.goods) {
				if (g.id !== existing?.id && g.entryId === patch.entryId && g.itemIndex === patch.itemIndex) {
					g.entryId = undefined;
					g.itemIndex = undefined;
				}
			}
		}
		if (existing) {
			Object.assign(existing, patch);
			this.touch();
			return existing;
		}
		const one: Goods = { id: uid("g"), ...patch, createdAt: now };
		this.data.goods.push(one);
		this.data.goods.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
		this.touch();
		return one;
	}

	/** 删一次物品记录。挂着的支出不动 —— 那是账本里的钱，和比价是两件事 */
	deleteGoods(id: string): void {
		this.data.goods = this.data.goods.filter((g) => g.id !== id);
		this.touch();
	}

	/* ---------------- 物品分类 ---------------- */

	goodsCategory(id: string): GoodsCategory | undefined {
		return this.data.goodsCategories.find((c) => c.id === id);
	}

	goodsCategoriesOf(includeArchived = false): GoodsCategory[] {
		return this.data.goodsCategories.filter((c) => includeArchived || !c.archived);
	}

	addGoodsCategory(name: string, color = "#8FA6C0", icon = "✨", unit = ""): GoodsCategory {
		const cat: GoodsCategory = { id: uid("gc"), name: name.trim() || "新分类", color, icon };
		const u = unit.trim();
		if (u) cat.unit = u;
		this.data.goodsCategories.push(cat);
		this.touch();
		return cat;
	}

	/** 改名 / 换色 / 换图标 / 停用。记录挂的是 id，改名自动同步 */
	updateGoodsCategory(id: string, patch: Partial<GoodsCategory>): void {
		const cat = this.goodsCategory(id);
		if (!cat) return;
		Object.assign(cat, patch);
		this.touch();
	}

	/** 这一类下面记了几次（不是几种物品） */
	countGoodsOfCategory(id: string): number {
		return this.data.goods.filter((g) => g.categoryId === id).length;
	}

	/**
	 * 删一个物品分类。下面的记录不删，只变回「未分类」——
	 * 物品页本来就是价格档案，不该为了删一个分类把历史价格也删掉。
	 * 返回有多少条记录被放回未分类。
	 */
	deleteGoodsCategory(id: string): number {
		let n = 0;
		for (const g of this.data.goods) {
			if (g.categoryId === id) {
				g.categoryId = undefined;
				g.updatedAt = Date.now();
				n++;
			}
		}
		const idx = this.data.goodsCategories.findIndex((c) => c.id === id);
		if (idx >= 0) this.data.goodsCategories.splice(idx, 1);
		this.touch();
		return n;
	}

	/**
	 * 把一个物品分类往上 / 往下挪一格。
	 *
	 * 分类的顺序就是数组顺序（没有单独的 order 字段），挪数组最省事 ——
	 * 也不会给老账本引入新字段。挪到头就停住，不循环。
	 */
	moveGoodsCategory(id: string, delta: number): void {
		const list = this.data.goodsCategories;
		const i = list.findIndex((c) => c.id === id);
		const j = i + delta;
		if (i < 0 || j < 0 || j >= list.length) return;
		const tmp = list[i];
		list[i] = list[j];
		list[j] = tmp;
		this.touch();
	}


	/* ---------------- 储值卡 ---------------- */

	card(id: string): PrepaidCard | undefined {
		return this.data.cards.find((c) => c.id === id);
	}

	/** 新建或修改一张卡。买了卡不产生支出记录 —— 钱只是换了个地方放 */
	upsertCard(input: CardInput): PrepaidCard {
		const now = Date.now();
		const amount = Math.round(Number(input.amount) * 100) / 100;
		const bonus = Math.round(Number(input.bonus) * 100) / 100;
		const patch = {
			name: (input.name || "").trim() || "未命名卡",
			icon: (input.icon || "").trim() || undefined,
			purchasedAt: isDate(input.purchasedAt) ? input.purchasedAt : todayISO(),
			amount: Number.isFinite(amount) && amount > 0 ? amount : 0,
			bonus: Number.isFinite(bonus) && bonus > 0 ? bonus : undefined,
			expiresAt: isDate(input.expiresAt) ? input.expiresAt : undefined,
			note: (input.note || "").replace(/[\r\n]+/g, " ").trim() || undefined,
			updatedAt: now
		};
		const existing = input.id ? this.data.cards.find((c) => c.id === input.id) : undefined;
		if (existing) {
			Object.assign(existing, patch);
			this.touch();
			return existing;
		}
		const card: PrepaidCard = { id: uid("card"), ...patch, createdAt: now };
		this.data.cards.push(card);
		this.touch();
		return card;
	}

	/** 删卡：卡没了，但用这张卡刷过的记录还在，只把关系断掉 */
	deleteCard(id: string): void {
		this.data.cards = this.data.cards.filter((c) => c.id !== id);
		for (const e of this.data.entries) {
			if (e.cardId !== id) continue;
			e.cardId = undefined;
			// 卡没了，「用掉它多少赠金」也没地方算了
			e.cardBonus = undefined;
		}
		this.touch();
	}

	/**
	 * 把一堆拆开的记录并入成一笔「分次」。
	 *
	 * 保留日期最早的那条当壳子（id 不变，图标、备注、记号都留着），金额改成合计，
	 * spread 按传进来的次数/频率写上去，其余的记录删掉。
	 * 并入后总额不变 —— 这是这个操作唯一的硬要求。
	 */
	mergeIntoSpread(ids: string[], opts: { count: number; freq: Spread["freq"]; from?: string; total?: number }): Entry | null {
		const picked = this.data.entries.filter((e) => ids.includes(e.id) && e.kind === "expense");
		if (picked.length < 2) return null;
		picked.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
		const keep = picked[0];
		const rest = picked.slice(1);
		const total = opts.total && opts.total > 0 ? opts.total : picked.reduce((s, e) => s + e.amount, 0);
		const from = opts.from || keep.date.slice(0, 10);
		const spread = normalizeSpread({ count: opts.count, freq: opts.freq, from }, from);
		if (!spread) return null;

		keep.amount = Math.round(total * 100) / 100;
		keep.date = from;
		keep.month = monthKeyOf(from);
		keep.precision = "day";
		keep.spread = spread;
		keep.updatedAt = Date.now();

		const gone = new Set(rest.map((e) => e.id));
		this.data.entries = this.data.entries.filter((e) => !gone.has(e.id));
		this.data.services = this.data.services.filter((s) => !gone.has(s.entryId));
		this.absorbProjects(keep.id, gone);
		this.absorbTrips(keep.id, gone);
		this.touch();
		return keep;
	}

	/**
	 * 把选中的几条并成**一条**带明细的记录（不是分成次，也不是保住几条）。
	 *
	 * 载体是日期最早的那条 —— 留着它的 id，大件、可归属支出这些引用不至于断掉；
	 * 其余几条删掉，它们的名字和钱变成这条的 items。
	 * 本来是「多项」记录的就把它里面的项摊开，不会多出一层「某某 等 3 项」。
	 *
	 * 单笔专属的东西一律清掉：会出掉 / 订阅 / 分次 / 储值卡 / 糟了、赚了 的记号。
	 * 合成一条之后它们没地方落 —— 一条记录只有一种「会出掉」，不可能有几项各自会出掉。
	 * 「会出掉」的那几笔按**实际支出**（买价 − 回收价）并进来，页面上的合计才对得上。
	 */
	mergeIntoItems(ids: string[], patch: { note?: string; date?: string; categoryId?: string } = {}): Entry | null {
		const picked = this.data.entries.filter((e) => ids.includes(e.id));
		if (picked.length < 2) return null;
		const kind = picked[0].kind;
		// 支出和收入不能并成一条：一条记录只有一个方向
		if (picked.some((e) => e.kind !== kind)) return null;

		const items = itemsFromRecords(picked);
		// 0 元的项并进去只会让明细看着奇怪，让用户先单独处理
		if (items.some((it) => Math.abs(it.amount) < ZERO)) return null;
		const total = netOfItems(items);
		// 明细里带负数 = 并完之后是一条净额账：方向跟着代数和走，金额取绝对值。
		// 方向反了就并不了 —— 上下文里选的那个分类属于另一边，硬并会挂错分类
		const signed = hasCreditItem(items);
		const nextKind: Kind = signed ? (total > 0 ? "expense" : "income") : kind;
		if (nextKind !== kind) return null;
		const amount = signed ? Math.abs(total) : total;

		picked.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
		const keep = picked[0];
		const rest = picked.slice(1);
		const rawDate = patch.date && patch.date.length >= 7 ? patch.date : picked[picked.length - 1].date;
		// 净额账按天记：几场牌各自的日期得留着，整条按月缩就没法摊到日历上了
		const precision = signed ? "day" : kind === "income" ? "month" : "day";
		const date = precision === "month" ? rawDate.slice(0, 7) : rawDate.slice(0, 10);

		keep.amount = amount;
		keep.date = date;
		keep.month = monthKeyOf(date);
		keep.precision = precision;
		if (patch.categoryId && this.data.categories.some((c) => c.id === patch.categoryId && c.kind === kind)) {
			keep.categoryId = patch.categoryId;
		}
		keep.note = (patch.note || "").trim() || autoNoteOf(items);
		keep.items = items;
		keep.memo = undefined;
		keep.icon = undefined;
		keep.mark = undefined;
		keep.spread = undefined;
		keep.sub = undefined;
		keep.temp = undefined;
		keep.resale = undefined;
		keep.cardId = undefined;
		keep.cardBonus = undefined;
		keep.updatedAt = Date.now();

		const gone = new Set(rest.map((e) => e.id));
		this.data.entries = this.data.entries.filter((e) => !gone.has(e.id));
		// 大件 / 可归属也一起解除：这条现在是「一串零碎并成的一笔」，不是一件耐用品了。
		// 只留那些指向还在的记录的关联，别让「大件」卡片里出现一条早被并掉的账
		this.data.services = this.data.services.filter((s) => s.entryId !== keep.id && !gone.has(s.entryId));
		this.data.attributableEntryIds = this.data.attributableEntryIds.filter((id) => id !== keep.id && !gone.has(id));
		this.absorbProjects(keep.id, gone);
		this.absorbTrips(keep.id, gone);
		this.touch();
		return keep;
	}

	/** 拆开：把一笔分次还原成 N 条真实记录（想回到「一条一条」的老样子时用） */
	unmergeSpread(id: string): number {
		const e = this.getEntry(id);
		if (!e || !e.spread) return 0;
		const spread = e.spread;
		const each = Math.round((e.amount / spread.count) * 100) / 100;
		const now = Date.now();
		const made: Entry[] = [];
		let left = Math.round(e.amount * 100);
		for (let i = 0; i < spread.count; i++) {
			const date = spreadDate(spread.from, i, spread.freq);
			// 最后一笔补尾差，保证分出来的钱加起来刚好是原来的数
			const cents = i === spread.count - 1 ? left : Math.round(each * 100);
			left -= cents;
			made.push({
				...e,
				id: uid("e"),
				amount: cents / 100,
				date,
				month: monthKeyOf(date),
				precision: "day",
				spread: undefined,
				createdAt: now,
				updatedAt: now
			});
		}
		const idx = this.data.entries.findIndex((x) => x.id === id);
		this.data.entries.splice(idx, 1, ...made);
		this.data.services = this.data.services.filter((s) => s.entryId !== id);
		// 拆出来的是同一件事的 N 笔，项目归属跟着转过去，不然拆完项目里就空了
		const owner = this.projectOfEntry(id);
		if (owner) {
			owner.entryIds.splice(owner.entryIds.indexOf(id), 1, ...made.map((m) => m.id));
		}
		this.touch();
		return made.length;
	}

	/* ---------------- 大件（服役中的耐用品） ---------------- */

	isService(entryId: string): boolean {
		return this.data.services.some((s) => s.entryId === entryId);
	}

	addServices(entryIds: string[]): number {
		const have = new Set(this.data.services.map((s) => s.entryId));
		let n = 0;
		for (const id of entryIds) {
			const entry = this.getEntry(id);
			if (!entry || entry.kind !== "expense" || have.has(id)) continue;
			this.data.services.push({
				entryId: id,
				// 分次记录自己就知道「一共 16 次」，收编的时候直接落到按次基准，不用再问一遍
				basis: entry.spread && entry.spread.count > 1 ? "count" : "calendar",
				periods: [{ from: entry.date.slice(0, 10) }],
				createdAt: Date.now()
			});
			have.add(id);
			n++;
		}
		if (n) this.touch();
		return n;
	}

	/* ---------------- 项目（跨天的一串支出 + 报销） ---------------- */

	/** 这笔记录归在哪个项目里。一笔最多一个 */
	projectOfEntry(entryId: string): Project | undefined {
		return this.data.projects.find((p) => p.entryIds.includes(entryId));
	}

	/** 从所有项目里摘掉这些记录（删记录、并账、拆账之后调用） */
	private detachFromProjects(ids: Iterable<string>): void {
		const gone = new Set(ids);
		for (const p of this.data.projects) {
			if (p.entryIds.some((id) => gone.has(id))) p.entryIds = p.entryIds.filter((id) => !gone.has(id));
		}
	}

	/**
	 * 几条并成一条之后，项目的归属跟着并过去：
	 * 载体本来就在某个项目里就不动；不在的话，被并掉的几笔如果同属一个项目，就把它归进去。
	 * 分属多个项目时不猜 —— 只把已经删掉的成员摘掉，免得一条记录同时挂在两件事上。
	 */
	private absorbProjects(keepId: string, goneIds: Iterable<string>): void {
		const gone = new Set(goneIds);
		const owners = new Set<string>();
		for (const p of this.data.projects) {
			if (p.entryIds.some((id) => gone.has(id))) owners.add(p.id);
		}
		this.detachFromProjects(gone);
		if (owners.size !== 1 || this.projectOfEntry(keepId)) return;
		this.data.projects.find((p) => owners.has(p.id))?.entryIds.push(keepId);
	}

	addProject(input: { name: string; entryIds?: string[]; refund?: number; refundDate?: string; note?: string }): Project {
		const project: Project = {
			id: uid("pj"),
			name: (input.name || "").trim() || "未命名项目",
			entryIds: [],
			refund: typeof input.refund === "number" && input.refund > 0 ? Math.round(input.refund * 100) / 100 : undefined,
			refundDate: isDate(input.refundDate) ? input.refundDate : undefined,
			note: (input.note || "").trim() || undefined,
			createdAt: Date.now()
		};
		this.data.projects.push(project);
		this.setProjectEntries(project.id, input.entryIds || [], { silent: true });
		this.touch();
		return project;
	}

	/** 保存项目本身。成员单独用 setProjectEntries，免得一次改备注把挑好的记录冲掉 */
	updateProject(
		id: string,
		patch: { name: string; refund?: number; refundDate?: string; note?: string }
	): Project | undefined {
		const p = this.data.projects.find((x) => x.id === id);
		if (!p) return undefined;
		p.name = (patch.name || "").trim() || p.name;
		p.refund = typeof patch.refund === "number" && patch.refund > 0 ? Math.round(patch.refund * 100) / 100 : undefined;
		p.refundDate = isDate(patch.refundDate) ? patch.refundDate : undefined;
		p.note = (patch.note || "").trim() || undefined;
		this.touch();
		return p;
	}

	/**
	 * 整份替换成员。一笔记录只归一个项目 —— 挑中了别的项目里的记录就挪过来，不复制。
	 * 不存在的记录直接丢掉，顺序按传进来的来。
	 */
	setProjectEntries(projectId: string, entryIds: string[], opts: { silent?: boolean } = {}): number {
		const p = this.data.projects.find((x) => x.id === projectId);
		if (!p) return 0;
		const alive = new Set(this.data.entries.map((e) => e.id));
		const kept = [...new Set(entryIds)].filter((id) => alive.has(id));
		for (const other of this.data.projects) {
			if (other.id !== projectId) other.entryIds = other.entryIds.filter((id) => !kept.includes(id));
		}
		p.entryIds = kept;
		if (!opts.silent) this.touch();
		return kept.length;
	}

	/** 归档 / 收回一个项目。归档只改它出不出现，不碰成员和报销 */
	setProjectArchived(id: string, on: boolean): void {
		const p = this.data.projects.find((x) => x.id === id);
		if (!p || (p.archived === true) === on) return;
		p.archived = on ? true : undefined;
		this.touch();
	}

	deleteProject(id: string): void {
		const before = this.data.projects.length;
		this.data.projects = this.data.projects.filter((p) => p.id !== id);
		if (this.data.projects.length !== before) this.touch();
	}

	/** 把一笔记录从它所在的项目里摘出来（记录本身留着） */
	removeFromProject(entryId: string): void {
		if (!this.projectOfEntry(entryId)) return;
		this.detachFromProjects([entryId]);
		this.touch();
	}

	/* ---------------- 出差报销单（垫付 + 补贴 + 到账） ---------------- */

	/** 这笔记录挂在哪张出差单上（垫付或到账都算） */
	tripOfEntry(entryId: string): Trip | undefined {
		return this.data.trips.find((t) => t.entryIds.includes(entryId) || t.incomeEntryIds.includes(entryId));
	}

	/** 从所有出差单里摘掉这些记录（删记录、并账之后调用） */
	private detachFromTrips(ids: Iterable<string>): void {
		const gone = new Set(ids);
		for (const t of this.data.trips) {
			if (t.entryIds.some((id) => gone.has(id))) t.entryIds = t.entryIds.filter((id) => !gone.has(id));
			if (t.incomeEntryIds.some((id) => gone.has(id))) t.incomeEntryIds = t.incomeEntryIds.filter((id) => !gone.has(id));
		}
	}

	/** 一笔记录换了方向：支出不能再当垫付、收入不能再当到账，直接摘掉 */
	private reconcileTrips(e: Entry): void {
		for (const t of this.data.trips) {
			if (e.kind !== "expense") t.entryIds = t.entryIds.filter((id) => id !== e.id);
			if (e.kind !== "income") t.incomeEntryIds = t.incomeEntryIds.filter((id) => id !== e.id);
		}
	}

	/** 并账：载体本来就在单子上就不动；不在的话，被并掉的几笔同属一张单子就把它接过去 */
	private absorbTrips(keepId: string, goneIds: Iterable<string>): void {
		const gone = new Set(goneIds);
		const owners = new Set<string>();
		for (const t of this.data.trips) {
			if (t.entryIds.some((id) => gone.has(id)) || t.incomeEntryIds.some((id) => gone.has(id))) owners.add(t.id);
		}
		this.detachFromTrips(gone);
		if (owners.size !== 1 || this.tripOfEntry(keepId)) return;
		const t = this.data.trips.find((x) => owners.has(x.id));
		if (t) t.entryIds.push(keepId);
	}

	addTrip(input: { name: string; legs: Trip["legs"]; dayMode?: Trip["dayMode"]; entryIds?: string[]; incomeEntryIds?: string[]; note?: string }): Trip {
		const trip: Trip = {
			id: uid("tp"),
			name: (input.name || "").trim() || "未命名出差",
			legs: (input.legs || []).map((l) => ({ ...l })),
			dayMode: input.dayMode === "workday" ? "workday" : undefined,
			entryIds: [],
			incomeEntryIds: [],
			note: (input.note || "").trim() || undefined,
			createdAt: Date.now()
		};
		this.data.trips.push(trip);
		this.setTripEntries(trip.id, input.entryIds || [], { silent: true });
		this.setTripIncomes(trip.id, input.incomeEntryIds || [], { silent: true });
		this.touch();
		return trip;
	}

	/** 保存单子本身（名称、行程、备注）。成员单独用 setTripEntries / setTripIncomes */
	updateTrip(
		id: string,
		patch: { name: string; legs: Trip["legs"]; dayMode?: Trip["dayMode"]; note?: string }
	): Trip | undefined {
		const t = this.data.trips.find((x) => x.id === id);
		if (!t) return undefined;
		t.name = (patch.name || "").trim() || t.name;
		t.legs = (patch.legs || []).map((l) => ({ ...l })).sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
		// 只在换过的时候写：一直按自然日的单子保持「没这一格」，和 light 的老数据同形状
		t.dayMode = patch.dayMode === "workday" ? "workday" : undefined;
		t.note = (patch.note || "").trim() || undefined;
		this.touch();
		return t;
	}

	/**
	 * 整份替换垫付。一笔支出只挂一张单子 —— 挂两张就会被核销两次，支出少算一倍。
	 * 收入记录顺手从垫付里摘掉（两边都挂的话，同一个 id 既是成本又是到账）。
	 */
	setTripEntries(tripId: string, entryIds: string[], opts: { silent?: boolean } = {}): number {
		const t = this.data.trips.find((x) => x.id === tripId);
		if (!t) return 0;
		const byId = new Map(this.data.entries.map((e) => [e.id, e]));
		const kept = [...new Set(entryIds)].filter((id) => byId.get(id)?.kind === "expense");
		for (const other of this.data.trips) {
			if (other.id !== tripId) other.entryIds = other.entryIds.filter((id) => !kept.includes(id));
		}
		t.entryIds = kept;
		t.incomeEntryIds = t.incomeEntryIds.filter((id) => !kept.includes(id));
		if (!opts.silent) this.touch();
		return kept.length;
	}

	/** 整份替换到账。一笔收入只挂一张单子，理由同上（会被算两次净收入） */
	setTripIncomes(tripId: string, entryIds: string[], opts: { silent?: boolean } = {}): number {
		const t = this.data.trips.find((x) => x.id === tripId);
		if (!t) return 0;
		const byId = new Map(this.data.entries.map((e) => [e.id, e]));
		const kept = [...new Set(entryIds)].filter((id) => byId.get(id)?.kind === "income");
		for (const other of this.data.trips) {
			if (other.id !== tripId) other.incomeEntryIds = other.incomeEntryIds.filter((id) => !kept.includes(id));
		}
		t.incomeEntryIds = kept;
		t.entryIds = t.entryIds.filter((id) => !kept.includes(id));
		if (!opts.silent) this.touch();
		return kept.length;
	}

	deleteTrip(id: string): void {
		const before = this.data.trips.length;
		this.data.trips = this.data.trips.filter((t) => t.id !== id);
		if (this.data.trips.length !== before) this.touch();
	}

	/** 把一笔记录从它所在的出差单里摘出来（记录本身留着） */
	removeFromTrip(entryId: string): void {
		if (!this.tripOfEntry(entryId)) return;
		this.detachFromTrips([entryId]);
		this.touch();
	}

	/* ---------------- 可归属的支出 ---------------- */

	/** 打训练卡时能选的归属范围，按记录日期倒序（最近买的排前面） */
	attributableEntries(): Entry[] {
		const byId = new Map(this.data.entries.map((e) => [e.id, e]));
		return this.data.attributableEntryIds
			.map((id) => byId.get(id))
			.filter((e): e is Entry => !!e && e.kind === "expense")
			.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
	}

	isAttributable(entryId: string): boolean {
		return this.data.attributableEntryIds.includes(entryId);
	}

	/**
	 * 整份替换「可归属的支出」。
	 *
	 * 新进去的那几笔会顺手收编成大件：能选作训练归属的支出，本来就是「一次买、按次/按天用」的东西，
	 * 收编之后单价才看得到。基准的落法：分次记录 = 按次，其余 = 按活跃天 —— 它的成本要跟着
	 * 你真的去练的那些天数走，而不是拿自然日去除。
	 * 返回被改动的东西，让界面能说清楚发生了什么。
	 */
	setAttributable(ids: string[]): { added: Entry[]; madeService: string[]; switched: string[] } {
		const before = new Set(this.data.attributableEntryIds);
		const clean = ids.filter((id, i) => typeof id === "string" && ids.indexOf(id) === i);
		const added = clean.filter((id) => !before.has(id));
		const madeService: string[] = [];
		const switched: string[] = [];

		for (const id of added) {
			const entry = this.getEntry(id);
			if (!entry || entry.kind !== "expense") continue;
			if (!this.isService(id)) {
				this.addServices([id]);
				madeService.push(entry.note || "未命名");
			}
			const item = this.service(id);
			// 「按活跃天」只有个人版有（分母来自生活日志插件），发行版一律留在按天
			if (PERSONAL && item && item.basis === "calendar") {
				item.basis = "active";
				switched.push(entry.note || "未命名");
			}
		}

		this.data.attributableEntryIds = clean;
		// 被移出可归属的支出，历史上挂过它的打卡不要动 —— 那些是已经发生的事实
		this.touch();
		return { added: added.map((id) => this.getEntry(id)).filter((e): e is Entry => !!e), madeService, switched };
	}

	service(entryId: string): ServiceItem | undefined {
		return this.data.services.find((s) => s.entryId === entryId);
	}

	/** 改大件的计价配置。只传要改的字段，其余保持原样 */
	updateService(entryId: string, patch: Partial<Omit<ServiceItem, "entryId" | "createdAt">>): void {
		const item = this.service(entryId);
		if (!item) return;
		Object.assign(item, patch);
		this.touch();
	}

	removeService(entryId: string): void {
		const before = this.data.services.length;
		this.data.services = this.data.services.filter((s) => s.entryId !== entryId);
		if (this.data.services.length !== before) this.touch();
	}

	retireService(entryId: string, date?: string): void {
		const item = this.service(entryId);
		if (!item) return;
		const day = date || todayISO();
		item.retiredAt = day;
		// 退役等于把最后一段关掉，不然分母会一路算到今天
		const last = item.periods[item.periods.length - 1];
		if (last && !last.to) last.to = day;
		this.touch();
	}

	restoreService(entryId: string): void {
		const item = this.service(entryId);
		if (!item) return;
		delete item.retiredAt;
		// 最后一段已经关掉了就重新开一段，从今天起
		const last = item.periods[item.periods.length - 1];
		if (last && last.to) item.periods.push({ from: todayISO() });
		this.touch();
	}

	/** 今天起暂停计价：搁置的东西不该继续拉低均价 */
	pauseService(entryId: string, date?: string): void {
		const item = this.service(entryId);
		if (!item) return;
		const day = date || todayISO();
		// 老数据的 periods 是空的（语义是「买了就一直在用」）。不先补一段出来，这里就没有东西可以关，
		// 点了暂停什么都不会发生 —— 之前就是这么静默失败的。
		if (!item.periods.length) {
			const entry = this.getEntry(entryId);
			item.periods = [{ from: entry ? entry.date.slice(0, 10) : day }];
		}
		const last = item.periods[item.periods.length - 1];
		if (!last || last.to) return;
		last.to = day < last.from ? last.from : day;
		this.touch();
	}

	/** 重新开始用：新开一段，历史均价不被冲淡 */
	resumeService(entryId: string, date?: string): void {
		const item = this.service(entryId);
		if (!item) return;
		const day = date || todayISO();
		if (!item.periods.length) {
			// 同上：先补出「买来到昨天」这一段，今天再开新的一段，历史天数不会丢
			const entry = this.getEntry(entryId);
			const from = entry ? entry.date.slice(0, 10) : day;
			item.periods = from < day ? [{ from, to: addDays(day, -1) }] : [];
		}
		const last = item.periods[item.periods.length - 1];
		if (last && !last.to) return;
		item.periods.push({ from: day });
		this.touch();
	}

	/** 整体替换使用区间（补填历史闲置时段用），自动排序并去掉空段 */
	setPeriods(entryId: string, periods: UsagePeriod[]): void {
		const item = this.service(entryId);
		if (!item) return;
		item.periods = periods
			.filter((p) => p.from)
			.map((p) => (p.to ? { from: p.from, to: p.to } : { from: p.from }))
			.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
		this.touch();
	}

	/* ---------------- 训练打卡 ---------------- */

	activity(id: string): Activity | undefined {
		return this.data.activities.find((a) => a.id === id);
	}

	activitiesOf(includeArchived = false): Activity[] {
		return this.data.activities.filter((a) => includeArchived || !a.archived);
	}

	workoutsOf(date: string): Workout[] {
		return this.data.workouts.filter((w) => w.date === date).sort((a, b) => b.createdAt - a.createdAt);
	}

	addWorkout(input: { date: string; activityId: string; minutes: number; serviceEntryId?: string; note?: string }): Workout {
		const now = Date.now();
		const w: Workout = {
			id: uid("w"),
			date: input.date,
			month: monthKeyOf(input.date),
			activityId: input.activityId,
			minutes: Math.max(0, Math.round(input.minutes)),
			serviceEntryId: input.serviceEntryId || undefined,
			note: (input.note || "").trim() || undefined,
			createdAt: now
		};
		this.data.workouts.push(w);
		this.touch();
		return w;
	}

	updateWorkout(id: string, patch: Partial<Omit<Workout, "id" | "createdAt">>): void {
		const w = this.data.workouts.find((x) => x.id === id);
		if (!w) return;
		Object.assign(w, patch);
		if (patch.date) {
			w.date = patch.date;
			w.month = monthKeyOf(patch.date);
		}
		if (typeof patch.minutes === "number") w.minutes = Math.max(0, Math.round(patch.minutes));
		if (patch.serviceEntryId === "") w.serviceEntryId = undefined;
		if (patch.note === "") w.note = undefined;
		this.touch();
	}

	removeWorkout(id: string): void {
		const before = this.data.workouts.length;
		this.data.workouts = this.data.workouts.filter((w) => w.id !== id);
		if (this.data.workouts.length !== before) this.touch();
	}

	/** 某件大件上，真实练过的那些天（去重，升序）—— 大件的「活跃天」分母就是它 */
	activeDaysOf(entryId: string): string[] {
		const set = new Set<string>();
		for (const w of allWorkouts(this.data)) if (w.serviceEntryId === entryId) set.add(w.date);
		return [...set].sort();
	}

	addActivity(name: string, kind: ActivityKind, icon = "🏃"): Activity {
		const a: Activity = { id: uid("w"), name: name.trim() || "新项目", kind, icon };
		this.data.activities.push(a);
		this.touch();
		return a;
	}

	updateActivity(id: string, patch: Partial<Omit<Activity, "id">>): void {
		const a = this.data.activities.find((x) => x.id === id);
		if (!a) return;
		Object.assign(a, patch);
		this.touch();
	}

	/** 已经打过卡的项目只停用不删除：历史训练不能变成找不到项目的孤儿 */
	removeActivity(id: string): boolean {
		const used = allWorkouts(this.data).some((w) => w.activityId === id);
		if (used) {
			const a = this.data.activities.find((x) => x.id === id);
			if (a) a.archived = true;
			this.touch();
			return false;
		}
		this.data.activities = this.data.activities.filter((a) => a.id !== id);
		this.touch();
		return true;
	}

	countWorkoutsOfActivity(id: string): number {
		return allWorkouts(this.data).filter((w) => w.activityId === id).length;
	}

	/* ---------------- 习惯打卡 ---------------- */

	habitLog(date: string): HabitDay | undefined {
		return this.data.habitLogs.find((l) => l.date === date);
	}

	toggleHabit(date: string, habitId: string): boolean {
		let log = this.habitLog(date);
		if (!log) {
			log = { date, habitIds: [] };
			this.data.habitLogs.push(log);
		}
		const on = log.habitIds.includes(habitId);
		log.habitIds = on ? log.habitIds.filter((x) => x !== habitId) : [...log.habitIds, habitId];
		// 一天全空就把这条删掉，别让文件里堆一堆空记录
		if (!log.habitIds.length) this.data.habitLogs = this.data.habitLogs.filter((l) => l.date !== date);
		this.touch();
		return !on;
	}

	addHabit(name: string, icon = "✅", weeklyTarget = 0): Habit {
		const h: Habit = { id: uid("h"), name: name.trim() || "新习惯", icon, weeklyTarget };
		this.data.habits.push(h);
		this.touch();
		return h;
	}

	updateHabit(id: string, patch: Partial<Omit<Habit, "id">>): void {
		const h = this.data.habits.find((x) => x.id === id);
		if (!h) return;
		Object.assign(h, patch);
		this.touch();
	}

	removeHabit(id: string): void {
		this.data.habits = this.data.habits.filter((h) => h.id !== id);
		for (const l of this.data.habitLogs) l.habitIds = l.habitIds.filter((x) => x !== id);
		this.data.habitLogs = this.data.habitLogs.filter((l) => l.habitIds.length);
		this.touch();
	}

	/* ---------------- 今日三件事 / 一句话 ---------------- */

	dailyOf(date: string): DailyNote | undefined {
		return this.data.daily.find((d) => d.date === date);
	}

	private dailyFor(date: string): DailyNote {
		let d = this.dailyOf(date);
		if (!d) {
			d = { date, focus: [] };
			this.data.daily.push(d);
		}
		return d;
	}

	setFocus(date: string, focus: string[]): void {
		const clean = focus.map((s) => s.trim()).filter(Boolean).slice(0, 3);
		const exists = this.dailyOf(date);
		if (!clean.length && !exists?.line) {
			this.data.daily = this.data.daily.filter((d) => d.date !== date);
			this.touch();
			return;
		}
		this.dailyFor(date).focus = clean;
		this.touch();
	}

	setLine(date: string, line: string): void {
		const text = line.replace(/[\r\n]+/g, " ").trim();
		const exists = this.dailyOf(date);
		if (!text && !exists?.focus.length) {
			this.data.daily = this.data.daily.filter((d) => d.date !== date);
			this.touch();
			return;
		}
		this.dailyFor(date).line = text || undefined;
		this.touch();
	}

	getEntry(id: string): Entry | undefined {
		return this.data.entries.find((e) => e.id === id);
	}

	/* ---------------- 分类 / 账户 ---------------- */

	category(id: string): Category | undefined {
		return this.data.categories.find((c) => c.id === id);
	}

	categoriesOf(kind: Kind, includeArchived = false): Category[] {
		return this.data.categories.filter((c) => c.kind === kind && (includeArchived || !c.archived));
	}

	addCategory(name: string, kind: Kind, color = "#9AA0A6", icon = "✨"): Category {
		const cat: Category = { id: uid("c"), name: name.trim() || "新分类", kind, color, icon };
		this.data.categories.push(cat);
		this.touch();
		return cat;
	}

	/**
	 * 把一条记录的分类挪到另一个方向去，返回那个方向下的分类 id。
	 *
	 * 支出分类和收入分类是两套 id —— 净额账（打牌赢了）从支出翻成收入时，
	 * 直接挂着原来的支出分类 id，重载一次读盘就校验不过、整条变「未分类」。
	 *
	 * 先找**同名**的那一个，没有就照原样建一个：用户既然有「麻将」这个支出分类，
	 * 收入那边有一个「麻将」是他迟早要的，不该逼他为了记一场赢牌先去设置里加分类。
	 *
	 * 注意这里不 touch：调用方紧接着会写记录，那次落盘顺带把新分类带上。
	 */
	categoryForKind(id: string, kind: Kind): string {
		const from = this.category(id);
		if (from?.kind === kind) return id;
		if (from) {
			const same = this.categoriesOf(kind, true).find((c) => c.name.trim() === from.name.trim());
			if (same) return same.id;
			const cat: Category = { id: uid("c"), name: from.name, kind, color: from.color, icon: from.icon };
			this.data.categories.push(cat);
			return cat.id;
		}
		return this.categoriesOf(kind)[0]?.id || "";
	}

	updateCategory(id: string, patch: Partial<Category>): void {
		const cat = this.category(id);
		if (!cat) return;
		Object.assign(cat, patch);
		this.touch();
	}

	/** 有记录的分类不允许直接删除，避免历史数据变成孤儿 */
	countEntriesOfCategory(id: string): number {
		return this.data.entries.filter((e) => e.categoryId === id).length;
	}

	deleteCategory(id: string): boolean {
		if (this.countEntriesOfCategory(id) > 0) return false;
		const idx = this.data.categories.findIndex((c) => c.id === id);
		if (idx < 0) return false;
		this.data.categories.splice(idx, 1);
		this.touch();
		return true;
	}

	/**
	 * 把一条收支分类往上 / 往下挪一格。
	 *
	 * 支出和收入共用一张 categories 表，所以「隔壁」得是同 kind 的那一条 ——
	 * 直接跟数组邻居换会把它挪到另一个方向的分区里去。
	 */
	moveCategory(id: string, delta: number): void {
		const list = this.data.categories;
		const i = list.findIndex((c) => c.id === id);
		if (i < 0) return;
		const kind = list[i].kind;
		let j = i + delta;
		while (j >= 0 && j < list.length && list[j].kind !== kind) j += delta;
		if (j < 0 || j >= list.length) return;
		const tmp = list[i];
		list[i] = list[j];
		list[j] = tmp;
		this.touch();
	}

	/** 把 A 分类下的记录整批挪到 B 分类，返回挪了多少条 */
	migrateCategory(fromId: string, toId: string): number {
		if (!fromId || fromId === toId) return 0;
		if (!this.data.categories.some((c) => c.id === toId)) return 0;
		const now = Date.now();
		let n = 0;
		for (const e of this.data.entries) {
			if (e.categoryId !== fromId) continue;
			e.categoryId = toId;
			e.updatedAt = now;
			n++;
		}
		if (n) this.touch();
		return n;
	}

	/* ---------------- 预算 ---------------- */

	budgetOf(monthKey: string): number {
		const custom = this.data.budgets[monthKey];
		if (typeof custom === "number") return custom;
		return this.data.settings.defaultBudget || 0;
	}

	setBudget(monthKey: string, amount: number): void {
		if (!amount || amount <= 0) delete this.data.budgets[monthKey];
		else this.data.budgets[monthKey] = Math.round(amount * 100) / 100;
		this.touch();
	}

	/** 那个月超支的原因。没超支就没有意义，UI 只在超支时才拿出来给人看 */
	budgetNoteOf(monthKey: string): string {
		return this.data.budgetNotes?.[monthKey] || "";
	}

	setBudgetNote(monthKey: string, text: string): void {
		const note = (text || "").replace(/[\r\n]+/g, " ").trim();
		if (!note) delete this.data.budgetNotes[monthKey];
		else this.data.budgetNotes[monthKey] = note.slice(0, 200);
		this.touch();
	}

	/**
	 * 预算表格一次性落库。逐月 setBudget 会写 12 次盘，也会触发 12 次重绘，
	 * 所以整张表一起改、只 touch 一次。
	 * amount 为 0 表示「这一格清空」→ 回落到设置里的默认预算。
	 */
	setBudgetsBulk(rows: { key: string; amount: number; note?: string; skip?: boolean }[]): void {
		if (!this.data.budgetNotes) this.data.budgetNotes = {};
		if (!this.data.budgetSkip) this.data.budgetSkip = {};
		for (const row of rows) {
			if (!/^\d{4}-\d{2}$/.test(row.key)) continue;
			const amount = Math.round((Number(row.amount) || 0) * 100) / 100;
			if (amount > 0) this.data.budgets[row.key] = amount;
			else delete this.data.budgets[row.key];

			const note = (row.note || "").replace(/[\r\n]+/g, " ").trim();
			if (note) this.data.budgetNotes[row.key] = note.slice(0, 200);
			else delete this.data.budgetNotes[row.key];

			if (row.skip) this.data.budgetSkip[row.key] = true;
			else delete this.data.budgetSkip[row.key];
		}
		this.touch();
	}

	/* ---------------- 批量 ---------------- */

	addMany(entries: EntryInput[]): number {
		const now = Date.now();
		let n = 0;
		for (const input of entries) {
			if (input.amount == null || !input.date) continue;
			const precision = input.kind === "income" ? (input.date.length === 7 ? "month" : "day") : "day";
			const date = precision === "month" ? input.date.slice(0, 7) : input.date.slice(0, 10);
			this.data.entries.push({
				id: uid("e"),
				kind: input.kind,
				amount: Math.round(input.amount * 100) / 100,
				date,
				month: monthKeyOf(date),
				precision,
				categoryId: input.categoryId,
				note: input.note || "",
				memo: (input.memo || "").replace(/[\r\n]+/g, " ").trim() || undefined,
				createdAt: now + n,
				updatedAt: now + n
			});
			n++;
		}
		if (n) {
			this.notify();
			// 批量导入直接落盘，不走 350ms 防抖 —— 导入是最怕被「重载」冲掉的操作
			void this.flush();
		}
		return n;
	}

	replaceAll(data: LedgerData): void {
		this.data = this.migrate(data);
		this.touch();
	}

	/** 年度目标：一段自由文本，按年份存 */
	/* ---------------- 自定义属性 ---------------- */

	/**
	 * 加一个自定义属性。
	 *
	 * 名字重复的不拦住 —— 两个「支付方式」在表单上还能区分（一个文本一个下拉），
	 * 但提醒调用方别建重名，省得自己记不清哪个是哪个。
	 */
	addCustomField(name: string, type: CustomFieldType, opts: { options?: string[]; scope?: Kind } = {}): CustomField {
		const field: CustomField = {
			id: uid("f"),
			name: name.trim(),
			type: normalizeCustomType(type),
			options: type === "select" ? (opts.options || []).map((o) => o.trim()).filter(Boolean).slice(0, 30) : undefined,
			scope: opts.scope,
			createdAt: Date.now()
		};
		this.data.customFields.push(field);
		this.touch();
		return field;
	}

	updateCustomField(id: string, patch: Partial<Omit<CustomField, "id">>): void {
		const f = this.data.customFields.find((x) => x.id === id);
		if (!f) return;
		if (patch.name !== undefined) f.name = String(patch.name).trim();
		if (patch.type !== undefined) f.type = normalizeCustomType(patch.type);
		if (patch.options !== undefined) f.options = patch.type === "select" ? patch.options.map((o) => o.trim()).filter(Boolean) : undefined;
		if (patch.scope !== undefined) f.scope = patch.scope;
		this.touch();
	}

	/** 只删定义。记录里已经填过的值留着 —— 手一抖删错了，重新加回来还读得到 */
	deleteCustomField(id: string): void {
		const idx = this.data.customFields.findIndex((f) => f.id === id);
		if (idx < 0) return;
		this.data.customFields.splice(idx, 1);
		this.touch();
	}

	/** 当前这个方向上该出现的字段 */
	customFieldsOf(kind: Kind): CustomField[] {
		return this.data.customFields.filter((f) => !f.scope || f.scope === kind);
	}

	/* ---------------- 目标 / 设置 ---------------- */

	/**
	 * 改首页卡片的标题 / 图标。
	 *
	 * 传空值 = 恢复默认：键会被删掉，而不是存一个空串 ——
	 * 存空串的话以后想换默认名字，这批人永远跟着旧名字。
	 */
	setCardLabel(key: CardKey, label: CardLabel): void {
		if (!this.data.settings.cards) this.data.settings.cards = {};
		const next: CardLabel = {};
		if (label.title && label.title.trim()) next.title = label.title.trim();
		if (label.icon && label.icon.trim()) next.icon = label.icon.trim();
		if (next.title || next.icon) this.data.settings.cards[key] = next;
		else delete this.data.settings.cards[key];
		this.touch();
	}

	/* ---------------- 记号（支出 / 收入自定义标记） ---------------- */

	/** 新增一个记号。新加的不置顶 —— 别让加个记号就把首屏撑开 */
	addMark(kind: Kind, name: string, icon: string): MarkDef {
		const def: MarkDef = {
			id: newMarkId(),
			name: name.trim() || (kind === "income" ? "收入记号" : "支出记号"),
			icon: (icon || "").trim() || "🔖",
			kind,
			pinned: false
		};
		markList(this.data.settings).push(def);
		this.touch();
		return def;
	}

	/** 改名 / 换图标 / 置顶。内置的也能改，只是删不掉 */
	updateMark(id: string, patch: Partial<MarkDef>): void {
		const def = markList(this.data.settings).find((m) => m.id === id);
		if (!def) return;
		if (patch.name !== undefined) def.name = patch.name.trim() || def.name;
		if (patch.icon !== undefined) def.icon = patch.icon.trim() || def.icon;
		if (patch.pinned !== undefined) def.pinned = patch.pinned;
		this.touch();
	}

	/**
	 * 删一个自定义记号。记录上的 mark 字段留着 ——
	 * 手一抖删错了，把 id 加回来，历史还是那批记录；
	 * 真不要了，界面上认不出这个记号，等于不存在。
	 */
	deleteMark(id: string): boolean {
		const list = markList(this.data.settings);
		const idx = list.findIndex((m) => m.id === id);
		if (idx < 0 || list[idx].builtin) return false;
		list.splice(idx, 1);
		this.touch();
		return true;
	}

	setGoal(year: number, text: string): void {
		// 老账本里可能根本没有 goals 字段，别让一次写入把整个视图弄崩
		if (!this.data.settings.goals || typeof this.data.settings.goals !== "object") this.data.settings.goals = {};
		const key = String(year);
		const v = text.trim();
		if (v) this.data.settings.goals[key] = v;
		else delete this.data.settings.goals[key];
		this.touch();
	}

	goal(year: number): string {
		return this.data.settings.goals?.[String(year)] || "";
	}
}

/**
 * 紧凑 JSON：一条记录一行，而不是 JSON.stringify(x, null, 2) 那种一条记录 12 行。
 * 2000 条记录时，2 万行 → 2 千行。用户点开账本.md 看的时候不会把 Obsidian 卡死，
 * diff 也更好看（一行就是一整笔）。
 */
/**
 * 亏损的读盘口径。
 *
 * 直接填的 loss 优先；2.15.40 / 2.15.41 那两个临时字段（现在多少钱 / 本该多少）
 * 折算成差价搬过来 —— 别让填过的人升级一次就白填。
 */
function legacyLossOf(
	kind: string,
	amount: number,
	raw: { loss?: unknown; priceNow?: unknown; shouldBe?: unknown }
): number | undefined {
	const num = (v: unknown): number | undefined => {
		const n = Number(v);
		return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : undefined;
	};
	const direct = num(raw.loss);
	if (direct !== undefined) return direct;
	if (kind === "expense") {
		const now = num(raw.priceNow);
		if (now === undefined) return undefined;
		const gap = Math.round((amount - now) * 100) / 100;
		return gap > 0 ? gap : undefined;
	}
	if (kind === "income") {
		const should = num(raw.shouldBe);
		if (should === undefined) return undefined;
		const gap = Math.round((should - amount) * 100) / 100;
		return gap > 0 ? gap : undefined;
	}
	return undefined;
}

function normalizeCustomType(v: unknown): CustomFieldType {
	return v === "number" || v === "money" || v === "date" || v === "checkbox" || v === "select" ? v : "text";
}

/**
 * 自定义属性的值清洗：只留标量，空值一律丢掉。
 *
 * 空串 / 0 / false 在表单上都等于「没填」，存进去只会让 CSV 多出几列空字段，
 * 所以统一归到 undefined —— 少一种状态少一种 bug。
 */
function normalizeCustomValues(raw: unknown): Record<string, CustomValue> | undefined {
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
	const out: Record<string, CustomValue> = {};
	for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
		if (!k) continue;
		if (typeof v === "string") {
			const s = v.replace(/[\r\n]+/g, " ").trim();
			if (s) out[k] = s;
		} else if (typeof v === "number" && Number.isFinite(v)) {
			if (v !== 0) out[k] = v;
		} else if (typeof v === "boolean") {
			if (v) out[k] = true;
		}
	}
	return Object.keys(out).length ? out : undefined;
}

function compactJson(d: LedgerData): string {
	const list = (arr: unknown[]): string =>
		arr.length ? `[\n${arr.map((x) => "    " + JSON.stringify(x)).join(",\n")}\n  ]` : "[]";
	return [
		"{",
		`  "version": ${d.version},`,
		`  "entries": ${list(d.entries)},`,
		`  "categories": ${list(d.categories)},`,
		`  "budgets": ${JSON.stringify(d.budgets)},`,
		// 超支原因：忘了写这一行，重载 Obsidian 就全没了
		`  "budgetNotes": ${JSON.stringify(d.budgetNotes || {})},`,
		// 跳过结算的月份：同样忘了写就重载即丢
		`  "budgetSkip": ${JSON.stringify(d.budgetSkip || {})},`,
		`  "services": ${list(d.services)},`,
		// 项目：漏了这一行，记完项目重载就变成空表
		`  "projects": ${list(d.projects || [])},`,
		// 出差单：漏了就是「记完报销、重载变空」，而且统计口径会跟着变回去
		`  "trips": ${list(d.trips || [])},`,
		`  "activities": ${list(d.activities)},`,
		`  "workouts": ${list(d.workouts)},`,
		// 一行就够，别用 list() 撑成多行
		`  "attributableEntryIds": ${JSON.stringify(d.attributableEntryIds || [])},`,
		// 储值卡：买卡不是支出，所以卡不在 entries 里，得单独存一份，不然重载就没了
		`  "cards": ${list(d.cards || [])},`,
		// 放钱的地方 + 储蓄快照：同样得单独存，漏了这两行就是「记完一次、重载就没了」
		`  "accounts": ${list(d.accounts || [])},`,
		`  "savings": ${list(d.savings || [])},`,
		// 物品：漏了这一行，记一次、重载就没了 —— 而且页面上只是变空，看不出是丢了
		`  "goods": ${list(d.goods || [])},`,
		// 物品分类：和 goods 一样，漏写就是「分类页签空了」
		`  "goodsCategories": ${list(d.goodsCategories || [])},`,
		// 自定义属性的定义：漏了就是「加过的字段重载即消失」，而且表单会跟着少一截
		`  "customFields": ${list(d.customFields || [])},`,
		`  "habits": ${list(d.habits)},`,
		`  "habitLogs": ${list(d.habitLogs)},`,
		`  "daily": ${list(d.daily)},`,
		`  "settings": ${JSON.stringify(d.settings)}`,
		"}"
	].join("\n");
}
