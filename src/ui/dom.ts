import { setIcon } from "obsidian";
import { t } from "../i18n";

/**
 * 记住当前页面滚到哪了，重画之后把位置放回去。
 *
 * 各视图都是「clear 掉 contentEl，再重建一个 .lg-page」——滚动容器本身被换掉，
 * scrollTop 一定归零。明细页有两千多条记录，改一条、保存回来就跳回顶部，
 * 找刚才那笔要重新滚半天。抓在 clear 之前，放回在 page 挂上之后。
 */
export function capturePageScroll(root: HTMLElement): () => void {
	const page = root.querySelector<HTMLElement>(".lg-page");
	const top = page ? page.scrollTop : 0;
	return () => {
		if (!top) return;
		const next = root.querySelector<HTMLElement>(".lg-page");
		if (next) next.scrollTop = top;
	};
}

export interface ElOpts {
	cls?: string;
	text?: string;
	attr?: Record<string, string | number | boolean | null | undefined>;
	style?: Record<string, string>;
	on?: Record<string, (ev: Event) => void>;
	children?: (Node | string | null | undefined | false)[];
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, opts: ElOpts = {}): HTMLElementTagNameMap[K] {
	// 通用元素工厂：标签名由调用方传入（div、span、button、input…），
	// Obsidian 只提供 createDiv / createSpan 这类固定标签的助手，这里没法替代。
	// eslint-disable-next-line obsidianmd/prefer-create-el -- 动态标签名，无对应的 createEl 助手
	const node = document.createElement(tag);
	if (opts.cls) node.className = opts.cls;
	if (opts.text !== undefined) node.textContent = t(opts.text);
	if (opts.attr) {
		for (const [k, v] of Object.entries(opts.attr)) {
			if (v === false || v === null || v === undefined) continue;
			// 提示语（title / aria-label）也走词典；调用方已经 t() 过的键查不到，原样返回
			const val = k === "title" || k === "aria-label" ? t(String(v)) : String(v);
			node.setAttribute(k, v === true ? "" : val);
		}
	}
	if (opts.style) {
		for (const [k, v] of Object.entries(opts.style)) node.style.setProperty(k, v);
	}
	if (opts.on) {
		for (const [k, fn] of Object.entries(opts.on)) node.addEventListener(k, fn);
	}
	if (opts.children) {
		for (const c of opts.children) {
			if (c === null || c === undefined || c === false) continue;
			node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
		}
	}
	return node;
}

export function clear(node: Element): void {
	while (node.firstChild) node.removeChild(node.firstChild);
}

export function iconBtn(icon: string, label: string, onClick: (ev: MouseEvent) => void, cls = "lg-icon-btn"): HTMLButtonElement {
	const btn = el("button", {
		cls,
		attr: { "aria-label": label, title: label, type: "button" },
		on: {
			click: (ev) => {
				ev.stopPropagation();
				onClick(ev as MouseEvent);
			}
		}
	});
	setIcon(btn, icon);
	return btn;
}

export function iconTextBtn(icon: string, text: string, onClick: () => void, cls = "lg-btn"): HTMLButtonElement {
	const btn = el("button", { cls, attr: { type: "button" }, on: { click: onClick } });
	const ico = el("span", { cls: "lg-btn-ico" });
	setIcon(ico, icon);
	btn.appendChild(ico);
	btn.appendChild(el("span", { text }));
	return btn;
}

export function dot(color: string): HTMLElement {
	return el("span", { cls: "lg-dot", style: { "--dot": color } });
}

export function emptyHint(title: string, desc?: string): HTMLElement {
	return el("div", {
		cls: "lg-empty",
		children: [el("div", { cls: "lg-empty-title", text: title }), desc ? el("div", { cls: "lg-empty-desc", text: desc }) : null]
	});
}
