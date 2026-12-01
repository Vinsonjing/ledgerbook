/**
 * 发码：给一个买家签一个授权码，一人一码。
 *
 *   # 全套（五个进阶模块，¥10）
 *   node tools/issue-license.mjs --email zjv8324@163.com --order 20261130001
 *
 *   # 只买一个（¥2）
 *   node tools/issue-license.mjs --email a@b.com --order 微信1129 --only goods
 *
 *   # 买两个（¥4）
 *   node tools/issue-license.mjs --email a@b.com --only budget,recur
 *
 *   # 补买：新码要把他之前买过的也带上，一次发完整的
 *   node tools/issue-license.mjs --email a@b.com --only budget,recur,goods
 *
 * 模块 id：budget 预算 / recur 订阅与储值卡 / service 大件摊销 /
 *          goods 物品比价 / trip 出差报销
 *
 * 私钥从 ~/.ledgerbook/private.key 读（由 tools/gen-keys.mjs 生成），
 * 只在你这台机器上，不会进仓库、不会进插件。
 *
 * 发出去的码长这样（中间那截谁都能解开看，末尾那截只有你能签）：
 *   LB1.eyJ2IjoxLCJlIjoi...  .  <64 字节签名>
 *
 * 注意：不带 u 字段的码 = 全套解锁（老码就是这种）。要发单品就必须带 --only。
 */
import { createPrivateKey, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const PAID = ["budget", "recur", "service", "goods", "trip"];
const PRICE_EACH = 2;
const PRICE_ALL = 10;
const LABEL = {
	budget: "预算与年度结转",
	recur: "订阅与储值卡",
	service: "大件摊销",
	goods: "物品比价",
	trip: "出差报销单"
};

const args = process.argv.slice(2);
const get = (name) => {
	const i = args.indexOf(`--${name}`);
	return i >= 0 ? args[i + 1] : undefined;
};

const email = get("email");
const order = get("order") || "";
const major = Number(get("major") || 2);
const date = get("date") || new Date().toISOString().slice(0, 10);

/** --only 给单品；不给就是全套 */
const onlyRaw = get("only");
const modules = onlyRaw
	? onlyRaw
			.split(",")
			.map((s) => s.trim())
			.filter(Boolean)
	: [];

const unknown = modules.filter((m) => !PAID.includes(m));
if (unknown.length) {
	console.error(`不认识的模块 id：${unknown.join("、")}\n可选：${PAID.join(" / ")}`);
	process.exit(1);
}
const only = [...new Set(modules)].sort((a, b) => PAID.indexOf(a) - PAID.indexOf(b));
const full = !onlyRaw;

if (!email || !email.includes("@")) {
	console.error(
		"用法：node tools/issue-license.mjs --email <买家邮箱> [--order <订单号>] [--only budget,goods] [--major 2] [--date 2026-11-30]"
	);
	process.exit(1);
}

const keyFile = join(homedir(), ".ledgerbook", "private.key");
let pem;
try {
	pem = readFileSync(keyFile);
} catch {
	console.error(`没找到私钥：${keyFile}\n先跑一次：node tools/gen-keys.mjs`);
	process.exit(1);
}

// 全套不写 u（更短，也和最早那批码一个形状）；单品才写
const payload = full
	? { v: 1, e: email.trim(), o: String(order).trim(), d: date, m: major }
	: { v: 1, e: email.trim(), o: String(order).trim(), d: date, m: major, u: only };
const message = Buffer.from(JSON.stringify(payload), "utf8");

const privateKey = createPrivateKey({ key: pem, format: "der", type: "pkcs8" });
const sig = sign(null, message, privateKey);

const b64url = (buf) => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const code = `LB1.${b64url(message)}.${b64url(sig)}`;

const price = full ? PRICE_ALL : Math.min(PRICE_ALL, only.length * PRICE_EACH);

console.log("");
console.log("买家：", payload.e);
console.log("订单：", payload.o || "(未填)");
console.log("签发：", payload.d, "· 大版本", payload.m);
console.log("内容：", full ? `全套五个模块（¥${price}）` : `${only.map((m) => LABEL[m]).join("、")}（${only.length} 个 · ¥${price}）`);
if (!full && only.length * PRICE_EACH > PRICE_ALL) {
	console.log(`（按封顶价收 ¥${PRICE_ALL}，直接发全套更省事）`);
}
console.log("");
console.log("授权码（整串复制给买家，别换行）：");
console.log(code);
console.log("");
