import { describe, expect, it } from "vitest";
import { generateKeyPairSync, sign } from "node:crypto";
import { verifyLicense, licenseState, maskEmail, LICENSE_ENFORCE } from "../src/license";

/* 测试里现造一把钥匙：私钥签名，公钥交给 verifyLicense，不碰真实私钥 */

function makeKeypair() {
	const { privateKey, publicKey } = generateKeyPairSync("ed25519");
	const pubHex = publicKey.export({ type: "spki", format: "der" }).subarray(-32).toString("hex");
	return { privateKey, pubHex };
}

function b64url(buf: Buffer): string {
	return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function issue(privateKey: ReturnType<typeof generateKeyPairSync>["privateKey"], payload: Record<string, unknown>): string {
	const msg = Buffer.from(JSON.stringify(payload), "utf8");
	const sig = sign(null, msg, privateKey);
	return `LB1.${b64url(msg)}.${b64url(sig)}`;
}

const PAYLOAD = { v: 1, e: "zjv8324@163.com", o: "TEST-0001", d: "2026-11-30", m: 2 };

describe("授权码验签", () => {
	it("自己签的码能验过，字段原样解出来", () => {
		const { privateKey, pubHex } = makeKeypair();
		const code = issue(privateKey, PAYLOAD);
		const info = verifyLicense(code, pubHex);
		expect(info).toEqual(PAYLOAD);
	});

	it("别人拿另一把私钥签的码验不过", () => {
		const a = makeKeypair();
		const b = makeKeypair();
		expect(verifyLicense(issue(a.privateKey, PAYLOAD), b.pubHex)).toBeNull();
	});

	it("改了 payload 但签名没换，验不过", () => {
		const { privateKey, pubHex } = makeKeypair();
		const code = issue(privateKey, PAYLOAD);
		const parts = code.split(".");
		const forged = b64url(Buffer.from(JSON.stringify({ ...PAYLOAD, e: "someone@else.com" }), "utf8"));
		expect(verifyLicense(`LB1.${forged}.${parts[2]}`, pubHex)).toBeNull();
	});

	it("空码、乱码、前缀不对都返回 null", () => {
		const { pubHex } = makeKeypair();
		expect(verifyLicense("", pubHex)).toBeNull();
		expect(verifyLicense("   ", pubHex)).toBeNull();
		expect(verifyLicense("随便一串", pubHex)).toBeNull();
		expect(verifyLicense("LB2.aaa.bbb", pubHex)).toBeNull();
		expect(verifyLicense("LB1.aaa", pubHex)).toBeNull();
	});

	it("码前后的空格会自动去掉（从微信复制常带空格）", () => {
		const { privateKey, pubHex } = makeKeypair();
		const info = verifyLicense(`  ${issue(privateKey, PAYLOAD)}  `, pubHex);
		expect(info?.e).toBe(PAYLOAD.e);
	});
});

describe("licenseState", () => {
	it("没码、乱码都不崩，active 跟着模式走", () => {
		const empty = licenseState("");
		const junk = licenseState("这不是码");
		expect(empty.mode).toBe(LICENSE_ENFORCE ? "enforce" : "preview");
		expect(junk.mode).toBe(empty.mode);
		expect(empty.info).toBeNull();
		expect(junk.info).toBeNull();
		if (!LICENSE_ENFORCE) {
			// 预览模式：不拦人
			expect(empty.active).toBe(true);
			expect(junk.active).toBe(true);
		} else {
			expect(empty.active).toBe(false);
			expect(junk.active).toBe(false);
		}
	});
});

describe("maskEmail", () => {
	it("保留前两位和域名，中间打码", () => {
		expect(maskEmail("zjv8324@163.com")).toBe("zj***4@163.com");
		expect(maskEmail("ab@x.com")).toBe("ab***@x.com");
	});
	it("不是邮箱就原样返回", () => {
		expect(maskEmail("nope")).toBe("nope");
	});
});
