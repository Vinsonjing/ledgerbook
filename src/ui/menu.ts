import { el } from "./dom";

/**
 * 一个很小的右键菜单。
 *
 * 不用 Obsidian 的 Menu 是因为它挂在 body 上、样式跟插件对不上，
 * 而这里要的东西很朴素：几个文字项、一条分隔线、点外面就关。
 */
export interface MenuItem {
	label: string;
	/** 右边灰色的说明字，比如「+7 天」 */
	hint?: string;
	onClick: () => void;
	/** 危险操作（删除），红色 */
	danger?: boolean;
	/** 分隔线 */
	divider?: boolean;
}

let opened: { node: HTMLElement; off: () => void } | null = null;

export function closeMenu(): void {
	if (!opened) return;
	opened.off();
	opened.node.remove();
	opened = null;
}

export function openMenu(x: number, y: number, items: MenuItem[]): void {
	closeMenu();
	if (!items.length) return;

	const menu = el("div", { cls: "lg-menu" });
	items.forEach((item) => {
		if (item.divider) {
			menu.appendChild(el("div", { cls: "lg-menu-sep" }));
			return;
		}
		const row = el("button", { cls: "lg-menu-item" + (item.danger ? " is-danger" : ""), attr: { type: "button" } });
		row.appendChild(el("span", { cls: "lg-menu-label", text: item.label }));
		if (item.hint) row.appendChild(el("span", { cls: "lg-menu-hint", text: item.hint }));
		row.addEventListener("click", (ev) => {
			ev.preventDefault();
			ev.stopPropagation();
			closeMenu();
			item.onClick();
		});
		menu.appendChild(row);
	});

	activeDocument.body.appendChild(menu);

	// 贴着光标弹，但别越过窗口边
	const rect = menu.getBoundingClientRect();
	const left = Math.min(x, window.innerWidth - rect.width - 8);
	const top = Math.min(y, window.innerHeight - rect.height - 8);
	menu.style.left = `${Math.max(6, left)}px`;
	menu.style.top = `${Math.max(6, top)}px`;

	const onDown = (ev: MouseEvent) => {
		if (menu.contains(ev.target as Node)) return;
		closeMenu();
	};
	const onKey = (ev: KeyboardEvent) => {
		if (ev.key === "Escape") closeMenu();
	};
	// 下一帧再挂，免得「右键那一下」自己把菜单关了
	window.setTimeout(() => {
		activeDocument.addEventListener("mousedown", onDown);
		activeDocument.addEventListener("contextmenu", onDown);
		activeDocument.addEventListener("keydown", onKey);
	}, 0);

	opened = {
		node: menu,
		off: () => {
			activeDocument.removeEventListener("mousedown", onDown);
			activeDocument.removeEventListener("contextmenu", onDown);
			activeDocument.removeEventListener("keydown", onKey);
		}
	};
}
