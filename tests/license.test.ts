import { describe, expect, it } from "vitest";
import { generateKeyPairSync, sign } from "node:crypto";
import { verifyLicense, licenseState, maskEmail, licenseOwner, staleOf, unlockedOf, MODULE_SINCE, PAID_MODULE_IDS as PAID, LICENSE_ENFORCE, LICENSE_MAJOR, REVOKED_EMAILS, trialDaysLeft, accessState, TRIAL_DAYS } from "../src/license";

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

	it("从微信粘过来带了换行和空格，照样验得过", () => {
		const { privateKey, pubHex } = makeKeypair();
		const code = issue(privateKey, PAYLOAD);
		// 微信/邮件复制一条 200 字的串，几乎一定会被折断
		const broken = code.slice(0, 40) + "\n" + code.slice(40, 90) + " \u3000" + code.slice(90);
		expect(verifyLicense(broken, pubHex)?.e).toBe(PAYLOAD.e);
	});

	it("全角句点/连字符也认（输入法打出来的那种）", () => {
		const { privateKey, pubHex } = makeKeypair();
		const code = issue(privateKey, PAYLOAD);
		const wide = code.replace(/\./g, "\uFF0E").replace(/-/g, "\uFF0D");
		expect(verifyLicense(wide, pubHex)?.e).toBe(PAYLOAD.e);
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

describe("staleOf —— 只有拉黑会让码停用", () => {
	const base = { v: 1, e: "a@b.com", o: "X", d: "2026-12-01", m: 2 };
	it("老大版本的码不作废（新模块不亮，人不用重填）", () => {
		expect(staleOf({ ...base, m: 1 })).toBeNull();
	});
	it("拉黑名单里的邮箱算停用，大小写不影响", () => {
		REVOKED_EMAILS.push("a@b.com");
		try {
			expect(staleOf({ ...base, e: "A@B.com" })).toBe("revoked");
		} finally {
			REVOKED_EMAILS.pop();
		}
		expect(staleOf(base)).toBeNull();
	});
});

describe("unlockedOf —— 更新不重填码，新模块才要新码", () => {
	const full = { v: 1, e: "a@b.com", o: "X", d: "2026-12-01", m: 2 };
	it("当前大版本的全包码 = 全部", () => {
		expect(unlockedOf(full)).toBe("all");
	});
	it("假装 3.0 新加了一个模块：2.x 的码照旧开原来五个，新模块不亮", () => {
		// 模拟「3.0 加了第六个付费模块」
		(PAID as unknown as string[]).push("analysis");
		MODULE_SINCE.analysis = 3;
		try {
			const got = unlockedOf(full);
			expect(got).not.toBe("all");
			expect(got).toHaveLength(5);
			expect(got).not.toContain("analysis");
		} finally {
			(PAID as unknown as string[]).pop();
			delete MODULE_SINCE.analysis;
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

describe("licenseOwner —— 池码不假装有买家邮箱", () => {
	it("一人一码的显示打码邮箱", () => {
		expect(licenseOwner({ v: 1, e: "zjv8324@163.com", o: "X", d: "2026-12-01", m: 2 })).toBe("zj***4@163.com");
	});
	it("预生成的池码显示编号", () => {
		// 池码签发时还不知道买家是谁，e 只是占位 —— 别把它当邮箱显示
		const poolCode = { v: 1, e: "buyer007@ledgerbook.app", o: "2026-12-007", d: "2026-12-01", m: 2, p: "2026-12#007" };
		expect(licenseOwner(poolCode)).toBe("授权码 2026-12#007");
	});
	it("填的是订单号就显示「订单 …」", () => {
		// 小红书后台看得到订单号，不必再私信问买家要邮箱
		expect(licenseOwner({ v: 1, e: "P12345678901", o: "XHS-1201", d: "2026-12-01", m: 2 })).toBe("订单 P12345678901");
	});
	it("池码照样能验签，p 字段不破坏格式", () => {
		const { privateKey, pubHex } = makeKeypair();
		const payload = { v: 1, e: "buyer007@ledgerbook.app", o: "2026-12-007", d: "2026-12-01", m: 2, p: "2026-12#007" };
		const info = verifyLicense(issue(privateKey, payload), pubHex);
		expect(info?.p).toBe("2026-12#007");
	});
});

describe("trialDaysLeft —— 7 天怎么数", () => {
	const DAY = 86_400_000;
	const t0 = Date.parse("2026-11-30T10:00:00Z");

	it("没记过起点、或者起点坏了，都按满额算", () => {
		expect(trialDaysLeft(undefined, t0)).toBe(TRIAL_DAYS);
		expect(trialDaysLeft("", t0)).toBe(TRIAL_DAYS);
		expect(trialDaysLeft("不是日期", t0)).toBe(TRIAL_DAYS);
	});

	it("刚装上就是 7 天，过了三天半还剩 4 天", () => {
		expect(trialDaysLeft(new Date(t0).toISOString(), t0)).toBe(7);
		expect(trialDaysLeft(new Date(t0 - 3.5 * DAY).toISOString(), t0)).toBe(4);
	});

	it("满 7 天当天就是 0，之后一直是 0，不会变负数", () => {
		expect(trialDaysLeft(new Date(t0 - 7 * DAY).toISOString(), t0)).toBe(0);
		expect(trialDaysLeft(new Date(t0 - 30 * DAY).toISOString(), t0)).toBe(0);
	});

	it("时钟被往回调（起点在未来）也不给白送时间，按满额算", () => {
		expect(trialDaysLeft(new Date(t0 + 5 * DAY).toISOString(), t0)).toBe(7);
	});
});

describe("accessState —— 授权码优先，其次试用", () => {
	it("预览模式下谁都放行，reason 标 preview", () => {
		const st = accessState("", undefined);
		expect(st.allowed).toBe(true);
		if (!LICENSE_ENFORCE) expect(st.reason).toBe("preview");
	});

	it("没码也没有试用起点时，开卖后会落在试用里而不是直接锁死", () => {
		const st = accessState("", undefined);
		if (LICENSE_ENFORCE) {
			expect(st.reason).toBe("trial");
			expect(st.daysLeft).toBe(TRIAL_DAYS);
			expect(st.allowed).toBe(true);
		}
	});

	it("有真码就是 licensed，和试用无关", () => {
		const { privateKey, pubHex } = makeKeypair();
		// accessState 用内置公钥，这里只能验证「码无效时不冒充 licensed」
		const junk = accessState("LB1.bad.bad", new Date().toISOString());
		expect(junk.reason).not.toBe("licensed");
		expect(verifyLicense(issue(privateKey, PAYLOAD), pubHex)?.e).toBe(PAYLOAD.e);
	});
});
