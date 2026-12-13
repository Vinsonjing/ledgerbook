export const pad2 = (n: number): string => (n < 10 ? "0" + n : String(n));

export function uid(prefix = "e"): string {
	return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function todayISO(d: Date = new Date()): string {
	return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function monthKeyOf(dateStr: string): string {
	return (dateStr || "").slice(0, 7);
}

/**
 * 把框里敲出来的日子兜一下：凑不成一个像样的日期就返回 null。
 * 日期框在被打断的时候会留下 `0002-01-01`、`0022-01-01` 这种半截年份 ——
 * 拿它去筛，一条也筛不出来，还看不出是哪里错了，所以先在这里拦掉。
 */
export function saneDate(raw: string): string | null {
	const text = (raw || "").trim();
	if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
	const y = Number(text.slice(0, 4));
	const m = Number(text.slice(5, 7));
	const d = Number(text.slice(8, 10));
	if (y < 1900 || y > 2100 || m < 1 || m > 12) return null;
	// daysInMonth 的月份是 0 基，这里拿到的是 1 基 —— 少减这一下，4/31、6/31 这种日子会被放进来
	if (d < 1 || d > daysInMonth(y, m - 1)) return null;
	return text;
}

/** month 为 0 基 */
export function keyOf(year: number, month: number): string {
	return `${year}-${pad2(month + 1)}`;
}

export function parseKey(key: string): { year: number; month: number } {
	const [y, m] = key.split("-");
	return { year: Number(y), month: Math.max(0, Number(m) - 1) };
}

export function shiftMonth(key: string, delta: number): string {
	const { year, month } = parseKey(key);
	const d = new Date(year, month + delta, 1);
	return keyOf(d.getFullYear(), d.getMonth());
}

export function daysInMonth(year: number, month: number): number {
	return new Date(year, month + 1, 0).getDate();
}

export function weekdayLabel(weekStart: 0 | 1): string[] {
	const base = ["日", "一", "二", "三", "四", "五", "六"];
	return weekStart === 1 ? [...base.slice(1), base[0]] : base;
}

export interface GridCell {
	date: string;
	day: number;
	month: number;
	inMonth: boolean;
	weekday: number;
}

/** 生成月历网格（按周补齐首尾） */
export function monthGrid(year: number, month: number, weekStart: 0 | 1): GridCell[] {
	const firstWeekday = new Date(year, month, 1).getDay();
	const offset = (firstWeekday - weekStart + 7) % 7;
	const total = daysInMonth(year, month);
	const cells: GridCell[] = [];
	const start = new Date(year, month, 1 - offset);
	const rows = Math.ceil((offset + total) / 7);
	for (let i = 0; i < rows * 7; i++) {
		const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
		cells.push({
			date: todayISO(d),
			day: d.getDate(),
			month: d.getMonth(),
			inMonth: d.getMonth() === month && d.getFullYear() === year,
			weekday: d.getDay()
		});
	}
	return cells;
}

export function fmtNumber(n: number, decimal = 2): string {
	const abs = Math.abs(n);
	const fixed = abs.toFixed(decimal);
	const [int, frac] = fixed.split(".");
	const withSep = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
	const body = frac ? `${withSep}.${frac}` : withSep;
	return n < 0 ? `-${body}` : body;
}

/** 金额展示：整数不带小数，否则保留小数位 */
export function fmtMoney(n: number, currency = "¥", decimal = 2): string {
	const isInt = Math.abs(n - Math.round(n)) < 0.005;
	const body = fmtNumber(n, isInt ? 0 : decimal);
	return `${n < 0 ? "-" : ""}${currency}${body.replace(/^-/, "")}`;
}

/**
 * 单价展示：¥20.00 / 斤 这种。单价可能很小（每 ml 几分钱），
 * 小数位跟着量级走 —— 一律两位的话，0.0042 会显示成 0.00，那就没法比了。
 */
export function fmtUnitPrice(v: number, currency = "¥", decimal = 2): string {
	const abs = Math.abs(v);
	const digits = abs >= 1 ? Math.max(0, Math.min(4, decimal)) : abs >= 0.01 ? 3 : abs >= 0.0001 ? 5 : 6;
	// 小数位跟着量级走、但不抹尾零：单价是拿来横着比的，2.5 和 2.50 看着是两回事
	return `${v < 0 ? "-" : ""}${currency}${fmtNumber(abs, digits)}`;
}

/** 容量：10 斤 / 0.45 kg / 500 ml —— 整数不带小数 */
export function fmtQty(amount: number, decimal = 2): string {
	const isInt = Math.abs(amount - Math.round(amount)) < 0.0005;
	return fmtNumber(amount, isInt ? 0 : Math.min(3, Math.max(1, decimal)));
}

/** 紧凑金额，用于图表标签：12345 -> 1.2万 */
export function fmtCompact(n: number): string {
	const abs = Math.abs(n);
	if (abs >= 100000000) return (n / 100000000).toFixed(1).replace(/\.0$/, "") + "亿";
	if (abs >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, "") + "万";
	if (abs >= 1000) return fmtNumber(n, 0);
	return fmtNumber(n, abs % 1 === 0 ? 0 : 2);
}

/** 支持 "12+8" "3*4.5" 这类简单算式 */
export function evalAmount(input: string): number | null {
	const raw = (input || "").replace(/[，,\s¥￥$]/g, "");
	if (!raw) return null;
	if (!/^[-+*/().0-9]+$/.test(raw)) {
		const n = Number.parseFloat(raw);
		return Number.isFinite(n) ? n : null;
	}
	const v = evalArithmetic(raw);
	if (v == null || !Number.isFinite(v)) return null;
	return Math.round(v * 100) / 100;
}

/**
 * 只认四则运算和括号的递归下降求值。
 *
 * 以前这里用 `Function(...)` 拼字符串执行 —— 等于把输入当代码跑，
 * 社区审核会按 `eval()` 同级风险处理。金额只可能是数字和 + - * / ( )，
 * 手写解析器足够，也不需要 try/catch 兜住任意异常。
 */
function evalArithmetic(src: string): number | null {
	const tokens = src.match(/\d+(?:\.\d+)?|[+\-*/()]/g);
	if (!tokens || tokens.join("") !== src) return null;
	let i = 0;
	const peek = (): string | undefined => tokens[i];

	const factor = (): number | null => {
		const tk = peek();
		if (tk === "-") {
			i++;
			const v = factor();
			return v == null ? null : -v;
		}
		if (tk === "+") {
			i++;
			return factor();
		}
		if (tk === "(") {
			i++;
			const v = expr();
			if (v == null || peek() !== ")") return null;
			i++;
			return v;
		}
		if (tk && /^\d/.test(tk)) {
			i++;
			const n = Number.parseFloat(tk);
			return Number.isFinite(n) ? n : null;
		}
		return null;
	};

	const term = (): number | null => {
		let v = factor();
		if (v == null) return null;
		while (peek() === "*" || peek() === "/") {
			const op = tokens[i++];
			const rhs = factor();
			if (rhs == null) return null;
			if (op === "*") v = v * rhs;
			else {
				if (rhs === 0) return null;
				v = v / rhs;
			}
		}
		return v;
	};

	const expr = (): number | null => {
		let v = term();
		if (v == null) return null;
		while (peek() === "+" || peek() === "-") {
			const op = tokens[i++];
			const rhs = term();
			if (rhs == null) return null;
			v = op === "+" ? v + rhs : v - rhs;
		}
		return v;
	};

	const result = expr();
	return i === tokens.length ? result : null;
}

export function pct(part: number, total: number): number {
	if (!total) return 0;
	return Math.min(100, Math.max(0, (part / total) * 100));
}

/**
 * 收入分类叫「出差 / 差旅」时，这笔钱不是普通进账 —— 里面有垫付的交通住宿，
 * 记的时候直接按报销单来（填行程、挑垫付、到账后核销）。
 */
export function isTravelCategoryName(name: string): boolean {
	return /出差|差旅/.test(name || "");
}

/**
 * 支出分类是不是「先垫出去、回头公司报」的那一类：住宿和交通。
 *
 * 报销单里自动列的候选只认这两类 —— 行程那几天同时还买了卫生巾、猫砂，
 * 那些不该混进垫付里。分类是用户自己起的名字，所以按词面认：
 * 「住房」「住宿」「酒店」「交通」「打车」「高铁」都算。
 */
export function isTravelCostCategoryName(name: string): boolean {
	return /住房|住宿|酒店|宾馆|旅馆|民宿|交通|出行|打车|出租|网约车|机票|火车|高铁|动车|地铁|公交|大巴|客车|加油|停车|过路|差旅|旅行/.test(
		name || ""
	);
}

/**
 * 「住房」分类里那些一看就不是出差垫付的固定开销：房租、水电、物业、宽带。
 * 报销单挑垫付时跳过它们 —— 出差不可能垫付自己家的房租。
 * （手动「从账本里挑」不受影响，真住了一个月长租还是挑得到。）
 */
export function isHomeOverheadNote(note: string): boolean {
	return /房租|水电|电费|水费|物业|燃气|宽带|取暖|有线/.test(note || "");
}

export function timestampLabel(d: Date = new Date()): string {
	return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function fileStamp(d: Date = new Date()): string {
	return `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}`;
}

export function monthLabel(key: string): string {
	const { year, month } = parseKey(key);
	return `${year}年${month + 1}月`;
}

export function shortMonthLabel(key: string): string {
	const { month } = parseKey(key);
	return `${month + 1}月`;
}

export function weekdayCN(dateStr: string): string {
	const d = new Date(dateStr + "T00:00:00");
	return "周" + "日一二三四五六"[d.getDay()];
}

export function sortByDateDesc<T extends { date: string; createdAt: number }>(arr: T[]): T[] {
	return arr.slice().sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1));
}

export function clamp(n: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, n));
}

/**
 * 明细各项的代数和。正 = 净流出（这条是支出），负 = 净流入（这条是收入）。
 *
 * 明细行的金额带方向：正数钱出去了，负数钱回来了。绝大多数记录全是正的，
 * 只有「一局一局有输有赢」的事（打牌、跑单、代购）才会在一串正数里混几个负数。
 */
export function netOfItems(items?: { amount: number }[]): number {
	let sum = 0;
	for (const it of items || []) sum += Number(it?.amount) || 0;
	return Math.round(sum * 100) / 100;
}

/** 明细里有没有「钱回来」的行 —— 有，就说明这条是按净额记的账 */
export function hasCreditItem(items?: { amount: number }[]): boolean {
	return (items || []).some((it) => Number(it?.amount) < -0.005);
}

/** 在日期上加减天数，返回 YYYY-MM-DD */
export function addDays(dateStr: string, delta: number): string {
	const d = new Date(dateStr + "T00:00:00");
	if (!Number.isFinite(d.getTime())) return dateStr;
	d.setDate(d.getDate() + delta);
	return todayISO(d);
}

/** 这一周的周一（或周日），返回 YYYY-MM-DD */
export function startOfWeek(d: Date | string, weekStart: 0 | 1): string {
	const date = typeof d === "string" ? new Date(d + "T00:00:00") : new Date(d.getTime());
	if (!Number.isFinite(date.getTime())) return todayISO();
	date.setHours(0, 0, 0, 0);
	const day = date.getDay();
	const diff = weekStart === 1 ? (day + 6) % 7 : day;
	date.setDate(date.getDate() - diff);
	return todayISO(date);
}

/* ---------------- 分次的日期推导 ---------------- */

export type StepFreq = "day" | "week" | "biweek" | "month";

/**
 * 从 `from` 起第 i 次（0 基）是哪天。
 * 按月的会收敛到月底：1 月 31 日往后推一个月是 2 月 28/29 日，不会跳到 3 月。
 */
export function spreadDate(from: string, i: number, freq: StepFreq): string {
	const d = new Date(from + "T00:00:00");
	if (!Number.isFinite(d.getTime())) return from;
	if (freq === "month") {
		const day = d.getDate();
		const first = new Date(d.getFullYear(), d.getMonth() + i, 1);
		const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
		first.setDate(Math.min(day, last));
		return todayISO(first);
	}
	const step = freq === "day" ? 1 : freq === "week" ? 7 : 14;
	d.setDate(d.getDate() + i * step);
	return todayISO(d);
}

/**
 * 明细里那行的日期：允许写「11-10」「11/10」「11.10」，也可以只写「10」（那就是上面那个月的 10 号）。
 * 空串 = 没填，跟着整条的日期走；写不出日期就返回 null，由调用方决定是拦下来还是当没填。
 */
export function parseItemDate(raw: string, base: string): string | undefined | null {
	const s = (raw || "").trim();
	if (!s) return undefined;
	const baseMonth = (base || todayISO()).slice(0, 7);
	const baseYear = baseMonth.slice(0, 4);
	const fit = (y: string, m: string, d: string): string | null => {
		const year = Number(y);
		const month = Number(m);
		const day = Number(d);
		if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null;
		const iso = `${String(year).padStart(4, "0")}-${pad2(month)}-${pad2(day)}`;
		// 2 月 31 日这种写法 Date 会自己滚到 3 月，滚走了就说明这个日期不存在
		const probe = new Date(iso + "T00:00:00");
		if (!Number.isFinite(probe.getTime()) || todayISO(probe) !== iso) return null;
		return iso;
	};
	let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s);
	if (m) return fit(m[1], m[2], m[3]);
	m = /^(\d{1,2})[-/.](\d{1,2})$/.exec(s);
	if (m) {
		const hit = fit(baseYear, m[1], m[2]);
		// 12-05 写在 1 月的账上，多半说的是去年 12 月 —— 跟着账本走，别硬推到未来
		if (hit && hit.slice(0, 7) > baseMonth) return fit(String(Number(baseYear) - 1), m[1], m[2]);
		return hit;
	}
	m = /^(\d{1,2})$/.exec(s);
	if (m) return fit(baseYear, baseMonth.slice(5, 7), m[1]);
	return null;
}

/** 两次之间隔几天，用来从一堆旧记录反推节奏 */
export function gapDays(a: string, b: string): number {
	const x = new Date(a + "T00:00:00").getTime();
	const y = new Date(b + "T00:00:00").getTime();
	if (!Number.isFinite(x) || !Number.isFinite(y)) return 0;
	return Math.round((y - x) / 86400000);
}

/** 间隔天数 → 最接近的节奏 */
export function guessFreq(gap: number): StepFreq {
	if (gap >= 26 && gap <= 32) return "month";
	if (gap >= 12 && gap <= 16) return "biweek";
	if (gap >= 5 && gap <= 9) return "week";
	return "day";
}

/**
 * 从目标那句话里抠出金额：「存下 3 万」「攒 35000」「今年存 4.5w」。
 * 抠到了就按金额算进度，抠不到就退回储蓄率 —— 目标本来就是随手写的一句话，
 * 逼用户在别处再填一个数字字段，他只会不填。
 */
export function goalTargetOf(text: string): number {
	const re = /(\d+(?:\.\d+)?)\s*(万|w|W|千|k|K)?/g;
	let withUnit = 0;
	let bare = 0;
	let m: RegExpExecArray | null;
	while ((m = re.exec(text || ""))) {
		const n = parseFloat(m[1]);
		if (!isFinite(n) || n <= 0) continue;
		const unit = m[2];
		const val = unit === "万" || unit === "w" || unit === "W" ? n * 10000 : unit === "千" || unit === "k" || unit === "K" ? n * 1000 : n;
		// 带单位的才算「金额」，否则至少得像个金额（三千以下的多半是「3 个月」这种量词）
		if (unit && !withUnit) withUnit = Math.round(val);
		else if (!unit && val >= 1000) bare = Math.max(bare, Math.round(val));
	}
	return withUnit || bare;
}
