import "./shim";
import { readFileSync } from "fs";
import { LedgerStore } from "../src/store";

const path = process.argv[2];
const disk = readFileSync(path, "utf8");
const fakePlugin = { settings: { dataPath: "Life/记账/账本.md" } } as any;

function makeApp(opts: { indexed: boolean; raw: string; onWrite?: (s: string) => void }) {
	const written: string[] = [];
	return {
		written,
		app: {
			vault: {
				adapter: {
					exists: async () => !(opts as any).hide,
					read: async () => opts.raw,
					write: async (_p: string, s: string) => {
						written.push(s);
						opts.onWrite?.(s);
					}
				},
				// indexed=false 模拟「启动初期 vault 还没索引到这个文件」
				getAbstractFileByPath: () => null,
				create: async () => {
					throw new Error("File already exists.");
				},
				modify: async () => {}
			}
		}
	};
}

async function run(name: string, raw: string) {
	const { app, written } = makeApp({ indexed: false, raw });
	const store = new LedgerStore(app as any, fakePlugin);
	await store.load();
	console.log(`${name}: entries=${store.data.entries.length} 写盘次数=${written.length} 写盘字节=${written[0]?.length ?? 0}`);
	return { store, written };
}

async function main(){
const a = await run("正常账本（vault 未索引）", disk);
console.log("  行数(新格式):", a.written[0] ? a.written[0].split("\n").length : "未写盘");

const b = await run("文件损坏", "这不是 json {{{");
console.log("  是否覆盖了原文件:", b.written.length > 0 ? "是（危险）" : "否（正确）");

const c = await run("空文件", "");
console.log("  是否新建:", c.written.length > 0 ? "是（正确）" : "否");

// 未 load 就写盘 → 应该被拦住
const e = makeApp({ indexed: false, raw: disk, hide: true });
const s3 = new LedgerStore(e.app as any, fakePlugin);
await s3.load();
console.log(`读不到文件: entries=${s3.data.entries.length} 写盘次数=${e.written.length}（应为 0，绝不能写空账本）`);

const d = makeApp({ indexed: false, raw: disk });
const s2 = new LedgerStore(d.app as any, {} as any);
s2.setBudget("2026-11", 100);
console.log(`未载入就写盘: 写盘次数=${d.written.length}（应为 0）`);
}
void main();
