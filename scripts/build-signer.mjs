/**
 * 把 nacl 源码塞进模板，生成一个能直接丢进手机浏览器的单文件发码器。
 *
 * 为什么要单文件：手机上装不了 Node，也不想为发个码开电脑、开热点、开服务。
 * 一个 HTML 存进手机「文件」里，飞行模式都能用；私钥只落在浏览器 localStorage，
 * 不联网、不上传，文件本身不含私钥，发给别人也没用。
 *
 * npm run signer:build
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const nacl = fs.readFileSync(require.resolve("tweetnacl/nacl-fast.js"), "utf8");
const tpl = fs.readFileSync("tools/发码器.template.html", "utf8");

if (!tpl.includes("/*__NACL__*/")) {
	console.error("模板里找不到 /*__NACL__*/ 占位");
	process.exit(1);
}

const out = tpl.replace("/*__NACL__*/", () => nacl.replace(/<\/script>/gi, "<\\/script>"));
const file = path.join("tools", "发码器.html");
fs.writeFileSync(file, out, "utf8");
console.log(`生成 ${file} · ${(Buffer.byteLength(out) / 1024).toFixed(0)}KB`);
