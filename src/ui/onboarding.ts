/**
 * 首装引导：账本还空着的时候，在月视图上浮一张三步的小卡片。
 *
 * 原则：
 * 1. 只出现一次 —— 关掉就把 onboarded 写进设置，之后不再打扰。
 * 2. 账本里已经有记录的老用户，进来直接静默跳过，绝不在人家用得好好的时候弹东西。
 * 3. 文案讲「你接下来会做什么」，不讲「本插件支持……」。
 *
 * 动画和配色都在 styles.css 的 .lg-guide 一段里，这里只负责结构。
 */
import { t } from "../i18n";
import { clearDemo, hasDemo, seedDemo } from "../demo";
import type FinanceLedgerPlugin from "../main";

interface Step {
	emoji: string;
	title: string;
	text: string;
}

function steps(): Step[] {
	return [
		{
			emoji: "🌱",
			title: t("先在日历上点一天"),
			text: t("点任意一个格子，就能写那天花了什么。改了日期也不用挪格子，日历自己会重排。")
		},
		{
			emoji: "🧾",
			title: t("一次记一堆？写明细"),
			text: t("一条记录里能攒好几个小项：美式 18、可颂 8，日历只算这一次，钱花在哪了却看得出来。")
		},
		{
			emoji: "🎯",
			title: t("月底想看「钱去哪了」"),
			text: t("年度和统计在页签里；换月份点标题两边的箭头。想先看看长什么样，我塞一版示例给你 —— 每个功能各一条。")
		}
	];
}

/** 需要在月视图渲染完后调用；返回是否画了引导 */
export function maybeShowOnboarding(c: HTMLElement, plugin: FinanceLedgerPlugin, onChange: () => void): boolean {
	if (plugin.settings.onboarded) return false;
	// 老用户（账本里已经有东西）不打扰，直接记账为「已看过」
	if (plugin.store.data.entries.length) {
		void dismiss(plugin);
		return false;
	}

	const list = steps();
	let index = 0;

	const mask = document.body.createDiv({ cls: "lg-guide-mask" });
	const card = mask.createDiv({ cls: "lg-guide" });

	const emoji = card.createDiv({ cls: "lg-guide-emoji" });
	const title = card.createDiv({ cls: "lg-guide-title" });
	const text = card.createDiv({ cls: "lg-guide-text" });
	const dots = card.createDiv({ cls: "lg-guide-dots" });
	const row = card.createDiv({ cls: "lg-guide-row" });

	const skip = row.createEl("button", { cls: "lg-guide-skip", attr: { type: "button" }, text: t("跳过") });
	const prev = row.createEl("button", { cls: "lg-guide-nav", attr: { type: "button" }, text: t("上一步") });
	const next = row.createEl("button", { cls: "lg-guide-next", attr: { type: "button" }, text: t("下一步") });

	const paint = (): void => {
		const s = list[index];
		emoji.textContent = s.emoji;
		// 换一步就让 emoji 重新弹一下
		emoji.removeClass("is-pop");
		void emoji.offsetWidth;
		emoji.addClass("is-pop");
		title.textContent = s.title;
		text.textContent = s.text;
		dots.empty();
		list.forEach((_, i) => dots.createDiv({ cls: "lg-guide-dot" + (i === index ? " is-on" : "") }));
		prev.toggleClass("is-hidden", index === 0);
		next.textContent = index === list.length - 1 ? t("塞一版示例看看") : t("下一步");
	};

	prev.addEventListener("click", () => {
		if (index > 0) {
			index--;
			paint();
		}
	});
	next.addEventListener("click", () => {
		if (index < list.length - 1) {
			index++;
			paint();
			return;
		}
		// 最后一步：塞示例（先清掉可能残留的旧示例，避免重复）
		if (hasDemo(plugin.store)) clearDemo(plugin.store);
		seedDemo(plugin.store);
		close(mask);
		void dismiss(plugin);
		onChange();
	});
	skip.addEventListener("click", () => {
		close(mask);
		void dismiss(plugin);
	});
	mask.addEventListener("click", (ev) => {
		if (ev.target === mask) {
			close(mask);
			void dismiss(plugin);
		}
	});

	paint();
	void c;
	return true;
}

function close(mask: HTMLElement): void {
	mask.addClass("is-out");
	window.setTimeout(() => mask.remove(), 180);
}

async function dismiss(plugin: FinanceLedgerPlugin): Promise<void> {
	if (plugin.settings.onboarded) return;
	plugin.settings.onboarded = true;
	await plugin.savePluginSettings();
}
