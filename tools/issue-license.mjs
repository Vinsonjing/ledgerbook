/**
 * 发码：给一个买家签一个授权码，一人一码。
 *
 *   node tools/issue-license.mjs --email zjv8324@163.com --order 20261130001
 *   node tools/issue-license.mjs --email a@b.com --order 微信转账1129 --major 2
 *
 * 私钥从 ~/.ledgerbook/private.key 读（由 tools/gen-keys.mjs 生成），
 * 只在你这台机器上，不会进仓库、不会进插件。
 *
 * 发出去的码长这样（中间那截谁都能解开看，末尾那截只有你能签）：
 *   LB1.eyJ2IjoxLCJlIjoi...  .  <64 字节签名>
 */
import { createPrivateKey, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
const get = (name) => {
	const i = args.indexOf(`--${name}`);
	return i >= 0 ? args[i + 1] : undefined;
};

const email = get("email");
const order = get("order") || "";
const major = Number(get("major") || 2);
const date = get("date") || new Date().toISOString().slice(0, 10);

if (!email || !email.includes("@")) {
	console.error("用法：node tools/issue-license.mjs --email <买家邮箱> [--order <订单号>] [--major 2] [--date 2026-11-30]");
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

const payload = { v: 1, e: email.trim(), o: String(order).trim(), d: date, m: major };
const message = Buffer.from(JSON.stringify(payload), "utf8");

const privateKey = createPrivateKey({ key: pem, format: "der", type: "pkcs8" });
const sig = sign(null, message, privateKey);

const b64url = (buf) => Buffer.from(buf).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const code = `LB1.${b64url(message)}.${b64url(sig)}`;

console.log("");
console.log("买家：", payload.e);
console.log("订单：", payload.o || "(未填)");
console.log("签发：", payload.d, "· 大版本", payload.m);
console.log("");
console.log("授权码（整串复制给买家，别换行）：");
console.log(code);
console.log("");
