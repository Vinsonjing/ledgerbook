/**
 * 示例账本：第一次装插件、账本还是空的时候，塞一份「每个功能各一条」的样例。
 *
 * 两条硬规矩：
 *
 * 1) **日期一律按今天推**，不早于本月 1 号。写死在某个固定月份的话，用户装的时候
 *    正在看别的月，打开一片空白，反而以为插件坏了。
 * 2) **每条示例只讲一件事**。八条一模一样的买菜记录教不会任何人；
 *    这里凑的是「分次、明细、订阅、日均、储值卡、比价、出差、项目、会出掉、记号」，
 *    让用户点开左边那排入口，每一页都有东西可看，看完就知道这插件能干嘛。
 *
 * 所有示例对象的 id 都带 `demo-` 前缀，清空只删这些，绝不动用户自己记的。
 */
import type { LedgerStore } from "./store";
import type {
	Entry,
	EntryItem,
	Goods,
	GoodsCategory,
	PrepaidCard,
	Project,
	SavingSnapshot,
	ServiceItem,
	Spread,
	Trip
} from "./types";
import { shiftMonth, todayISO } from "./utils";
export const DEMO_PREFIX = "demo-";

/** 示例在账本里留下的东西，预览和落库共用一份 */
export interface DemoBundle {
	entries: Entry[];
	cards: PrepaidCard[];
	goods: Goods[];
	goodsCategories: GoodsCategory[];
	services: ServiceItem[];
	trips: Trip[];
	projects: Project[];
	savings: SavingSnapshot[];
	/** 三个月的预算：演示「预算」这个付费模块，也顺手给月视图一条参考线 */
	budgets: Record<string, number>;
	budgetNotes: Record<string, string>;
	/** 勾了「不算」的月份：预算留着但不参与年度结算（出差月、年终奖月这种） */
	budgetSkip: Record<string, boolean>;
}

export function hasDemo(store: LedgerStore): boolean {
	return store.data.entries.some((e) => e.id.startsWith(DEMO_PREFIX));
}

/**
 * 清空示例：记录、卡、物品、报销单、项目、快照一起删。
 *
 * 只认 `demo-` 前缀 —— 用户改过、复制过的那条 id 就不是这个前缀了，
 * 说明他打算留着，于是留在账本里。
 */
export function clearDemo(store: LedgerStore): number {
	const data = store.data;
	const entryIds = data.entries.filter((e) => e.id.startsWith(DEMO_PREFIX)).map((e) => e.id);
	const gone = new Set(entryIds);

	if (entryIds.length) store.deleteMany(entryIds);

	const drop = <T extends { id: string }>(list: T[]): number => {
		const before = list.length;
		for (let i = list.length - 1; i >= 0; i--) if (list[i].id.startsWith(DEMO_PREFIX)) list.splice(i, 1);
		return before - list.length;
	};

	let n = entryIds.length;
	n += drop(data.cards);
	n += drop(data.goods);
	n += drop(data.goodsCategories);
	n += drop(data.trips);
	n += drop(data.projects);
	n += drop(data.savings);

	// 大件是按 entryId 挂的，没有自己的 id
	const before = data.services.length;
	for (let i = data.services.length - 1; i >= 0; i--) {
		if (gone.has(data.services[i].entryId) || data.services[i].entryId.startsWith(DEMO_PREFIX)) {
			data.services.splice(i, 1);
		}
	}
	n += before - data.services.length;

	// 项目/报销单里被删掉的成员，清一遍引用（删记录时项目会自己收，这里兜底）
	for (const p of data.projects) p.entryIds = p.entryIds.filter((id) => !gone.has(id));
	for (const t of data.trips) t.entryIds = t.entryIds.filter((id) => !gone.has(id));

	/*
	 * 预算：示例给三个月各塞了一条线。清示例时只删「这个月已经没有任何记录」的那几个月 ——
	 * 用户要是自己在同一个月填过预算，说明他打算留着，那就别动。
	 */
	const realMonths = new Set(data.entries.map((e) => e.month));
	for (const key of Object.keys(demoBundle().budgets)) {
		if (realMonths.has(key)) continue;
		delete data.budgets[key];
		delete data.budgetNotes[key];
		delete data.budgetSkip?.[key];
	}

	store.markChanged();
	return n;
}

/* ---------------- 日期 ---------------- */

/**
 * 把一串「往前几天」摊到本月不同的日子里。
 *
 * 月初装插件时往前推会全挤在 1 号，日历看着像一坨；撞车往后顺延，
 * 宁可有一两条落在「未来几天」，也好过十六条叠成一天。反正是示例，横幅里写明了。
 */
function spreadDates(monthKey: string, backs: number[], dayCount = 31): string[] {
	const today = todayISO();
	const isThisMonth = today.slice(0, 7) === monthKey;
	const todayDay = isThisMonth ? Number(today.slice(8, 10)) : 1;
	const hard = Math.min(dayCount, 28); // 28 号以内，免得二月出事

	const used = new Set<number>();
	const out: string[] = [];
	for (const back of backs) {
		let d = Math.max(1, todayDay - back);
		// 先在本月已过的日子里找空位，找不到就往后挪（最多挪到今天之后 7 天）
		while (used.has(d) && d < Math.min(hard, todayDay + 7)) d++;
		if (used.has(d)) {
			d = Math.max(1, todayDay - back);
			while (used.has(d) && d < hard) d++;
		}
		used.add(d);
		out.push(`${monthKey}-${String(d).padStart(2, "0")}`);
	}
	return out;
}

/** 日期加减天数，只用来算「到几号结束」 */
function addDays(date: string, days: number): string {
	const d = new Date(`${date}T00:00:00`);
	d.setDate(d.getDate() + days);
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/* ---------------- 示例内容 ---------------- */

/**
 * 示例数据本身：日期全按今天推，纯函数、不碰 store，预览和测试都好用。
 *
 * 每一笔都在注释里写明「它在演示哪个功能」，改的时候别把某一类删光 ——
 * 少一条，就有一页是空的。
 */
export function demoBundle(): DemoBundle {
	const month = todayISO().slice(0, 7);
	const day = todayISO();
	// 15 个日子，按「今天、昨天、前天……」的顺序摊开，每笔占一天
	const d = spreadDates(month, [0, 0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16, 18, 20]);
	const [d0, d1, d2, d3, d4, d5, d6, d7, d8, d9, d10, d11, d12, d13, d14] = d;
	const now = Date.now();

	const entry = (
		n: number,
		fields: Omit<Entry, "id" | "month" | "precision" | "createdAt" | "updatedAt"> & {
			precision?: Entry["precision"];
		}
	): Entry => {
		const precision = fields.precision ?? (fields.kind === "income" && fields.date.length === 7 ? "month" : "day");
		return {
			id: `${DEMO_PREFIX}${n}`,
			month: fields.date.slice(0, 7),
			precision,
			createdAt: now + n,
			updatedAt: now + n,
			...fields
		} as Entry;
	};

	/* ——— 记录：每条一个功能点 ——— */
	const entries: Entry[] = [
		// ① 最普通的一笔：日历上点一天就记了，什么都不用选
		entry(1, {
			kind: "expense",
			categoryId: "c-food",
			amount: 12,
			date: d0,
			note: "早饭：豆浆油条",
			memo: "示例：点一下这条就能改任何字段，或者拖到别的日子"
		}),

		// ② 多项：一顿下午茶拆成两行，账本里仍然只有一条
		entry(2, {
			kind: "expense",
			categoryId: "c-food",
			amount: 26,
			date: d1,
			note: "下午茶",
			items: [
				{ note: "美式", amount: 18 },
				{ note: "可颂", amount: 8 }
			] as EntryItem[],
			memo: "示例：零碎攒成一条，日历只算一次，明细里能看到拆开的两行"
		}),

		// ③ 净额：打牌有输有赢，正负混着填，合计自己算
		entry(3, {
			kind: "expense",
			categoryId: "c-fun",
			amount: 28,
			date: d2,
			note: "打牌",
			items: [
				{ note: "输的那几场", amount: 86 },
				{ note: "赢的那几场", amount: -58 }
			] as EntryItem[],
			memo: "示例：一行输、一行赢，正负相抵合计 ¥28 —— 净额是赢的会自己翻成收入"
		}),

		// ④ 分次：一次掏 2560，按 16 次摊到每周，日历上每次只算 160
		entry(4, {
			kind: "expense",
			categoryId: "c-fun",
			amount: 2560,
			date: d3,
			note: "网球班 16 次",
			spread: {
				count: 16,
				freq: "week",
				from: d3,
				until: addDays(d3, 15 * 7)
			} as Spread,
			memo: "示例：一次付掉、按次摊开 —— 日历上每周只出现 ¥160，月支出不会当月爆掉"
		}),

		// ⑤ 订阅（月）：右侧「订阅 / 充值」会盯着下次扣款
		entry(5, {
			kind: "expense",
			categoryId: "c-fun",
			amount: 25,
			date: d4,
			note: "视频会员",
			sub: "month",
			memo: "示例：标成订阅，右侧那栏会算出每月固定花多少、还剩几天扣"
		}),

		// ⑥ 订阅（年）：888 一年，折下来每月 74
		entry(6, {
			kind: "expense",
			categoryId: "c-shopping",
			amount: 888,
			date: d5,
			note: "88VIP",
			sub: "year",
			memo: "示例：年付订阅会被折成「每月 ¥74」，两种周期才比得出来"
		}),

		// ⑦ 储值卡：钱从「天猫超市卡」里扣，卡里还剩多少一眼能看到
		entry(7, {
			kind: "expense",
			categoryId: "c-daily",
			amount: 86.5,
			date: d6,
			note: "超市采购",
			cardId: `${DEMO_PREFIX}card-1`,
			memo: "示例：这笔从充值卡里扣 —— 买卡那笔不算支出，刷卡才算"
		}),

		// ⑧⑨ 物品比价：同一样东西买两次，单价一对比就知道贵没贵
		entry(8, {
			kind: "expense",
			categoryId: "c-shopping",
			amount: 119,
			date: d7,
			note: "猫粮 1.8kg"
		}),
		entry(9, {
			kind: "expense",
			categoryId: "c-shopping",
			amount: 129,
			date: d8,
			note: "猫粮 2kg",
			memo: "示例：和上一袋比，折成每斤反而便宜了 —— 去「物品」页看"
		}),

		// ⑩ 糟糕的支出：花了但不值，还能写一句为什么
		entry(10, {
			kind: "expense",
			categoryId: "c-fun",
			amount: 45,
			date: d9,
			note: "电影票",
			mark: "bad",
			badReason: "买了票结果加班没去成",
			memo: "示例：记号只是记号，不影响统计 —— 首页那张卡会把它攒起来"
		}),

		// ⑪ 会出掉：先垫钱买，回头卖二手，真正花掉的是差价
		entry(11, {
			kind: "expense",
			categoryId: "c-fun",
			amount: 680,
			date: d10,
			note: "演唱会门票（转手）",
			temp: true,
			resale: 300,
			memo: "示例：买 680、预计能卖 300 —— 统计里只算你实际花掉的 ¥380"
		}),

		// ⑫ 出差垫付：钱先出去了，公司会报回来，所以这个月先不算支出
		entry(12, {
			kind: "expense",
			categoryId: "c-travel",
			amount: 620,
			date: d11,
			note: "上海出差：酒店",
			pendingReimb: true,
			memo: "示例：勾了「出差待报销」，概览里只用一行小字记着，不撑大本月支出"
		}),

		// ⑬⑭ 项目：跨几笔的一件事，还能记报销
		entry(13, {
			kind: "expense",
			categoryId: "c-health",
			amount: 680,
			date: d12,
			note: "配镜：镜片"
		}),
		entry(14, {
			kind: "expense",
			categoryId: "c-health",
			amount: 420,
			date: d13,
			note: "配镜：镜架",
			memo: "示例：这两笔归到「换眼镜」这件事里，报销的部分从净支出里抵掉"
		}),

		// ⑮ 收入（按月）：工资不用挑日期，记到月份上就行
		entry(15, {
			kind: "income",
			categoryId: "i-salary",
			amount: 12000,
			date: month,
			note: "工资",
			memo: "示例：收入记到月份，不占日历格子；右上角「+ 记一笔 → 收入」也能记"
		}),

		// ⑯ 好运多多：意外之喜，和「糟糕的支出」对着看
		entry(16, {
			kind: "income",
			categoryId: "i-gift",
			amount: 200,
			date: d14,
			note: "朋友还的红包",
			mark: "lucky",
			memo: "示例：好事也能标一下，首页那张「好运多多」会攒着"
		}),

		// ⑱⑲⑳ 已经报完的那趟出差：垫付两笔、到账一笔。
		// 日期往前推三周，正好落在上个月 —— 出差单本来就跨月，报销款回来时人已经回来了。
		// 到账 1760 = 垫付 1040 + 补贴 720（4 天 × 180），净收入只有 720，垫付那截是核销
		entry(18, {
			kind: "expense",
			categoryId: "c-travel",
			amount: 420,
			date: addDays(day, -21),
			note: "北京出差：高铁",
			pendingReimb: true
		}),
		entry(19, {
			kind: "expense",
			categoryId: "c-travel",
			amount: 620,
			date: addDays(day, -19),
			note: "北京出差：酒店",
			pendingReimb: true
		}),
		entry(20, {
			kind: "income",
			categoryId: "i-trip",
			amount: 1760,
			date: addDays(day, -16),
			note: "北京出差：报销到账",
			memo: "示例：到账 1760 里只有补贴 720 算收入，剩下 1040 是把垫付核销掉"
		})
	];

	/* ——— 储值卡：买卡的钱不算支出，刷卡那笔才算 ——— */
	const cards: PrepaidCard[] = [
		{
			id: `${DEMO_PREFIX}card-1`,
			name: "天猫超市卡",
			icon: "🛍️",
			purchasedAt: d6,
			amount: 1500,
			bonus: 100,
			expiresAt: addDays(day, 300),
			note: "充 1500 送 100",
			createdAt: now,
			updatedAt: now
		}
	];

	/* ——— 物品比价：同一类、同一单位，才谈得上比 ——— */
	const goodsCategories: GoodsCategory[] = [
		{ id: `${DEMO_PREFIX}gc-1`, name: "猫粮", color: "#D98BA0", icon: "🐱", unit: "斤" }
	];
	const goods: Goods[] = [
		{
			id: `${DEMO_PREFIX}goods-1`,
			name: "猫粮",
			amount: 3.6,
			unit: "斤",
			price: 119,
			date: d7,
			categoryId: `${DEMO_PREFIX}gc-1`,
			entryId: `${DEMO_PREFIX}8`,
			icon: "🐱",
			createdAt: now,
			updatedAt: now
		},
		{
			id: `${DEMO_PREFIX}goods-2`,
			name: "猫粮",
			amount: 4,
			unit: "斤",
			price: 129,
			date: d8,
			categoryId: `${DEMO_PREFIX}gc-1`,
			entryId: `${DEMO_PREFIX}9`,
			icon: "🐱",
			createdAt: now,
			updatedAt: now
		}
	];

	/* ——— 大件：一个按次（网球班 160/次）、一个按天（年卡摊到每天几十块） ——— */
	const services: ServiceItem[] = [
		{ entryId: `${DEMO_PREFIX}4`, basis: "count", periods: [{ from: d3 }], createdAt: now },
		{
			entryId: `${DEMO_PREFIX}17`,
			basis: "calendar",
			periods: [{ from: addDays(day, -90) }],
			target: 30,
			createdAt: now
		}
	];

	/* ——— 出差报销单：一张没报的、一张报完的，四种数字都能对上 ——— */
	const trips: Trip[] = [
		{
			id: `${DEMO_PREFIX}trip-1`,
			name: "上海出差",
			legs: [{ from: addDays(day, -3), to: day, place: "上海", perDay: 180 }],
			entryIds: [`${DEMO_PREFIX}12`],
			incomeEntryIds: [],
			note: "示例：垫付挂进单子，补贴按天自动算，等报销到账再记一笔收入",
			createdAt: now
		},
		{
			// 已报：到账 1760 ≥ 应报 1760，垫付核销、只留补贴
			id: `${DEMO_PREFIX}trip-2`,
			name: "北京出差（已报）",
			legs: [{ from: addDays(day, -21), to: addDays(day, -17), origin: "上海", place: "北京", perDay: 180, days: 4 }],
			// 五天的行程，按工作日只算 4 天 —— 手工改过天数就是这样存的，重开也不会变
			dayMode: "workday",
			entryIds: [`${DEMO_PREFIX}18`, `${DEMO_PREFIX}19`],
			incomeEntryIds: [`${DEMO_PREFIX}20`],
			note: "示例：报完的单子在这里 —— 到账 1760、垫付 1040，净收入就是补贴 720",
			createdAt: now + 2
		}
	];

	/* ——— 项目：一笔一件事，报销从净支出里抵 ——— */
	const projects: Project[] = [
		{
			id: `${DEMO_PREFIX}pj-1`,
			name: "换眼镜",
			entryIds: [`${DEMO_PREFIX}13`, `${DEMO_PREFIX}14`],
			refund: 200,
			refundDate: day,
			note: "示例：两笔归成一件，报销 200 抵掉后净花 900",
			createdAt: now
		}
	];

	/* ——— 储蓄快照：一个月抄一次余额，两次之间就是攒下的钱 ——— */
	const lastMonthDay = addDays(`${month}-01`, -1);
	const lastMonth = lastMonthDay.slice(0, 7);
	const savings: SavingSnapshot[] = [
		// 上个月那次：有它才比得出「这个月攒了多少」、投资是涨还是跌
		{
			id: `${DEMO_PREFIX}snap-0`,
			date: lastMonthDay,
			month: lastMonth,
			lines: [
				{ accountId: "a-boc", amount: 40000 },
				{ accountId: "a-alipay", amount: 2800 },
				{ accountId: "a-tmall", amount: 700 },
				{ accountId: "a-fund", amount: 16500 }
			],
			investIn: 1500,
			note: "示例：上个月抄的余额，本月那次一填，攒了多少就自己算出来了",
			createdAt: now,
			updatedAt: now
		},
		{
			id: `${DEMO_PREFIX}snap-1`,
			date: day,
			month,
			lines: [
				{ accountId: "a-boc", amount: 42000 },
				{ accountId: "a-alipay", amount: 3200 },
				{ accountId: "a-tmall", amount: 500 },
				{ accountId: "a-fund", amount: 18000 }
			],
			investIn: 2000,
			note: "示例：只抄余额，不记流水 —— 和上次一比就是这月攒了多少",
			createdAt: now + 1,
			updatedAt: now + 1
		}
	];

	// 年卡单独拿出来：它是「按天摊」的典型 —— 三个月前买的，摊下来每天二十来块。
	// 日期故意不在本月：大件本来翻的就是旧账，买了三个月再回看才看得出日均。
	entries.push(
		entry(17, {
			kind: "expense",
			categoryId: "c-health",
			amount: 2400,
			date: addDays(day, -90),
			note: "健身年卡",
			memo: "示例：90 天前买的，收进「大件」按天摊 —— 每天二十来块，比单看 2400 顺眼"
		})
	);

	/* ——— 预算：三个月一条线，说明「这个月还能花多少」 ———
	   本月给 6000，前两个月 5000 —— 数字别太大，不然月视图那条进度条永远是满的，
	   反而看不出预算是干嘛的 */
	const budgets: Record<string, number> = {
		[shiftMonth(month, -2)]: 5000,
		[shiftMonth(month, -1)]: 5000,
		[month]: 6000
	};
	const budgetNotes: Record<string, string> = {
		[shiftMonth(month, -2)]: "上个月续了年费，超了一点",
		[shiftMonth(month, -1)]: "示例：出差月 —— 垫付回头公司报，勾了「不算」，不进年度结算",
		[month]: "示例：预算按月的，花超了那一格会变红"
	};
	// 上个月是出差月：预算留着，但勾「不算」—— 这类月份不该把年度结余搅乱
	const budgetSkip: Record<string, boolean> = {
		[shiftMonth(month, -1)]: true
	};

	return { entries, cards, goods, goodsCategories, services, trips, projects, savings, budgets, budgetNotes, budgetSkip };
}

/**
 * 塞示例数据，返回塞了几条记录。
 *
 * 直接往 data 里推而不是逐个走 upsert：示例里的明细、分次、标记都是成品，
 * 走一遍校验反而会被「净额方向」「spread 归一」这些规则改得面目全非。
 * 推完统一 markChanged()，一次落盘。
 */
export function seedDemo(store: LedgerStore): number {
	const b = demoBundle();
	const data = store.data;

	data.entries.push(...b.entries);
	data.cards.push(...b.cards);
	data.goods.push(...b.goods);
	data.goodsCategories.push(...b.goodsCategories);
	data.services.push(...b.services);
	data.trips.push(...b.trips);
	data.projects.push(...b.projects);
	data.savings.push(...b.savings);
	data.budgets = { ...data.budgets, ...b.budgets };
	data.budgetNotes = { ...data.budgetNotes, ...b.budgetNotes };
	data.budgetSkip = { ...data.budgetSkip, ...b.budgetSkip };
	store.markChanged();

	return b.entries.length;
}
