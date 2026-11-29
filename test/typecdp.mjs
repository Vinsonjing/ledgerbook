// 用 CDP 真的往日期框里敲键，验证「自定义区间」的年份能不能一口气敲完。
// headless 的 --dump-dom 只能改 value + dispatchEvent，证明不了真实打字时发生了什么。
import { spawn } from "node:child_process";
import os from "node:os";
import path from "node:path";

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const PORT = 9333;
const url = process.argv[2];
if (!url) {
	console.error("用法: node typecdp.mjs <url>");
	process.exit(2);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const proc = spawn(
	EDGE,
	[
		"--headless=new",
		"--disable-gpu",
		"--hide-scrollbars",
		`--remote-debugging-port=${PORT}`,
		`--user-data-dir=${path.join(os.tmpdir(), "lg-edge-probe")}`,
		"--window-size=1280,760",
		url
	],
	{ stdio: "ignore" }
);

let ws;
const pending = new Map();
let seq = 0;

function send(method, params = {}) {
	const id = ++seq;
	ws.send(JSON.stringify({ id, method, params }));
	return new Promise((resolve, reject) => {
		pending.set(id, { resolve, reject });
		setTimeout(() => pending.has(id) && (pending.delete(id), reject(new Error(method + " 超时"))), 8000);
	});
}

async function evalJS(expr) {
	const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
	if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + " " + JSON.stringify(r.exceptionDetails.exception));
	return r.result.value;
}

async function typeKey(ch) {
	const code = /^[0-9]$/.test(ch) ? "Digit" + ch : "Key" + ch.toUpperCase();
	const vk = ch.toUpperCase().charCodeAt(0);
	await send("Input.dispatchKeyEvent", {
		type: "keyDown",
		key: ch,
		code,
		windowsVirtualKeyCode: vk,
		nativeVirtualKeyCode: vk,
		text: ch,
		unmodifiedText: ch
	});
	await send("Input.dispatchKeyEvent", { type: "keyUp", key: ch, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
	await sleep(90);
}

try {
	// 等页面里的 probe / 视图就绪
	let target;
	for (let i = 0; i < 60; i++) {
		try {
			const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
			target = list.find((t) => t.type === "page" && t.url.startsWith("file:"));
			if (target) break;
		} catch {}
		await sleep(250);
	}
	if (!target) throw new Error("没找到页面");

	ws = new WebSocket(target.webSocketDebuggerUrl);
	await new Promise((res, rej) => {
		ws.onopen = res;
		ws.onerror = rej;
	});
	ws.onmessage = (ev) => {
		const msg = JSON.parse(ev.data);
		if (msg.id && pending.has(msg.id)) {
			const { resolve, reject } = pending.get(msg.id);
			pending.delete(msg.id);
			msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
		}
	};

	await sleep(600);
	const ready = await evalJS(`(() => {
		const xs = document.querySelectorAll('.lg-filter-range input');
		if (!xs.length) return 'no-range';
		window.__ev = [];
		const f = xs[0];
		f.addEventListener('change', (e) => window.__ev.push('change:' + f.value));
		f.addEventListener('input', (e) => window.__ev.push('input:' + f.value));
		f.focus();
		return 'ok';
	})()`);
	if (ready !== "ok") throw new Error("日期框没找到: " + ready);

	// 一口气敲 2026，中间不点鼠标
	const before = await evalJS(`document.activeElement === document.querySelectorAll('.lg-filter-range input')[0]`);
	for (const ch of "2026") await typeKey(ch);
	const mid = await evalJS(
		`(() => { const f = document.querySelectorAll('.lg-filter-range input')[0]; return { v: f.value, focused: document.activeElement === f, err: f.classList.contains('is-error'), ev: window.__ev.slice() }; })()`
	);

	// 再敲月日
	for (const ch of "11") await typeKey(ch);
	for (const ch of "01") await typeKey(ch);
	const after = await evalJS(
		`(() => { const f = document.querySelectorAll('.lg-filter-range input')[0];
		   return { v: f.value, focused: document.activeElement === f, err: f.classList.contains('is-error'),
		            rows: document.querySelectorAll('.lg-lrow').length,
		            count: document.querySelector('.lg-filter-count') && document.querySelector('.lg-filter-count').textContent,
		            ev: window.__ev.slice() }; })()`
	);
	console.log(JSON.stringify({ before, mid, after }, null, 2));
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
