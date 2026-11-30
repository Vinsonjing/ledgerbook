/**
 * 生成一对 Ed25519 密钥，只跑一次。
 *
 * 私钥写到用户目录（不在仓库里、不进 Git、不随插件发布）：
 *   C:\Users\<你>\.ledgerbook\private.key
 * 公钥十六进制打印出来，粘进 src/license.ts 的 LICENSE_PUBLIC_KEY。
 *
 *   node tools/gen-keys.mjs          # 首次生成
 *   node tools/gen-keys.mjs --force  # 覆盖旧的（旧码会全部失效，别乱用）
 */
import { generateKeyPairSync } from "node:crypto";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const dir = join(homedir(), ".ledgerbook");
const keyFile = join(dir, "private.key");
const force = process.argv.includes("--force");

if (existsSync(keyFile) && !force) {
	console.log(`私钥已存在：${keyFile}`);
	console.log("如果只是想再打印一次公钥，用 node tools/show-pubkey.mjs");
	process.exit(0);
}

const { publicKey, privateKey } = generateKeyPairSync("ed25519");
const pkcs8 = privateKey.export({ type: "pkcs8", format: "der" });
const pubRaw = publicKey.export({ type: "spki", format: "der" }).subarray(-32);

mkdirSync(dir, { recursive: true });
writeFileSync(keyFile, pkcs8, { mode: 0o600 });

console.log("私钥已写入：", keyFile);
console.log("公钥（粘进 src/license.ts）：");
console.log(Buffer.from(pubRaw).toString("hex"));
