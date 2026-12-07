import { allWorkouts } from "./workout-bridge";
import { PERSONAL } from "./personal";
import type {
	ActivityKind,
	CategoryAgg,
	DayAgg,
	Entry,
	EntryItem,
	Goods,
	Habit,
	LedgerData,
	Mark,
	MonthAgg,
	PrepaidCard,
	Project,
	SavingSnapshot,
	ServiceItem,
	ServiceRow,
	SubCycle,
	Trip,
	UsagePeriod,
	YearAgg
} from "./types";
import { ACTIVITY_KIND_COLOR, ACTIVITY_KIND_LABEL } from "./defaults";
import { addDays, gapDays, keyOf, monthKeyOf, parseKey, shiftMonth, spreadDate, startOfWeek, todayISO } from "./utils";

function bump(map: Map<string, CategoryAgg>, id: string, name: string, color: string, icon: string | undefined, amount: number, countDelta = 1) {
	const cur = map.get(id);
	if (cur) {
		cur.amount += amount;
		cur.count += countDelta;
	} else {
		map.set(id, { id, name, color, icon, amount, count: countDelta });
	}
}

function toSorted(map: Map<string, CategoryAgg>): CategoryAgg[] {
	return [...map.values()].sort((a, b) => b.amount - a.amount);
}

/**
 * 这笔支出真正花掉多少。
 *
 * 临时支出（买了还会二手出掉）要把回收价抵掉：300 买的卡带 250 卖掉，实际只花了 50；
 * 卖得比买价高就是负数 —— 那说明这件东西反倒赚了，该从当月开销里减掉。
 *
 * 只有统计口径吃这个数。卡片余额那边不能吃 —— 卡里确实少了 amount，
 * 回收的钱是回到手里的现金，不是回卡里。
 */
export function netOf(e: Entry): number {
	if (e.kind !== "expense" || !e.temp) return e.amount;
	const back = typeof e.resale === "number" && e.resale > 0 ? e.resale : 0;
	return Math.round((e.amount - back) * 100) / 100;
}

/**
 * 亏损：这笔实际亏了多少（买贵了、被多收、退税少拿）。
 *
 * 只是那个数，**不管配置** —— 要不要显示、要不要算进预算由调用方看设置决定。
 * 正常贬值不填，所以这里没有「买价 − 现价」那种推导，填多少就是多少。
 */
export function lossOf(e: Entry): number {
	const v = Number(e.loss);
	return Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0;
}

/**
 * 亏损要不要算进支出和预算。
 *
 * 两个开关都得明确打开：lossOn（功能本身）和 lossInBudget（要不要占预算）。
 * 两个默认都是关 —— 没开过的账本一分不加，也不该凭空多出一格「亏损」。
 */
export function lossBudgetOn(data: LedgerData): boolean {
	const s = data.settings;
	return s?.lossOn === true && s.lossInBudget === true;
}

/** 亏损在分类里的那一项：没有真实分类，单独一格「亏损」，让预算表里看得见钱亏在哪 */
export const LOSS_CAT_ID = "__loss";

/* ---------------- 分次：一笔钱摊到每一次 ---------------- */

export interface Occurrence {
	/** 这一次落在哪天 YYYY-MM-DD */
	date: string;
	month: string;
	amount: number;
	/** 第几次，1 基 */
	index: number;
}

/**
 * 一笔记录摊开后的每一次。
 * 普通记录就是它自己那一次（金额原样），分次记录按次数均分、最后一笔吃掉尾差 ——
 * 所有次数加起来必须**一分不差**等于总额，否则账会越摊越少。
 */
export function spreadOccurrences(e: Entry): Occurrence[] {
	const s = e.spread;
	// 分摊的是「净额」：临时支出按买价摊会把开销算高，回收的钱白填了
	const total = netOf(e);
	if (!s || e.kind !== "expense" || e.precision !== "day" || s.count < 2) {
		return [{ date: e.date, month: e.month || monthKeyOf(e.date), amount: total, index: 1 }];
	}
	const totalCents = Math.round(total * 100);
	const eachCents = Math.round(totalCents / s.count);
	let left = totalCents;
	const out: Occurrence[] = [];
	for (let i = 0; i < s.count; i++) {
		const date = spreadDate(s.from, i, s.freq);
		const cents = i === s.count - 1 ? left : eachCents;
		left -= cents;
		out.push({ date, month: monthKeyOf(date), amount: cents / 100, index: i + 1 });
	}
	return out;
}

/**
 * 这笔账落在哪几天。只有两种：
 * - 分次：按次数摊开（一次付款、日历上出现 N 次）
 * - 其它：就是它自己那一天
 *
 * **明细里各项的日期不再把一条记录拆到好几天**：一条记录在日历上永远只占一格，
 * 金额是整条的净额。项上的日期只是「这件事是哪天发生的」这一个信息，
 * 记在明细里、点开编辑时看得到，不参与日历和月度统计 —— 一串零碎收成一条，
 * 就是不想在日历上看见它散成好几格。
 */
export function occurrencesOf(e: Entry): Occurrence[] {
	const single: Occurrence = { date: e.date, month: e.month || monthKeyOf(e.date), amount: netOf(e), index: 1 };
	if (e.precision !== "day") return [single];
	if (e.spread && e.spread.count >= 2) return spreadOccurrences(e);
	return [single];
}

/**
 * 分次记录「最后一次」的日期 —— 也就是这张卡、这期课表的到期日。
 *
 * 老数据可能没存 until，那就从次数和前两次的间隔现场推，结果一样。
 * 不是分次就返回 undefined：普通支出没有到期这回事。
 */
export function spreadEndDate(entry: Entry): string | undefined {
	if (!entry.spread || entry.spread.count < 2) return undefined;
	const until = entry.spread.until?.slice(0, 10);
	if (until) return until;
	const occ = spreadOccurrences(entry);
	return occ.length ? occ[occ.length - 1].date : undefined;
}

/** 一笔记录摊到某个月的钱 */
export function spreadInMonth(e: Entry, key: string): number {
	let sum = 0;
	for (const o of occurrencesOf(e)) if (o.month === key) sum += o.amount;
	return Math.round(sum * 100) / 100;
}

/** 一笔记录摊到某个日期区间的钱（明细页按筛选区间显示金额用） */
export function spreadInRange(e: Entry, from: string, to: string): number {
	let sum = 0;
	for (const o of occurrencesOf(e)) {
		if ((!from || o.date >= from) && (!to || o.date <= to)) sum += o.amount;
	}
	return Math.round(sum * 100) / 100;
}

/**
 * 「这笔记录在这个月摊到多少」的中间表，聚合函数都吃它。
 * 一条普通记录 → 一条 share；一条分次记录 → 每个摊到的月份各一条 share。
 */
/* ---------------- 出差：垫付核销 + 补贴收入 ---------------- */

/** 自然日：8/29 走、8/31 回 = 3 天（含头含尾） */
export function daysInclusive(from: string, to: string): number {
	if (!from || !to) return 0;
	const n = gapDays(from, to) + 1;
	return n > 0 ? n : 1;
}

/**
 * 工作日：从走到回只数周一到周五（含头含尾）。周五走、周一回 = 2 天。
 * 不认法定节假日 —— 每年日历都不一样，硬编码进去第二年就算错。
 */
export function workdaysInclusive(from: string, to: string): number {
	if (!from || !to) return 0;
	const span = gapDays(from, to);
	if (span < 0) return 0;
	let n = 0;
	for (let i = 0; i <= span; i++) {
		const d = new Date(`${addDays(from, i)}T00:00:00`);
		const w = d.getDay();
		if (w !== 0 && w !== 6) n++;
	}
	// 整段都在周末（比如周六走周日回）：一天都不算，但至少留 1 天，
	// 不然「2 天出差补贴 0 元」看着像坏了
	return n > 0 ? n : 1;
}

/** 按模式数一段行程的天数：自然日 / 工作日 */
export function tripDaysOf(from: string, to: string, mode: Trip["dayMode"] = "natural"): number {
	return mode === "workday" ? workdaysInclusive(from, to) : daysInclusive(from, to);
}

export interface TripLegRow {
	from: string;
	to: string;
	/** 从哪出发（选填） */
	origin?: string;
	place?: string;
	/** 这段算几天：填了 days 就用它，否则按这张单子的 dayMode */
	days: number;
	perDay: number;
	allowance: number;
}

export interface TripRow {
	trip: Trip;
	legs: TripLegRow[];
	/** 垫付的交通 / 住宿 */
	entries: Entry[];
	/** 到账的收入记录 */
	incomes: Entry[];
	/** 垫付合计 */
	cost: number;
	/** 总天数（几段加起来） */
	days: number;
	/** 补贴 = 各段 天数 × 每天 */
	allowance: number;
	/** 应报 = 垫付 + 补贴 */
	expected: number;
	/** 实收 = 到账合计 */
	received: number;
	/** 剩下的才是净收入 = 到账 − 垫付。负数 = 报少了，自己贴了 */
	netIncome: number;
	/** 到账 − 应报：正 = 多报，负 = 少报 */
	diff: number;
	/** 已经报到能核销垫付（到账 ≥ 垫付）。分几笔到账、还没报完时是 false */
	settled: boolean;
	/** 第一段的出发日 / 最后一段的回来日 */
	from?: string;
	to?: string;
}

function tripLegRows(trip: Trip, fallbackPerDay: number): TripLegRow[] {
	return trip.legs
		.map((l) => {
			const perDay = typeof l.perDay === "number" && l.perDay >= 0 ? l.perDay : fallbackPerDay;
			const days =
				typeof l.days === "number" && l.days > 0 ? Math.round(l.days) : tripDaysOf(l.from, l.to, trip.dayMode);
			return { from: l.from, to: l.to, origin: l.origin, place: l.place, days, perDay, allowance: round2(days * perDay) };
		})
		.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
}

/**
 * 一张张报销单的账。
 *
 * 垫付是「先垫出去、回头公司给你」的钱，补贴（180/天）才是真收入。
 * 到账 = 垫付 + 补贴；所以净收入 = 到账 − 垫付，剩下的那截才对得上补贴。
 */
export function tripRows(data: LedgerData): TripRow[] {
	const byId = new Map(data.entries.map((e) => [e.id, e]));
	const fallback = data.settings.travelPerDay > 0 ? data.settings.travelPerDay : 180;
	const rows = (data.trips || []).map((trip) => {
		const entries = trip.entryIds.map((id) => byId.get(id)).filter((e): e is Entry => !!e && e.kind === "expense");
		const incomes = trip.incomeEntryIds.map((id) => byId.get(id)).filter((e): e is Entry => !!e && e.kind === "income");
		const legs = tripLegRows(trip, fallback);
		const cost = round2(entries.reduce((s, e) => s + netOf(e), 0));
		const allowance = round2(legs.reduce((s, l) => s + l.allowance, 0));
		const received = round2(incomes.reduce((s, e) => s + e.amount, 0));
		const days = legs.reduce((s, l) => s + l.days, 0);
		return {
			trip,
			legs,
			entries: entries.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)),
			incomes,
			cost,
			days,
			allowance,
			expected: round2(cost + allowance),
			received,
			netIncome: round2(received - cost),
			diff: round2(received - cost - allowance),
			settled: received > 0 && received >= cost,
			from: legs[0]?.from,
			to: legs[legs.length - 1]?.to
		};
	});
	// 最近回来的排前面
	return rows.sort((a, b) => {
		const ad = a.to || "";
		const bd = b.to || "";
		if (ad !== bd) return ad < bd ? 1 : -1;
		return b.trip.createdAt - a.trip.createdAt;
	});
}

export interface TripSummary {
	count: number;
	/** 累计垫付 */
	cost: number;
	/** 累计到账 */
	received: number;
	/** 净收入：只算已经核销的单子（到账 − 垫付） */
	netIncome: number;
	/** 补贴标准算下来一共多少 */
	allowance: number;
	/** 还没报回来的钱（未核销单子的应报 − 已到账） */
	pending: number;
	pendingCount: number;
	/** 已核销单子的多报 / 少报合计 */
	diff: number;
}

export function tripSummary(rows: TripRow[]): TripSummary {
	const s: TripSummary = { count: rows.length, cost: 0, received: 0, netIncome: 0, allowance: 0, pending: 0, pendingCount: 0, diff: 0 };
	for (const r of rows) {
		s.cost = round2(s.cost + r.cost);
		s.received = round2(s.received + r.received);
		s.allowance = round2(s.allowance + r.allowance);
		if (r.settled) {
			s.netIncome = round2(s.netIncome + r.netIncome);
			s.diff = round2(s.diff + r.diff);
		} else {
			s.pending = round2(s.pending + Math.max(0, r.expected - r.received));
			s.pendingCount++;
		}
	}
	return s;
}

/**
 * 统计口径上的核销表。
 *
 * 只认「到账 ≥ 垫付」的单子：钱还没报完的时候照常算你的支出，
 * 免得月中先看到一大笔「凭空消失」的垫付。到账分几笔时按金额分摊，最后一笔吃尾差。
 *
 * 写进 entryShares 之后，月/年/统计/预算池都自动按净额走，不用每处各改一遍。
 */
export interface TripAccounting {
	/** 已核销的垫付支出：这些不再算你的支出 */
	advanced: Set<string>;
	/** 到账收入该计多少：只留补贴那截 */
	incomeNet: Map<string, number>;
}

export function tripAccounting(data: LedgerData, tripOn = true): TripAccounting {
	const advanced = new Set<string>();
	const incomeNet = new Map<string, number>();
	// 出差模块关掉的人：没有报销单这回事，垫付的钱就照普通支出算，
	// 不能因为「以前标过待报销」就让统计少一截 —— 那是付费功能越界管了基础账
	if (!tripOn) return { advanced, incomeNet };
	if (!data.trips?.length) return { advanced, incomeNet };
	const byId = new Map(data.entries.map((e) => [e.id, e]));
	for (const trip of data.trips) {
		const expenses = trip.entryIds.map((id) => byId.get(id)).filter((e): e is Entry => !!e && e.kind === "expense");
		const incomes = trip.incomeEntryIds.map((id) => byId.get(id)).filter((e): e is Entry => !!e && e.kind === "income");
		const cost = round2(expenses.reduce((s, e) => s + netOf(e), 0));
		const received = round2(incomes.reduce((s, e) => s + e.amount, 0));
		if (!incomes.length || cost <= 0 || received < cost) continue;
		for (const e of expenses) advanced.add(e.id);
		const net = round2(received - cost);
		let assigned = 0;
		incomes.forEach((e, i) => {
			const target = i === incomes.length - 1 ? round2(net - assigned) : round2(net * (e.amount / received));
			assigned = round2(assigned + target);
			incomeNet.set(e.id, target);
		});
	}
	return { advanced, incomeNet };
}

export interface PendingReimb {
	/** 还没报回来的垫付合计 */
	total: number;
	/** 几笔 */
	count: number;
}

/**
 * 标了「出差待报销」、但还没核销的垫付。
 *
 * 这些钱已经花出去了，只是按「报回来才算我花的」的口径先不算支出 ——
 * 概览必须用一行小字交代它们有多少，否则支出比流水少一截，看着像漏记了。
 * month 传了就只看这个月（按记录所在的月份算，不按到账时间）。
 */
export function pendingReimb(data: LedgerData, month?: string, tripOn = true): PendingReimb {
	if (!tripOn) return { total: 0, count: 0 };
	const acct = tripAccounting(data, tripOn);
	let total = 0;
	let count = 0;
	for (const e of data.entries) {
		if (e.kind !== "expense" || e.pendingReimb !== true) continue;
		// 已经核销的不重复算：那时「待报销」这件事已经结束了
		if (acct.advanced.has(e.id)) continue;
		if (month && e.month !== month) continue;
		total = round2(total + netOf(e));
		count++;
	}
	return { total, count };
}

/** 把一条记录的几次摊额按目标总额重算（到账只计净额时用） */function scaleOccurrences(occ: Occurrence[], total: number): Occurrence[] {
	if (occ.length === 1) return [{ ...occ[0], amount: total }];
	const sum = occ.reduce((s, o) => s + o.amount, 0);
	if (!sum) return occ.map((o) => ({ ...o, amount: 0 }));
	let assigned = 0;
	return occ.map((o, i) => {
		const amount = i === occ.length - 1 ? round2(total - assigned) : round2(total * (o.amount / sum));
		assigned = round2(assigned + amount);
		return { ...o, amount };
	});
}

export interface EntryShare {
	entry: Entry;
	month: string;
	/** 摊到这个月的金额 */
	amount: number;
	/** 这个月里落在哪几天（月精度的收入没有具体日子，数组里那条 date 是 YYYY-MM） */
	occurrences: Occurrence[];
}

export function entryShares(data: LedgerData, tripOn = true): EntryShare[] {
	const out: EntryShare[] = [];
	// 出差单的核销：垫付不再算支出，到账只计净额。放在这里，
	// 月/年/统计/预算池就都跟着走同一套口径了
	const acct = tripAccounting(data, tripOn);
	for (const e of data.entries) {
		// 已核销的垫付、以及标了「出差待报销」的垫付，都不算支出。
		// 放在这里一次，月/年/统计/预算池/季节性就全跟着走同一套口径
		if (e.kind === "expense" && (acct.advanced.has(e.id) || (tripOn && e.pendingReimb === true))) continue;
		let occ = occurrencesOf(e);
		if (e.kind === "income") {
			const net = acct.incomeNet.get(e.id);
			if (net !== undefined) occ = scaleOccurrences(occ, net);
		}
		if (occ.length === 1) {
			out.push({ entry: e, month: occ[0].month, amount: occ[0].amount, occurrences: occ });
			continue;
		}
		const byMonth = new Map<string, Occurrence[]>();
		for (const o of occ) {
			const list = byMonth.get(o.month);
			if (list) list.push(o);
			else byMonth.set(o.month, [o]);
		}
		for (const [month, list] of byMonth) {
			const amount = list.reduce((s, o) => s + o.amount, 0);
			out.push({ entry: e, month, amount: Math.round(amount * 100) / 100, occurrences: list });
		}
	}
	return out;
}

export function monthAgg(data: LedgerData, key: string, tripOn = true): MonthAgg {
	const { year, month } = parseKey(key);
	const days: Record<string, DayAgg> = {};
	const cats = new Map<string, CategoryAgg>();
	const incCats = new Map<string, CategoryAgg>();
	const catById = new Map(data.categories.map((c) => [c.id, c]));

	let expense = 0;
	let income = 0;
	let count = 0;
	let expenseCount = 0;
	let maxExpense = 0;

	for (const sh of entryShares(data, tripOn)) {
		if (sh.month !== key) continue;
		const e = sh.entry;
		count++;
		const cat = catById.get(e.categoryId);
		if (e.kind === "expense") {
			expenseCount++;
			// 分次记录这里加的是「摊到本月的那部分」，不是总额
			expense += sh.amount;
			maxExpense = Math.max(maxExpense, sh.amount);
			bump(cats, e.categoryId, cat?.name || "未分类", cat?.color || "#9AA0A6", cat?.icon, sh.amount);
			if (e.precision === "day") {
				for (const o of sh.occurrences) {
					const day = (days[o.date] = days[o.date] || { date: o.date, expense: 0, income: 0, count: 0 });
					day.expense += o.amount;
					day.count += 1;
				}
			}
		} else {
			income += sh.amount;
			bump(incCats, e.categoryId, cat?.name || "未分类", cat?.color || "#3FA37A", cat?.icon, sh.amount);
			// 按天记的收入（净额账赢了的那一条）也要落到日子上，日历那格才有点颜色
			if (e.precision === "day") {
				for (const o of sh.occurrences) {
					const day = (days[o.date] = days[o.date] || { date: o.date, expense: 0, income: 0, count: 0 });
					day.income += o.amount;
					day.count += 1;
				}
			}
		}
	}

	// 亏损：买贵了 / 收少了。不进现金流，但算进这个月的支出 ——
	// 预算吃的是 expense，所以它会实打实占掉预算，逼你想着用兼职补回来。
	// 两个开关（功能开着 + 计入预算）都由设置控制，关掉就一分不加
	if (lossBudgetOn(data)) {
		for (const e of data.entries) {
			if (e.month !== key) continue;
			const loss = lossOf(e);
			if (loss <= 0) continue;
			expense += loss;
			// 单独一格「亏损」：预算表里得看得见钱亏在哪，别糊进别的分类
			bump(cats, LOSS_CAT_ID, "亏损", "#d99a2b", "⚠️", loss, 0);
			// 日历上那一格也得算上，不然每天的格子加起来比月支出少一截
			if (e.kind === "expense" && e.precision === "day") {
				const day = (days[e.date] = days[e.date] || { date: e.date, expense: 0, income: 0, count: 0 });
				day.expense += loss;
			}
		}
	}

	const budget = typeof data.budgets[key] === "number" ? data.budgets[key] : data.settings.defaultBudget || 0;

	return {
		key,
		year,
		month,
		expense: round2(expense),
		income: round2(income),
		net: round2(income - expense),
		count,
		days,
		byCategory: toSorted(cats),
		incomeByCategory: toSorted(incCats),
		budget,
		activeDays: Object.keys(days).length,
		expenseCount,
		maxExpense
	};
}

export function yearAgg(data: LedgerData, year: number, tripOn = true): YearAgg {
	const months: MonthAgg[] = [];
	for (let m = 0; m < 12; m++) months.push(monthAgg(data, keyOf(year, m), tripOn));
	const cats = new Map<string, CategoryAgg>();
	const catById = new Map(data.categories.map((c) => [c.id, c]));
	const seen = new Set<string>();
	let expense = 0;
	let income = 0;
	let count = 0;
	let expenseCount = 0;
	let maxExpense = 0;
	const days = new Set<string>();
	const prefix = String(year);

	for (const sh of entryShares(data, tripOn)) {
		if (!sh.month.startsWith(prefix)) continue;
		const e = sh.entry;
		// 分次记录可能摊到这一年里的好几个月，笔数只能算一次
		const first = !seen.has(e.id);
		if (first) {
			seen.add(e.id);
			count++;
		}
		const cat = catById.get(e.categoryId);
		if (e.kind === "expense") {
			if (first) expenseCount++;
			expense += sh.amount;
			maxExpense = Math.max(maxExpense, sh.amount);
			bump(cats, e.categoryId, cat?.name || "未分类", cat?.color || "#9AA0A6", cat?.icon, sh.amount, first ? 1 : 0);
			if (e.precision === "day") for (const o of sh.occurrences) days.add(o.date);
		} else {
			income += sh.amount;
		}
	}

	// 亏损按记录所在年一次计入，和 monthAgg 的口径一致（不跟着分次摊）
	if (lossBudgetOn(data)) {
		for (const e of data.entries) {
			if (!e.month.startsWith(prefix)) continue;
			const loss = lossOf(e);
			if (loss <= 0) continue;
			expense += loss;
			bump(cats, LOSS_CAT_ID, "亏损", "#d99a2b", "⚠️", loss, 0);
		}
	}

	return {
		year,
		expense: round2(expense),
		income: round2(income),
		net: round2(income - expense),
		months,
		byCategory: toSorted(cats),
		count,
		expenseCount,
		activeDays: days.size,
		maxExpense
	};
}

export function entriesOfMonth(data: LedgerData, key: string): Entry[] {
	return data.entries.filter((e) => e.month === key);
}

export function entriesOfDay(data: LedgerData, date: string): Entry[] {
	return data.entries
		.filter((e) => e.date === date)
		.sort((a, b) => b.createdAt - a.createdAt);
}

/**
 * 日历上的一天要画的东西：分次记录按「这一次」摊开，普通记录就是它自己。
 * 多条明细的那一笔也是整条画在一格上 —— 各项的日期只写在明细里，不往日历上摊。
 */
export interface DayItem {
	entry: Entry;
	/** 这一天该显示多少钱（分次记录是单次金额） */
	amount: number;
	/** 分次记录：这是第几次 / 共几次 */
	index?: number;
	count?: number;
	/** 这条记录的明细项（有多条明细时才带，用来在格子里标个 🧾 和列清单） */
	items?: EntryItem[];
	/** 出差垫付、已经核销了：照旧画在格子里，但不计入当天合计 */
	advanced?: boolean;
	/** 出差垫付、还没报回来：同样画在格子里，也不计入当天合计，但标「待报」 */
	pending?: boolean;
	createdAt: number;
}

export function dayItems(data: LedgerData, date: string, tripOn = true): DayItem[] {
	return dayItemsMap(data, tripOn).get(date) || [];
}

/**
 * 整月的日历用这个：一次遍历把所有日子分好，别每格都重新扫一遍账本。
 * 分次记录会落在它摊到的每一天上，金额是单次的，点开改的还是整笔。
 */
export function dayItemsMap(data: LedgerData, tripOn = true): Map<string, DayItem[]> {
	const map = new Map<string, DayItem[]>();
	const acct = tripAccounting(data, tripOn);
	const put = (date: string, item: DayItem) => {
		const list = map.get(date);
		if (list) list.push(item);
		else map.set(date, [item]);
	};
	for (const e of data.entries) {
		if (e.precision !== "day") continue;
		let occ = occurrencesOf(e);
		if (e.kind === "income") {
			// 到账只计净额：格子里的数字和月度统计保持一致（到账 5874、垫付 721 → 5153）
			const net = acct.incomeNet.get(e.id);
			if (net !== undefined) occ = scaleOccurrences(occ, net);
		}
		const advanced = e.kind === "expense" && acct.advanced.has(e.id);
		const pending = tripOn && e.kind === "expense" && e.pendingReimb === true && !advanced;
		const s = e.spread;
		for (const o of occ) {
			if (!o.date) continue;
			const item: DayItem = { entry: e, amount: o.amount, createdAt: e.createdAt };
			// 垫付打上标记：格子里还看得见这笔钱去哪了，但当天合计不算它
			if (advanced) item.advanced = true;
			if (pending) item.pending = true;
			if (s && occ.length > 1) {
				item.index = o.index;
				item.count = s.count;
			} else if (e.items?.length) {
				// 整条都落在这一格：带上明细，格子里能用 🧾 标出来、title 里列得清
				item.items = e.items;
			}
			put(o.date, item);
		}
	}
	for (const list of map.values()) list.sort((a, b) => b.createdAt - a.createdAt);
	return map;
}

/**
 * 打过某个记号的记录，不分月份、全部历史，最近的排前面。
 * 顶部「糟糕的支出 / 好运多多」卡片用 —— 这两个记号是「回头看」的，
 * 跟着月份走反而看不到自己踩过的坑攒了多少。
 */
export function markedEntries(data: LedgerData, mark: Mark): Entry[] {
	return data.entries
		.filter((e) => e.mark === mark)
		.sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1));
}

/** 出现过记录的年份（含今年），倒序 */
export function availableYears(data: LedgerData): number[] {
	const set = new Set<number>();
	data.entries.forEach((e) => set.add(Number(e.month.slice(0, 4))));
	set.add(new Date().getFullYear());
	return [...set].filter((y) => Number.isFinite(y)).sort((a, b) => b - a);
}

/** 最近使用过的分类，用于弹窗里的排序 */
export function recentCategories(data: LedgerData, kind: "expense" | "income", limit = 6): string[] {
	const counter = new Map<string, number>();
	for (const e of data.entries) {
		if (e.kind !== kind) continue;
		counter.set(e.categoryId, (counter.get(e.categoryId) || 0) + 1);
	}
	return [...counter.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([id]) => id);
}

/** 连续记账天数（从今天或昨天往前推） */
export function streakDays(data: LedgerData): number {
	const set = new Set(data.entries.filter((e) => e.precision === "day").map((e) => e.date));
	const d = new Date();
	if (!set.has(todayISO(d))) d.setDate(d.getDate() - 1);
	let n = 0;
	while (set.has(todayISO(d))) {
		n++;
		d.setDate(d.getDate() - 1);
	}
	return n;
}

function round2(n: number): number {
	return Math.round(n * 100) / 100;
}

/* ---------------- 全期看板 ---------------- */

/** YYYY-MM → 从 0 开始的月序号，用来算跨度 */
function monthIndex(key: string): number {
	const { year, month } = parseKey(key);
	return year * 12 + month;
}

export interface AllTimeAgg {
	firstMonth: string;
	lastMonth: string;
	/** 首尾之间跨了多少个月（含首尾） */
	monthSpan: number;
	yearSpan: number;
	years: number[];
	expense: number;
	income: number;
	net: number;
	expenseCount: number;
	incomeCount: number;
	activeDays: number;
	/** 有记录的月份数 */
	monthCount: number;
	/** 年均支出（按有记录的年份算） */
	avgYearExpense: number;
}

export function allTimeAgg(data: LedgerData, tripOn = true): AllTimeAgg {
	const months = new Set<string>();
	const years = new Set<number>();
	const days = new Set<string>();
	const expSeen = new Set<string>();
	const incSeen = new Set<string>();
	let expense = 0;
	let income = 0;

	for (const sh of entryShares(data, tripOn)) {
		const e = sh.entry;
		months.add(sh.month);
		years.add(Number(sh.month.slice(0, 4)));
		if (e.kind === "expense") {
			expense += sh.amount;
			expSeen.add(e.id);
			if (e.precision === "day") for (const o of sh.occurrences) days.add(o.date);
		} else {
			income += sh.amount;
			incSeen.add(e.id);
		}
	}
	const expenseCount = expSeen.size;
	const incomeCount = incSeen.size;

	const sortedMonths = [...months].sort();
	const yearList = [...years].filter((y) => Number.isFinite(y)).sort((a, b) => a - b);
	const firstMonth = sortedMonths[0] || "";
	const lastMonth = sortedMonths[sortedMonths.length - 1] || "";

	return {
		firstMonth,
		lastMonth,
		monthSpan: sortedMonths.length ? monthIndex(lastMonth) - monthIndex(firstMonth) + 1 : 0,
		yearSpan: yearList.length ? yearList[yearList.length - 1] - yearList[0] + 1 : 0,
		years: yearList,
		expense: round2(expense),
		income: round2(income),
		net: round2(income - expense),
		expenseCount,
		incomeCount,
		activeDays: days.size,
		monthCount: sortedMonths.length,
		avgYearExpense: yearList.length ? round2(expense / yearList.length) : 0
	};
}

export interface YearPoint {
	year: number;
	expense: number;
	income: number;
	net: number;
	count: number;
	expenseCount: number;
	/** 这一年有记录的月份数 */
	months: number;
}

/** 每年一行，按年份升序 —— 全期看板的主干数据 */
export function yearlySeries(data: LedgerData, tripOn = true): YearPoint[] {
	const map = new Map<number, { year: number; expense: number; income: number; count: number; expenseCount: number; months: Set<string>; seen: Set<string> }>();
	for (const sh of entryShares(data, tripOn)) {
		const y = Number(sh.month.slice(0, 4));
		if (!Number.isFinite(y)) continue;
		let p = map.get(y);
		if (!p) {
			p = { year: y, expense: 0, income: 0, count: 0, expenseCount: 0, months: new Set<string>(), seen: new Set<string>() };
			map.set(y, p);
		}
		const e = sh.entry;
		p.months.add(sh.month);
		if (!p.seen.has(e.id)) {
			p.seen.add(e.id);
			p.count++;
			if (e.kind === "expense") p.expenseCount++;
		}
		if (e.kind === "expense") {
			p.expense += sh.amount;
		} else {
			p.income += sh.amount;
		}
	}
	return [...map.values()]
		.map((p) => ({
			year: p.year,
			expense: round2(p.expense),
			income: round2(p.income),
			net: round2(p.income - p.expense),
			count: p.count,
			expenseCount: p.expenseCount,
			months: p.months.size
		}))
		.sort((a, b) => a.year - b.year);
}

export interface SeasonPoint {
	/** 1 - 12 */
	month: number;
	expense: number;
	income: number;
	/** 平均每年这个月花多少 */
	avgExpense: number;
	/** 这个月有几年有记录 */
	years: number;
}

/**
 * 月度季节性：把各年同一个月的支出叠起来。
 * 这个必须跨年才有意义 —— 单看一年，「2 月花得少」可能只是那年 2 月没怎么出门。
 */
export function seasonality(data: LedgerData, tripOn = true): SeasonPoint[] {
	const exp = new Array<number>(12).fill(0);
	const inc = new Array<number>(12).fill(0);
	const perMonth: Set<number>[] = Array.from({ length: 12 }, () => new Set<number>());
	const allYears = new Set<number>();

	for (const sh of entryShares(data, tripOn)) {
		const m = Number(sh.month.slice(5, 7)) - 1;
		const y = Number(sh.month.slice(0, 4));
		if (m < 0 || m > 11 || !Number.isFinite(y)) continue;
		allYears.add(y);
		perMonth[m].add(y);
		if (sh.entry.kind === "expense") exp[m] += sh.amount;
		else inc[m] += sh.amount;
	}

	const span = allYears.size || 1;
	return exp.map((v, i) => ({
		month: i + 1,
		expense: round2(v),
		income: round2(inc[i]),
		avgExpense: round2(v / span),
		years: perMonth[i].size
	}));
}

export interface CatTrendRow {
	id: string;
	name: string;
	color: string;
	total: number;
	/** 与 years 数组一一对应 */
	byYear: number[];
}

/** 分类 × 年份：看哪一类在悄悄膨胀 */
export function categoryTrend(data: LedgerData, topN = 6, tripOn = true): { years: number[]; rows: CatTrendRow[]; total: number } {
	const shares = entryShares(data, tripOn).filter((s) => s.entry.kind === "expense");
	const years = [...new Set(shares.map((s) => Number(s.month.slice(0, 4))))].filter((y) => Number.isFinite(y)).sort((a, b) => a - b);
	const idx = new Map(years.map((y, i) => [y, i]));
	const catById = new Map(data.categories.map((c) => [c.id, c]));
	const map = new Map<string, CatTrendRow>();
	let total = 0;

	for (const sh of shares) {
		const e = sh.entry;
		const i = idx.get(Number(sh.month.slice(0, 4)));
		if (i === undefined) continue;
		total += sh.amount;
		let row = map.get(e.categoryId);
		if (!row) {
			const c = catById.get(e.categoryId);
			row = {
				id: e.categoryId,
				name: c?.name || "未分类",
				color: c?.color || "#9AA0A6",
				total: 0,
				byYear: new Array<number>(years.length).fill(0)
			};
			map.set(e.categoryId, row);
		}
		row.total += sh.amount;
		row.byYear[i] += sh.amount;
	}

	const rows = [...map.values()]
		.map((r) => ({ ...r, total: round2(r.total), byYear: r.byYear.map((v) => round2(v)) }))
		.sort((a, b) => b.total - a.total)
		.slice(0, topN);
	return { years, rows, total: round2(total) };
}

export interface Highlights {
	maxEntry?: Entry;
	maxEntryCategory?: string;
	maxMonth?: { key: string; amount: number };
	busiestDay?: { date: string; amount: number; count: number };
	longestStreak: number;
	/** 有支出的日子里，平均每天花多少 */
	avgActiveDay: number;
}

/** 全期之最：几个「回头看一眼会哇一声」的数字 */
export function highlights(data: LedgerData, tripOn = true): Highlights {
	const catById = new Map(data.categories.map((c) => [c.id, c]));
	const dayMap = new Map<string, { date: string; amount: number; count: number }>();
	const monthMap = new Map<string, number>();
	let maxEntry: Entry | undefined;
	let expenseTotal = 0;

	for (const sh of entryShares(data, tripOn)) {
		const e = sh.entry;
		if (e.kind !== "expense") continue;
		expenseTotal += sh.amount;
		// 「最大一笔」看整笔金额：分次记录就是那 2600，不是摊出来的 162.5
		if (!maxEntry || e.amount > maxEntry.amount) maxEntry = e;
		monthMap.set(sh.month, (monthMap.get(sh.month) || 0) + sh.amount);
		if (e.precision === "day") {
			for (const o of sh.occurrences) {
				const d = dayMap.get(o.date) || { date: o.date, amount: 0, count: 0 };
				d.amount += o.amount;
				d.count++;
				dayMap.set(o.date, d);
			}
		}
	}

	let maxMonth: { key: string; amount: number } | undefined;
	for (const [key, amount] of monthMap) {
		if (!maxMonth || amount > maxMonth.amount) maxMonth = { key, amount: round2(amount) };
	}

	let busiestDay: { date: string; amount: number; count: number } | undefined;
	for (const d of dayMap.values()) {
		if (!busiestDay || d.amount > busiestDay.amount) busiestDay = { ...d, amount: round2(d.amount) };
	}

	// 最长连续记账：把日期排序后走一遍
	const dates = [...dayMap.keys()].sort();
	let longest = 0;
	let run = 0;
	let prev = "";
	for (const date of dates) {
		if (prev && daysBetween(prev, date) === 1) run++;
		else run = 1;
		prev = date;
		if (run > longest) longest = run;
	}

	return {
		maxEntry,
		maxEntryCategory: maxEntry ? catById.get(maxEntry.categoryId)?.name : undefined,
		maxMonth,
		busiestDay,
		longestStreak: longest,
		avgActiveDay: dayMap.size ? round2(expenseTotal / dayMap.size) : 0
	};
}

/* ---------------- 大件 ---------------- */

export function daysBetween(start: string, end: string): number {
	const a = new Date(start + "T00:00:00").getTime();
	const b = new Date(end + "T00:00:00").getTime();
	if (!Number.isFinite(a) || !Number.isFinite(b)) return 1;
	return Math.floor((b - a) / 86400000);
}

/** 没有配区间的大件 = 买了就一直在用，摊到退役日、卡到期日或今天，取最早的那个 */
export function effectivePeriods(item: ServiceItem, entry: Entry, today = todayISO()): UsagePeriod[] {
	const from = entry.date.slice(0, 10);
	if (item.periods && item.periods.length) return item.periods;
	const spreadEnd = spreadEndDate(entry);
	const ends = [item.retiredAt, spreadEnd].filter((d): d is string => !!d && d < today).sort();
	return [{ from, to: ends[0] }];
}

/**
 * 大件什么时候「结束」了。
 *
 * 手动退役优先。其次是分次记录自带的到期日 —— 网球班的卡上写着到 12/22，
 * 那天之后它不可能再用，再挂在「在役」里只会让「每天合计」虚高。
 *
 * 这个是**算出来的**，不写回数据：把次数从 16 改成 20，到期日跟着变，状态自己就回来了。
 */
export function serviceEndedAt(
	item: ServiceItem,
	entry: Entry,
	today = todayISO()
): { at?: string; auto: boolean } {
	const end = spreadEndDate(entry);
	const autoAt = end && end < today ? end : undefined;
	if (item.retiredAt) {
		// 两个日子都写了就取早的那个：结束了就是结束了，先到的那天说了算
		return { at: autoAt && autoAt < item.retiredAt ? autoAt : item.retiredAt, auto: false };
	}
	if (autoAt) return { at: autoAt, auto: true };
	return { auto: false };
}

/**
 * 区间并集里「到 today 为止一共多少天」。
 * 重叠的段只算一次 —— 手滑把两段写重叠了不能让分母虚高。
 * 还没结束的段算到今天；写了个未来日期的结束点也只算到今天（已经发生的才算）。
 */
export function periodDays(periods: UsagePeriod[], today = todayISO()): number {
	if (!periods.length) return 0;
	const spans = periods
		.map((p) => ({ from: p.from, to: p.to && p.to < today ? p.to : today }))
		.filter((p) => p.to >= p.from)
		.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
	let total = 0;
	let curFrom = "";
	let curTo = "";
	for (const s of spans) {
		if (!curFrom) {
			curFrom = s.from;
			curTo = s.to;
			continue;
		}
		// 下一段接上了（含重叠）就往后延，否则把手上这段结掉
		if (s.from <= curTo) {
			if (s.to > curTo) curTo = s.to;
		} else {
			total += daysBetween(curFrom, curTo) + 1;
			curFrom = s.from;
			curTo = s.to;
		}
	}
	if (curFrom) total += daysBetween(curFrom, curTo) + 1;
	return Math.max(0, total);
}

/** 分次记录里「到今天为止已经过去了多少次」—— 按次计价的已用次数 */
function spreadUsedCount(entry: Entry, today: string): number {
	if (!entry.spread || entry.spread.count < 2) return 0;
	return spreadOccurrences(entry).filter((o) => o.date <= today).length;
}

/**
 * 最后一天「真的用了」。按次看最后一次已经发生的分次；按活跃天看最后一次打卡。
 * 两个都没有就返回 undefined，调用方自己决定兜底。
 */
function lastUseDate(data: LedgerData, item: ServiceItem, entry: Entry, today: string): string | undefined {
	let last: string | undefined;
	if (entry.spread) {
		const past = spreadOccurrences(entry).filter((o) => o.date <= today);
		if (past.length) last = past[past.length - 1].date;
	}
	for (const w of allWorkouts(data)) {
		if (w.serviceEntryId !== entry.id) continue;
		if (!last || w.date > last) last = w.date;
	}
	return last;
}

/**
 * 大件的真实成本。
 *
 * 公式和衣橱/户外圈用的 cost per use 是一回事：
 *   净成本 = 原价 + 维护配件 − 转手卖出的钱
 *   均价   = 净成本 ÷ 已经发生的使用量
 *
 * 关键在分母：日历天只数「在用区间」里的天数，活跃天只数真练过的天数，按次数已经上过的次数。
 * 搁置期不落在任何区间里，所以分母停住 —— 均价不会因为你不碰它反而变好看。
 */
function distinctWorkoutDays(data: LedgerData, entryId: string): number {
	const days = new Set<string>();
	for (const w of allWorkouts(data)) if (w.serviceEntryId === entryId) days.add(w.date);
	return days.size;
}

export function serviceRows(data: LedgerData): ServiceRow[] {
	const byId = new Map(data.entries.map((e) => [e.id, e]));
	const today = todayISO();
	const rows: ServiceRow[] = [];
	for (const item of data.services) {
		const entry = byId.get(item.entryId);
		if (!entry || entry.kind !== "expense") continue;

		// 分子：原价 + 关联的维护/配件 − 卖出回收的钱
		let netCost = entry.amount;
		for (const id of item.extraEntryIds || []) {
			const extra = byId.get(id);
			if (extra && extra.kind === "expense") netCost += extra.amount;
		}
		if (item.soldPrice) netCost -= item.soldPrice;
		netCost = Math.max(0, round2(netCost));

		const periods = effectivePeriods(item, entry, today);
		const startDate = periods[0]?.from || entry.date.slice(0, 10);
		/* 一律按天摊：同一天练几种、上几节课都只算一天。
		   天数优先看打卡（真去了），没有打卡就看分次记录约好的那些日子；
		   两个都拿不到（手填总次数的卡）才退回按次。 */
		const workoutDayCount = distinctWorkoutDays(data, entry.id);
		const spreadDayCount = entry.spread
			? new Set(spreadOccurrences(entry).filter((o) => o.date <= today).map((o) => o.date)).size
			: 0;
		const dayCount = workoutDayCount || spreadDayCount;
		/*
		 * 发行版里不存在「按活跃天」这一档（见 src/personal.ts）：它的分母来自生活日志插件。
		 * 老账本里如果真存着 basis: "active"，这里当场按「按天」摊 —— 字段不动，显示兜住。
		 * 只有个人版才保留「按次的卡有上课日就改按活跃天」这条老规矩。
		 */
		const rawBasis = PERSONAL && item.basis === "count" && dayCount > 0 ? "active" : item.basis;
		const basis = PERSONAL || rawBasis !== "active" ? rawBasis : "calendar";
		const lastUse = lastUseDate(data, item, entry, today);
		// 结束了就不再算在役：手动退役，或者分次记录的卡已经到期
		const ended = serviceEndedAt(item, entry, today);

		let units: number;
		let unitLabel: "天" | "次";
		let countTotal: number | undefined;
		let usedCount: number | undefined;

		if (item.basis === "count") countTotal = item.totalCount || entry.spread?.count || 0;
		if (basis === "count") {
			usedCount = entry.spread ? spreadUsedCount(entry, today) : 0;
			// 没有分次、也没打卡次数的话，退回计划次数 —— 至少能给出「买的时候就知道的单价」
			units = usedCount > 0 ? usedCount : countTotal || 0;
			unitLabel = "次";
		} else if (basis === "active") {
			usedCount = dayCount;
			units = dayCount;
			unitLabel = "天";
		} else {
			units = periodDays(periods, today);
			unitLabel = "天";
		}

		const per = units > 0 ? round2(netCost / units) : 0;

		// 闲置天数：只有「有使用记录」的基准才敢判断，日历天基准没有使用信号，别瞎提示
		const idleBase = basis === "active" ? lastUse || startDate : basis === "count" ? lastUse || undefined : undefined;
		const idleDays = idleBase ? Math.max(0, daysBetween(idleBase, today)) : 0;

		// 回本进度：要达到 target，需要多少个单位
		let progress = 0;
		let toTarget: number | undefined;
		let reached = false;
		let wontReach = false;
		if (item.target && item.target > 0) {
			const need = netCost / item.target;
			if (units >= need) {
				reached = true;
				progress = 1;
				toTarget = 0;
			} else {
				progress = units / need;
				toTarget = Math.ceil(need - units);
				// 有上限的卡（16 次、16 天封顶）永远摊不到 120 就是「到不了」
				if (countTotal && need > countTotal) {
					wontReach = true;
					toTarget = undefined;
					progress = units / countTotal;
				}
			}
		}

		rows.push({
			item,
			entry,
			startDate,
			retiredAt: ended.at,
			autoEnded: ended.auto,
			basis,
			netCost,
			units,
			unitLabel,
			per,
			idleDays,
			active: !ended.at && !periods[periods.length - 1]?.to,
			progress,
			toTarget,
			reached,
			wontReach,
			countTotal,
			usedCount
		});
	}
	return rows;
}

export interface ServiceSummary {
	count: number;
	/** 正在按区间摊的（不含暂停） */
	activeCount: number;
	/** 还在手上、没退役的：在役 + 暂停。界面上说「在役」时用这个，否则一暂停就像丢了 */
	ownedCount: number;
	/** 全部净成本合计 */
	total: number;
	/** 正在摊的净成本 */
	activeTotal: number;
	/** 在手上的净成本（含暂停） */
	ownedTotal: number;
	/** 在役的「每天」合计：只加按天的，按次的不能混进来 */
	dailyTotal: number;
	/** 疑似闲置（按天/按次基准里有使用记录，但很久没动了） */
	idle: ServiceRow[];
	/** 已经回本的 */
	reachedCount: number;
	longest?: ServiceRow;
	priciest?: ServiceRow;
}

export function serviceSummary(rows: ServiceRow[]): ServiceSummary {
	const active = rows.filter((r) => r.active);
	const owned = rows.filter((r) => !r.retiredAt);
	const total = rows.reduce((s, r) => s + r.netCost, 0);
	const activeTotal = active.reduce((s, r) => s + r.netCost, 0);
	const ownedTotal = owned.reduce((s, r) => s + r.netCost, 0);
	const dailyTotal = active.filter((r) => r.basis !== "count").reduce((s, r) => s + r.per, 0);
	const idle = rows.filter((r) => r.active && r.idleDays >= IDLE_DAYS).sort((a, b) => b.idleDays - a.idleDays);
	const priciest = active.slice().sort((a, b) => b.per - a.per)[0];
	// 「最久」按最早启用的算，比按天数更能说明这件东西跟了你多久
	const longest = rows.slice().sort((a, b) => (a.startDate < b.startDate ? -1 : a.startDate > b.startDate ? 1 : 0))[0];
	return {
		count: rows.length,
		activeCount: active.length,
		ownedCount: owned.length,
		total: round2(total),
		activeTotal: round2(activeTotal),
		ownedTotal: round2(ownedTotal),
		dailyTotal: round2(dailyTotal),
		idle,
		reachedCount: rows.filter((r) => r.reached).length,
		longest,
		priciest
	};
}

/** 多少天没有使用记录就提示「可能闲置了」。只提示，不动数据 —— 要不要暂停由你决定 */
export const IDLE_DAYS = 60;

/* ---------------- 训练打卡 ---------------- */

export interface WorkoutStats {
	key: string;
	/** 有训练的天数 */
	days: number;
	minutes: number;
	count: number;
	/** 按类型分组 */
	byKind: { kind: ActivityKind; label: string; color: string; count: number; minutes: number }[];
	/** 按项目分组，取前几名 */
	byActivity: { activityId: string; name: string; icon?: string; count: number; minutes: number; kind: ActivityKind }[];
}

export function workoutStats(data: LedgerData, monthKey: string): WorkoutStats {
	const rows = allWorkouts(data).filter((w) => w.month === monthKey);
	const days = new Set(rows.map((w) => w.date)).size;
	const minutes = rows.reduce((s, w) => s + w.minutes, 0);
	const actById = new Map(data.activities.map((a) => [a.id, a]));
	const kindMap = new Map<ActivityKind, { count: number; minutes: number }>();
	const actMap = new Map<string, { count: number; minutes: number }>();
	for (const w of rows) {
		const act = actById.get(w.activityId);
		const kind: ActivityKind = act?.kind || "other";
		const k = kindMap.get(kind) || { count: 0, minutes: 0 };
		k.count++;
		k.minutes += w.minutes;
		kindMap.set(kind, k);
		const a = actMap.get(w.activityId) || { count: 0, minutes: 0 };
		a.count++;
		a.minutes += w.minutes;
		actMap.set(w.activityId, a);
	}
	return {
		key: monthKey,
		days,
		minutes,
		count: rows.length,
		byKind: (Object.keys(ACTIVITY_KIND_LABEL) as ActivityKind[])
			.map((kind) => ({ kind, label: ACTIVITY_KIND_LABEL[kind], color: ACTIVITY_KIND_COLOR[kind], ...(kindMap.get(kind) || { count: 0, minutes: 0 }) }))
			.filter((x) => x.count > 0),
		byActivity: [...actMap.entries()]
			.map(([id, v]) => {
				const act = actById.get(id);
				return { activityId: id, name: act?.name || "未知", icon: act?.icon, kind: act?.kind || ("other"), ...v };
			})
			.sort((a, b) => b.minutes - a.minutes)
	};
}

/** 某个区间的训练天数与分钟（工作台的「本周」用） */
export function workoutsBetween(data: LedgerData, from: string, to: string): { days: number; minutes: number; count: number } {
	const rows = allWorkouts(data).filter((w) => w.date >= from && w.date <= to);
	return {
		days: new Set(rows.map((w) => w.date)).size,
		minutes: rows.reduce((s, w) => s + w.minutes, 0),
		count: rows.length
	};
}

/** 连续多少周有训练（从本周往回数；本周还没练不算断） */
export function workoutStreakWeeks(data: LedgerData, weekStart: 0 | 1): number {
	const has = new Set(allWorkouts(data).map((w) => w.date));
	if (!has.size) return 0;
	let streak = 0;
	let weekFrom = startOfWeek(new Date(), weekStart);
	for (let i = 0; i < 104; i++) {
		let hit = false;
		for (let d = 0; d < 7; d++) {
			if (has.has(addDays(weekFrom, d))) {
				hit = true;
				break;
			}
		}
		if (hit) streak++;
		else if (i > 0) break;
		weekFrom = addDays(weekFrom, -7);
	}
	return streak;
}

/* ---------------- 习惯打卡 ---------------- */

export function habitStats(data: LedgerData, monthKey: string): { habit: Habit; days: number; lastDate?: string }[] {
	const logs = new Map(data.habitLogs.map((l) => [l.date, l.habitIds]));
	return data.habits
		.filter((h) => !h.archived)
		.map((habit) => {
			let days = 0;
			let lastDate: string | undefined;
			for (const [date, ids] of logs) {
				if (!date.startsWith(monthKey)) continue;
				if (!ids.includes(habit.id)) continue;
				days++;
				if (!lastDate || date > lastDate) lastDate = date;
			}
			return { habit, days, lastDate };
		});
}

/* ---------------- 订阅 ---------------- */

/**
 * 一个订阅，不是一个扣费流水。
 *
 * 账本里没有「订阅」这张表 —— 订阅是靠支出记录上的 sub 标记认出来的：
 * **同一个名字 = 同一个订阅**，取最近记的那一期当代表。
 *
 * 为什么不从首扣日一直往后推着数期数：标了订阅不等于会一直续费。
 * 2024 年记过一次 88VIP，不代表 2025、2026 也都扣过 —— 支出永远是花了才记一笔。
 * 所以这里只推「下一期」的日期，摆出来让人自己判断要不要续。
 */
export interface SubItem {
	/** 订阅名（记录的名称）。同名视为同一个订阅 */
	name: string;
	/** 最近一期记录：点开改的就是它 */
	entry: Entry;
	cycle: SubCycle;
	/** 这一期的价格（不是折算值） */
	amount: number;
	/** 最近一次续订的日期 */
	lastDate: string;
	/** 下次该续的日期 = 最近一期 + 一个周期 */
	nextDate: string;
	/** 距下次续订还有几天，负数 = 已经过了这个点 */
	daysLeft: number;
	/** 过期超过一整个周期还没记新的一笔 —— 多半是没续了，弱化放到最后 */
	stale: boolean;
	/** 一共记过几期（同一周期只算一次）。同名订阅的历史就靠这个数 */
	periods: number;
	/** 最早一期的日期 —— 从哪年开始订的 */
	firstDate: string;
}

export interface SubMonthStat {
	/** 月份标签，如「10月」 */
	label: string;
	count: number;
	/** 这个月实际记下的订阅支出 */
	total: number;
	/** 具体是哪几个（同名去重），鼠标悬停时列出来 */
	names: string[];
}

export interface SubBoard {
	items: SubItem[];
	/** 在册订阅折算成每月多少（已停用的不算） */
	monthlyTotal: number;
	/** 在册订阅折算成每年多少 */
	yearlyTotal: number;
	lastMonth: SubMonthStat;
	thisMonth: SubMonthStat;
}

/** 从某天往前推 n 个周期 */
function stepCycle(date: string, cycle: SubCycle, n: number): string {
	const d = new Date(`${date.slice(0, 10)}T00:00:00`);
	if (!Number.isFinite(d.getTime())) return date;
	if (cycle === "month") d.setMonth(d.getMonth() + n);
	else d.setFullYear(d.getFullYear() + n);
	return todayISO(d);
}

/** 两个日期相差几天（to - from）。都是 YYYY-MM-DD */
function daysApart(from: string, to: string): number {
	const a = new Date(`${from.slice(0, 10)}T00:00:00`);
	const b = new Date(`${to.slice(0, 10)}T00:00:00`);
	if (!Number.isFinite(a.getTime()) || !Number.isFinite(b.getTime())) return 0;
	return Math.round((b.getTime() - a.getTime()) / 86400000);
}

/** 一个周期大概多少天，用来判断「过期太久了」 */
function cycleSpan(cycle: SubCycle): number {
	return cycle === "month" ? 31 : 366;
}

/**
 * 订阅面板：清单 + 下次续订日 + 上月/本月实际扣了多少。
 */
export function subscriptionBoard(data: LedgerData): SubBoard {
	const today = todayISO();
	const latest = new Map<string, Entry>();
	// 同名订阅的所有期数：面板上要显示「已经续了几年」，不能只看最近一期
	const history = new Map<string, Entry[]>();

	for (const e of data.entries) {
		if (e.kind !== "expense" || !e.sub) continue;
		const name = (e.note || "").trim();
		const key = (name || "未命名订阅").toLowerCase();
		const list = history.get(key);
		if (list) list.push(e);
		else history.set(key, [e]);
		const prev = latest.get(key);
		// 同一订阅记了好几期：取最近的那一期。同一天记两次就看谁后存的
		if (
			!prev ||
			e.date.slice(0, 10) > prev.date.slice(0, 10) ||
			(e.date.slice(0, 10) === prev.date.slice(0, 10) && e.createdAt > prev.createdAt)
		) {
			latest.set(key, e);
		}
	}

	const items: SubItem[] = [];
	for (const [key, e] of latest) {
		const cycle = e.sub as SubCycle;
		const lastDate = e.date.slice(0, 10);
		const nextDate = stepCycle(lastDate, cycle, 1);
		const daysLeft = daysApart(today, nextDate);
		const all = history.get(key) || [e];
		// 同一个周期里记了两次（改金额留下的）只算一期；年付按年、月付按月
		const periods = new Set(
			all.map((h) => {
				const c = (h.sub || cycle);
				return c === "year" ? h.date.slice(0, 4) : h.date.slice(0, 7);
			})
		).size;
		const firstDate = all.reduce((min, h) => (h.date.slice(0, 10) < min ? h.date.slice(0, 10) : min), lastDate);
		items.push({
			name: (e.note || "").trim() || "未命名订阅",
			entry: e,
			cycle,
			amount: e.amount,
			lastDate,
			nextDate,
			daysLeft,
			stale: daysLeft < -cycleSpan(cycle),
			periods,
			firstDate
		});
	}

	// 排序：该续的排在前面（过期的顶上来 = 该确认了），大概不续了的垫底
	items.sort((a, b) => {
		if (a.stale !== b.stale) return a.stale ? 1 : -1;
		if (a.nextDate !== b.nextDate) return a.nextDate < b.nextDate ? -1 : 1;
		return a.name.localeCompare(b.name);
	});

	const alive = items.filter((i) => !i.stale);
	const monthlyTotal = alive.reduce((s, i) => s + (i.cycle === "month" ? i.amount : i.amount / 12), 0);
	const yearlyTotal = alive.reduce((s, i) => s + (i.cycle === "month" ? i.amount * 12 : i.amount), 0);

	// 按月汇总「这个月实际记了几笔订阅」。不能拿 items 去筛 —— items 每个订阅只留最近一期，
	// 月付的 Netflix 记了三个月，只有最后一个月能筛到，前两个月就白丢了。
	// 同名在一个月里记了两次只算一次（多半是改金额留下的）。
	const statOf = (key: string): SubMonthStat => {
		const seen = new Map<string, string>();
		let total = 0;
		for (const e of data.entries) {
			if (e.kind !== "expense" || !e.sub) continue;
			if (e.date.slice(0, 7) !== key) continue;
			const name = (e.note || "").trim() || "未命名订阅";
			const dedupeKey = name.toLowerCase();
			if (seen.has(dedupeKey)) continue;
			seen.set(dedupeKey, name);
			total += e.amount;
		}
		return { label: `${Number(key.slice(5, 7))}月`, count: seen.size, total, names: [...seen.values()] };
	};

	const thisKey = today.slice(0, 7);
	return {
		items,
		monthlyTotal,
		yearlyTotal,
		lastMonth: statOf(shiftMonth(thisKey, -1)),
		thisMonth: statOf(thisKey)
	};
}

/* ---------------- 会出掉的（临时支出） ---------------- */

/**
 * 买了还会二手出掉的那些：卡带、相机、演唱会票。
 *
 * 和订阅放同一块，因为它们是同一类事 —— 钱先出去，之后抵回来一部分，
 * 不算清楚就会以为这个月真花了这么多。每笔独立一行：
 * 同名买过两次是两笔买卖，并入只会让人对不上数。
 *
 * 只列**还没出掉**的（回收价空着）：这一栏是待办，不是历史。
 * 填了回收价就说明这笔买卖结清了，明细里照样查得到。
 */
export interface TempRow {
	entry: Entry;
	/** 买了多少 */
	amount: number;
	/** 出掉能收回多少 */
	resale: number;
	/** 净支出 = 买价 − 回收价，可能为负 */
	net: number;
}

export function tempRows(data: LedgerData): TempRow[] {
	const rows: TempRow[] = [];
	for (const e of data.entries) {
		if (e.kind !== "expense" || !e.temp) continue;
		const resale = typeof e.resale === "number" && e.resale > 0 ? e.resale : 0;
		// 已经出掉（填了回收价）的不再列：这一栏盯的是「还没回款」的，
		// 收回来了只是历史，明细里还留着
		if (resale > 0) continue;
		rows.push({ entry: e, amount: e.amount, resale, net: netOf(e) });
	}
	return rows.sort((a, b) => (a.entry.date === b.entry.date ? b.entry.createdAt - a.entry.createdAt : a.entry.date < b.entry.date ? 1 : -1));
}

/* ---------------- 储值卡 ---------------- */

export interface CardRow {
	card: PrepaidCard;
	/** 卡里一共有多少：本金 + 赠金 */
	total: number;
	/** 当初充的本金 */
	principal: number;
	/** 送的赠金 */
	bonus: number;
	/** 从本金里扣掉多少（就是这些记录 amount 的合计，等于账上的支出） */
	used: number;
	/** 其中从赠金里抵掉多少（不算支出） */
	bonusUsed: number;
	/** 卡实际少掉多少 = used + bonusUsed */
	consumed: number;
	/** 还剩多少（可以刷的钱） */
	remaining: number;
	/** 本金还剩多少 */
	principalLeft: number;
	/** 赠金还剩多少 */
	bonusLeft: number;
	/** 花掉的比例 0-1，用来画进度条 */
	ratio: number;
	/** 距过期还有几天，null = 不过期 */
	daysLeft: number | null;
	expired: boolean;
	/** 30 天内到期 */
	soon: boolean;
	/** 余额只剩一成 */
	low: boolean;
	/** 关联到这张卡的支出笔数 */
	usedCount: number;
}

/**
 * 每张卡还剩多少钱、什么时候到期。
 *
 * 余额是算出来的：本金 + 赠金 − （本金扣的 + 赠金抵的）。
 * 记账时 amount 只写本金那部分（真金白银），赠金抵掉的单独记在 cardBonus 里，
 * 所以两边都得从余额里扣 —— 只扣 amount 会让余额虚高。
 * 不做「手动扣减」那一套 —— 花了钱就在账本里记一笔并选这张卡，余额自然对得上，
 * 也不用担心「记了支出忘了扣卡」两边对不齐。
 */
export function cardRows(data: LedgerData): CardRow[] {
	const today = todayISO();
	const usedOf = new Map<string, { sum: number; bonus: number; count: number }>();
	for (const e of data.entries) {
		if (e.kind !== "expense" || !e.cardId) continue;
		const acc = usedOf.get(e.cardId);
		const bonus = e.cardBonus && e.cardBonus > 0 ? e.cardBonus : 0;
		if (acc) {
			acc.sum += e.amount;
			acc.bonus += bonus;
			acc.count += 1;
		} else {
			usedOf.set(e.cardId, { sum: e.amount, bonus, count: 1 });
		}
	}

	const rows = data.cards.map((card) => {
		const principal = card.amount;
		const bonus = card.bonus || 0;
		const total = Math.round((principal + bonus) * 100) / 100;
		const u = usedOf.get(card.id) || { sum: 0, bonus: 0, count: 0 };
		// 卡里少掉的钱 = 本金扣的 + 赠金抵的。支出统计只认前者，但余额得两头都扣
		const used = Math.round(u.sum * 100) / 100;
		const bonusUsed = Math.round(u.bonus * 100) / 100;
		const consumed = Math.round((used + bonusUsed) * 100) / 100;
		const remaining = Math.round((total - consumed) * 100) / 100;
		const daysLeft = card.expiresAt ? daysApart(today, card.expiresAt) : null;
		return {
			card,
			total,
			principal,
			bonus,
			used,
			bonusUsed,
			consumed,
			remaining,
			// 两本账分开算：赠金花光了不代表本金也没有，反过来也一样
			principalLeft: Math.round((principal - used) * 100) / 100,
			bonusLeft: Math.round((bonus - bonusUsed) * 100) / 100,
			ratio: total > 0 ? Math.min(1, Math.max(0, consumed / total)) : 0,
			daysLeft,
			expired: daysLeft !== null && daysLeft < 0,
			soon: daysLeft !== null && daysLeft >= 0 && daysLeft <= 30,
			low: total > 0 && remaining <= total * 0.1,
			usedCount: u.count
		};
	});

	// 排序：快到期的顶上来（这才是要人动手的事），过期的沉底；都没到期日就按余额从多到少
	rows.sort((a, b) => {
		if (a.expired !== b.expired) return a.expired ? 1 : -1;
		const da = a.daysLeft ?? Number.MAX_SAFE_INTEGER;
		const db = b.daysLeft ?? Number.MAX_SAFE_INTEGER;
		if (da !== db) return da - db;
		return b.remaining - a.remaining;
	});
	return rows;
}

/** 某张卡还剩多少，记账弹窗里给下拉选项当副标题用 */
export function cardBalanceLabel(row: CardRow, money: (n: number) => string): string {
	if (row.expired) return `已过期 · ${money(row.remaining)} 没花完`;
	return `剩 ${money(row.remaining)}`;
}

/* ---------------- 预算年度结余 ---------------- */

/** 预算表格里的一行：某个月的预算、花了多少、省下还是超了 */
export interface BudgetRow {
	/** YYYY-MM */
	key: string;
	/** 0-11 */
	month: number;
	/** 当月预算（没单独设就是设置里的默认预算） */
	budget: number;
	expense: number;
	/** 当月「兼职」类收入的钱（分类上标了计入总额的那种） */
	extra: number;
	/** 预算 − 支出：正数 = 省下，负数 = 超支。外快不进这个数，它在总额那层抵 */
	diff: number;
	over: boolean;
	/** 这个月还有没有到（未来月份不参与结算） */
	future: boolean;
	/** 有预算而且已经走到 → 参与结算 */
	counted: boolean;
	/** 手动勾了「这个月不算」：不算超支、不计入总额 */
	skip: boolean;
	/** 超支原因，没填就是空串 */
	note: string;
}

/**
 * 年度年度结余：
 * 每个月「预算 − 实际」累加起来，省下的那些月就能抵掉超支的那些月。
 * 总额是正的 = 今年还留着可以花的钱；是负的 = 已经透支了，接下来得省。
 *
 * 兼职收入在总额的最后一步加成：这些钱不是「这个月没花超」，
 * 而是「这个月花超了，但兜回来了」。所以月份的差额照旧按纯支出算、超支原因照旧要写，
 * 只有总额余额会把它们加回去 —— 总额回答的是「今年到底还剩多少能花」，那笔钱确实进来了。
 *
 * 哪算是兼职不看记录、看分类：收入分类上标了 extra 的都算（默认只有「兼职」）。
 * 记一笔工资时不会因为手滑勾了某个标记就把总额撑起来。
 *
 * 口径上只算「已经走到」的月份（未来月份的预算还没花，算进去会虚高），
 * 没设预算的月份不参与 —— 拿不准的钱不往总额里放。
 * 兼职收入是个例外：它不看有没有设预算（没设预算的月，钱也进了兜），
 * 只排掉还没到的月和勾了「不算」的月。
 */
export interface BudgetPool {
	year: number;
	/** 过去的一年 / 今年 / 还没到的一年 */
	state: "past" | "current" | "future";
	rows: BudgetRow[];
	/** 参与结算的预算合计 */
	budget: number;
	/** 参与结算的支出合计 */
	expense: number;
	/** 参与结算的兼职收入合计 */
	extra: number;
	/** 这些收入来自哪些分类（用户勾了「抵进预算」的那些，用来把话说明白） */
	extraNames: string[];
	/** 总额余额 = budget + extra − expense。正 = 还能花，负 = 已经超了 */
	balance: number;
	/**
	 * **抵兼职之前**的余额 = budget − expense。
	 *
	 * 横幅上那个数到底是「花超了多少」还是「兼职补完还剩多少」，只写一个数说不清 ——
	 * 两个都摆出来，才知道外快到底盖住了多少。没有兼职时它和 balance 相等。
	 */
	grossBalance: number;
	/** 省下来的合计（正数） */
	saved: number;
	/** 超掉的合计（正数） */
	over: number;
	/** 参与结算的月份数（有预算的那些） */
	setCount: number;
	/** 今年还剩几个月（过去/未来年份为 0 或 12） */
	leftMonths: number;
	/** 剩下月份里已经设了预算的月数 */
	leftBudgetMonths: number;
	/** 被手动跳过结算的月数 */
	skipped: number;
}

export function budgetPool(data: LedgerData, year: number, tripOn = true): BudgetPool {
	const today = todayISO();
	const curYear = Number(today.slice(0, 4));
	const curMonth = Number(today.slice(5, 7)) - 1;
	const state: BudgetPool["state"] = year < curYear ? "past" : year > curYear ? "future" : "current";
	// 算到哪个月为止：过去年跑满 12 个月，今年跑到本月，未来年一个都不算
	const lastMonth = state === "past" ? 11 : state === "current" ? curMonth : -1;

	// 一次遍历把这一年的支出按月摊完，比调 12 次 monthAgg 便宜得多 ——
	// 月视图每次重绘都要算这个总额
	const spent = new Map<string, number>();
	const prefix = String(year);
	for (const sh of entryShares(data, tripOn)) {
		if (sh.entry.kind !== "expense" || !sh.month.startsWith(prefix)) continue;
		spent.set(sh.month, (spent.get(sh.month) || 0) + sh.amount);
	}
	// 亏损也算进当月支出：预算吃的是这个数，亏了才会挤到别的地方去
	if (lossBudgetOn(data)) {
		for (const e of data.entries) {
			if (!e.month.startsWith(prefix)) continue;
			const loss = lossOf(e);
			if (loss > 0) spent.set(e.month, (spent.get(e.month) || 0) + loss);
		}
	}
	const fallbackBudget = data.settings.defaultBudget || 0;

	// 兼职收入按月归集：标了「计入总额」的收入分类（默认只有「兼职」）里的钱。
	// 它不进支出、也不改预算，只在算总额余额时加回去 —— 花冒了的月能靠它拉平。
	// 收入按月记（precision = month），没有摊分的概念，直接按 month 归堆就行。
	const poolCatList = data.categories.filter((c) => c.kind === "income" && c.extra === true);
	const poolCats = new Set(poolCatList.map((c) => c.id));
	const extraByMonth = new Map<string, number>();
	for (const e of data.entries) {
		if (e.kind !== "income" || !poolCats.has(e.categoryId)) continue;
		const k = e.month || monthKeyOf(e.date);
		if (!k.startsWith(prefix)) continue;
		extraByMonth.set(k, (extraByMonth.get(k) || 0) + e.amount);
	}

	const rows: BudgetRow[] = [];
	for (let m = 0; m < 12; m++) {
		const key = keyOf(year, m);
		const monthBudget = typeof data.budgets[key] === "number" ? data.budgets[key] : fallbackBudget;
		const expense = round2(spent.get(key) || 0);
		const budget = round2(monthBudget);
		const extra = round2(extraByMonth.get(key) || 0);
		const future = m > lastMonth;
		// 勾了「这个月不管预算」：不算超支、不计入总额，预算数字留着但不生效
		const skip = data.budgetSkip?.[key] === true;
		const diff = round2(budget - expense);
		rows.push({
			key,
			month: m,
			budget,
			expense,
			extra,
			diff,
			// 超没超还是看纯支出：兼职补回来的是「钱」，不是「这个月没花超」。
			// 想让它抵，总额里会抵 —— 但超支原因该写还是得写
			over: !skip && budget > 0 && expense > budget,
			future,
			counted: !future && !skip && budget > 0,
			skip,
			note: data.budgetNotes?.[key] || ""
		});
	}

	const counted = rows.filter((r) => r.counted);
	const budget = round2(counted.reduce((s, r) => s + r.budget, 0));
	const expense = round2(counted.reduce((s, r) => s + r.expense, 0));
	// 外快不按「这个月有没有设预算」筛：钱是真进了兜的。
	// 只有「还没到」和「你自己说这个月不算」才排掉 —— 前者还没发生，后者是整个月都不计入总额。
	const extra = round2(rows.filter((r) => !r.future && !r.skip).reduce((s, r) => s + r.extra, 0));
	const saved = round2(counted.reduce((s, r) => s + Math.max(0, r.diff), 0));
	const over = round2(counted.reduce((s, r) => s + Math.max(0, -r.diff), 0));

	return {
		year,
		state,
		rows,
		budget,
		expense,
		extra,
		extraNames: poolCatList.map((c) => c.name),
		balance: round2(budget - expense + extra),
		grossBalance: round2(budget - expense),
		saved,
		over,
		setCount: counted.length,
		leftMonths: state === "current" ? 11 - curMonth : state === "future" ? 12 : 0,
		leftBudgetMonths: rows.filter((r) => r.future && r.budget > 0).length,
		skipped: rows.filter((r) => r.skip).length
	};
}

/* ---------------- 储蓄快照 ---------------- */

/**
 * 一次快照算完之后的一行，页面直接吃这个。
 *
 * 口径：**总储蓄 = 卡里那些账户之和**。投资是其中一部分（基金、积存金本来就放在某张卡里），
 * 所以投资只标出来、不另外加 —— 加了就是把同一笔钱算两遍。
 */
export interface SavingPoint {
	snapshot: SavingSnapshot;
	date: string;
	month: string;
	/** 总储蓄：普通账户之和（投资也在这数里面） */
	total: number;
	/** 其中投出去的钱（市值） */
	invest: number;
	/** 没投出去的现金 = 总储蓄 − 投资 */
	cash: number;
	/** 这次新投进去多少（快照里填的，没填就是 0） */
	investIn: number;
	/** 较上次：总储蓄变化 */
	delta?: number;
	/** 较上次：投资涨跌（投资余额变化 − 新投进去的） */
	investDelta?: number;
	/** 距上次隔了几个月。1 = 连着，2 = 中间漏了一次 */
	gap: number;
}

export interface SavingSummary {
	points: SavingPoint[];
	/** 最近一次 */
	latest?: SavingPoint;
	/** 最近一次的总额三件套 */
	total: number;
	invest: number;
	cash: number;
	/** 最近一次比上一次 */
	delta?: number;
	investDelta?: number;
	/** 从第一次到现在，一共多了多少 */
	growth: number;
	growthPct?: number;
	/** 投资涨跌累计（只加有上一次的那几次） */
	pl: number;
	plBest?: SavingPoint;
	plWorst?: SavingPoint;
	/** 投资占比 0~1，没有总额时是 0 */
	investRatio: number;
	/** 快照之间的平均间隔（月），用来判断有没有断更 */
	avgGap: number;
}

function sortSnapshots(list: SavingSnapshot[]): SavingSnapshot[] {
	return list
		.slice()
		.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
}

/** 两次快照之间隔了几个月（按 YYYY-MM 差）。同月两次算 1，「一个月记一次」就是 1 */
function monthGap(from: string, to: string): number {
	const [fy, fm] = from.split("-").map(Number);
	const [ty, tm] = to.split("-").map(Number);
	return Math.max(1, (ty - fy) * 12 + (tm - fm));
}

export function savingPoints(data: LedgerData): SavingPoint[] {
	const byId = new Map(data.accounts.map((a) => [a.id, a]));
	const out: SavingPoint[] = [];
	let prev: SavingPoint | undefined;

	for (const snapshot of sortSnapshots(data.savings || [])) {
		let total = 0;
		let invest = 0;
		for (const line of snapshot.lines || []) {
			const acc = byId.get(line.accountId);
			const amount = Number(line.amount) || 0;
			// 账户被删了但行还在（手改过账本）：当成普通账户算，别把这笔钱悄悄丢掉
			// 投资的钱本来就是「总储蓄的一部分」，所以两边都要加：
			// 只加进 invest 的话，投资 1.8 万、现金 4.5 万会显示总储蓄 4.5 万、现金 2.7 万，两头都不对
			if (acc?.invest) invest += amount;
			total += amount;
		}
		total = round2(total);
		invest = round2(invest);
		const point: SavingPoint = {
			snapshot,
			date: snapshot.date,
			month: snapshot.month || snapshot.date.slice(0, 7),
			total,
			invest,
			cash: round2(total - invest),
			investIn: round2(Number(snapshot.investIn) || 0),
			gap: prev ? monthGap(prev.date, snapshot.date) : 0
		};
		if (prev) {
			point.delta = round2(total - prev.total);
			// 投资涨跌要扣掉这个月新投进去的钱，否则定投的月份永远看着像赚了
			point.investDelta = round2(invest - prev.invest - point.investIn);
		}
		out.push(point);
		prev = point;
	}
	return out;
}

export function savingSummary(data: LedgerData): SavingSummary {
	const points = savingPoints(data);
	const latest = points[points.length - 1];
	const first = points[0];
	const withDelta = points.filter((p) => p.delta !== undefined);
	const pl = round2(withDelta.reduce((s, p) => s + (p.investDelta || 0), 0));
	const sortedByPL = withDelta.slice().sort((a, b) => (a.investDelta || 0) - (b.investDelta || 0));
	const total = latest?.total || 0;
	const gapSum = points.slice(1).reduce((s, p) => s + p.gap, 0);
	return {
		points,
		latest,
		total,
		invest: latest?.invest || 0,
		cash: latest?.cash || 0,
		delta: latest?.delta,
		investDelta: latest?.investDelta,
		growth: first && latest ? round2(latest.total - first.total) : 0,
		growthPct: first && latest && first.total > 0 ? (latest.total - first.total) / first.total : undefined,
		pl,
		plBest: sortedByPL[sortedByPL.length - 1],
		plWorst: sortedByPL[0],
		investRatio: total > 0 ? Math.max(0, Math.min(1, (latest?.invest || 0) / total)) : 0,
		avgGap: withDelta.length ? Math.round((gapSum / points.length) * 10) / 10 : 0
	};
}

/* ---------------- 物品（比单价） ---------------- */

/** 单价保留到小数点后四位：每 ml 几分钱的护肤品也分得出贵贱 */
const round4 = (n: number): number => Math.round(n * 10000) / 10000;

/**
 * 一次购买 + 它和「上一次同单位」的比价。
 *
 * prev* / diff / pct 只在**同一条比价线**的更早一次存在时才有 ——
 * 有分类的按「分类 + 单位」串线（猫粮换牌子也还能比），没分类的按物品名。
 * 换单位（斤 → kg）就是另一串数，硬比会得出「便宜了一半」这种假结论。
 */
export interface GoodsRow {
	goods: Goods;
	/** 单价 = price / amount */
	unitPrice: number;
	/** 上一次同单位的单价，第一次买这个单位时没有 */
	prevUnitPrice?: number;
	prevDate?: string;
	/** 单价差：正 = 比上次贵 */
	diff?: number;
	/** 变化比例：正 = 贵了。上次是 0 元（白送）时算不出来 */
	pct?: number;
	/** 同一条比价线里的第几次，从 1 数 */
	nth: number;
}

/**
 * 一组购买，头一条是最新那次。
 *
 * 有分类的一组就是「一类」，组头是分类名（猫粮、水乳），不是某个牌子；
 * 没分类的按物品名单独一组，组头才是物品名。
 */
export interface GoodsGroup {
	/** 组头标题：有分类 = 分类名，没分类 = 物品名 */
	name: string;
	/** 最新那次的物品名 —— 「再记一次」要带的是它，不是分类名 */
	productName: string;
	/** 归在哪一类。空 = 未分类 */
	categoryId?: string;
	/** 这一组的计价单位（分类定过就用分类的） */
	unit: string;
	/** 组里出现过的所有单位。超过一个就说明有两串数，各自比各自的 */
	units: string[];
	firstDate: string;
	latest: GoodsRow;
	/** 日期倒序 */
	rows: GoodsRow[];
	/** 最新一次比上一次：正 = 贵了 */
	diff?: number;
	pct?: number;
	count: number;
	/** 组里最低 / 最高的单价（只在组单位里找，单位混着比没意义） */
	low?: GoodsRow;
	high?: GoodsRow;
}

/**
 * 摊平成一行一行，按日期升序（比较必须从早到晚算）。
 * 视图要倒过来自己 reverse，别在这儿排两遍。
 */
export function goodsRows(data: LedgerData): GoodsRow[] {
	const byKey = new Map<string, Goods[]>();
	for (const g of data.goods || []) {
		if (!g || !(g.amount > 0)) continue;
		// 有分类就按「分类 + 单位」串成一条线：同类的不同牌子才比得了
		const key = g.categoryId ? `c\u0000${g.categoryId}\u0000${g.unit}` : `n\u0000${g.name}\u0000${g.unit}`;
		const list = byKey.get(key);
		if (list) list.push(g);
		else byKey.set(key, [g]);
	}

	const out: GoodsRow[] = [];
	for (const list of byKey.values()) {
		list.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
		list.forEach((g, i) => {
			const unitPrice = round4(g.price / g.amount);
			const prev = i > 0 ? list[i - 1] : undefined;
			const prevUnitPrice = prev ? round4(prev.price / prev.amount) : undefined;
			const diff = prevUnitPrice !== undefined ? round4(unitPrice - prevUnitPrice) : undefined;
			const row: GoodsRow = { goods: g, unitPrice, prevUnitPrice, prevDate: prev?.date, diff, nth: i + 1 };
			if (prevUnitPrice && diff !== undefined) row.pct = diff / prevUnitPrice;
			out.push(row);
		});
	}
	return out.sort((a, b) => (a.goods.date === b.goods.date ? a.goods.createdAt - b.goods.createdAt : a.goods.date < b.goods.date ? -1 : 1));
}

/** 按分类分组（未分类的按物品名），最近买过的排在最前面 —— 要补货时先看它上次多少钱 */
export function goodsGroups(data: LedgerData): GoodsGroup[] {
	const catById = new Map((data.goodsCategories || []).map((c) => [c.id, c]));
	const map = new Map<string, GoodsRow[]>();
	for (const r of goodsRows(data)) {
		const key = r.goods.categoryId ? `c\u0000${r.goods.categoryId}` : `n\u0000${r.goods.name}`;
		const list = map.get(key);
		if (list) list.push(r);
		else map.set(key, [r]);
	}

	const groups: GoodsGroup[] = [];
	for (const list of map.values()) {
		const rows = list.slice().sort((a, b) => (a.goods.date === b.goods.date ? b.goods.createdAt - a.goods.createdAt : a.goods.date < b.goods.date ? 1 : -1));
		const latestAll = rows[0];
		const cat = latestAll.goods.categoryId ? catById.get(latestAll.goods.categoryId) : undefined;
		const units: string[] = [];
		for (const r of list) if (!units.includes(r.goods.unit)) units.push(r.goods.unit);
		// 分类定过单位就按分类的；还没定过（老账本）就跟最新那次
		const unit = cat?.unit || latestAll.goods.unit;
		// 组头报的是「这一组单位」里的最新一次：分类单位后来被改过时，
		// 拿一条按旧单位记的数配上新单位，会读出一个假单价
		const same = list.filter((r) => r.goods.unit === unit);
		const latest = same.length ? same[same.length - 1] : latestAll;
		// 最高 / 最低只看这一组的单位：混着算会把「每 ml」和「每瓶」放一起比
		const pool = same.length ? same : list.filter((r) => r.goods.unit === latest.goods.unit);
		const sortedByPrice = pool.slice().sort((a, b) => a.unitPrice - b.unitPrice);
		groups.push({
			name: cat ? cat.name : latest.goods.name,
			productName: latest.goods.name,
			categoryId: cat?.id,
			unit,
			units,
			firstDate: list[0].goods.date,
			latest,
			rows,
			diff: latest.diff,
			pct: latest.pct,
			count: list.length,
			low: sortedByPrice[0],
			high: sortedByPrice[sortedByPrice.length - 1]
		});
	}
	return groups.sort((a, b) =>
		a.latest.goods.date === b.latest.goods.date ? a.name.localeCompare(b.name, "zh") : a.latest.goods.date < b.latest.goods.date ? 1 : -1
	);
}

export interface GoodsSummary {
	/** 跟踪了几类（有分类按分类算，未分类的按物品名算） */
	count: number;
	/** 一共记过几次 */
	records: number;
	/** 本月买物品花掉多少 / 买了几次 */
	monthSpend: number;
	monthCount: number;
	latest?: GoodsRow;
	/** 最新一次比上次便宜的 / 贵的，各几种（没得比的两种都不算） */
	cheaper: number;
	pricier: number;
	/** 涨得最狠的那一组 */
	worst?: GoodsGroup;
	/** 累计在这些东西上花了多少 */
	spend: number;
}

/** 顶部那几个数字。month 传 YYYY-MM，默认这个月 */
export function goodsSummary(data: LedgerData, month = todayISO().slice(0, 7)): GoodsSummary {
	const groups = goodsGroups(data);
	const rows = groups.flatMap((g) => g.rows);
	let monthSpend = 0;
	let monthCount = 0;
	let spend = 0;
	for (const r of rows) {
		spend += r.goods.price;
		if (r.goods.date.slice(0, 7) === month) {
			monthSpend += r.goods.price;
			monthCount++;
		}
	}
	const compared = groups.filter((g) => g.diff !== undefined && g.diff !== 0);
	const pricier = groups.filter((g) => (g.diff || 0) > 0);
	const worst = pricier.slice().sort((a, b) => (b.pct || 0) - (a.pct || 0))[0];
	return {
		count: groups.length,
		records: rows.length,
		monthSpend: round2(monthSpend),
		monthCount,
		latest: rows.slice().sort((a, b) => (a.goods.date === b.goods.date ? a.goods.createdAt - b.goods.createdAt : a.goods.date < b.goods.date ? -1 : 1)).pop(),
		cheaper: compared.filter((g) => (g.diff || 0) < 0).length,
		pricier: pricier.length,
		worst,
		spend: round2(spend)
	};
}

/* ---------------- 项目（跨天的一串支出 + 报销） ---------------- */

/**
 * 一件事的账：成员记录按净额加总，报销从里面抵掉。
 *
 * 支出合计吃 netOf（会出掉的按实际支出算），和明细表、月度统计是同一个口径。
 * 归进来的收入记录也当「回收」算 —— 以前把报销记成收入的人，把它归进来就等于是回收了，
 * 不用再删一笔记录重弄。
 */
export interface ProjectRow {
	project: Project;
	/** 成员记录，日期升序 */
	entries: Entry[];
	/** 项目里出差收入对应的时间账；没有出差收入就是 undefined */
	travel?: ProjectTravel;
	/** 支出合计（会出掉的按净额算） */
	expenseTotal: number;
	/** 归进来的收入记录合计 —— 也当回收 */
	incomeTotal: number;
	/** 项目上填的报销 / 退回来的钱 */
	refund: number;
	/** 一共收回多少 = 报销 + 收入记录 */
	recovered: number;
	/** 净支出 = 支出合计 − 回收。可能为负（收回的比花的多） */
	net: number;
	/** 最早 / 最晚一笔的日期 */
	from?: string;
	to?: string;
	count: number;
}

export interface ProjectTravelMonth {
	/** "2026-10" */
	month: string;
	/** 这个月一共几天 */
	monthDays: number;
	/** 这个月在外几天 */
	days: number;
}

/**
 * 项目里的出差天数。
 *
 * 天数不让人手填 —— 报销单上已经写了从几号到几号，这里按那张单子的口径算，
 * 再摊到各个月：10/7 走到 11/6 回，就是 10 月 25 天、11 月 6 天。
 */
export interface ProjectTravel {
	/** 几趟差 */
	trips: number;
	/** 一共在外几天 */
	days: number;
	/** 按月的分布，月份升序 */
	months: ProjectTravelMonth[];
	/** 收入记录 id → 这一趟几天。分几笔到账时，每笔都记同一趟 */
	byEntry: Record<string, number>;
}

/** 一段行程按天摊到各个月。手填过 days 的，按自然日占比分，保证合计对得上 */
function legMonthSpread(leg: Trip["legs"][number], mode: Trip["dayMode"]): Map<string, number> {
	const out = new Map<string, number>();
	const span = gapDays(leg.from, leg.to);
	if (span < 0) return out;
	const days: string[] = [];
	for (let i = 0; i <= span; i++) {
		const d = addDays(leg.from, i);
		if (mode === "workday") {
			const w = new Date(`${d}T00:00:00`).getDay();
			if (w === 0 || w === 6) continue;
		}
		days.push(d);
	}
	// 整段都落在周末：至少算出发那一天，跟 tripDaysOf 的口径一致
	if (!days.length && leg.from) days.push(leg.from);
	for (const d of days) {
		const m = d.slice(0, 7);
		out.set(m, (out.get(m) || 0) + 1);
	}
	const target = typeof leg.days === "number" && leg.days > 0 ? Math.round(leg.days) : days.length;
	if (target !== days.length && days.length > 0) {
		const keys = [...out.keys()];
		let left = target;
		keys.forEach((k, i) => {
			if (i === keys.length - 1) {
				out.set(k, Math.max(0, left));
				return;
			}
			const share = Math.max(0, Math.min(left, Math.round((target * (out.get(k) as number)) / days.length)));
			out.set(k, share);
			left -= share;
		});
	}
	return out;
}

/** 项目里那些「收入是出差」的记录，能算出多少天。一条都对不上报销单就返回 undefined */
export function projectTravelOf(data: LedgerData, entries: Entry[]): ProjectTravel | undefined {
	const incomes = entries.filter((e) => e.kind === "income");
	if (!incomes.length) return undefined;
	const incomeIds = new Set(incomes.map((e) => e.id));
	const trips = (data.trips || []).filter((t) => (t.incomeEntryIds || []).some((id) => incomeIds.has(id)));
	if (!trips.length) return undefined;

	const byEntry: Record<string, number> = {};
	const perMonth = new Map<string, number>();
	for (const trip of trips) {
		const mode = trip.dayMode || data.settings.travelDayMode || "natural";
		let tripDays = 0;
		for (const leg of trip.legs || []) {
			if (!leg.from || !leg.to) continue;
			for (const [m, n] of legMonthSpread(leg, mode)) {
				perMonth.set(m, (perMonth.get(m) || 0) + n);
				tripDays += n;
			}
		}
		for (const id of trip.incomeEntryIds || []) {
			if (incomeIds.has(id)) byEntry[id] = tripDays;
		}
	}
	const months = [...perMonth.entries()]
		.sort((a, b) => (a[0] < b[0] ? -1 : 1))
		.map(([month, days]) => ({
			month,
			monthDays: new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate(),
			days
		}));
	return {
		trips: trips.length,
		days: months.reduce((s, m) => s + m.days, 0),
		months,
		byEntry
	};
}

export function projectRows(data: LedgerData): ProjectRow[] {
	const byId = new Map(data.entries.map((e) => [e.id, e]));
	const rows = (data.projects || []).map((project) => {
		const entries = project.entryIds
			.map((id) => byId.get(id))
			.filter((e): e is Entry => !!e)
			.sort((a, b) => (a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1));
		let expenseTotal = 0;
		let incomeTotal = 0;
		// 亏损算不算进这件事的成本，跟着全局那两个开关走
		const lossOn = lossBudgetOn(data);
		for (const e of entries) {
			// 亏损也算这件事的成本：买贵的那一笔，终究是为这件事多掏的
			if (lossOn) expenseTotal += lossOf(e);
			if (e.kind === "income") incomeTotal += e.amount;
			else expenseTotal += netOf(e);
		}
		expenseTotal = round2(expenseTotal);
		incomeTotal = round2(incomeTotal);
		// 回收只能来自账本里的收入记录。项目上那个手填的 refund 已经废掉，
		// 老数据里的值不再参与计算 —— 不然会凭空多出一笔没收到的钱
		const recovered = round2(incomeTotal);
		return {
			project,
			entries,
			travel: projectTravelOf(data, entries),
			expenseTotal,
			incomeTotal,
			// 手填回收已经取消，这个字段固定 0，只为了让老调用点不改签名
			refund: 0,
			recovered,
			net: round2(expenseTotal - recovered),
			from: entries[0]?.date,
			to: entries[entries.length - 1]?.date,
			count: entries.length
		};
	});
	// 最近还在动的排前面：最晚一笔的日期越新越靠前。归档的一律沉底
	return rows.sort((a, b) => {
		const aa = a.project.archived === true;
		const ba = b.project.archived === true;
		if (aa !== ba) return aa ? 1 : -1;
		const ad = a.to || "";
		const bd = b.to || "";
		if (ad !== bd) return ad < bd ? 1 : -1;
		return b.project.createdAt - a.project.createdAt;
	});
}

export function projectOfEntry(data: LedgerData, entryId: string): Project | undefined {
	return (data.projects || []).find((p) => p.entryIds.includes(entryId));
}
