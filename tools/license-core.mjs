/**
 * 发码的公用逻辑：CLI（tools/issue-license.mjs）和可视化发码台（tools/license-gui.mjs）
 * 都从这里取，免得两边的价格、模块名、签名格式慢慢走岔。
 *
 * 这里只碰「公开信息」和本机私钥，不会联网。
 */
import { createPrivateKey, sign } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/** 可以单独卖的模块，顺序就是界面里的顺序 */
export const PAID = ["budget", "recur", "service", "goods", "trip"];

export const LABEL = {
	budget: "预算与年度结转",
	recur: "订阅与储值卡",
	service: "大件摊销",
	goods: "物品比价",
	trip: "出差报销单"
};

/**
 * 全包价：¥6.6 一次买断，五个模块全开。
 *
 * 2.16 起不再按模块卖（曾经 ¥2/个、封顶 ¥10）。拆开卖的问题不是便宜，
 * 是让用户在「值不值 2 块」上做一次比钱更贵的决策 —— 全包只留一个问题：买不买。
 */
export const PRICE_ALL = 6.6;

/** 老价目：只为算清「早期按模块买过的人一共花了多少」，不再对外报价 */
export const PRICE_EACH = 2;

/** n 个模块该收多少：选一个也是全开，一口价 ¥6.6 */
export function priceFor(count) {
	return count > 0 ? PRICE_ALL : 0;
}


/** 一组模块 id 的价格（去重后算） */
export function priceOf(ids) {
	return priceFor(normalize(ids).length);
}

/** 去重 + 按 PAID 的顺序排好，界面上勾了哪几个就照这个顺序展示 */
export function normalize(ids) {
	const set = new Set((ids || []).map((s) => String(s).trim()).filter(Boolean));
	const unknown = [...set].filter((id) => !PAID.includes(id));
	if (unknown.length) {
		const err = new Error(`不认识的模块 id：${unknown.join("、")}（可选：${PAID.join(" / ")}）`);
		err.code = "BAD_MODULE";
		throw err;
	}
	return PAID.filter((id) => set.has(id));
}

/** 已买的 + 这次新买的 = 新码里该带的全集（补买就是这个并集） */
export function merge(owned, buying) {
	return normalize([...(owned || []), ...(buying || [])]);
}

export function keyFile() {
	return join(homedir(), ".ledgerbook", "private.key");
}

export function hasKey(file = keyFile()) {
	return existsSync(file);
}

/**
 * 签一枚码。modules 为空 = 全套（不写 u 字段，和最早那批码同形状）；pool 只在码池里用。
 *
 * email 这个位置现在放宽成「买家标识」：可以填邮箱，也可以直接填小红书的订单号 ——
 * 卖家在后台看得到订单号，不用再私信问买家要邮箱。标识就是一码一单的凭据，
 * 拉黑、重发、查台账都靠它，所以不能为空、不能带空格。
 */
export function signCode({ email, order, date, major = 2, modules, pool }, file = keyFile()) {
	const who = String(email || "").trim();
	if (!who || /\s/.test(who) || who.length > 64) {
		const err = new Error("买家标识不对：填邮箱或订单号，不能为空、不能带空格");
		err.code = "BAD_EMAIL";
		throw err;
	}
	const list = normalize(modules);
	const payload = {
		v: 1,
		e: who,
		o: String(order || "").trim(),
		d: date || new Date().toISOString().slice(0, 10),
		m: Number(major) || 2
	};
	if (list.length && list.length < PAID.length) payload.u = list;
	if (pool) payload.p = String(pool).trim();

	const msg = Buffer.from(JSON.stringify(payload), "utf8");
	const pem = readFileSync(file);
	const key = createPrivateKey({ key: pem, format: "der", type: "pkcs8" });
	const sig = sign(null, msg, key);

	const b64url = (buf) => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
	return { code: `LB1.${b64url(msg)}.${b64url(sig)}`, payload, modules: list };
}

/* ---------------- 订单台账：本机 ~/.ledgerbook/orders.jsonl ---------------- */

export function ordersFile() {
	return join(homedir(), ".ledgerbook", "orders.jsonl");
}

/** 读全部订单（一行一条 JSON，坏了就跳过那一行，不让一条脏数据毁掉整本账） */
export function readOrders(file = ordersFile()) {
	if (!existsSync(file)) return [];
	return readFileSync(file, "utf8")
		.split(/\r?\n/)
		.filter((l) => l.trim())
		.map((l) => {
			try {
				return JSON.parse(l);
			} catch {
				return null;
			}
		})
		.filter(Boolean);
}

/** 这个买家之前买过哪几个模块（按邮箱归并）。只累加，不会因为退款自动收回 */
export function ownedBy(email, orders = readOrders()) {
	const who = String(email || "").trim().toLowerCase();
	if (!who) return [];
	const got = new Set();
	for (const o of orders) {
		if (String(o.email || "").toLowerCase() !== who) continue;
		for (const id of o.modules || []) if (PAID.includes(id)) got.add(id);
	}
	return PAID.filter((id) => got.has(id));
}

export function appendOrder(row, file = ordersFile()) {
	mkdirSync(join(homedir(), ".ledgerbook"), { recursive: true });
	appendFileSync(file, JSON.stringify(row) + "\n", "utf8");
}
