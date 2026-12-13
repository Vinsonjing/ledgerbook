import esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import JavaScriptObfuscator from "javascript-obfuscator";

const prod = process.argv[2] === "production";

/**
 * 个人版：带「按活跃天」这个基准（分母来自生活日志插件）。
 *
 *   node build.mjs production              公开版 —— 按活跃天整个不存在
 *   node build.mjs production --personal   个人版 —— 原样保留，只给我自己用
 *
 * 发行版绝不能是个人版打的，所以这里刻意没有「默认开」的写法。
 */
const personal = process.argv.includes("--personal");

/**
 * 商店版：不混淆。
 *
 * Obsidian 的开发者政策把「混淆代码以隐藏用途」列为不允许 ——
 * 要进官方目录就得交一份可读的 main.js。混淆只留给站外分发（小红书/网盘/自己的更新源）。
 * 所以发布有两种：
 *   node build.mjs production            站外版（混淆）
 *   node build.mjs production --store    商店版（可读，供 community 审核）
 */
const store = process.argv.includes("--store");

/**
 * 三份产物，三个 id —— 谁也不顶掉谁：
 *
 *   --lite        id=ledgerbook           免费版，市场 / 公开仓库只发这份
 *   （默认）       id=ledgerbook-full      完整版，网盘发买家，不进市场
 *   --personal    id=ledgerbook-personal   自己用（完整版 + 按活跃天）
 *
 * id 分开是因为市场更新会把同 id 的包整个换成它那份 —— 共用一个 id 就等于
 * 每次市场一更新，买家手里的完整版被打回免费版，得重新找安装包。
 *
 * 换 id 不丢数据：账本在 vault 的 md 文件里，路径写死在设置里，跟插件目录无关。
 * 只有 data.json 那点设置要搬一次，完整版首次启动会自己从免费版那里抄过来。
 */
const lite = process.argv.includes("--lite");

const EDITION = personal ? "personal" : lite ? "lite" : "pro";
const PLUGIN_ID = { lite: "ledgerbook", pro: "ledgerbook-full", personal: "ledgerbook-personal" }[EDITION];
const PLUGIN_NAME = { lite: "Ledgerbook", pro: "Ledgerbook Pro", personal: "Ledgerbook Personal" }[EDITION];

/**
 * 混淆只给站外那份用，得显式点名：
 *   node build.mjs production --obf     站外版（混淆，客服端热门路径但不进目录）
 *   node build.mjs production           发布版（可读，npm run build 的默认）
 * 默认不混淆是为了让审核那边「从源码构建」的结果和 Release 里那份逐字节对得上。
 */
const obf = process.argv.includes("--obf");

/**
 * 本地构建直接落进 vault 的插件目录；CI 里只写 dist/。
 *
 * 目录名跟着 PLUGIN_ID 走 —— 三份产物互不覆盖，vault 里可以同时躺着
 * ledgerbook / ledgerbook-full 两个目录（只是别同时启用）。
 */
// lite 不该往 vault 里落 —— 那会把他正用着的完整版顶掉。
// 显式给 LB_OUT 才照办，否则固定进 dist/build-lite。
const OUT = process.env.CI
	? "dist"
	: process.env.LB_OUT || (lite ? path.join("dist", "build-lite") : path.join("D:/AllForOne/.obsidian/plugins", PLUGIN_ID));

/**
 * lite 构建时把 `advanced` 这个入口整个换成空壳（src/advanced-lite.ts）。
 *
 * 所有付费界面都只从这个入口进（见 src/advanced/index.ts 的说明），所以一条
 * 解析规则就够了：正则把 `./advanced`、`../advanced` 统统指向空壳，那 11 个
 * 实现文件和它们的依赖一个字节都不进包。
 *
 * 公开仓库里这份空壳就是源码本身 —— 那边连实现文件都没有。
 */
const liteStrip = {
	name: "lite-strip",
	setup(build) {
		build.onResolve({ filter: /^(\.{1,2}\/)+advanced$/ }, () => ({ path: path.resolve("src", "advanced-lite.ts") }));
		// 免费版没有授权码，验签逻辑整段换成空壳：连带 @noble/ed25519 / sha2 一起摇掉
		build.onResolve({ filter: /^(\.{1,2}\/)+license$/ }, () => ({ path: path.resolve("src", "license-lite.ts") }));
	}
};

const ctx = await esbuild.context({
	entryPoints: ["src/main.ts"],
	bundle: true,
	plugins: lite ? [liteStrip] : [],
	external: ["obsidian", "electron", "@codemirror/state", "@codemirror/view", "@codemirror/language"],
	format: "cjs",
	target: "es2018",
	logLevel: "info",
	sourcemap: prod ? false : "inline",
	treeShaking: true,
	outfile: path.join(OUT, "main.js"),
	minify: prod,
	platform: "browser",
	// 个人版开关：PERSONAL 常量在这里被换成字面量，另一边的分支整段摇掉
	define: { __LB_PERSONAL__: personal ? "true" : "false", __LB_LITE__: lite ? "true" : "false" }
});

await ctx.rebuild();
await ctx.dispose();

/**
 * 发布版加一层混淆：只为了让「改一行解锁」变成「得先逆向」。
 *
 * 离线授权挡不住真正的逆向 —— 这里做的不是上锁，是把价格 6.6 的东西
 * 变成「破解要花的时间比付钱还多」。
 *
 * 个人版不混淆：自己还要看日志、对行号。
 * 混淆坏了很难查，所以保留 src 可读 + 只有 prod 走这条。
 */
async function harden(file) {
	const before = fs.readFileSync(file, "utf8");
	const t0 = Date.now();
	const out = JavaScriptObfuscator.obfuscate(before, {
		target: "browser",
		compact: true,
		identifierNamesGenerator: "hexadecimal",
		// 字符串全打散、base64 编码：搜 "LB1"、搜界面文案都搜不到
		stringArray: true,
		stringArrayThreshold: 0.6,
		stringArrayEncoding: ["base64"],
		stringArrayRotate: true,
		stringArrayShuffle: true,
		splitStrings: false,
		// 控制流平坦化：这一项最费时间也最挡人，阈值压到 0.25 换构建速度和体积
		controlFlowFlattening: true,
		controlFlowFlatteningThreshold: 0.25,
		deadCodeInjection: false,
		numbersToExpressions: true,
		simplify: true,
		// 自我防御会让代码无法格式化，出问题没法查，先不开
		selfDefending: false,
		disableConsoleOutput: false
	}).getObfuscatedCode();
	fs.writeFileSync(file, out, "utf8");
	console.log(
		`混淆 ${(before.length / 1024).toFixed(0)}KB → ${(out.length / 1024).toFixed(0)}KB，${Date.now() - t0}ms`
	);
}

if (prod && !personal && obf) await harden(path.join(OUT, "main.js"));

/**
 * manifest 按产物改 id / name —— 源文件那份是免费版的（市场只认它），
 * 完整版和个人版在写出时替换，仓库里不用维护三份 manifest.json。
 */
function writeManifest(dir) {
	const m = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
	m.id = PLUGIN_ID;
	m.name = PLUGIN_NAME;
	fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(m, null, 2) + "\n", "utf8");
}

fs.mkdirSync(OUT, { recursive: true });
fs.copyFileSync("styles.css", path.join(OUT, "styles.css"));
writeManifest(OUT);
if (prod) {
	// 发布产物的三件套之外，把许可和说明一起放进 dist，方便手动安装的人
	fs.copyFileSync("LICENSE", path.join(OUT, "LICENSE"));
}

/*
 * 个人版和公开版在同一个 vault 目录里只能待一个，所以这里做两件事：
 * 1. 个人版落一个标记文件 —— 打包时看见它就说明拿错了，别把按活跃天发给别人
 * 2. production 构建另存一份到 dist/build-public / dist/build-personal，打包只从这儿取
 */
const MARK = path.join(OUT, ".personal-build");
if (personal) {
	fs.writeFileSync(
		MARK,
		"这是个人版构建：含「按活跃天」（分母来自生活日志插件）。\n打包发给别人要用 dist/build-public 里那份公开版。\n"
	);
} else {
	if (fs.existsSync(MARK)) {
		console.warn(
			"！注意：这个目录刚才是个人版构建，现在被公开版覆盖了 ——\n" +
				"  按活跃天和训练打卡的联动一起没了。要留着自己用，跑 npm run build:personal 再装回来。"
		);
	}
	fs.rmSync(MARK, { force: true });
}
if (prod) {
	const snap = path.join("dist", personal ? "build-personal" : lite ? "build-lite" : obf ? "build-public" : "build-pro");
	fs.mkdirSync(snap, { recursive: true });
	for (const f of ["main.js", "styles.css", "manifest.json", "LICENSE"]) {
		fs.copyFileSync(path.join(OUT, f), path.join(snap, f));
	}
}

console.log(
	(prod ? "构建完成（production）" : "构建完成（dev）") +
		(personal
			? " · 个人版（含按活跃天）"
			: lite
				? " · 免费版 lite（无进阶模块、无授权区）"
				: obf
					? " · 完整版（混淆，仅网盘）"
					: " · 完整版（未混淆）") +
		` · id=${PLUGIN_ID}`,
	"→",
	OUT
);
