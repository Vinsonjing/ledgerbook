/**
 * 冒烟：把 dist/build-public/main.js 在 node 里 require 一遍。
 * obsidian API 全部用一个「什么都能点」的 Proxy 顶掉 —— 只验证混淆后的包
 * 还能被解析、加载、导出插件类，不验证业务行为（那由 vitest 管）。
 */
const Module = require("module");
const path = require("path");

const stub = new Proxy(function () {}, {
	get: (_t, k) => {
		if (k === "toString") return () => "[stub]";
		return stub;
	},
	apply: () => stub,
	construct: () => stub
});

const origLoad = Module._load;
Module._load = function (request, ...rest) {
	if (request === "obsidian") return stub;
	return origLoad.call(this, request, ...rest);
};

const file = path.join(__dirname, "..", "dist", "build-public", "main.js");
const started = Date.now();
const mod = require(file);
const Plugin = mod && (mod.default || mod);
console.log("加载耗时", Date.now() - started, "ms");
console.log("导出的类型", typeof Plugin);
if (typeof Plugin !== "function") {
	console.error("FAIL：导出的不是插件类");
	process.exit(1);
}
console.log("OK");
