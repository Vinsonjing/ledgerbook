import { describe, expect, it } from "vitest";
import { createPrivateKey, sign } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { accessState, licenseState, moduleUnlocked, verifyLicense } from "../src/license";

/**
 * 用「真私钥」签一张码，看插件里内联的真公钥认不认。
 *
 * 别的测试都是现造钥匙自查，验不出「公钥私钥配错对」这种灾难 ——
 * 那种情况所有测试都能过，但买家拿到的码一个都激活不了。
 * 私钥只在我自己电脑上（~/.ledgerbook/private.key），没有就跳过，CI 不受影响。
 */

const KEY_FILE = join(homedir(), ".ledgerbook", "private.key");
const HAS_KEY = existsSync(KEY_FILE);

function b64url(buf: Buffer): string {
	return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function issueReal(payload: Record<string, unknown>, keyFile = KEY_FILE): string {
	const pem = readFileSync(keyFile);
	const key = createPrivateKey({ key: pem, format: "der", type: "pkcs8" });
	const msg = Buffer.from(JSON.stringify(payload), "utf8");
	return `LB1.${b64url(msg)}.${b64url(sign(null, msg, key))}`;
}

const PAYLOAD = { v: 1, e: "real-key-test@example.com", o: "SELFTEST-0001", d: "2026-12-01", m: 2 };

describe.skipIf(!HAS_KEY)("真私钥 ↔ 插件公钥 配对", () => {
	it("真私钥签出来的码，插件默认公钥能验过", () => {
		const info = verifyLicense(issueReal(PAYLOAD));
		expect(info).toEqual(PAYLOAD);
	});

	it("真私钥签的「单品码」只点亮买过的那一个模块", () => {
		const code = issueReal({ ...PAYLOAD, o: "SELFTEST-ONLY", u: ["goods"] });
		const st = accessState(code, undefined);
		expect(st.reason).toBe("licensed");
		expect(st.unlocked).toEqual(["goods"]);
		expect(moduleUnlocked(st, "goods")).toBe(true);
		expect(moduleUnlocked(st, "budget")).toBe(false);
		expect(moduleUnlocked(st, "trip")).toBe(false);
	});

	it("老码（没有 u 字段）仍然是全套 —— 早买的人不能被改规则收回功能", () => {
		const st = accessState(issueReal(PAYLOAD), undefined);
		expect(st.unlocked).toBe("all");
		for (const id of ["budget", "recur", "service", "goods", "trip"]) {
			expect(moduleUnlocked(st, id)).toBe(true);
		}
	});
	it("真码能解锁：有码时不管试用有没有过期都放行", () => {
		const longAgo = new Date(Date.now() - 60 * 86_400_000).toISOString();
		const st = accessState(issueReal(PAYLOAD), longAgo);
		expect(st.allowed).toBe(true);
		expect(st.reason).toBe("licensed");
		expect(st.info?.e).toBe(PAYLOAD.e);
		expect(st.daysLeft).toBe(0);
		expect(licenseState(issueReal(PAYLOAD)).active).toBe(true);
	});

	it("真码被改一位就作废", () => {
		const code = issueReal(PAYLOAD);
		const parts = code.split(".");
		const bad = `${parts[0]}.${parts[1]}.${parts[2].slice(0, -1)}${parts[2].slice(-1) === "A" ? "B" : "A"}`;
		expect(verifyLicense(bad)).toBeNull();
		// 试用早就过期 + 码是坏的 → 拦住；trialStart 为空时按「还没开始试用」放行，见下一组测试
		const expired = new Date(Date.now() - 30 * 86_400_000).toISOString();
		expect(accessState(bad, expired).reason).toBe("trial-end");
	});

	it("把真码的 payload 改了（签名不动）验不过 —— 改邮箱骗不了", () => {
		const code = issueReal(PAYLOAD);
		const parts = code.split(".");
		const forged = Buffer.from(JSON.stringify({ ...PAYLOAD, e: "someone@else.com" }), "utf8");
		expect(verifyLicense(`${parts[0]}.${b64url(forged)}.${parts[2]}`)).toBeNull();
	});

	it("随手编一串码不给解锁", () => {
		for (const junk of ["", "   ", "LB1", "LB1.abc.def", "LB2.abc.def", "随便乱打的一串"]) {
			expect(licenseState(junk).active).toBe(false);
		}
	});
});

describe("试用期与拦截口径", () => {
	const day = 86_400_000;

	it("刚装上是 7 天试用，放行", () => {
		const st = accessState(undefined, new Date().toISOString());
		expect(st.allowed).toBe(true);
		expect(st.reason).toBe("trial");
		expect(st.daysLeft).toBe(7);
	});

	it("第 6 天还剩 1 天，第 7 天整到期，第 8 天该拦了", () => {
		const start = new Date().toISOString();
		expect(accessState(undefined, start, Date.now() + 6 * day).daysLeft).toBe(1);
		expect(accessState(undefined, start, Date.now() + 7 * day).allowed).toBe(false);
		expect(accessState(undefined, start, Date.now() + 7 * day).reason).toBe("trial-end");
	});

	it("trialStart 是空的或者坏掉，按还有试用算，别把人直接锁外面", () => {
		expect(accessState(undefined, undefined).allowed).toBe(true);
		expect(accessState(undefined, "不是日期").allowed).toBe(true);
	});

	it("没码 + 试用过期 = 只有一个空码能救", () => {
		const st = accessState(undefined, new Date(Date.now() - 30 * day).toISOString());
		expect(st.allowed).toBe(false);
		expect(st.info).toBeNull();
	});
});
