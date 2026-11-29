/* node 里跑 store 逻辑的最小 DOM 垫片（obsidian-stub 在 import 时就会摸 HTMLElement） */
class El {
	children: any[] = [];
	style: any = {};
	dataset: any = {};
	classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
	setAttribute() {}
	getAttribute() { return null; }
	appendChild(c: any) { this.children.push(c); return c; }
	removeChild() {}
	addEventListener() {}
	removeEventListener() {}
	querySelector() { return null; }
	querySelectorAll() { return []; }
	getBoundingClientRect() { return { x: 0, y: 0, width: 0, height: 0, top: 0, bottom: 0, left: 0, right: 0 }; }
	setText() {}
	empty() {}
	addClass() {}
	removeClass() {}
	toggleClass() {}
	createEl() { return new El(); }
	createDiv() { return new El(); }
	focus() {}
	click() {}
	closest() { return null; }
	textContent = "";
}
const g = globalThis as any;
g.HTMLElement = El;
g.Element = El;
g.document = {
	createElement: () => new El(),
	createElementNS: () => new El(),
	body: new El(),
	addEventListener() {},
	removeEventListener() {},
	querySelector: () => null,
	querySelectorAll: () => []
};
g.window = { setTimeout: (fn: any) => { try { fn(); } catch {} return 0; }, clearTimeout() {}, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) };
g.navigator = { userAgent: "node" };
export {};
