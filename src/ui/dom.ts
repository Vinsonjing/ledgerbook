import { setIcon } from "obsidian";

export interface ElOpts {
	cls?: string;
	text?: string;
	attr?: Record<string, string | number | boolean | null | undefined>;
	style?: Record<string, string>;
	on?: Record<string, (ev: Event) => void>;
	children?: (Node | string | null | undefined | false)[];
}

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, opts: ElOpts = {}): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	if (opts.cls) node.className = opts.cls;
	if (opts.text !== undefined) node.textContent = opts.text;
	if (opts.attr) {
		for (const [k, v] of Object.entries(opts.attr)) {
			if (v === false || v === null || v === undefined) continue;
			node.setAttribute(k, v === true ? "" : String(v));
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
