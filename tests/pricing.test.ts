import { describe, expect, it } from "vitest";
import { generateKeyPairSync, sign } from "node:crypto";
import {
	PAID_MODULE_IDS,
	PRICE_ALL,
	PRICE_PER_MODULE,
	accessState,
	moduleUnlocked,
	priceFor,
	unlockedOf,
	verifyLicense
} from "../src/license";
import { MODULES } from "../src/modules";

/**
 * 分开卖：单个 ¥2，五个合起来封顶 ¥10。
 *
 * 这里锁三件事：
 * 1. 一枚码只点亮它写着的模块，别的一概不给；
 * 2. 没有 u 字段的老码 = 全套（改玩法不能把早买的人的功能收回）；
 * 3. 价格口径：2、4、6、8、10，第五个不加价（否则五个加起来 10 正好，但买四个再补一个就得拦住）。
 */

function makeKeypair() {
	const { privateKey, publicKey } = generateKeyPairSync("ed25519");
	const pubHex = publicKey.export({ type: "spki", format: "der" }).subarray(-32).toString("hex");
	return { privateKey, pubHex };
}

function b64url(buf: Buffer): string {
	return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const KEYS = makeKeypair();

function issue(payload: Record<string, unknown>, withSignature = true): string {
	const msg = Buffer.from(JSON.stringify(payload), "utf8");
	// 这些用例都拿测试钥匙自签，所以要让 accessState 用内置公钥时能过，
	// 只能反过来验：先验签拿到 payload，再用 unlockedOf 判模块
	const sig = withSignature ? sign(null, msg, KEYS.privateKey) : Buffer.alloc(64);
	return `LB1.${b64url(msg)}.${b64url(sig)}`;
}

const BASE = { v: 1, e: "buyer@example.com", o: "ORDER-1", d: "2026-12-01", m: 2 };

describe("按模块收费", () => {
	it("价格：¥2 一个，封顶 ¥10", () => {
		expect(PRICE_PER_MODULE).toBe(2);
		expect(PRICE_ALL).toBe(10);
		expect([0, 1, 2, 3, 4, 5].map(priceFor)).toEqual([0, 2, 4, 6, 8, 10]);
		// 买超过五个（理论上不会发生）也不会更贵
		expect(priceFor(9)).toBe(PRICE_ALL);
	});

	it("付费模块清单和模块登记表对齐 —— 两边少一个就是钱对不上", () => {
		const paidInTable = MODULES.filter((m) => m.paid).map((m) => m.id).sort();
		expect(paidInTable).toEqual([...PAID_MODULE_IDS].sort());
	});

	it("u: [\"goods\"] 只解锁物品比价，其他四个仍然锁着", () => {
		const info = verifyLicense(issue({ ...BASE, u: ["goods"] }), KEYS.pubHex)!;
		expect(unlockedOf(info)).toEqual(["goods"]);
		const st = { ...accessState("", undefined), reason: "licensed" as const, allowed: true, info, unlocked: unlockedOf(info) };
		expect(moduleUnlocked(st, "goods")).toBe(true);
		for (const id of ["budget", "recur", "service", "trip"]) expect(moduleUnlocked(st, id)).toBe(false);
	});

	it("没有 u 字段 = 全套（老码兼容）", () => {
		const info = verifyLicense(issue(BASE), KEYS.pubHex)!;
		expect(unlockedOf(info)).toBe("all");
	});

	it("u 里混进不认识的 id：忽略它，认得的那几个照样生效", () => {
		const info = verifyLicense(issue({ ...BASE, u: ["goods", "nonsense"] }), KEYS.pubHex)!;
		expect(unlockedOf(info)).toEqual(["goods"]);
	});

	it("u 全是乱写的：等于什么都没买，不会误开全套", () => {
		const info = verifyLicense(issue({ ...BASE, u: ["nope"] }), KEYS.pubHex)!;
		expect(unlockedOf(info)).toEqual([]);
		const st = accessState(issue({ ...BASE, u: ["nope"] }), undefined);
		// 内置公钥验不过测试钥匙，所以这里只验「空清单」这条口径
		expect(unlockedOf(info)).toHaveLength(0);
		expect(st.reason).not.toBe("licensed");
	});

	it("试用期内五个模块都算解锁，到期后一个都不算", () => {
		const trial = accessState("", new Date().toISOString());
		for (const id of PAID_MODULE_IDS) expect(moduleUnlocked(trial, id)).toBe(true);

		const ended = accessState("", new Date(Date.now() - 30 * 86_400_000).toISOString());
		for (const id of PAID_MODULE_IDS) expect(moduleUnlocked(ended, id)).toBe(false);
	});
});
