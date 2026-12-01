/**
 * 预生成「码池」：一次签一批码，之后不用电脑、不用私钥也能发。
 *
 * 为什么要它：发码台和 CLI 都得有私钥、都得在这台机器上跑。
 * 人在外面、电脑关着，买家等不了。码池把「签码」和「发码」拆开 ——
 * 签一次是本机行为，发一万次只要一串字符。
 *
 *   # 签一批（默认 50 枚，批次名按当月）
 *   node tools/make-pool.mjs --count 50
 *   node tools/make-pool.mjs --count 50 --batch 2026-12
 *
 *   # 看还有多少没用
 *   node tools/make-pool.mjs --list
 *
 *   # 取下一枚（在电脑/云主机上直接发）
 *   node tools/make-pool.mjs --take
 *
 *   # 卖掉之后把买家记上，台账里就能按邮箱查到
 *   node tools/make-pool.mjs --mark 7 --buyer a@b.com --order 微信1201
 *
 * 产出在 ~/.ledgerbook/pool/：
 *   <批次>.txt   纯文本清单（001 空格 码）—— 存手机备忘录/微信收藏，随时复制
 *   <批次>.json  同一批 + 卖给了谁、什么时候用的
 *
 * 边界：池子里是「已经签好的码」，不是私钥。池子泄露最多丢这一批的量，
 * 私钥仍然只在 ~/.ledgerbook/private.key。
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, renameSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { PAID, PRICE_ALL, appendOrder, hasKey, keyFile, signCode } from "./license-core.mjs";

const POOL_DIR = join(homedir(), ".ledgerbook", "pool");

function arg(name, fallback = "") {
	const i = process.argv.indexOf(`--${name}`);
	if (i < 0) return fallback;
	const v = process.argv[i + 1];
	return v && !v.startsWith("--") ? v : "true";
}

function batchPath(batch) {
	return join(POOL_DIR, `${batch}.json`);
}

function loadPool(batch) {
	const f = batchPath(batch);
	if (!existsSync(f)) {
		console.error(`没有这个批次：${batch}（${f}）`);
		console.error("先用 node tools/make-pool.mjs --count 50 --batch " + batch + " 生成");
		process.exit(1);
	}
	return JSON.parse(readFileSync(f, "utf8"));
}

function savePool(pool) {
	mkdirSync(POOL_DIR, { recursive: true });
	const f = batchPath(pool.batch);
	writeFileSync(f + ".tmp", JSON.stringify(pool, null, 2), "utf8");
	renameSync(f + ".tmp", f);
	writeFileSync(join(POOL_DIR, `${pool.batch}.txt`), renderTxt(pool), "utf8");
}

function pad(n) {
	return String(n).padStart(3, "0");
}

function renderTxt(pool) {
	const lines = [
		`Ledgerbook 码池 · ${pool.batch} · 共 ${pool.total} 枚 · 全包 ¥${pool.price}`,
		`生成于 ${pool.createdAt}　卖出后把买家邮箱记一下，方便换机重发`,
		"",
		...pool.items.map((it) =>
			[pad(it.seq), it.used ? "[已售]" : "      ", it.code].join(" ")
		)
	];
	return lines.join("\n") + "\n";
}

/* ---------------- 生成 ---------------- */
function make() {
	if (!hasKey()) {
		console.error(`找不到私钥：${keyFile()}`);
		console.error("先跑 node tools/gen-keys.mjs（或用你备份的那把）");
		process.exit(1);
	}
	const batch = arg("batch") || new Date().toISOString().slice(0, 7);
	const count = Number(arg("count", "50"));
	if (!Number.isFinite(count) || count < 1 || count > 500) {
		console.error("--count 给个 1~500 之间的数");
		process.exit(1);
	}
	if (existsSync(batchPath(batch)) && !process.argv.includes("--force")) {
		console.error(`批次 ${batch} 已经存在，不想覆盖就换个 --batch，确定要重签加 --force`);
		process.exit(1);
	}

	mkdirSync(POOL_DIR, { recursive: true });
	const pool = {
		batch,
		createdAt: new Date().toISOString().slice(0, 19).replace("T", " "),
		price: PRICE_ALL,
		total: count,
		items: []
	};
	for (let i = 1; i <= count; i++) {
		const seq = i;
		const order = `${batch}-${pad(seq)}`;
		// 池码里的邮箱是占位：签的时候还不知道买家是谁。
		// 卖出去之后用 --mark 把真邮箱记到台账里，插件端显示的是打码后的这串。
		const { code } = signCode({
			email: `buyer${pad(seq)}@ledgerbook.app`,
			order,
			major: 2,
			modules: PAID,
			// 有 p，设置页就显示「授权码 2026-12#007」，不会把占位邮箱当买家
			pool: `${batch}#${pad(seq)}`
		});
		pool.items.push({ seq, order, code, used: false, buyer: "", order_no: "", usedAt: "" });
	}
	savePool(pool);

	console.log("");
	console.log(`签好 ${count} 枚 · 批次 ${batch} · 全包 ¥${PRICE_ALL}`);
	console.log(`清单（可以发到手机存着）：${join(POOL_DIR, `${batch}.txt`)}`);
	console.log(`台账：${batchPath(batch)}`);
	console.log("");
	console.log("下一步：把 .txt 存进手机备忘录/微信收藏，买家付款后复制一枚给他。");
}

/* ---------------- 查看 ---------------- */
function list() {
	if (!existsSync(POOL_DIR)) {
		console.log("还没有码池");
		return;
	}
	const batches = readdirSafe(POOL_DIR).filter((f) => f.endsWith(".json"));
	if (!batches.length) {
		console.log("还没有码池");
		return;
	}
	for (const f of batches) {
		const pool = JSON.parse(readFileSync(join(POOL_DIR, f), "utf8"));
		const left = pool.items.filter((i) => !i.used).length;
		console.log(`${pool.batch}　共 ${pool.total} 枚　剩 ${left} 枚　签于 ${pool.createdAt}`);
	}
}

function readdirSafe(dir) {
	try {
		return readdirSync(dir);
	} catch {
		return [];
	}
}

/* ---------------- 取一枚 ---------------- */
function take() {
	const batch = arg("batch") || latestBatch();
	const pool = loadPool(batch);
	const it = pool.items.find((i) => !i.used);
	if (!it) {
		console.error(`批次 ${batch} 已经用完了，再签一批：node tools/make-pool.mjs --count 50`);
		process.exit(1);
	}
	it.used = true;
	it.usedAt = new Date().toISOString().slice(0, 19).replace("T", " ");
	savePool(pool);
	console.log(it.code);
	console.error(`（${batch} 第 ${pad(it.seq)} 枚，还剩 ${pool.items.filter((i) => !i.used).length} 枚）`);
}

function latestBatch() {
	if (!existsSync(POOL_DIR)) {
		console.error("还没有码池");
		process.exit(1);
	}
	const files = readdirSafe(POOL_DIR).filter((f) => f.endsWith(".json")).sort();
	if (!files.length) {
		console.error("还没有码池");
		process.exit(1);
	}
	return files[files.length - 1].replace(/\.json$/, "");
}

/* ---------------- 记买家 ---------------- */
function mark() {
	const seq = Number(arg("mark"));
	const buyer = arg("buyer");
	const orderNo = arg("order");
	if (!seq || !buyer) {
		console.error("用法：node tools/make-pool.mjs --mark 7 --buyer a@b.com [--order 微信1201]");
		process.exit(1);
	}
	const batch = arg("batch") || latestBatch();
	const pool = loadPool(batch);
	const it = pool.items.find((i) => i.seq === seq);
	if (!it) {
		console.error(`批次 ${batch} 没有第 ${seq} 枚`);
		process.exit(1);
	}
	if (it.buyer && it.buyer !== buyer) {
		console.error(`第 ${seq} 枚之前记的是 ${it.buyer}，要改就先手动改 ${batchPath(batch)}`);
		process.exit(1);
	}
	it.used = true;
	it.buyer = buyer;
	it.order_no = orderNo;
	it.usedAt = it.usedAt || new Date().toISOString().slice(0, 19).replace("T", " ");
	savePool(pool);

	// 记进订单台账：以后这个邮箱找我重发，发码台能认出他买过什么
	appendOrder({
		at: new Date().toISOString(),
		email: buyer,
		order: orderNo || it.order,
		modules: PAID,
		price: PRICE_ALL,
		codeTail: it.code.slice(-8),
		pool: `${batch}#${pad(seq)}`
	});

	console.log(`${batch} 第 ${pad(seq)} 枚 → ${buyer}${orderNo ? "（" + orderNo + "）" : ""}，已记进台账`);
}

/* ---------------- 入口 ---------------- */
if (process.argv.includes("--list")) list();
else if (process.argv.includes("--take")) take();
else if (process.argv.includes("--mark")) mark();
else make();
