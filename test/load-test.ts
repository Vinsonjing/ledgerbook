import "./shim";
import { readFileSync } from "fs";
import { LedgerStore } from "../src/store";

// 只验证「读进来能不能解析 / 迁移」，不碰 DOM
const raw = readFileSync(process.argv[2], "utf8");
console.log("文件字节:", raw.length, "行数:", raw.split("\n").length);

const store = new LedgerStore({} as any, {} as any);

const parsed = store.parseContent(raw);
console.log("parseContent:", parsed ? "ok" : "null");
if (!parsed) process.exit(1);
console.log("  entries:", parsed.entries.length, "categories:", parsed.categories.length, "version:", parsed.version);

try {
  const t0 = Date.now();
  const m = store.migrate(parsed);
  (store as any).data = m;
  console.log("migrate: ok, 耗时", Date.now() - t0, "ms");
  console.log("  entries:", m.entries.length, "categories:", m.categories.length);
  const kinds: Record<string, number> = {};
  m.entries.forEach((e) => (kinds[e.kind] = (kinds[e.kind] || 0) + 1));
  console.log("  kind:", kinds);
  console.log("  2026-11:", m.entries.filter((e) => e.month === "2026-11").length);
  const basisCount: Record<string, number> = {};
  m.services.forEach((s) => (basisCount[s.basis] = (basisCount[s.basis] || 0) + 1));
  console.log("  大物基准:", basisCount, "｜有区间的:", m.services.filter((s) => s.periods.length).length);
  console.log("  运动项目:", m.activities.length, "｜习惯:", m.habits.length, "｜打卡:", m.workouts.length);
} catch (err) {
  console.log("migrate THREW:", (err as Error).message);
  console.log((err as Error).stack);
}

// 序列化体积 / 行数，并验证能原样读回
const out = store.serialize();
console.log("\n序列化后:", out.length, "字节,", out.split("\n").length, "行");
const back = store.parseContent(out);
console.log("回读:", back ? `ok, ${back.entries.length} 条` : "FAILED");
