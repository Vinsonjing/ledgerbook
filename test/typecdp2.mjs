// 敲到一半被整页重画（比如别处改了数据、自动保存触发了 notify）会怎样：
// 这是「0022」最可能的来路 —— 重画把正在填的日期框换掉，后半截数字落进了新框的年份里。
import { spawn } from "node:child_process";
import os from "node:os";
import path from "node:path";

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9334;
const url = process.argv[2];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const proc = spawn(
	EDGE,
	["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(os.tmpdir(), "lg-edge-probe2")}`, "--window-size=1280,760", url],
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
	const code = /^[0-9]$/.test(ch) ? "Digit" + ch : "Key" + ch.toUpperCase();
	const vk = ch.toUpperCase().charCodeAt(0);
	await send("Input.dispatchKeyEvent", { type: "keyDown", key: ch, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, text: ch, unmodifiedText: ch });
	await send("Input.dispatchKeyEvent", { type: "keyUp", key: ch, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
	await sleep(90);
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

	await evalJS(`(() => { document.querySelectorAll('.lg-filter-range input')[0].focus(); return 1; })()`);
	for (const ch of "2026") await typeKey(ch);
	// 敲到一半，别处让整页重画了一次
	const midRender = await evalJS(`(() => {
		window.lgView.render();
		const f = document.querySelectorAll('.lg-filter-range input')[0];
		return { value: f.value, focused: document.activeElement === f };
	})()`);
	for (const ch of "1101") await typeKey(ch);
	const after = await evalJS(`(() => {
		const f = document.querySelectorAll('.lg-filter-range input')[0];
		return { value: f.value, focused: document.activeElement === f, err: f.classList.contains('is-error'),
		         rows: document.querySelectorAll('.lg-lrow').length,
		         count: document.querySelector('.lg-filter-count') && document.querySelector('.lg-filter-count').textContent };
	})()`);
	// 离开这一格：被推迟的整页重画该补上了
	await evalJS(`document.querySelectorAll('.lg-filter-range input')[0].blur()`);
	await sleep(300);
	const blurred = await evalJS(`(() => {
		const f = document.querySelectorAll('.lg-filter-range input')[0];
		return { value: f.value, rows: document.querySelectorAll('.lg-lrow').length,
		         count: document.querySelector('.lg-filter-count') && document.querySelector('.lg-filter-count').textContent };
	})()`);
	console.log(JSON.stringify({ midRender, after, blurred }, null, 2));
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
