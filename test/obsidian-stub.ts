/* 仅用于本地浏览器预览：模拟 obsidian 运行时里被用到的那部分 API */

export class Plugin {}
export class Component {}

export class ItemView {
	app: any;
	leaf: any;
	containerEl: HTMLElement;
	contentEl: HTMLElement;
	constructor(leaf: any) {
		this.leaf = leaf;
		this.app = {};
		this.containerEl = document.createElement("div");
		this.containerEl.className = "workspace-leaf-content";
		this.contentEl = document.createElement("div");
		this.contentEl.className = "view-content";
		this.containerEl.appendChild(this.contentEl);
	}
	registerDomEvent(el: HTMLElement, type: string, cb: EventListener) {
		el.addEventListener(type, cb);
	}
	registerEvent() {}
	addAction() {}
}

export class Modal {
	app: any;
	containerEl: HTMLElement;
	modalEl: HTMLElement;
	titleEl: HTMLElement;
	contentEl: HTMLElement;
	constructor(app: any) {
		this.app = app;
		this.containerEl = document.createElement("div");
		this.containerEl.className = "modal-container";
		this.modalEl = document.createElement("div");
		this.modalEl.className = "modal";
		this.titleEl = document.createElement("div");
		this.titleEl.className = "modal-title";
		this.contentEl = document.createElement("div");
		this.contentEl.className = "modal-content";
		this.modalEl.appendChild(this.titleEl);
		this.modalEl.appendChild(this.contentEl);
		this.containerEl.appendChild(this.modalEl);
	}
	open() {
		document.body.appendChild(this.containerEl);
		(this as any).onOpen?.();
	}
	close() {
		(this as any).onClose?.();
		this.containerEl.remove();
	}
}

export class PluginSettingTab {
	app: any;
	containerEl: HTMLElement;
	constructor(app: any, _plugin: any) {
		this.app = app;
		this.containerEl = document.createElement("div");
	}
}

/**
 * 设置行。真 Obsidian 里这一套是 app.css 给的，预览里得自己搭出同样的结构，
 * 否则设置页只能看到标题、看不到任何控件（截图也就白截了）。
 */
export class Setting {
	settingEl: HTMLElement;
	nameEl: HTMLElement;
	descEl: HTMLElement;
	controlEl: HTMLElement;
	private components: any[] = [];

	constructor(containerEl: HTMLElement) {
		this.settingEl = document.createElement("div");
		this.settingEl.className = "setting-item";
		const info = document.createElement("div");
		info.className = "setting-item-info";
		this.nameEl = document.createElement("div");
		this.nameEl.className = "setting-item-name";
		this.descEl = document.createElement("div");
		this.descEl.className = "setting-item-description";
		info.appendChild(this.nameEl);
		info.appendChild(this.descEl);
		this.controlEl = document.createElement("div");
		this.controlEl.className = "setting-item-control";
		this.settingEl.appendChild(info);
		this.settingEl.appendChild(this.controlEl);
		containerEl.appendChild(this.settingEl);
	}

	setName(v: string) {
		this.nameEl.textContent = v;
		return this;
	}

	setDesc(v: string) {
		this.descEl.textContent = v;
		return this;
	}

	setHeading() {
		this.settingEl.classList.add("setting-item-heading");
		return this;
	}

	setClass(cls: string) {
		this.settingEl.classList.add(...cls.split(/\s+/).filter(Boolean));
		return this;
	}

	private mount<T extends { inputEl?: HTMLElement; buttonEl?: HTMLElement }>(node: HTMLElement, api: T): T {
		this.controlEl.appendChild(node);
		this.components.push(api);
		return api;
	}

	addText(cb?: (c: any) => void) {
		const input = document.createElement("input");
		input.type = "text";
		input.className = "setting-item-input";
		const api: any = {
			inputEl: input,
			setPlaceholder: (t: string) => (input.placeholder = t, api),
			setValue: (t: string) => (input.value = t, api),
			getValue: () => input.value,
			onChange: (fn: (v: string) => void) => (input.addEventListener("input", () => fn(input.value)), api),
			setDisabled: (d: boolean) => ((input.disabled = d), api)
		};
		this.mount(input, api);
		cb?.(api);
		return this;
	}

	addToggle(cb?: (c: any) => void) {
		const wrap = document.createElement("div");
		wrap.className = "checkbox-container";
		const input = document.createElement("input");
		input.type = "checkbox";
		wrap.appendChild(input);
		const api: any = {
			toggleEl: wrap,
			setValue: (v: boolean) => {
				input.checked = v;
				wrap.classList.toggle("is-enabled", v);
				return api;
			},
			getValue: () => input.checked,
			onChange: (fn: (v: boolean) => void) =>
				(input.addEventListener("change", () => {
					wrap.classList.toggle("is-enabled", input.checked);
					fn(input.checked);
				}), api)
		};
		this.mount(wrap, api);
		cb?.(api);
		return this;
	}

	addDropdown(cb?: (c: any) => void) {
		const select = document.createElement("select");
		select.className = "dropdown";
		const api: any = {
			selectEl: select,
			addOption: (k: string, v: string) => (select.appendChild(Object.assign(document.createElement("option"), { value: k, textContent: v })), api),
			addOptions: (o: Record<string, string>) => (Object.entries(o).forEach(([k, v]) => api.addOption(k, v)), api),
			setValue: (v: string) => ((select.value = v), api),
			getValue: () => select.value,
			onChange: (fn: (v: string) => void) => (select.addEventListener("change", () => fn(select.value)), api)
		};
		this.mount(select, api);
		cb?.(api);
		return this;
	}

	addButton(cb?: (c: any) => void) {
		const btn = document.createElement("button");
		btn.type = "button";
		const api: any = {
			buttonEl: btn,
			setButtonText: (t: string) => ((btn.textContent = t), api),
			setCta: () => (btn.classList.add("mod-cta"), api),
			setWarning: () => (btn.classList.add("mod-warning"), api),
			setIcon: () => api,
			setTooltip: (t: string) => ((btn.title = t), api),
			setDisabled: (d: boolean) => ((btn.disabled = d), api),
			onClick: (fn: () => void) => (btn.addEventListener("click", fn), api)
		};
		this.mount(btn, api);
		cb?.(api);
		return this;
	}

	addExtraButton(cb?: (c: any) => void) {
		const btn = document.createElement("button");
		btn.type = "button";
		btn.className = "extra-setting-button";
		const api: any = {
			extraSettingsEl: btn,
			setIcon: () => api,
			setTooltip: (t: string) => ((btn.title = t), api),
			onClick: (fn: () => void) => (btn.addEventListener("click", fn), api)
		};
		this.mount(btn, api);
		cb?.(api);
		return this;
	}
}

export class Notice {
	constructor(msg: string) {
		console.log("[Notice]", msg);
	}
}

export class TFile {}
export class TFolder {}
export class WorkspaceLeaf {}

export function normalizePath(p: string): string {
	return p.replace(/\\/g, "/").replace(/^\/+/, "");
}

export function setIcon(el: HTMLElement, name: string): void {
	const icons: Record<string, string> = {
		"chevron-left": "M15 18l-6-6 6-6",
		"chevron-right": "M9 18l6-6-6-6",
		plus: "M12 5v14M5 12h14",
		"trash-2": "M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14",
		"file-text": "M14 2H6v20h12V8zM14 2v6h6",
		"calendar-days": "M3 5h18v16H3zM3 9h18M8 3v4M16 3v4",
		"calendar-range": "M3 5h18v16H3zM3 9h18M8 3v4M16 3v4M7 13h3M14 13h3",
		"pie-chart": "M12 3v9h9M12 21a9 9 0 100-18",
		wallet: "M3 7h16v12H3zM3 7l2-3h12l2 3M16 13h2",
		search: "M21 21l-4.3-4.3M19 11a8 8 0 11-16 0 8 8 0 0116 0",
		pencil: "M17 3a2.85 2.85 0 114 4L7.5 20.5 2 22l1.5-5.5z",
		x: "M18 6L6 18M6 6l12 12",
		package: "M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"
	};
	const d = icons[name] || "M12 12h.01";
	el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
}

export function moment() {
	return null;
}

/* Obsidian 给所有 DOM 元素补了这些小工具，预览时补一份 */
const proto = HTMLElement.prototype as any;
if (!proto.addClass) {
	proto.addClass = function (...cls: string[]) {
		cls.filter(Boolean).forEach((c) => this.classList.add(c));
		return this;
	};
	proto.removeClass = function (...cls: string[]) {
		cls.filter(Boolean).forEach((c) => this.classList.remove(c));
		return this;
	};
	proto.toggleClass = function (cls: string, value: boolean) {
		this.classList.toggle(cls, value);
		return this;
	};
	proto.setText = function (text: string) {
		this.textContent = text;
		return this;
	};
	proto.empty = function () {
		while (this.firstChild) this.removeChild(this.firstChild);
		return this;
	};
	proto.createEl = function (tag: string, opts: any = {}) {
		const node = document.createElement(tag);
		if (opts.cls) node.className = opts.cls;
		if (opts.text) node.textContent = opts.text;
		this.appendChild(node);
		return node;
	};
	proto.createDiv = function (opts: any = {}) {
		return this.createEl("div", opts);
	};
}

/** 菜单：预览页里只要不报错就行，点不出来也没关系 */
export class Menu {
	addItem(cb: (item: any) => void): this {
		cb({
			setTitle: () => this,
			setIcon: () => this,
			setSection: () => this,
			setDisabled: () => this,
			onClick: () => this,
			setChecked: () => this
		});
		return this;
	}
	addSeparator(): this { return this; }
	showAtMouseEvent(): void {}
	showAtPosition(): void {}
}
export const Platform = { isMobile: false, isDesktop: true, isMacOS: false };
export class App {}
