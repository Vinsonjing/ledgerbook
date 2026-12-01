/**
 * 发码（命令行版）：给一个买家签一个授权码，一人一码。
 *
 *   # 全套（五个进阶模块，¥10）
 *   node tools/issue-license.mjs --email zjv8324@163.com --order 20261130001
 *
 *   # 只买一个（¥2）
 *   node tools/issue-license.mjs --email a@b.com --order 微信1129 --only goods
 *
 *   # 补买：只要写这次新买的，脚本会自动把他之前买过的并进来（订单台账在
 *   #   ~/.ledgerbook/orders.jsonl，按邮箱查）
 *   node tools/issue-license.mjs --email a@b.com --order 微信1205 --only budget
 *   → 新码 = 之前买的 + budget，让他覆盖旧码即可
 *
 * 模块 id：budget 预算 / recur 订阅与储值卡 / service 大件摊销 /
 *          goods 物品比价 / trip 出差报销
 *
 * 私钥从 ~/.ledgerbook/private.key 读（由 tools/gen-keys.mjs 生成），
 * 只在你这台机器上，不会进仓库、不会进插件。
 *
 * 不想记命令就用可视化发码台：双击 tools/发码台.cmd
 */
import { LABEL, PAID, appendOrder, hasKey, keyFile, merge, ownedBy, priceOf, signCode } from "./license-core.mjs";

const args = process.argv.slice(2);
const get = (name) => {
	const i = args.indexOf(`--${name}`);
	return i >= 0 ? args[i + 1] : undefined;
};

const email = get("email");
const order = get("order") || "";
const major = Number(get("major") || 2);
const date = get("date") || new Date().toISOString().slice(0, 10);
const onlyRaw = get("only");

if (!email || !email.includes("@")) {
	console.error(
		"用法：node tools/issue-license.mjs --email <买家邮箱> [--order <订单号>] [--only budget,goods] [--major 2] [--date 2026-11-30]"
	);
	console.error(`模块 id：${PAID.join(" / ")}`);
	process.exit(1);
}

if (!hasKey()) {
	console.error(`没找到私钥：${keyFile()}\n先跑一次：node tools/gen-keys.mjs`);
	process.exit(1);
}

// 这次新买的；不写 --only = 全套
let buying;
try {
	buying = onlyRaw ? onlyRaw.split(",") : [];
} catch {
	buying = [];
}

let result;
let charge = 0;
let owned = [];
let fresh = [];
try {
	// 把以前买过的并进来：补买才不用你去翻聊天记录
	owned = ownedBy(email);
	const full = !onlyRaw;
	const modules = full ? PAID : merge(owned, buying);
	result = signCode({ email, order, date, major, modules }, keyFile());

	// 这一单该收多少：只算「这次新买、以前没有」的那几个，¥2 一个
	fresh = full ? PAID.filter((m) => !owned.includes(m)) : buying.filter((m) => !owned.includes(m));
	charge = priceOf(fresh);

	console.log("");
	console.log("买家：", result.payload.e);
	console.log("订单：", result.payload.o || "(未填)");
	console.log("签发：", result.payload.d, "· 大版本", result.payload.m);
	if (full) {
		console.log("内容：", `全套五个模块（¥${priceOf(PAID)}）`);
	} else {
		console.log("本次新买：", buying.map((m) => LABEL[m] || m).join("、") || "(没写)");
		if (owned.length) console.log("之前买过：", owned.map((m) => LABEL[m]).join("、"), "（已自动并入新码）");
		console.log("码里包含：", modules.map((m) => LABEL[m]).join("、"), `（共 ${modules.length} 个）`);
	}
	if (owned.length) {
		console.log("这一单收：", fresh.length ? `¥${charge}（新增 ${fresh.length} 个）` : "¥0 —— 他已经全买过了，别再收钱");
	} else {
		console.log("这一单收：", `¥${charge}`);
	}
	console.log("");
	console.log("授权码（整串复制给买家，别换行）：");
	console.log(result.code);
	console.log("");
} catch (err) {
	console.error(err.message);
	process.exit(1);
}

appendOrder({
	at: new Date().toISOString(),
	email: result.payload.e,
	order: result.payload.o,
	modules: result.modules,
	price: charge,
	codeTail: result.code.slice(-8)
});
