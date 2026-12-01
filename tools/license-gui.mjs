/**
 * 可视化发码台（只在本机跑）。
 *
 * 双击 tools/发码台.cmd 就会启动一个本地网页，勾几个框、填邮箱和订单号，点一下出码。
 * 之所以做成「本地网页」而不是桌面程序：浏览器自带复制、粘贴、缩放、暗色模式，
 * 不用打包 Electron，也不用担心装到别人机器上。
 *
 * 几条硬规矩（别改）：
 * 1. 只监听 127.0.0.1 —— 同一局域网的其他机器都连不上；
 * 2. 每次启动生成一次性 token，页面里的请求都带着它（别的网页就算猜到端口也调不动）；
 * 3. 私钥只在本机读，永远不出现在页面上、不写进返回值；
 * 4. 订单台账写在 ~/.ledgerbook/orders.jsonl，不进仓库（里面是买家邮箱）。
 */
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { exec } from "node:child_process";
import { LABEL, PAID, PRICE_ALL, appendOrder, hasKey, keyFile, merge, ownedBy, readOrders, signCode } from "./license-core.mjs";

const TOKEN = randomBytes(12).toString("hex");
const HOST = "127.0.0.1";
const START_PORT = 7788;

if (!hasKey()) {
	console.error(`\n没找到私钥：${keyFile()}\n没有它签不出能用的码。先确认文件在，或者跑 node tools/gen-keys.mjs（会换新钥匙，旧码全废）。\n`);
	process.exit(1);
}

/* ---------------- 接口 ---------------- */

/** 台账里最后一次动作为「拉黑」的邮箱（--undo 会写一条 revoked:"undo" 顶掉） */
function isRevoked(email) {
	const who = String(email || "").trim().toLowerCase();
	if (!who) return false;
	let hit = false;
	for (const row of readOrders()) {
		if (String(row.email || "").toLowerCase() !== who) continue;
		if (row.revoked) hit = row.revoked !== "undo";
	}
	return hit;
}

function json(res, code, data) {
	const body = JSON.stringify(data);
	res.writeHead(code, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
	res.end(body);
}

function readBody(req) {
	return new Promise((resolve, reject) => {
		let raw = "";
		req.on("data", (c) => {
			raw += c;
			if (raw.length > 1e5) reject(new Error("太大"));
		});
		req.on("end", () => {
			try {
				resolve(raw ? JSON.parse(raw) : {});
			} catch {
				reject(new Error("不是合法 JSON"));
			}
		});
		req.on("error", reject);
	});
}

const server = createServer(async (req, res) => {
	const url = new URL(req.url, `http://${HOST}`);
	// 静态页不需要 token（不然浏览器直接打开会 403），但页面和接口用同一个进程内的 token 校验请求
	if (req.method === "GET" && url.pathname === "/") {
		res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
		res.end(PAGE.replace("__TOKEN__", TOKEN).replace("__PRICE__", String(PRICE_ALL)));
		return;
	}

	if (url.pathname.startsWith("/api/") && req.headers["x-token"] !== TOKEN) {
		json(res, 403, { error: "token 不对：请从启动时打印的地址打开" });
		return;
	}

	try {
		if (req.method === "GET" && url.pathname === "/api/history") {
			const email = url.searchParams.get("email") || "";
			const orders = readOrders()
				.filter((o) => String(o.email || "").toLowerCase() === email.trim().toLowerCase())
				.slice(-10)
				.reverse();
			json(res, 200, { owned: ownedBy(email), orders });
			return;
		}

		if (req.method === "GET" && url.pathname === "/api/orders") {
			json(res, 200, { orders: readOrders().slice(-30).reverse(), labels: LABEL, paid: PAID });
			return;
		}

		if (req.method === "POST" && url.pathname === "/api/issue") {
			const { email = "", order = "", modules = [] } = await readBody(req);
			// 拉黑过的人默认不发：真要先 --undo，或者你自己去改台账
			if (isRevoked(email)) {
				json(res, 409, {
					error: "这个邮箱被拉黑过，没给他发。真要发，先跑 tools/revoke.mjs --email " + email + " --undo"
				});
				return;
			}
			const owned = ownedBy(email);
			const full = !modules.length;
			const merged = full ? PAID : merge(owned, modules);
			const fresh = full ? PAID.filter((m) => !owned.includes(m)) : merged.filter((m) => !owned.includes(m));
			// 全包一口价 ¥6.6；同一买家重发同一套不收钱
			const charge = fresh.length ? PRICE_ALL : 0;

			let signed;
			try {
				signed = signCode({ email, order, modules: merged }, keyFile());
			} catch (err) {
				json(res, 400, { error: err.message });
				return;
			}

			appendOrder({
				at: new Date().toISOString(),
				email: signed.payload.e,
				order: signed.payload.o,
				modules: signed.modules,
				price: charge,
				codeTail: signed.code.slice(-8)
			});

			json(res, 200, {
				code: signed.code,
				email: signed.payload.e,
				order: signed.payload.o,
				date: signed.payload.d,
				modules: signed.modules,
				owned,
				fresh,
				charge
			});
			return;
		}

		json(res, 404, { error: "没有这个接口" });
	} catch (err) {
		json(res, 500, { error: err.message });
	}
});

/* ---------------- 启动 ---------------- */

let port = START_PORT;
let tries = 0;

server.on("error", (err) => {
	if (err.code === "EADDRINUSE" && tries < 8) {
		tries++;
		port++;
		server.listen(port, HOST);
		return;
	}
	console.error("启动失败：", err.message);
	process.exit(1);
});

server.listen(port, HOST, () => {
	const link = `http://${HOST}:${port}/`;
	console.log("");
	console.log("  Ledgerbook 发码台");
	console.log("  ─────────────────────────────");
	console.log("  浏览器地址：", link);
	console.log("  私钥：", keyFile());
	console.log("  台账：", readOrders().length, "条（~/.ledgerbook/orders.jsonl）");
	console.log("");
	console.log("  关掉这个窗口就等于关掉发码台。");
	console.log("");
	if (process.platform === "win32") exec(`start "" "${link}"`);
	else if (process.platform === "darwin") exec(`open "${link}"`);
	else exec(`xdg-open "${link}"`);
});

/* ---------------- 页面 ---------------- */

const PAGE = String.raw`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Ledgerbook 发码台</title>
<style>
	:root {
		--bg: #f6f6f8; --card: #fff; --ink: #1d1d22; --sub: #6b6b76; --line: #e6e6ee;
		--accent: #6c5ce7; --accent-ink: #fff; --ok: #1f9d63; --warn: #c2410c;
	}
	@media (prefers-color-scheme: dark) {
		:root { --bg: #16161a; --card: #1e1e24; --ink: #eaeaf0; --sub: #9a9aa8; --line: #2c2c36; --accent: #8b7cf6; --accent-ink: #16161a; --ok: #4ade80; --warn: #fb923c; }
	}
	* { box-sizing: border-box; }
	body { margin: 0; padding: 28px 20px 60px; background: var(--bg); color: var(--ink);
		font: 14px/1.6 -apple-system, "Segoe UI", "Microsoft YaHei", system-ui, sans-serif; }
	.wrap { max-width: 860px; margin: 0 auto; }
	h1 { font-size: 18px; margin: 0 0 2px; letter-spacing: .2px; }
	.sub { color: var(--sub); font-size: 12.5px; margin-bottom: 22px; }
	.card { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 18px; margin-bottom: 14px; }
	.row { display: flex; gap: 12px; flex-wrap: wrap; }
	.field { flex: 1 1 240px; }
	label { display: block; font-size: 12px; color: var(--sub); margin: 0 0 6px; }
	input[type=text], input[type=email] {
		width: 100%; padding: 9px 11px; border-radius: 9px; border: 1px solid var(--line);
		background: var(--bg); color: var(--ink); font: inherit; outline: none;
	}
	input:focus { border-color: var(--accent); }
	.mods { display: grid; grid-template-columns: repeat(auto-fit, minmax(168px, 1fr)); gap: 8px; margin-top: 12px; }
	.mod { display: flex; align-items: center; gap: 9px; padding: 9px 11px; border: 1px solid var(--line);
		border-radius: 10px; cursor: pointer; user-select: none; background: var(--bg); }
	.mod:hover { border-color: var(--accent); }
	.mod input { accent-color: var(--accent); width: 15px; height: 15px; margin: 0; flex: none; }
	.mod .nm { flex: 1; font-size: 13px; line-height: 1.35; }
	.mod .pr { color: var(--sub); font-size: 12px; white-space: nowrap; flex: none; }
	.mod.has { border-color: var(--ok); }
	.mod.has .pr { color: var(--ok); }
	.hint { color: var(--sub); font-size: 12px; margin-top: 8px; }
	.total { display: flex; align-items: baseline; gap: 10px; margin-top: 14px; }
	.total b { font-size: 24px; letter-spacing: .5px; }
	.actions { display: flex; gap: 10px; align-items: center; margin-top: 14px; flex-wrap: wrap; }
	button { font: inherit; border-radius: 9px; border: 1px solid var(--line); background: var(--bg);
		color: var(--ink); padding: 9px 14px; cursor: pointer; }
	button:hover { border-color: var(--accent); }
	button.primary { background: var(--accent); color: var(--accent-ink); border-color: transparent; font-weight: 600; }
	button.primary:disabled { opacity: .5; cursor: not-allowed; }
	textarea { width: 100%; min-height: 92px; margin-top: 12px; padding: 11px; border-radius: 10px;
		border: 1px dashed var(--line); background: var(--bg); color: var(--ink);
		font: 12.5px/1.5 ui-monospace, Consolas, monospace; word-break: break-all; resize: vertical; }
	.msg { font-size: 12.5px; }
	.msg.err { color: var(--warn); }
	.msg.ok { color: var(--ok); }
	table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
	th, td { text-align: left; padding: 7px 8px; border-bottom: 1px solid var(--line); }
	th { color: var(--sub); font-weight: 500; }
	td.mono { font-family: ui-monospace, Consolas, monospace; }
	.empty { color: var(--sub); font-size: 12.5px; }
</style>
</head>
<body>
<div class="wrap">
	<h1>Ledgerbook 发码台</h1>
	<div class="sub">填买家标识（邮箱或小红书订单号）+ 订单号，勾上这次买的功能，点「生成授权码」。只在这台机器上跑，私钥不出本机。</div>

	<div class="card">
		<div class="row">
			<div class="field">
				<label>买家标识（必填：邮箱，或小红书订单号。码里带着它，设置页显示「订单 …」）</label>
				<input id="email" type="text" list="past" placeholder="buyer@example.com 或 P12345678901" autocomplete="off" />
				<datalist id="past"></datalist>
			</div>
			<div class="field">
				<label>订单号 / 微信备注（对账用，可留空）</label>
				<input id="order" type="text" placeholder="WX-20261201-001" autocomplete="off" />
			</div>
		</div>

		<div class="mods" id="mods"></div>
		<div class="hint" id="ownHint">一个都不勾 = 全包五个模块（¥6.6）</div>

		<div class="total"><span>这一单收</span><b id="price">¥0</b><span class="hint" id="priceWhy"></span></div>

		<div class="actions">
			<button class="primary" id="go">生成授权码</button>
			<button id="all">全选</button>
			<button id="clear">全不勾</button>
			<span class="msg" id="msg"></span>
		</div>

		<textarea id="code" readonly placeholder="码会出现在这里，点下面的按钮复制"></textarea>
		<div class="actions">
			<button id="copy" disabled>复制授权码</button>
			<span class="hint">发给买家时提醒一句：整串粘贴，别让微信换行拆断。</span>
		</div>
	</div>

	<div class="card">
		<label style="margin-bottom:10px">最近发出去的码</label>
		<table>
			<thead><tr><th>时间</th><th>标识</th><th>订单</th><th>包含</th><th>收了</th><th>码尾</th></tr></thead>
			<tbody id="log"></tbody>
		</table>
		<div class="empty" id="logEmpty">还没有记录。</div>
	</div>
</div>

<script>
const TOKEN = "__TOKEN__";
// 全包价（服务端注入，改价只改 license-core.mjs 一处）
const PRICE = Number("__PRICE__");
const LABELS = {};

async function api(path, opt) {
	const r = await fetch(path, { ...opt, headers: { "x-token": TOKEN, "content-type": "application/json" } });
	const data = await r.json().catch(() => ({}));
	if (!r.ok) throw new Error(data.error || ("请求失败 " + r.status));
	return data;
}

let bought = new Set();
let allIds = [];

function paint() {
	const box = document.getElementById("mods");
	box.innerHTML = "";
	allIds.forEach((id) => {
		const has = bought.has(id);
		const el = document.createElement("label");
		el.className = "mod" + (has ? " has" : "");
		el.innerHTML =
			'<input type="checkbox" data-id="' + id + '"' + (has ? " checked disabled" : "") + ' />' +
			'<span class="nm">' + (LABELS[id] || id) + "</span>" +
			'<span class="pr">' + (has ? "已买" : "") + "</span>";
		box.appendChild(el);
	});
	box.querySelectorAll("input").forEach((i) => i.addEventListener("change", price));
	price();
}

function picked() {
	// 只算「这次新勾的」：已买的那几个是勾着但被禁用，不能重复收钱
	return [...document.querySelectorAll("#mods input:checked:not(:disabled)")].map((i) => i.dataset.id);
}

function price() {
	const sel = picked();
	const wants = sel.length ? sel : allIds;
	const fresh = wants.filter((id) => !bought.has(id));
	// 全包一口价 ¥6.6；同一买家重发同一套不收钱
	const charge = fresh.length ? PRICE : 0;
	document.getElementById("price").textContent = "¥" + charge;
	document.getElementById("priceWhy").textContent = bought.size
		? "（这套已经发过，重发不收费）"
		: sel.length
			? "（全包价，勾几个都一样）"
			: "（没勾 = 全包 " + allIds.length + " 个）";
	const own = [...bought].length;
	document.getElementById("ownHint").textContent = own
		? "这个买家已经拿过：" + [...bought].map((id) => LABELS[id] || id).join("、") + " —— 新码会自动带上"
		: "一个都不勾 = 全包五个模块（¥" + PRICE + "）。";
}

async function loadEmail() {
	const email = document.getElementById("email").value.trim();
	if (!email) { bought = new Set(); paint(); return; }
	try {
		const d = await api("/api/history?email=" + encodeURIComponent(email));
		bought = new Set(d.owned || []);
		paint();
	} catch (e) { /* 没历史就不吭声 */ }
}

async function boot() {
	const d = await api("/api/orders");
	allIds = d.paid;
	Object.assign(LABELS, d.labels);
	paint();
	// 支持 /?email=xxx 直接带出这个买家的记录（方便二次发码时直接开链接）
	const q = new URLSearchParams(location.search).get("email");
	if (q && !document.getElementById("email").value) {
		document.getElementById("email").value = q;
		await loadEmail();
	}
	const log = document.getElementById("log");
	const empty = document.getElementById("logEmpty");
	if (!d.orders.length) { empty.style.display = "block"; return; }
	empty.style.display = "none";
	d.orders.forEach((o) => {
		const tr = document.createElement("tr");
		const when = new Date(o.at).toLocaleString("zh-CN", { hour12: false });
		tr.innerHTML =
			"<td>" + when + "</td>" +
			"<td>" + (o.email || "") + "</td>" +
			"<td>" + (o.order || "—") + "</td>" +
			"<td>" + (o.modules || []).map((id) => LABELS[id] || id).join("、") + "</td>" +
			"<td>¥" + (o.price ?? "") + "</td>" +
			'<td class="mono">' + (o.codeTail || "") + "</td>";
		log.appendChild(tr);
	});
}

document.getElementById("email").addEventListener("blur", loadEmail);
document.getElementById("all").addEventListener("click", () => {
	document.querySelectorAll("#mods input:not(:disabled)").forEach((i) => (i.checked = true));
	price();
});
document.getElementById("clear").addEventListener("click", () => {
	document.querySelectorAll("#mods input:not(:disabled)").forEach((i) => (i.checked = false));
	price();
});

document.getElementById("go").addEventListener("click", async () => {
	const msg = document.getElementById("msg");
	const email = document.getElementById("email").value.trim();
	if (!email) { msg.className = "msg err"; msg.textContent = "买家标识（邮箱或订单号）填一下"; return; }
	const btn = document.getElementById("go");
	btn.disabled = true;
	msg.className = "msg";
	msg.textContent = "签码中…";
	try {
		const d = await api("/api/issue", {
			method: "POST",
			body: JSON.stringify({
				email,
				order: document.getElementById("order").value.trim(),
				modules: picked()
			})
		});
		const ta = document.getElementById("code");
		ta.value = d.code;
		document.getElementById("copy").disabled = false;
		msg.className = "msg ok";
		msg.textContent =
			"已生成 · 码里含 " + d.modules.length + " 个模块 · 收 ¥" + d.charge +
			(d.fresh && d.fresh.length ? "（新增 " + d.fresh.length + " 个）" : "");
		bought = new Set(d.modules);
		paint();
		boot();
	} catch (e) {
		msg.className = "msg err";
		msg.textContent = e.message;
	} finally {
		btn.disabled = false;
	}
});

document.getElementById("copy").addEventListener("click", async () => {
	const ta = document.getElementById("code");
	const text = ta.value;
	try {
		await navigator.clipboard.writeText(text);
	} catch {
		ta.select();
		document.execCommand("copy");
	}
	const msg = document.getElementById("msg");
	msg.className = "msg ok";
	msg.textContent = "已复制，直接粘贴给买家";
});

boot();
</script>
</body>
</html>`;

