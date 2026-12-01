/**
 * 混淆后的授权模块还能不能验真码 —— 就地跑一遍。
 *
 * 用发码工具现签一枚（真私钥），交给混淆后的 license 模块验；
 * 再拿篡改过的码确认还是验不过。混淆坏了会在这里当场翻车。
 */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

const { signCode } = require("../tools/license-core.mjs");
const obf = require(process.env.TEMP + "/obfcheck/lic.obf.js");

const { code, payload } = signCode({ email: "smoke@obfcheck.com", order: "OBF-1", major: 2, modules: [] });
const info = obf.verifyLicense(code);
console.log("验真码：", info ? "通过 · " + info.e : "失败");
if (!info) process.exit(1);

const broken = code.slice(0, -4) + "AAAA";
console.log("验篡改码：", obf.verifyLicense(broken) === null ? "被拒（正确）" : "居然通过了");
if (obf.verifyLicense(broken) !== null) process.exit(1);

const st = obf.accessState(code, undefined);
console.log("accessState：", st.reason, "· 解锁", st.unlocked === "all" ? "全部" : st.unlocked.length + " 个");
if (st.reason !== "licensed") process.exit(1);

// 带换行的粘贴（今天刚修的那条）在混淆版里也得成立
const messy = code.slice(0, 30) + "\n " + code.slice(30);
console.log("验带换行的码：", obf.verifyLicense(messy) ? "通过" : "失败");
if (!obf.verifyLicense(messy)) process.exit(1);

console.log("OK · " + payload.e);
