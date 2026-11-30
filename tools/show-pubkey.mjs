/**
 * 把私钥对应的公钥打印出来（换机器、或者怀疑公钥贴错了时用）。
 *
 *   node tools/show-pubkey.mjs
 */
import { createPrivateKey, createPublicKey } from "node:crypto";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const keyFile = join(homedir(), ".ledgerbook", "private.key");
let pem;
try {
	pem = readFileSync(keyFile);
} catch {
	console.error(`没找到私钥：${keyFile}`);
	process.exit(1);
}

const pub = createPublicKey(createPrivateKey({ key: pem, format: "der", type: "pkcs8" }));
const raw = pub.export({ type: "spki", format: "der" }).subarray(-32);
console.log("公钥（src/license.ts 里的 LICENSE_PUBLIC_KEY 应该是这一串）：");
console.log(Buffer.from(raw).toString("hex"));
