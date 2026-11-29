import esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";

const prod = process.argv[2] === "production";

/**
 * 本地构建直接落进 vault 的插件目录；CI 里只写 dist/。
 *
 * 目录名跟着 manifest.id 走 —— 以后改 id 不用再回来改这个路径。
 */
const manifest = JSON.parse(fs.readFileSync("manifest.json", "utf8"));
const OUT = process.env.CI ? "dist" : path.join("D:/AllForOne/.obsidian/plugins", manifest.id);

const ctx = await esbuild.context({
	entryPoints: ["src/main.ts"],
	bundle: true,
	external: ["obsidian", "electron", "@codemirror/state", "@codemirror/view", "@codemirror/language"],
	format: "cjs",
	target: "es2018",
	logLevel: "info",
	sourcemap: prod ? false : "inline",
	treeShaking: true,
	outfile: path.join(OUT, "main.js"),
	minify: prod,
	platform: "browser"
});

await ctx.rebuild();
await ctx.dispose();

fs.mkdirSync(OUT, { recursive: true });
fs.copyFileSync("styles.css", path.join(OUT, "styles.css"));
fs.copyFileSync("manifest.json", path.join(OUT, "manifest.json"));
if (prod) {
	// 发布产物的三件套之外，把许可和说明一起放进 dist，方便手动安装的人
	fs.copyFileSync("LICENSE", path.join(OUT, "LICENSE"));
}

console.log(prod ? "构建完成（production）" : "构建完成（dev）", "→", OUT);
