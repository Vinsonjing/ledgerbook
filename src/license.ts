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
 * 已经开卖：LICENSE_ENFORCE = true。真码 → 永久可用，没码 → 7 天试用，试用过了才拦。
 * 需要临时放开（比如排查别人的问题）时把它改回 false 重新构建即可，界面会写「预览模式」。
 */
import * as ed from "@noble/ed25519";
import { sha512 } from "@noble/hashes/sha2.js";

// noble 的同步验签需要一个 SHA-512 实现，这里挂上纯 JS 版（不依赖 WebCrypto，老版本 Obsidian 也能跑）
ed.hashes.sha512 = sha512;

/** 公钥：私钥在作者机器上，这里只放公钥，改了它等于换一把锁 */
const LICENSE_PUBLIC_KEY = "410b0213b49929dec47af6d79d4a2ab0eb646b4eddb9fe25d35cf41bec6a0d31";

/** 收钱之前先放开；开卖那天改成 true */
export const LICENSE_ENFORCE = true;

/**
 * 当前在卖的大版本（新码按它签发）。
 *
 * 注意：**升级大版本不会让老码作废**。老码里记着签发时的 m，
 * 它解锁的是「它那个大版本里已经存在的模块」；新版本新增的模块才需要新码。
 * 这样买家正常更新、拿新功能，不用重新填码。
 */
export const LICENSE_MAJOR = 2;

/**
 * 每个付费模块是从哪个大版本开始卖的。
 *
 * 3.0 要是加一个「账单分析」，就在这里写 analysis: 3 ——
 * 2.x 的码照旧开原来那五个，新模块不亮，也不需要重新填码。
 */
export const MODULE_SINCE: Record<string, number> = {
	budget: 2,
	recur: 2,
	service: 2,
	goods: 2,
	trip: 2
};

/**
 * 拉黑名单：写买家邮箱，大小写不敏感。空数组 = 没人被拉黑。
 *
 * 授权是离线验的，插件不会联网，所以**拉黑只能随版本下发**：
 * 把人加进这里、发一版，他那台机器更新之后才失效。
 * 想在更新之前就断掉，只有一个办法 —— 不再给他新版本。
 */
export const REVOKED_EMAILS: string[] = [];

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
	/**
	 * 这枚码解锁哪几个进阶模块（模块 id，见 PAID_MODULE_IDS）。
	 *
	 * **不写这个字段 = 全部解锁** —— 最早那批「一次买断」的码没有它，
	 * 那些人买的是全套，不能因为改了玩法就把他们的功能收回。
	 */
	u?: string[];
	/**
	 * 码池编号（如 2026-12#007）。
	 *
	 * 预生成的码在签发时还不知道买家是谁，`e` 里只能放占位邮箱。
	 * 有 p 就说明这枚是池码：设置页显示「授权码 #007」，不假装有买家邮箱。
	 * 真买家是谁记在发码台账的 pool 字段里。
	 */
	p?: string;
}

/**
 * 能单独买的进阶模块。
 *
 * 和 modules.ts 里 paid: true 的那五个一一对应，这里另写一份是因为 license.ts
 * 不该依赖界面注册表（它会被 tools/issue-license.mjs 那边的口径照着抄）。
 * 加新付费模块时两边都得改，tests/modules.test.ts 会盯着这件事。
 */
export const PAID_MODULE_IDS = ["budget", "recur", "service", "goods", "trip"] as const;

/** 全包价（元）：一次买断，五个进阶模块全开，不再按模块拆着卖 */
export const PRICE_ALL = 6.6;

/**
 * 单个模块的价格（元）。
 *
 * 2.16 起不再按模块卖 —— 一拆开，用户要在「¥2 解锁订阅值不值」上做一次
 * 比钱更贵的决策。这个常量留着只为两件事：给老买家算「他当时花了多少」、
 * 以及按模块发码的内测口（tools/issue-license.mjs --only）。
 */
export const PRICE_PER_MODULE = 2;

/**
 * 买 n 个模块该多少钱：全包一口价 ¥6.6。
 *
 * 看着像「不管选几个都收全价」，就是这样 —— 选一个也是全开，
 * 与其让用户算「买两个 ¥4 还是直接全包」，不如让他只做一个决定：买不买。
 */
export function priceFor(count: number): number {
	return count > 0 ? PRICE_ALL : 0;
}

export interface LicenseState {
	/** 最终判定：能不能用付费功能 */
	active: boolean;
	/** 验签通过的码里解出来的信息；没验过就是 null */
	info: LicensePayload | null;
	/** preview = 还没开始校验（开发阶段）；enforce = 已在真实校验 */
	mode: "preview" | "enforce";
	/**
	 * 验签过了、但这枚码不该再用：revoked = 这个邮箱被拉黑了（随版本下发）。
	 * 老版本签的码不算过期 —— 它只是打不开后来新增的模块（见 MODULE_SINCE）。
	 */
	stale: "revoked" | null;
}

/** 一枚验签通过的码，当前版本下算不算停用 —— 现在只看拉黑名单 */
export function staleOf(info: LicensePayload): "revoked" | null {
	const who = String(info.e || "").toLowerCase();
	if (who && REVOKED_EMAILS.some((e) => e.toLowerCase() === who)) return "revoked";
	return null;
}

/** 这个模块是从哪个大版本开始的（没登记就当 0：一直都有） */
export function moduleSince(id: string): number {
	return MODULE_SINCE[id] ?? 0;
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
	// 从微信/邮件里复制长串，常带换行、空格、全角空格：这些一律先扔掉再验。
	// base64url 里本来就没有空白字符，扔掉不会改变内容。
	// 另外把输入法打出来的全角 ．－＿ 折回半角，不然一模一样的内容也会验不过。
	const raw = (code || "")
		.replace(/[\s\u3000]+/g, "")
		.replace(/[\uFF0E]/g, ".")
		.replace(/[\uFF0D]/g, "-")
		.replace(/[\uFF3F]/g, "_");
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
	const stale = info ? staleOf(info) : null;
	if (LICENSE_ENFORCE) {
		return { active: Boolean(info) && !stale, info, mode: "enforce", stale };
	}
	// 预览模式：还没开始收钱，谁都不拦（界面上会写明，不装成「已付费」）
	return { active: true, info, mode: "preview", stale };
}

/** 试用天数：装好就能用一周，到期才需要码，免得下载了半天打不开 */
export const TRIAL_DAYS = 7;

export type AccessReason = "preview" | "licensed" | "trial" | "trial-end" | "outdated" | "revoked";

export interface AccessState {
	allowed: boolean;
	/** preview = 还没开始校验；licensed = 有真码；trial = 还在试用期；trial-end = 试用到期 */
	reason: AccessReason;
	info: LicensePayload | null;
	/** 试用还剩几天（最后一天算 1）；已授权或预览模式下是 0 */
	daysLeft: number;
	/**
	 * 哪些进阶模块能用。
	 *
	 * "all" = 全部（试用期、预览模式，以及没写 u 字段的老码）；
	 * 数组 = 只解锁了这几个（单独买的那种）。
	 */
	unlocked: "all" | string[];
}

/**
 * 某一枚码解锁了哪几个模块。
 *
 * 没有 u 字段 = 老码 = 它那个大版本的全套；u 里有不认识的 id 直接忽略
 * （作者手滑写错一个，不该让整枚码作废）；一个都认不出来才算「什么都没买」。
 *
 * 一律按码里的 m 和 MODULE_SINCE 过滤：2.x 的码进 3.0 仍然能用，
 * 只是 3.0 新加的模块不亮 —— 不用重新填码。
 */
export function unlockedOf(info: LicensePayload | null): "all" | string[] {
	if (!info) return [];
	const major = Number(info.m) || 0;
	const known = (id: string) => moduleSince(id) <= major;
	if (!Array.isArray(info.u)) {
		const all = PAID_MODULE_IDS.filter(known);
		if (!all.length) return [];
		// 只有当这枚码覆盖了「现在在卖的全部模块」时才写 all，
		// 否则以后新增的模块会被一并解锁
		const coversNow = all.length === PAID_MODULE_IDS.length && major >= LICENSE_MAJOR;
		return coversNow ? "all" : all;
	}
	const valid = PAID_MODULE_IDS.filter((id) => known(id) && (info.u as string[]).includes(id));
	return valid.length ? valid : [];
}

/** 这个模块现在能不能用。免费模块永远 true（本函数只问付费的） */
export function moduleUnlocked(acc: AccessState, id: string): boolean {
	if (acc.reason === "preview" || acc.reason === "trial") return true;
	if (acc.reason !== "licensed") return false;
	return acc.unlocked === "all" || acc.unlocked.includes(id);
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
	if (lic.info) {
		// 码验过了，但签的是旧大版本、或者这个邮箱被拉黑了：照没码处理，
		// 状态单独标出来，界面才能说清楚「不是没买，是这枚码不作数了」
		if (lic.stale) {
			return { allowed: false, reason: lic.stale, info: lic.info, daysLeft: 0, unlocked: [] };
		}
		const unlocked = unlockedOf(lic.info);
		// 有码但一个模块都没解锁（作者把 u 写空了），等于没用：仍然按没码走，
		// 但状态留 licensed，免得界面说他「没买过」
		const any = unlocked === "all" || unlocked.length > 0;
		return { allowed: any, reason: "licensed", info: lic.info, daysLeft: 0, unlocked };
	}
	if (!LICENSE_ENFORCE) return { allowed: true, reason: "preview", info: null, daysLeft: 0, unlocked: "all" };

	const left = trialDaysLeft(trialStart, now);
	if (left > 0) return { allowed: true, reason: "trial", info: null, daysLeft: left, unlocked: "all" };
	return { allowed: false, reason: "trial-end", info: null, daysLeft: 0, unlocked: [] };
}

/** 邮箱打码：zjv8324@163.com → zj***4@163.com，截图上不会暴露买家 */
export function maskEmail(email: string): string {
	const at = email.indexOf("@");
	if (at <= 0) return email;
	const name = email.slice(0, at);
	const head = name.slice(0, 2);
	const tail = name.length > 4 ? name.slice(-1) : "";
	return `${head}***${tail}${email.slice(at)}`;
}

/**
 * 设置页上「这枚码属于谁」那一行：
 * 池码显示「授权码 2026-12#007」（签发时还没有买家，不能拿占位邮箱糊弄），
 * 一人一码的显示打码邮箱。
 */
export function licenseOwner(payload: LicensePayload): string {
	if (payload.p) return `授权码 ${payload.p}`;
	// 买家标识可能是邮箱，也可能就是小红书的订单号（不问邮箱也能发码）
	return payload.e.includes("@") ? maskEmail(payload.e) : `订单 ${payload.e}`;
}
