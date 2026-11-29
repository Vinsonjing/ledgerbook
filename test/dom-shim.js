// node 里跑 store 逻辑用的最小 DOM 垫片（stub 在 import 时就会摸 HTMLElement）
class El {
	constructor() { this.children = []; this.style = {}; this.dataset = {}; this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false }; }
	setAttribute() {} getAttribute() { return null; } appendChild(c) { this.children.push(c); return c; }
	removeChild() {} addEventListener() {} removeEventListener() {} querySelector() { return null; }
	querySelectorAll() { return []; } getBoundingClientRect() { return { x: 0, y: 0, width: 0, height: 0, top: 0, bottom: 0, left: 0, right: 0 }; }
	setText() {} empty() {} addClass() {} removeClass() {} toggleClass() {} createEl() { return new El(); } createDiv() { return new El(); }
	focus() {} click() {} closest() { return null; } get textContent() { return ""; } set textContent(_v) {}
}
globalThis.HTMLElement = El;
globalThis.Element = El;
globalThis.document = {
	createElement: () => new El(),
	createElementNS: () => new El(),
	body: new El(),
	addEventListener() {}, removeEventListener() {},
	querySelector: () => null, querySelectorAll: () => []
};
globalThis.window = { setTimeout: (fn) => { try { fn(); } catch {} return 0; }, clearTimeout() {}, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) };
globalThis.navigator = { userAgent: "node" };
