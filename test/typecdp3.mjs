// 复现用户那一步：框里已经有一天，点进「年」再把年改掉。
// （老代码在 change 里整页重画 → 每敲一位都被打断，最后留下 0022 这种值）
import { spawn } from "node:child_process";
import os from "node:os";
import path from "node:path";

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9335;
const url = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const proc = spawn(
	EDGE,
	["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(os.tmpdir(), "lg-edge-probe3")}`, "--window-size=1280,760", url],
	{ stdio: "ignore" }
);

let ws;
const pending = new Map();
let seq = 0;
function send(method, params = {}) {
	const id = ++seq;
	ws.send(JSON.stringify({ id, method, params }));
	return new Promise((res, rej) => {
		pending.set(id, { res, rej });
		setTimeout(() => pending.has(id) && (pending.delete(id), rej(new Error(method + " 超时"))), 8000);
	});
}
async function evalJS(expr) {
	const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
	if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
	return r.result.value;
}
async function typeKey(ch) {
	const code = "Digit" + ch;
	const vk = ch.charCodeAt(0);
	await send("Input.dispatchKeyEvent", { type: "keyDown", key: ch, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, text: ch, unmodifiedText: ch });
	await send("Input.dispatchKeyEvent", { type: "keyUp", key: ch, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
	await sleep(110);
}

try {
	let target;
	for (let i = 0; i < 60; i++) {
		try {
			const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
			target = list.find((t) => t.type === "page" && t.url.startsWith("file:"));
			if (target) break;
		} catch {}
		await sleep(250);
	}
	ws = new WebSocket(target.webSocketDebuggerUrl);
	await new Promise((res, rej) => {
		ws.onopen = res;
		ws.onerror = rej;
	});
	ws.onmessage = (ev) => {
		const m = JSON.parse(ev.data);
		if (m.id && pending.has(m.id)) {
			const { res, rej } = pending.get(m.id);
			pending.delete(m.id);
			m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
		}
	};
	await sleep(700);

	// 点在这根框的「年」那一段（最左边几个字）
	const box = await evalJS(`(() => { const f = document.querySelectorAll('.lg-filter-range input')[0]; const r = f.getBoundingClientRect(); return { x: r.left, y: r.top, h: r.height, w: r.width, v: f.value }; })()`);
	const cx = box.x + 18;
	const cy = box.y + box.h / 2;
	for (const type of ["mousePressed", "mouseReleased"]) {
		await send("Input.dispatchMouseEvent", { type, x: cx, y: cy, button: "left", clickCount: 1 });
	}
	await sleep(120);
	const clicked = await evalJS(`(() => { const f = document.querySelectorAll('.lg-filter-range input')[0]; return { focused: document.activeElement === f, v: f.value }; })()`);

	// 把年改成 2027
	const ev = [];
	await evalJS(`(() => { window.__ev = []; const f = document.querySelectorAll('.lg-filter-range input')[0];
	   f.addEventListener('change', () => window.__ev.push(f.value)); return 1; })()`);
	for (const ch of "2027") await typeKey(ch);
	const after = await evalJS(`(() => { const f = document.querySelectorAll('.lg-filter-range input')[0];
	   return { v: f.value, focused: document.activeElement === f, err: f.classList.contains('is-error'),
	            rows: document.querySelectorAll('.lg-lrow').length,
	            count: document.querySelector('.lg-filter-count') && document.querySelector('.lg-filter-count').textContent,
	            changes: window.__ev.length }; })()`);
	console.log(JSON.stringify({ before: box.v, clicked, after }, null, 2));
} catch (e) {
	console.error("FAIL", e.message);
	process.exitCode = 1;
} finally {
	try {
		ws?.close();
	} catch {}
	proc.kill();
	setTimeout(() => process.exit(process.exitCode || 0), 200);
}
