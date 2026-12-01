/**
 * 拉黑 / 解除拉黑一个买家。
 *
 * 授权是离线验的，插件不联网，所以「拉黑」不是远程一键断开，而是两件事：
 *   1. 台账里记一笔 —— 以后发码台会提示「这个邮箱被拉黑过」，不再给他发新码；
 *   2. 把邮箱加进 src/license.ts 的 REVOKED_EMAILS，发一版 —— 他那台机器更新后才失效。
 *
 * 这个脚本只做第 1 步，并把第 2 步该粘的那段代码打出来。
 *
 *   node tools/revoke.mjs --email a@b.com --why "转卖激活码"
 *   node tools/revoke.mjs --list
 *   node tools/revoke.mjs --email a@b.com --undo
 */
import { appendFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { ordersFile, readOrders } from "./license-core.mjs";

function arg(name, fallback = "") {
	const i = process.argv.indexOf(`--${name}`);
	if (i < 0) return fallback;
	const v = process.argv[i + 1];
	return v && !v.startsWith("--") ? v : "true";
}

const file = ordersFile();

function revokedNow() {
	// 同一邮箱以最后一次为准：先 --undo 再 --email 就是重新拉黑
	const state = new Map();
	for (const row of readOrders(file)) {
		if (!row || !row.revoked) continue;
		const who = String(row.email || "").toLowerCase();
		if (!who) continue;
		state.set(who, row.revoked === "undo" ? null : row);
	}
	return [...state.entries()].filter(([, v]) => v).map(([, v]) => v);
}

const email = arg("email");

if (process.argv.includes("--list")) {
	const list = revokedNow();
	if (!list.length) console.log("没有拉黑任何人");
	else for (const r of list) console.log(`${r.email}　${r.at}　${r.why || ""}`);
	process.exit(0);
}

if (!email || !email.includes("@")) {
	console.error("用法：node tools/revoke.mjs --email a@b.com [--why 原因] [--undo]");
	process.exit(1);
}

mkdirSync(join(homedir(), ".ledgerbook"), { recursive: true });
const undo = process.argv.includes("--undo");
appendFileSync(
	file,
	JSON.stringify({
		at: new Date().toISOString(),
		email: email.trim().toLowerCase(),
		revoked: undo ? "undo" : "yes",
		why: arg("why")
	}) + "\n",
	"utf8"
);

if (undo) {
	console.log(`${email} 已解除拉黑（记得把它从 REVOKED_EMAILS 里删掉再发一版）`);
	process.exit(0);
}

console.log(`${email} 已记进台账：以后发码台会提示这个邮箱被拉黑过。`);
console.log("");
console.log("要让他手上那枚码在下一次更新后失效，把邮箱加进 src/license.ts：");
console.log("");
console.log("export const REVOKED_EMAILS: string[] = [");
for (const r of revokedNow()) console.log(`\t"${r.email}",`);
console.log("];");
console.log("");
console.log("然后打一版、让买家更新。离线校验做不到「当天远程断开」—— 不发新版，旧码在他机器上照旧有效。");
