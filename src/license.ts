/**
 * 授权码：离线校验，不联网、不上报。
 *
 * 授权码的格式（三截，用点隔开）：
 *
 *   LB1.<base64url(payload JSON)>.<base64url(签名)>
 *
 * payload 是明文，谁都能解开看；签名保证「这串码确实是我签的」。
 * 插件里只有公钥（下面的 LICENSE_PUBLIC_KEY），私钥在作者自己电脑上
 * （~/.ledgerbook/private.key），所以别人只能验、造不出来。
 *
 * 为什么是 Ed25519 而不是自己拼一串：Ed25519 只有 64 字节签名、纯离线可验、
 * 一段 JS 就能跑（@noble/ed25519，约 5KB），手机上也能用。
 *
 * ⚠️ 现在 LICENSE_ENFORCE = false：还没开卖，验签照跑但谁都不拦（界面上写「预览模式」）。
 * 开卖时把这一行改成 true：真码 → 永久可用，没码 → 7 天试用，试用过了才拦。
 * 这样现在就能把界面、发码、试用整条流程跑通，不用等到开卖那天才第一次测。
 */
import * as ed from "@noble/ed25519";
import { sha512 } from "@noble/hashes/sha2.js";

// noble 的同步验签需要一个 SHA-512 实现，这里挂上纯 JS 版（不依赖 WebCrypto，老版本 Obsidian 也能跑）
ed.hashes.sha512 = sha512;

/** 公钥：私钥在作者机器上，这里只放公钥，改了它等于换一把锁 */
const LICENSE_PUBLIC_KEY = "410b0213b49929dec47af6d79d4a2ab0eb646b4eddb9fe25d35cf41bec6a0d31";

/** 收钱之前先放开；开卖那天改成 true */
export const LICENSE_ENFORCE = false;

export interface LicensePayload {
	/** 格式版本，以后改字段时用来判断 */
	v: number;
	/** 买家邮箱（打码显示，用来对账） */
	e: string;
	/** 订单号或备注，作者自己对账用 */
	o: string;
	/** 签发日期 YYYY-MM-DD */
	d: string;
	/** 授权的大版本号：2 = 2.x 版本内都算数 */
	m: number;
}

export interface LicenseState {
	/** 最终判定：能不能用付费功能 */
	active: boolean;
	/** 验签通过的码里解出来的信息；没验过就是 null */
	info: LicensePayload | null;
	/** preview = 还没开始校验（开发阶段）；enforce = 已在真实校验 */
	mode: "preview" | "enforce";
}

/* ---------------- base64url：不依赖 Buffer，手机端也能跑 ---------------- */

function toBytes(str: string): Uint8Array {
	return new TextEncoder().encode(str);
}

function fromBytes(bytes: Uint8Array): string {
	return new TextDecoder().decode(bytes);
}

function b64urlToBytes(s: string): Uint8Array {
	const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
	const bin = atob(b64);
	const out = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
	return out;
}

function bytesToB64url(bytes: Uint8Array): string {
	let bin = "";
	for (const b of bytes) bin += String.fromCharCode(b);
	return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function hexToBytes(hex: string): Uint8Array {
	const out = new Uint8Array(hex.length / 2);
	for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
	return out;
}

/* ---------------- 校验 ---------------- */

/**
 * 只验签、不判断要不要拦：返回解出来的 payload，或者 null。
 * 第二个参数是为了测试能塞一把临时公钥进来，正常调用不用传。
 */
export function verifyLicense(code: string, publicKeyHex: string = LICENSE_PUBLIC_KEY): LicensePayload | null {
	const raw = (code || "").trim();
	if (!raw) return null;

	const parts = raw.split(".");
	if (parts.length !== 3 || parts[0] !== "LB1") return null;

	try {
		const payloadBytes = b64urlToBytes(parts[1]);
		const sig = b64urlToBytes(parts[2]);
		if (sig.length !== 64) return null;
		if (!ed.verify(sig, payloadBytes, hexToBytes(publicKeyHex))) return null;

		const payload = JSON.parse(fromBytes(payloadBytes)) as LicensePayload;
		if (!payload || payload.v !== 1) return null;
		return payload;
	} catch {
		return null;
	}
}

/**
 * 插件里统一从这里问「现在算不算激活」。
 *
 * 关掉校验时（LICENSE_ENFORCE = false）任何非空码都返回激活 —— 界面能跑通，
 * 但 active 的来源会标成 preview，界面上也写清楚，免得自己都被骗过去。
 */
export function licenseState(code: string | undefined): LicenseState {
	const info = verifyLicense(code || "");
	if (LICENSE_ENFORCE) {
		return { active: Boolean(info), info, mode: "enforce" };
	}
	// 预览模式：还没开始收钱，谁都不拦（界面上会写明，不装成「已付费」）
	return { active: true, info, mode: "preview" };
}

/** 试用天数：装好就能用一周，到期才需要码，免得下载了半天打不开 */
export const TRIAL_DAYS = 7;

export type AccessReason = "preview" | "licensed" | "trial" | "trial-end";

export interface AccessState {
	allowed: boolean;
	/** preview = 还没开始校验；licensed = 有真码；trial = 还在试用期；trial-end = 试用到期 */
	reason: AccessReason;
	info: LicensePayload | null;
	/** 试用还剩几天（最后一天算 1）；已授权或预览模式下是 0 */
	daysLeft: number;
}

/** 试用剩几天；0 表示到期。trialStart 为空或坏掉时按「还没开始」算满额 */
export function trialDaysLeft(trialStart: string | undefined, now: number = Date.now()): number {
	if (!trialStart) return TRIAL_DAYS;
	const start = Date.parse(trialStart);
	if (!Number.isFinite(start)) return TRIAL_DAYS;
	const used = Math.floor((now - start) / 86_400_000);
	if (used < 0) return TRIAL_DAYS;
	return Math.max(0, TRIAL_DAYS - used);
}

/**
 * 插件里真正问「现在能不能用」的地方 —— 授权码优先，其次试用，最后才是拦。
 *
 * 预览模式（还没开卖）一律放行；开卖后：真码 → 永久；没码但在 7 天内 → 试用；
 * 试用过了 → 只画那张提示卡。试用起点由 main.ts 在启用插件时写进 data.json。
 */
export function accessState(
	code: string | undefined,
	trialStart: string | undefined,
	now: number = Date.now()
): AccessState {
	const lic = licenseState(code);
	if (lic.info) return { allowed: true, reason: "licensed", info: lic.info, daysLeft: 0 };
	if (!LICENSE_ENFORCE) return { allowed: true, reason: "preview", info: null, daysLeft: 0 };

	const left = trialDaysLeft(trialStart, now);
	if (left > 0) return { allowed: true, reason: "trial", info: null, daysLeft: left };
	return { allowed: false, reason: "trial-end", info: null, daysLeft: 0 };
}

/** 邮箱打码：zjv8324@163.com → zj***4@163.com，截图上不会暴露买家 */export function maskEmail(email: string): string {
	const at = email.indexOf("@");
	if (at <= 0) return email;
	const name = email.slice(0, at);
	const head = name.slice(0, 2);
	const tail = name.length > 4 ? name.slice(-1) : "";
	return `${head}***${tail}${email.slice(at)}`;
}
