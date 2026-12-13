/**
 * 授权校验的空壳 —— 免费版用这份。
 *
 * 免费版没有授权码输入框，`licenseState` 永远是「没码」，`accessState` 永远
 * 「unpaid」。真实实现里那套 base64url + Ed25519 验签在免费版里一行都不会执行，
 * 留着只是白搭 11KB 的 @noble/ed25519 和 sha2。
 *
 * 换成空壳之后，公开仓库里连验签逻辑都没有 —— 想拿免费版去「改一行解锁」，
 * 既没有可解锁的界面，也没有可改的判定。
 *
 * 签名（`export function`）必须和 license.ts 完全一致，否则 tsc 会当场报错。
 */

export const LICENSE_ENFORCE = true;
export const LICENSE_MAJOR = 2;
export const MODULE_SINCE: Record<string, number> = {};
export const REVOKED_EMAILS: string[] = [];

export interface LicensePayload {
	v: number;
	e: string;
	o: string;
	d: string;
	m: number;
	u?: string[];
	p?: string;
}

export const PAID_MODULE_IDS = ["budget", "recur", "service", "goods", "trip"] as const;

export const PRICE_ALL = 6.6;
export const PRICE_PER_MODULE = 2;

export function priceFor(count: number): number {
	return count > 0 ? PRICE_ALL : 0;
}

export interface LicenseState {
	active: boolean;
	info: LicensePayload | null;
	mode: "preview" | "enforce";
	stale: "revoked" | null;
}

export type AccessReason = "preview" | "licensed" | "unpaid" | "outdated" | "revoked";

export interface AccessState {
	allowed: boolean;
	reason: AccessReason;
	info: LicensePayload | null;
	unlocked: "all" | string[];
}

/** 免费版没有码，也就没有「这枚码作不作数」这回事 */
export function staleOf(_info: LicensePayload): "revoked" | null {
	return null;
}

export function moduleSince(_id: string): number {
	return 0;
}

export function verifyLicense(_code: string, _publicKeyHex?: string): LicensePayload | null {
	return null;
}

export function licenseState(_code?: string): LicenseState {
	return { active: false, info: null, mode: "enforce", stale: null };
}

export function unlockedOf(_info: LicensePayload | null): "all" | string[] {
	return [];
}

export function moduleUnlocked(_acc: AccessState, _id: string): boolean {
	return false;
}

export function accessState(_code?: string): AccessState {
	return { allowed: false, reason: "unpaid", info: null, unlocked: [] };
}

export function maskEmail(email: string): string {
	return email;
}

export function licenseOwner(payload: LicensePayload): string {
	return payload.e;
}
