import { setIcon } from "obsidian";
import type { BudgetPool } from "../selectors";
import { fmtMoney } from "../utils";
import { el } from "./dom";

/**
 * 「预算池」横幅：把 12 个月省下的、超掉的加在一起，给一句人话。
 *
 * 单月的「还可花 ¥X」看不出全局：这个月省了 2000、上个月超了 1800，
 * 到底还剩多少能花？总额回答的就是这个。它也是唯一会「夸你」的地方 ——
 * 账本平时只记账，不评价你怎么花，攒下来的钱得有个地方被看见。
 *
 * 没有预算的月份不计入总额，所以一个月都没设就返回 null，别占着版面说废话。
 */
export function buildPoolBanner(pool: BudgetPool, cur: string, dec: number, onClick?: () => void): HTMLElement | null {
	if (!pool.setCount) return null;

	const money = (n: number) => fmtMoney(n, cur, dec);
	const saved = pool.balance >= 0;
	const past = pool.state === "past";
	const title = past ? `${pool.year} 年` : "今年";

	const box = el("div", { cls: "lg-pool " + (saved ? "is-saved" : "is-over") });

	// 系统级的图标用 lucide，不用 emoji：emoji 的字重和颜色跟着系统走，放在这一排里总像贴纸
	const ico = el("span", { cls: "lg-pool-ico" });
	setIcon(ico, saved ? "piggy-bank" : "receipt");
	box.appendChild(ico);

	const body = el("div", { cls: "lg-pool-main" });
	// 总额里掺了副业挣的钱就得说清，不然「这个月明明超了，怎么还有钱」说不通。
	// 而且要把「抵消前」和「抵消后」两个数都写出来：只有一个数时，
	// 三千多是「花超了」还是「补完还剩三千多」全靠猜 —— 这一句负责消掉这个歧义。
	const bits: string[] = [];
	if (pool.extra > 0) bits.push(offsetText(pool, money));
	const subText = saved ? savedSub(pool, money) : overSub(pool, money);
	if (subText) bits.push(subText);

	if (saved) {
		body.appendChild(el("div", { cls: "lg-pool-title", text: pool.balance > 0 ? `${title}还攒下 ${money(pool.balance)} 可以花` : `${title}刚好花完，一分不差` }));
	} else {
		// 有兼职时标题写「抵消后」：不然三千多这个数到底是花超了还是补完还剩，看的人得猜
		const lead = pool.extra > 0 ? `${title}抵消后还多花` : `${title}已经多花了`;
		body.appendChild(el("div", { cls: "lg-pool-title", text: `${lead} ${money(-pool.balance)}` }));
	}
	body.appendChild(el("div", { cls: "lg-pool-sub", text: bits.join(" · ") }));
	box.appendChild(body);

	if (onClick) {
		const go = el("button", { cls: "lg-pool-go", attr: { type: "button" }, text: "调预算" });
		go.addEventListener("click", (ev) => {
			ev.stopPropagation();
			onClick();
		});
		box.appendChild(go);
		box.classList.add("is-clickable");
		box.addEventListener("click", onClick);
	}
	return box;
}

/**
 * 兼职这笔钱抵掉了多少：抵消前 / 抵消后各说一遍。
 *
 * 标题上写的是抵消后的数（那才是「现在到底差多少」），所以这里只补前一半和补贴额：
 * 抵消前多花 ¥3,802.01 · 兼职补了 ¥494.65 → 标题里那个 3,307.36 就对得上了。
 */
/**
 * 抵进来的那笔钱叫什么：勾了几个分类就按勾的说（「兼职、稿费」），
 * 一个都没勾到名字时退回「外快」。以前写死「兼职」，改了分类就对不上。
 */
function extraWord(pool: BudgetPool): string {
	const names = (pool.extraNames || []).filter(Boolean);
	return names.length ? names.join("、") : "外快";
}

function offsetText(pool: BudgetPool, money: (n: number) => string): string {
	const before = pool.grossBalance;
	const say = (n: number) => (n >= 0 ? `攒下 ${money(n)}` : `多花 ${money(-n)}`);
	const w = extraWord(pool);
	if (before < 0 && pool.balance < 0) return `抵消前多花 ${money(-before)} · ${w}补了 ${money(pool.extra)}`;
	if (before < 0) {
		return pool.balance > 0
			? `抵消前多花 ${money(-before)} · ${w}补了 ${money(pool.extra)}，抵完还${say(pool.balance)}`
			: `抵消前多花 ${money(-before)} · ${w}补了 ${money(pool.extra)}，正好抵平`;
	}
	// 本来就没超，这笔钱只是让总额更宽 —— 别把「攒下多少」说成「抵了多少」
	return `抵消前${say(before)} · ${w} ${money(pool.extra)} 也算了进来`;
}

function savedSub(pool: BudgetPool, money: (n: number) => string): string {
	if (pool.balance <= 0) return pool.saved > 0 || pool.over > 0 ? `省下 ${money(pool.saved)}、超支 ${money(pool.over)}，两下抵平了` : "";
	if (pool.state === "past") return `省下来的这笔，本来就是给自己的奖励`;
	if (pool.leftMonths > 1) {
		const per = pool.balance / pool.leftMonths;
		return `剩 ${pool.leftMonths} 个月，每月能多花 ${money(per)} · 有心愿单的话，现在是时候了`;
	}
	// 只剩一个月时再摊到「每月」就没意义了，直接说这笔钱能干嘛
	if (pool.leftMonths === 1) return "剩下的日子不多了，这笔钱可以拿来奖励自己";
	return "这一年走到头了，这笔钱怎么花都算奖励";
}

function overSub(pool: BudgetPool, money: (n: number) => string): string {
	if (pool.state === "past") return `这一年花冒了 ${money(pool.over)}，来年挑几个大头收一收`;
	if (pool.leftMonths > 1) {
		const per = -pool.balance / pool.leftMonths;
		return `剩 ${pool.leftMonths} 个月，每月得比预算少花 ${money(per)} · 先抠搜一点，缓过来再说`;
	}
	if (pool.leftMonths === 1) return "接下来收紧一点，别再让这个洞变大";
	return "已经到年底了，记下为什么超，明年从这里省回来";
}
