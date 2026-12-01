/**
 * 验证「手机发码器」签出来的码，和电脑上的发码台一模一样。
 *
 * 走的是 HTML 里同一套逻辑：PKCS8 → 后 32 字节种子 → nacl 签名 → LB1.b64.b64。
 * 再用插件自己的 license 模块验一遍，能过才算真能用。
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const nacl = require("tweetnacl");
const lic = require(path.join(process.env.TEMP, "lic.cjs"));

const der = fs.readFileSync(path.join(os.homedir(), ".ledgerbook", "private.key"));
const seed = der.subarray(der.length - 32);
const kp = nacl.sign.keyPair.fromSeed(new Uint8Array(seed));

const b64url = (bytes) =>
	Buffer.from(bytes).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const payload = { v: 1, e: "P12345678901", o: "XHS-1201", d: "2026-12-01", m: 2 };
const msg = Buffer.from(JSON.stringify(payload), "utf8");
const sig = nacl.sign.detached(new Uint8Array(msg), kp.secretKey);
const code = `LB1.${b64url(msg)}.${b64url(sig)}`;

const info = lic.verifyLicense(code);
console.log("手机发码器签的码：", info ? `通过 · ${lic.licenseOwner(info)}` : "验签失败");
if (!info) process.exit(1);

const access = lic.accessState(code, undefined);
console.log("accessState：", access.reason, "·", access.unlocked === "all" ? "全部模块" : access.unlocked.length + " 个");
if (access.reason !== "licensed") process.exit(1);
if (lic.licenseOwner(info) !== "订单 P12345678901") {
	console.log("显示不对：", lic.licenseOwner(info));
	process.exit(1);
}

// 拿电脑上的私钥走原来的 signCode，应该签出一模一样的码（同一个日期/内容下）
const { signCode } = require("../tools/license-core.mjs");
const desk = signCode({ email: "P12345678901", order: "XHS-1201", date: "2026-12-01", major: 2, modules: [] });
console.log("和电脑发码台逐字一致：", desk.code === code ? "是" : "否");
if (desk.code !== code) {
	console.log("电脑：", desk.code);
	console.log("手机：", code);
	process.exit(1);
}
console.log("OK");
