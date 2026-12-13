export type Kind = "expense" | "income";

/**
 * 分次的节奏。网球班每周一次、房租每月一次、游泳卡按天算，都是「一次掏钱、分很多次用」。
 * day / week / biweek / month 就够用了，不搞 cron 那种。
 */
export type SpreadFreq = "day" | "week" | "biweek" | "month";

/**
 * 「分次」：一笔钱一次性付掉（比如 2600 的网球班），但按次摊到各个日期上。
 *
 * 账本里只存**一条**记录，金额是总额；日历、月度统计按这里算出每一次的日期和金额去摊。
 * 和大件的区别：大件是摊到「每一天」（用多久算多久），这个是摊到「每一次」（上几次算几次）。
 */
export interface Spread {
	/** 一共几次，1 ~ 999。1 等于没分，保存时会当成普通记录 */
	count: number;
	freq: SpreadFreq;
	/** 第一次的日期 YYYY-MM-DD，一般就是付款那天 */
	from: string;
	/** 最后一次的日期 YYYY-MM-DD。由 count 和 freq 推出来，存下来是为了展示「到几号结束」 */
	until?: string;
}

/**
 * 手动打的一个记号（mark）。
 *
 * 以前只有两种，写死在代码里：bad（花得不值）、lucky（意外之喜）。
 * 现在记号由用户在设置里自己定义（见 MarkDef），这里只留 id ——
 * 老的 "bad" / "lucky" 仍然有效，是两条内置记号的 id，所以老账本不用迁移。
 * 记号只用来「回头看」，不影响任何统计口径，别把它当分类用。
 */
export type Mark = string;

/** 一个可自定义的记号：支出和收入各管各的 */
export interface MarkDef {
	id: string;
	/** 显示名，用户可改 */
	name: string;
	/** 一个 emoji */
	icon: string;
	/** 只对支出用，还是只对收入用 */
	kind: "expense" | "income";
	/** 置顶：月视图最上方会为它留一张卡 */
	pinned: boolean;
	/** 内置的两条（bad / lucky）不能删，只能改名、改图标、取消置顶 */
	builtin?: boolean;
}

/**
 * 订阅的扣费周期。
 * 88VIP、域名、iCloud 这类按年扣；视频会员、音乐会员按月扣。
 * 卡片按这个把金额折算成「每月固定花多少」和「每年固定花多少」。
 */
export type SubCycle = "month" | "year";

/**
 * 「订阅」那一栏可选的三种身份。
 * temp 不是周期，是另一类「钱先出去、之后抵回来」的账 —— 见 Entry.temp。
 */
export type SubMode = SubCycle | "temp" | "";

/** 一条分类（支出类型 / 收入类型）。重命名时所有记录自动跟着变，这就是 Notion 里 relation 的效果。 */
export interface Category {
	id: string;
	name: string;
	kind: Kind;
	color: string;
	icon?: string;
	/** 停用后不出现在选择器里，但历史记录照常统计 */
	archived?: boolean;
	/**
	 * 这个分类的收入算进年度预算池（工资以外的辛苦钱：兼职、副业、私活）。
	 *
	 * 标在分类上而不是每一笔上：一个「兼职」分类管住所有兼职收入，
	 * 记账时不用每次记得勾一下。总额算余额时会把它们的钱加回去，超支的月份能靠它拉平。
	 * 只对收入分类有意义 —— 支出分类上的这个字段读盘时会被抹掉。
	 */
	extra?: boolean;
}

/**
 * 一条记录里的小项。攒了一串零碎（早饭、奶茶、地铁）时，它们并成**一笔**记，
 * 每一项的名字和钱留在这里，总额写在 Entry.amount 上。
 */
export interface EntryItem {
	note: string;
	/**
	 * 这一项的钱。**带方向**：正 = 钱出去了，负 = 钱回来了。
	 *
	 * 大多数明细全是正的（早饭 8、奶茶 12）。负数只为「一局一局有输有赢」的事准备 ——
	 * 打麻将可能赢 86 也可能输 58，一个月的场次记成一条，赢了的那几行就写成 -86。
	 * 一行之和定这条记录的方向：和是正的记支出，是负的记收入，Entry.amount 存的是绝对值。
	 *
	 * 所以 items 里各行的**代数和**永远等于「这条记录按它的 kind 算出来的金额」，
	 * 只是方向可能正好相反（收入记录的和是负的）。别把负行当成脏数据清掉。
	 */
	amount: number;
	/**
	 * 这一项是哪天花的（YYYY-MM-DD）。
	 *
	 * 不填就跟着整条记录的日期走 —— 大多数时候一串零碎都是同一天的。
	 * 只有「补记前几天的零碎」时才用得上：那时候这一条会按日期落到好几天上，
	 * 日历上每天各自显示当天的那几项，月度统计也各算各的，但账本里仍然只有**一条**记录。
	 */
	date?: string;
}

export interface Entry {
	id: string;
	kind: Kind;
	amount: number;
	/** 支出：YYYY-MM-DD；收入：YYYY-MM */
	date: string;
	/** 始终是 YYYY-MM，方便按月聚合 */
	month: string;
	precision: "day" | "month";
	categoryId: string;
	/** 名称。就是这一笔叫什么，「午饭」「话梅」 */
	note: string;
	/**
	 * 明细：这一笔其实是一串零碎攒起来的（早饭 8、奶茶 12、水果 15）。
	 *
	 * 账本里仍然只有**一条**记录 —— amount 是这几项之和，日历、预算、统计都按这一条算，
	 * items 只负责说清「钱花在哪了」，不参与任何汇总。
	 * 所以它记的是一笔支出，不是一批支出：删这条就全删，改分类一次全改。
	 */
	items?: EntryItem[];
	/** 备注：一行纯文本，用来把几笔小钱汇总写在一起。和名称分开存，名称永远是名称 */
	memo?: string;
	/** 这一笔单独的图标（emoji）。分类的图标是「归类」，这个是「我就要记住这一笔」 */
	icon?: string;
	/** 记号 id（见 settings.marks）：糟了 / 赚了 / 用户自己加的那些 */
	mark?: Mark;
	/**
	 * 这一条要出现在首页那张记号卡上。
	 *
	 * 首页卡最多摆三条，摆哪三条由用户自己挑 —— 不是按日期替他取最近的。
	 * 同一个记号下一条都没挑过时，才回落到「最近三条」。
	 */
	home?: boolean;
	/**
	 * 遗留字段：老账本上「糟糕的原因」单独存过一栏。
	 * 这一版读盘时会把它并进 note，之后就写不出来了；
	 * 留着这个字段只是为了读得懂老文件，别在新代码里赋值。
	 */
	badReason?: string;
	/**
	 * 分次：这笔钱一次付掉、按次摊开（网球班、房租、年卡…）。
	 * 有它的时候 amount 是**总额**，日历和月度统计按次摊；没有就是普通的一笔。
	 */
	spread?: Spread;
	/**
	 * 订阅：这笔是某个订阅的一期，记下它是按月还是按年扣的。
	 * 有它就等于声明「这是个会一直重复的固定开销」，顶部的订阅卡片会把它折算进每月/每年合计。
	 */
	sub?: SubCycle;
	/**
	 * 临时支出：买了还会二手出掉 —— 卡带、相机、演唱会票转卖。
	 *
	 * 这笔钱只是先垫出去，真正花掉的是「买价 − 出掉能收回的钱」。
	 * amount 照旧记实付的买价（现金流是真的出去了），净额在统计时按 resale 抵掉，
	 * 所以和 sub 互斥：会出掉的东西不可能是「每月扣」。
	 */
	temp?: boolean;
	/**
	 * 出掉能回收多少。只有 temp 时有意义，可以是 0（先按白送算）。
	 * 净支出 = amount − resale，卖得比买价高就是负数 —— 那说明这件东西反倒赚了。
	 */
	resale?: number;
	/**
	 * 亏损：这笔实际亏了多少（买贵了、被多收、退税少拿）。
	 *
	 * 不是「现在值多少」—— 正常贬值不算亏，只有你认定「这笔真亏了」才填。
	 * 不进现金流，只在开启时算进当月支出和预算（见设置里的两个开关）。
	 */
	loss?: number;
	/**
	 * 遗留字段：2.15.40/41 短暂用过的「现在多少钱」。
	 * 读盘时折算成 loss，之后不再写。
	 */
	priceNow?: number;
	/**
	 * 遗留字段：2.15.41 收入侧的「本该多少」，同样折算成 loss，不再写。
	 */
	shouldBe?: number;
	/**
	 * 从哪张储值卡里扣的（PrepaidCard.id）。
	 * 刷卡消费才是真花钱，所以这笔照常进支出统计；买卡那笔不进（见 PrepaidCard）。
	 */
	cardId?: string;
	/**
	 * 这一笔里有多少是从卡的赠金里抵掉的。
	 *
	 * amount 记的是真金白银 —— 从本金里扣掉的那部分，也就是当初实付的充值钱；
	 * 赠金是买卡时白送的，花掉它不算支出，所以单独记一笔数，不并进 amount。
	 * 卡实际少掉的钱 = amount + cardBonus。
	 */
	cardBonus?: number;
	/**
	 * 自定义属性：用户自己加的字段（支付方式、报销人、项目代号…）。
	 * 键是 CustomField.id，值只存标量 —— 和固定字段分开存，加字段不用改数据结构。
	 */
	custom?: Record<string, CustomValue>;
	/**
	 * 出差垫付、还没报回来的那一笔。
	 *
	 * 钱是真花出去了，但这笔公司会给报回来，而报销往往要等到下个月月底 ——
	 * 如果照常算进这个月的支出，工资那点钱会被这一趟出差撑得看不清。
	 * 所以标上它就**先不计入支出**，月历/概览上用一行小字记着「待报销 ¥X」。
	 *
	 * 和报销单的区别：单子管的是「这一趟一共垫了多少、补了多少」，要填行程和补贴；
	 * 这个标记只回答「这笔钱现在算不算我花的」。两者可以叠加：
	 * 挂到报销单里核销后结果一样（都不算支出），标记只是让它在到账之前就生效。
	 */
	pendingReimb?: boolean;
	createdAt: number;
	updatedAt: number;
}

/**
 * 储值卡 / 充值卡：天猫超市卡、星巴克卡、油卡、话费充值…
 *
 * 和订阅是两件事：订阅是「到点扣一笔钱」，充值卡是「一次把钱变成余额，之后慢慢花」。
 *
 * 为什么买卡不记进账本：那笔钱没有「花掉」，只是从现金变成了卡里的余额，
 * 算进支出会把这个月的开销凭空抬高一大截。真正的消费发生在刷卡的时候，
 * 那时另外记一笔、用 cardId 挂到这张卡上，才算支出。
 * 所以这张卡自带购买信息，本身就是那条「钱去哪了」的凭证。
 */
export interface PrepaidCard {
	id: string;
	name: string;
	icon?: string;
	/** 购买（充值）日期 YYYY-MM-DD */
	purchasedAt: string;
	/** 充值的本金 */
	amount: number;
	/** 赠金：充 1500 送 100，这 100 也能花，所以算进可用余额 */
	bonus?: number;
	/** 过期日 YYYY-MM-DD，留空 = 不过期 */
	expiresAt?: string;
	note?: string;
	createdAt: number;
	updatedAt: number;
}

/**
 * 一个放钱的地方：中行、支付宝、天猫、其他。
 *
 * 不追踪每一笔进出，只在一个月一次的快照里填一次余额。
 * invest = 这是「投出去的那一部分」（基金、积存金），它**已经包含在某张卡里**，
 * 所以快照合计只加普通账户，投资只用来算「我投了多少、涨跌多少」。
 */
export interface Account {
	id: string;
	name: string;
	icon?: string;
	/** 投资账户：基金、黄金积存。金额算在总储蓄的里面，不另外加 */
	invest?: boolean;
	/** 停用后新快照里不再问它，但历史快照里的数照旧算 */
	archived?: boolean;
	createdAt: number;
}

/** 快照里的一行：某个账户那天有多少钱 */
export interface SavingLine {
	accountId: string;
	amount: number;
}

/**
 * 储蓄快照：某一天把所有账户的余额抄一遍。
 *
 * 一个月记一次就够 —— 平时不记流水，只记「现在一共多少」，
 * 两次之间的差就是这一个月攒下（或亏掉）的钱。
 */
export interface SavingSnapshot {
	id: string;
	/** 抄余额那天 YYYY-MM-DD（不一定是月底） */
	date: string;
	/** 方便按月份聚合 */
	month: string;
	lines: SavingLine[];
	/**
	 * 这一个月往投资里新放进去多少钱（净转入）。
	 *
	 * 投资涨跌 = 投资余额变化 − 这个数。不填按 0 算：那样「涨跌」里会混进你新加的钱，
	 * 定投的月份看着像月月都赚。
	 */
	investIn?: number;
	note?: string;
	createdAt: number;
	updatedAt: number;
}

/**
 * 物品分类：猫粮、水乳、日用…… 和收支分类是两套，互不干扰。
 *
 * 只用来归类「比单价」这一页的东西，不影响账本里的钱。
 * 名字可以随时改（记录挂的是 id），删掉分类时它下面的物品会变回「未分类」。
 */
export interface GoodsCategory {
	id: string;
	name: string;
	color: string;
	icon?: string;
	/**
	 * 这一类的计价单位：猫粮按 g、水乳按 ml、纸巾按包。
	 *
	 * 单位跟着分类走，不跟着单次记录走 —— 同一类里的几次购买才比得了。
	 * 记物品的时候这个单位是锁住的，要改来这里改。空 = 还没定，下一次记的时候定下来。
	 */
	unit?: string;
	/** 停用后不出现在选择器和筛选条里，但已有记录照常显示 */
	archived?: boolean;
}

/**
 * 一件「长期要买」的东西：猫粮、水乳、猫砂、纸巾。
 *
 * 记的是「这一次买了多少、花了多少」，单价 = price / amount。
 * 同一个分类里的多次购买摆在一起比单价 —— 分类定单位（猫粮按 g、水乳按 ml），
 * 单位一样就能比，所以换牌子也能接着比；没分类的记录才靠自己的名称 + 单位成组。
 */
export interface Goods {
	id: string;
	/** 物品名。「猫粮」「水乳」「猫砂」 */
	name: string;
	/** 这一次买了多少（净含量）。必须大于 0，否则单价除不出来 */
	amount: number;
	/**
	 * 单位：斤、kg、ml、个、包……
	 *
	 * 新记的有分类时用分类的单位（保存时会被覆盖）；老记录保留当时的单位 ——
	 * 容量是按那个单位填的数，改单位等于改历史单价。单位不同就当两次不能比。
	 */
	unit: string;
	/** 这一次一共花了多少 */
	price: number;
	/** 买的那天 YYYY-MM-DD */
	date: string;
	/** 归在哪一类（GoodsCategory.id）。空 = 未分类 */
	categoryId?: string;
	/**
	 * 从哪条支出收编来的（Entry.id）。手动加的没有。
	 *
	 * 有这条线时，name / price / date 都以那笔支出（或它对应的明细项）为准：
	 * 弹窗里这三格锁着，老记录里手写的名字不会顶替掉账上的名字。
	 * 改支出后不会自动回头改已经存下的这条 —— 等你下次打开它保存时才同步；
	 * 要自己起名字、单独定价，就在来源条上点 ✕ 断开。支出删了线自动断，价格留着。
	 */
	entryId?: string;
	/**
	 * 记的是这条支出的**第几项明细**（Entry.items 的下标）。分项买的护肤品、囤货常这样：
	 * 一笔「欧莱雅水乳」里五样东西各记各的容量，以后才能各比各的单价。
	 *
	 * 没填 = 这条物品对的是整笔支出（老记录、以及没拆明细的支出）。有 entryId 才谈得上它，
	 * 明细被删短之后指向不到了就把这一格清掉，线还留着（那笔支出本身还在）。
	 */
	itemIndex?: number;
	/** 一个 emoji，看着顺眼用 */
	icon?: string;
	note?: string;
	createdAt: number;
	updatedAt: number;
}

export interface LedgerSettings {
	/** 货币符号，默认 ¥ */
	currency: string;
	/** 0 = 周日开头，1 = 周一开头 */
	weekStart: 0 | 1;
	/** 默认月预算，0 表示不设 */
	defaultBudget: number;
	/** 小数位 */
	decimal: number;
	/** 月历里是否显示按天记录的收入 */
	showIncomeInCalendar: boolean;
	/** 高亮超出日均预算的日子 */
	dailyBudgetHint: boolean;
	/** 首页记号卡里最多摆几条记录（默认 3）。手挑的那几条优先 */
	markHomeCount?: number;
	/** 订阅还有几天到期就标成「快到期」、并常显「续了」按钮（默认 7） */
	subSoonDays?: number;
	/**
	 * 亏损：记账时能填「这笔亏了多少」。
	 *
	 * 默认关 —— 平日记账的人用不上这一栏，摆在那儿只是噪声；
	 * 需要的人（买贵了、被多收、退税少拿）在设置里打开。
	 */
	lossOn?: boolean;
	/** 亏的钱算不算进当月支出和预算（默认不算，且只有 lossOn 开着才可调）。关着就只剩一条记录，不占预算 */
	lossInBudget?: boolean;
	/** 出差补贴的默认标准：每天多少（自然日）。新建报销单时带出来，每段还能单独改 */
	travelPerDay: number;
	/**
	 * 补贴天数默认怎么数：自然日 = 从走到回一天不落；工作日 = 只数周一到周五。
	 * 老账本没有这一格，按 natural 读；单张报销单自己的 dayMode 优先。
	 */
	travelDayMode?: TripDayMode;
	/** 年度目标，key 是年份（"2026"），值是一段自由文本 */
	goals: Record<string, string>;
	/**
	 * 首页卡片的标题和图标。
	 *
	 * 「大件」「糟糕的支出」这些名字是我起的，别人不一定想这么叫 ——
	 * 存在设置里，实心值是用户自己改过的，取的时候「改过的」优先，没改的用默认。
	 * （记号卡片已改由 marks 里的 name / icon 决定，这里只剩 goal / service 在用）
	 */
	cards?: Partial<Record<CardKey, CardLabel>>;
	/**
	 * 自定义记号：支出记号、收入记号都在这张表里。
	 * 老的账本没有这一格，读进来时补上内置的 bad / lucky（见 defaults.ts 的 DEFAULT_MARKS），
	 * 历史记录上的 mark 字段原样保留，不迁移、不丢。
	 */
	marks?: MarkDef[];
}

export type CardKey = "goal" | "service" | "bad" | "lucky";

export interface CardLabel {
	/** 卡片标题。goal 卡片会在前面自动带上年份 */
	title?: string;
	/** 一个 emoji */
	icon?: string;
}

/** 「大件」的分母按什么算 —— 这是整个计价模型的核心 */
export type ServiceBasis =
	/** 日历天：买了就一直在用（订阅、房租、宽带）。只统计使用区间内的天数 */
	| "calendar"
	/** 活跃天：只有真正用了才算（健身房、摄影器材）。分母来自训练打卡或手动打点 */
	| "active"
	/** 次数：一共用了几次（网球班、次卡、洗车卡）。分次记录会自动落到这里 */
	| "count";

/**
 * 一段「在用」的时间。空 to = 这段还没结束。
 * 一件东西可以有好几段：买了用三个月 → 搁置半年 → 又用两个月 → 再搁置。
 * 搁置期不落在任何区间里，所以分母不会增长 —— 均价也就不会因为你不碰它反而变好看。
 */
export interface UsagePeriod {
	from: string;
	to?: string;
}

/** 「大件」：被收编的耐用品，只引用已有支出，不另存价格和日期 */
export interface ServiceItem {
	entryId: string;
	/** 分母按什么算，默认 calendar（老数据升级上来就是它） */
	basis: ServiceBasis;
	/** 使用区间，按日期升序。空 = 从购买日算到退役日/今天 */
	periods: UsagePeriod[];
	/** 按次基准的总次数。分次记录没填就自动用 spread.count */
	totalCount?: number;
	/** 回本线：每次/每天低于这个数就算「值了」 */
	target?: number;
	/** 彻底退役（卖了、扔了、送人），从此不再可能使用 */
	retiredAt?: string;
	/** 转手卖出的钱，从分子里扣掉 —— 卖 2000 的相机净成本比原价低 2000 */
	soldPrice?: number;
	/** 关联的维修、配件、耗材支出 id，算进分子。换胎、镜头、保养都算这件东西的成本 */
	extraEntryIds?: string[];
	createdAt: number;
}

/**
 * 项目：一件要分好几次花钱的事（拔智齿：拍片 → 拔左牙 → 拔右牙 → 报销）。
 *
 * 只引用已有记录，自己不另存支出 —— 支出合计就是成员记录按净额加起来。
 * 报销 / 退回来的钱记在 refund 上，不记成一笔收入：那是这件事的成本降了，
 * 不是这个月多赚了。一笔记录最多只归一个项目。
 */
export interface Project {
	id: string;
	name: string;
	/** 归进来的记录 id，按归入顺序 */
	entryIds: string[];
	/** 已经报销 / 退回来的钱，从净支出里抵掉。账本里记过的收入直接从账本挑，不用填这里 */
	refund?: number;
	/** 老字段：手填报销时记的到账日。现在回收以账本里的收入记录为准，不再写它 */
	refundDate?: string;
	/** 一句话备注：为什么花这笔、报了多少比例 */
	note?: string;
	/** 归档：这件事已经结束。归档后明细页不再列它，只在「项目集」里能看到 */
	archived?: boolean;
	createdAt: number;
}

/**
 * 补贴天数怎么数。
 *
 * natural = 自然日，从走到回一天不落（8/29 走、8/31 回 = 3 天）；
 * workday = 工作日，只数周一到周五（周五走、周一回 = 2 天）。
 * 只跳周末，不算法定节假日 —— 那玩意儿每年不一样，硬编码进去第二年就错。
 */
export type TripDayMode = "natural" | "workday";

/**
 * 一段出差行程：去了哪、几号到几号、每天补贴多少。
 *
 * 天数默认按自然日算（含头含尾）：8/29 走、8/31 回，就是 3 天。
 * 真要少算，就在 days 上填个数 —— 但日期的意思不变。
 */
export interface TripLeg {
	/** 出发日期 YYYY-MM-DD */
	from: string;
	/** 回来日期 YYYY-MM-DD（算到这一天） */
	to: string;
	/** 每天补贴。留空 = 设置里的默认值（180） */
	perDay?: number;
	/** 覆盖天数：留空 = from 到 to 按这张单子的 dayMode 数 */
	days?: number;
	/** 从哪出发：公司、上海… 选填 —— 填了行程里会显示成「上海 → 北京」 */
	origin?: string;
	/** 去哪：北京、马鞍山… 选填 */
	place?: string;
}

/**
 * 出差报销单：一张单子、一段或几段行程、垫付的交通住宿、到账的那几笔钱。
 *
 * 和「项目」的区别：项目是一件事的成本降了，报销从净支出里抵；
 * 出差单里除了垫付，还夹着按天算的补贴 —— 那部分才是真的收入。
 * 所以对账时：垫付核销掉（不再算你的支出），到账只把补贴那截算收入。
 *
 * 只引用记录，自己不存钱：垫付是 entryIds 里那几笔支出，到账是 incomeEntryIds 里那几笔收入。
 */
export interface Trip {
	id: string;
	name: string;
	/** 行程段，按出发日期升序 */
	legs: TripLeg[];
	/**
	 * 这张单子按什么数天数。留空 = 自然日（老单子全是这个口径）。
	 * 存在单子上而不是只放设置里：以后你在设置里改成「按工作日」，
	 * 已经报过的单子天数、补贴金额一分都不会跟着变。
	 */
	dayMode?: TripDayMode;
	/** 垫付的交通 / 住宿支出 */
	entryIds: string[];
	/** 到账的收入记录，可能分几笔 */
	incomeEntryIds: string[];
	note?: string;
	createdAt: number;
}

/** 大件算完之后的一行，界面直接吃这个 */
export interface ServiceRow {
	item: ServiceItem;
	entry: Entry;
	startDate: string;
	/** 结束日：手动退役的日期，或者分次记录到期那天。有值就不再算「在役」 */
	retiredAt?: string;
	/** 这个结束是算出来的（卡到期），不是手动点的退役 */
	autoEnded?: boolean;
	basis: ServiceBasis;
	/** 分子：净成本 = 原价 + 维护费 − 卖出价 */
	netCost: number;
	/** 分母：天数或次数 */
	units: number;
	unitLabel: "天" | "次";
	/** 均价 = netCost / units */
	per: number;
	/** 距离上一次真实使用过去多少天。闲置提醒用 */
	idleDays: number;
	/** 这一段还在用（最后一段没有 to，且没退役） */
	active: boolean;
	/** 回本进度 0~1，没设 target 就是 0 */
	progress: number;
	/** 还差多少单位才到 target */
	toTarget?: number;
	/** 已回本 */
	reached: boolean;
	/** 按次的卡有次数上限，需要的次数超过总量 = 这辈子也到不了 target */
	wontReach?: boolean;
	/** 按次基准：一共几次 / 已用几次 */
	countTotal?: number;
	usedCount?: number;
}

/** 运动项目的大类 */
export type ActivityKind = "strength" | "cardio" | "ball" | "other";

/** 一个运动项目：力量训练、哑铃课、爬坡、游泳、网球……可以自己加 */
export interface Activity {
	id: string;
	name: string;
	kind: ActivityKind;
	icon?: string;
	archived?: boolean;
}

/** 一次训练打卡 */
export interface Workout {
	id: string;
	date: string;
	month: string;
	activityId: string;
	minutes: number;
	/** 归属的大件（Entry.id）。健身房卡、网球班这类东西的活跃天就靠它对上 */
	serviceEntryId?: string;
	note?: string;
	createdAt: number;
}

/** 一个习惯，打卡表里的一行 */
export interface Habit {
	id: string;
	name: string;
	icon?: string;
	/** 每周目标次数，0 = 只记按时不限次数 */
	weeklyTarget?: number;
	archived?: boolean;
}

/** 某一天打了哪些习惯 */
export interface HabitDay {
	date: string;
	habitIds: string[];
}

/** 某一天的三件事和一句话 */
export interface DailyNote {
	date: string;
	/** 今天最重要的三件事 */
	focus: string[];
	/** 一句话记录当天 */
	line?: string;
}

export interface LedgerData {
	version: number;
	entries: Entry[];
	categories: Category[];
	/** 单月预算覆盖：YYYY-MM -> 金额 */
	budgets: Record<string, number>;
	/**
	 * 超支原因：YYYY-MM -> 一句话。
	 * 只有那个月真的超了才留得住（保存时按当时的超支状态清一遍）。
	 */
	budgetNotes: Record<string, string>;
	/**
	 * 这个月不参与预算结算：YYYY-MM -> true。
	 * 勾上之后既不算超支、也不进年度年度结余、月卡上也不提示 —— 「这个月不用管预算」。
	 * 用对象而不是数组：键跟 budgets 一样是 YYYY-MM，取消勾选就是删键。
	 */
	budgetSkip: Record<string, boolean>;
	services: ServiceItem[];
	/** 项目：一串跨天的支出 + 报销，见 Project。只引用记录，不重复存钱 */
	projects: Project[];
	/**
	 * 出差报销单：垫付的交通住宿 + 按天算的补贴，到账后核销。
	 * 已核销的垫付不再算你的支出，到账只把补贴那截算收入 —— 见 Trip。
	 */
	trips: Trip[];
	/** 运动项目字典 */
	activities: Activity[];
	/** 训练打卡 */
	workouts: Workout[];
	/**
	 * 「可归属的支出」：打训练卡时能选的归属范围，存的是 Entry.id。
	 *
	 * 和大件是两件事：大件回答「这件东西每天多少钱」，这里回答「这次训练算在谁头上」。
	 * 从所有支出里挑，挑中的会自动收编成大件（按活跃天/按次），所以两者通常一致，
	 * 但不强绑 —— 你可以先把一笔钱挂进来练，晚点再决定要不要当大件看。
	 */
	attributableEntryIds: string[];
	/** 储值卡 / 充值卡。买卡不进支出统计，刷卡消费才进 */
	cards: PrepaidCard[];
	/** 放钱的地方：卡、支付宝、基金账户。只用来给储蓄快照填数 */
	accounts: Account[];
	/** 储蓄快照：一个月抄一次总余额。和账本流水互不影响 */
	savings: SavingSnapshot[];
	/**
	 * 物品：长期要买的东西的一次购买记录（容量 + 价格）。
	 * 和账本的支出是两条线 —— 一笔支出可以顺手记成物品，但物品不参与收支统计，
	 * 它只回答「这次比上次贵了没有」。
	 */
	goods: Goods[];
	/** 物品分类（宠物 / 护肤 / 日用…）。和收支 categories 是两套 */
	goodsCategories: GoodsCategory[];
	habits: Habit[];
	habitLogs: HabitDay[];
	daily: DailyNote[];
	/**
	 * 自定义属性的定义（不是值）。值是存在每条记录的 custom 上 ——
	 * 定义和值分开，删一个字段不会动到历史记录里的原值，重新加回来还能读到。
	 */
	customFields: CustomField[];
	settings: LedgerSettings;
}

export type CustomFieldType = "text" | "number" | "money" | "date" | "checkbox" | "select";

/** 自定义属性的值只允许标量：不做嵌套，JSON 里一眼能看懂，导出 CSV 也不会歧义 */
export type CustomValue = string | number | boolean;

export interface CustomField {
	id: string;
	name: string;
	type: CustomFieldType;
	/** 只有 select 用得上 */
	options?: string[];
	/** 只在哪个方向出现。不填 = 收支两边都出现 */
	scope?: Kind;
	createdAt: number;
}

export interface PluginSettings {
	/** 账本数据文件（vault 相对路径） */
	dataPath: string;
	/** 每天自动备份 */
	autoBackup: boolean;
	/** 备份放哪个文件夹。留空 = 跟账本放一起 */
	backupFolder?: string;
	/** 上次备份日期 YYYY-MM-DD */
	lastBackup?: string;
	/** 是否已经自动打开过 */
	seen?: boolean;
	/**
	 * 界面语言。auto = 跟 Obsidian 走；zh / en 是手动锁定。
	 * 存在 data.json 而不是账本里 —— 这是「这台设备上怎么显示」，不是账目数据。
	 */
	uiLang?: "auto" | "zh" | "en";
	/**
	 * 模块开关：模块 id → 是否展示。
	 *
	 * 只存用户真正改过的那几个。没存过的按 `modules.ts` 的默认值走 ——
	 * 这样以后加模块不用替老用户补一遍数据，也不会因为「旧文件没这个键」
	 * 就把人家在用的页签全藏了。
	 */
	modules?: Record<string, boolean>;
	/**
	 * 授权码（一人一码，离线验签）。
	 * 存在 data.json 里而不是账本里：这是「这台机器上的授权」，不是账目数据。
	 */
	licenseKey?: string;
	/** 首装引导看过没有：看过就不再弹 */
	onboarded?: boolean;
}

/** 「明细」视图的筛选条件，存在内存里，切页签回来还在 */
export interface ListFilter {
	kind: Kind | "all";
	/** 选中的分类 id，空 = 不限 */
	cats: string[];
	/** 选中的记号 id，空 = 不限；只挑它们，不是排除 */
	marks?: string[];
	/** all / year / month / custom */
	preset: "all" | "year" | "month" | "custom";
	from: string;
	to: string;
	q: string;
}

export interface DayAgg {
	date: string;
	expense: number;
	income: number;
	count: number;
}

export interface CategoryAgg {
	id: string;
	name: string;
	color: string;
	icon?: string;
	amount: number;
	count: number;
}

export interface MonthAgg {
	key: string;
	year: number;
	month: number;
	expense: number;
	income: number;
	net: number;
	count: number;
	days: Record<string, DayAgg>;
	byCategory: CategoryAgg[];
	incomeByCategory: CategoryAgg[];
	budget: number;
	/** 已发生支出的天数 */
	activeDays: number;
	/** 支出笔数 */
	expenseCount: number;
	/** 单笔最大支出 */
	maxExpense: number;
}

export interface YearAgg {
	year: number;
	expense: number;
	income: number;
	net: number;
	months: MonthAgg[];
	byCategory: CategoryAgg[];
	count: number;
	expenseCount: number;
	activeDays: number;
	maxExpense: number;
}
