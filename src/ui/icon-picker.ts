import { el } from "./dom";

/**
 * 给「这一笔」挑一个图标。
 *
 * 分类已经有一套图标了（餐饮🍜、交通🚌），但那是「归类」；
 * 这里要的是「这一笔我要单独记住」——健身房、送人的礼物、那个贵得心疼的镜头。
 * 所以图标挂在记录上，不挂在分类上。
 *
 * 用的是 emoji 而不是 lucide 图标：Notion 那边记的就是 emoji，能直接沿用习惯，
 * 而且 emoji 在日历那种 10px 的小胶囊里比线性图标更容易认出来。
 */

const GROUPS: { label: string; items: string[] }[] = [
	{ label: "标记", items: ["⭐", "❤️", "🔥", "✅", "❗", "📌", "🎁", "💎", "👑", "🚩", "💯", "🆕"] },
	{ label: "吃喝", items: ["🍜", "🍚", "🍔", "🍕", "🍣", "☕", "🍰", "🍺", "🥤", "🍎", "🍦", "🥗"] },
	{ label: "出行", items: ["🚌", "🚇", "🚕", "🚄", "✈️", "🚲", "⛽", "🅿️", "🛵", "🚗", "🏨", "🎫"] },
	{ label: "买买买", items: ["🛍️", "👕", "👟", "💄", "🎧", "📱", "💻", "🖥️", "⌚", "📷", "👜", "💍"] },
	{ label: "生活", items: ["🏠", "💡", "🧻", "🧴", "🧹", "🛏️", "🪑", "🧺", "🔧", "📦", "🐱", "🌱"] },
	{ label: "健康", items: ["💊", "🏥", "🦷", "🏋️", "🧘", "🩺", "💉", "🦵", "😷", "🛌"] },
	{ label: "玩乐", items: ["🎮", "🎬", "🎵", "🎤", "⚽", "🏸", "🎲", "📚", "🎨", "🎳", "🎣", "🏕️"] },
	{ label: "工作学习", items: ["💼", "📝", "📊", "🖊️", "📅", "🗂️", "💳", "🏦", "🎓", "🔖"] }
];

let cleanup: (() => void) | null = null;

/** 关掉当前打开的那个挑图标的浮层（弹窗关闭时要记得调） */
export function closeIconPicker(): void {
	cleanup?.();
}

export function openIconPicker(anchor: HTMLElement, current: string, onPick: (icon: string) => void): void {
	closeIconPicker();

	const panel = el("div", { cls: "lg-iconpop" });
	const pick = (icon: string) => {
		onPick(icon);
		closeIconPicker();
	};

	/* 上面一行：随便粘一个进来。有些人的图标是图片 emoji，格子里的不够用 */
	const input = el("input", {
		cls: "lg-iconpop-input",
		attr: { type: "text", placeholder: "也可以直接粘一个表情进来，回车确认", maxlength: "16" }
	}) as HTMLInputElement;
	input.addEventListener("keydown", (ev) => {
		ev.stopPropagation();
		if (ev.key === "Enter") {
			ev.preventDefault();
			const v = input.value.trim();
			if (v) pick(v);
		} else if (ev.key === "Escape") {
			ev.preventDefault();
			closeIconPicker();
		}
	});
	panel.appendChild(input);

	const body = el("div", { cls: "lg-iconpop-body" });
	GROUPS.forEach((g) => {
		body.appendChild(el("div", { cls: "lg-iconpop-label", text: g.label }));
		const grid = el("div", { cls: "lg-iconpop-grid" });
		g.items.forEach((ic) => {
			const cell = el("button", {
				cls: "lg-iconpop-cell" + (ic === current ? " is-active" : ""),
				attr: { type: "button", title: ic },
				text: ic
			});
			cell.addEventListener("click", () => pick(ic));
			grid.appendChild(cell);
		});
		body.appendChild(grid);
	});
	panel.appendChild(body);

	const foot = el("div", { cls: "lg-iconpop-foot" });
	const clearBtn = el("button", { cls: "lg-link-btn", attr: { type: "button" }, text: "去掉图标" });
	clearBtn.addEventListener("click", () => pick(""));
	foot.appendChild(clearBtn);
	panel.appendChild(foot);

	activeDocument.body.appendChild(panel);

	/* 贴在按钮下面。上下都放不下的时候不再硬翻，而是把面板压矮一点，
	   宁可里面滚动，也别把刚点的那个按钮盖住。
	   弹窗刚打开时可能还在播入场动画，量到的位置会偏，所以连跟二十来帧。 */
	const place = () => {
		const r = anchor.getBoundingClientRect();
		const below = r.bottom + 6;
		const roomBelow = window.innerHeight - below - 12;
		const roomAbove = r.top - 18;
		const useBelow = roomBelow >= Math.min(320, roomAbove);
		const room = useBelow ? roomBelow : roomAbove;
		panel.style.maxHeight = `${Math.max(150, Math.min(420, room))}px`;
		panel.style.top = `${useBelow ? below : Math.max(12, r.top - 6 - Math.min(384, roomAbove))}px`;
		panel.style.left = `${Math.max(10, Math.min(r.left, window.innerWidth - panel.offsetWidth - 10))}px`;
	};
	place();
	// 弹窗刚开的时候还在播入场动画，量到的位置会偏。跟二十来帧，动画结束了再定住。
	let frames = 24;
	const follow = () => {
		place();
		frames -= 1;
		if (frames > 0) window.requestAnimationFrame(follow);
	};
	window.requestAnimationFrame(follow);
	// 设置页那种会滚的地方，滚一下浮层要跟着走
	window.addEventListener("scroll", place, true);
	window.addEventListener("resize", place);

	const onDown = (ev: PointerEvent) => {
		const t = ev.target as Node;
		if (panel.contains(t) || anchor.contains(t)) return;
		closeIconPicker();
	};
	const onKey = (ev: KeyboardEvent) => {
		if (ev.key !== "Escape") return;
		ev.stopPropagation();
		closeIconPicker();
	};
	// 延后一拍再挂，否则打开它的那一下点击会立刻把自己关掉
	window.setTimeout(() => {
		activeDocument.addEventListener("pointerdown", onDown, true);
		activeDocument.addEventListener("keydown", onKey, true);
	}, 0);

	cleanup = () => {
		activeDocument.removeEventListener("pointerdown", onDown, true);
		activeDocument.removeEventListener("keydown", onKey, true);
		window.removeEventListener("scroll", place, true);
		window.removeEventListener("resize", place);
		panel.remove();
		cleanup = null;
	};
}
