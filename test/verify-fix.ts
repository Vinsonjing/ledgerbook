import "./shim";
import { readFileSync } from "fs";
import { LedgerStore } from "../src/store";
import { serviceRows } from "../src/selectors";

/* 拿真实账本跑一遍这三件事：
   1. 老数据的「可归属」是怎么推断出来的，健身房是不是变成按活跃天、分母是不是 1 天
   2. periods 为空的老大物，暂停能不能落下结束日期
   3. 分次记录（网球）收编成大物之后，是不是按次计价 */

const disk = readFileSync("D:/AllForOne/Life/记账/账本.md", "utf8");
const fakePlugin = { settings: { dataPath: "Life/记账/账本.md" } } as never;

function makeApp(raw: string) {
	const written: string[] = [];
	return {
		written,
		app: {
			vault: {
				adapter: {
					exists: async () => true,
					read: async () => raw,
					write: async (_p: string, s: string) => void written.push(s)
				},
				getAbstractFileByPath: () => null,
				create: async () => {
					throw new Error("exists");
				},
				modify: async () => {},
				read: async () => raw
			}
		}
	};
}

function row(store: LedgerStore, id: string) {
	return serviceRows(store.data).find((r) => r.entry.id === id);
}

async function main() {
	const { app, written } = makeApp(disk);
	const store = new LedgerStore(app as never, fakePlugin);
	await store.load();

	const gym = store.data.entries.find((e) => e.note === "健身房 (1)")!;
	const tennis = store.data.entries.find((e) => e.note === "网球" && e.spread)!;
	const purifier = store.data.entries.find((e) => e.spread === undefined && e.note.includes("空气净化"))!;

	console.log("=== 1. 可归属的支出（老数据推断） ===");
	console.log("  可归属条数:", store.data.attributableEntryIds.length);
	console.log("  里面有健身房:", store.data.attributableEntryIds.includes(gym.id));
	console.log("  名称:", store.attributableEntries().map((e) => e.note).join(" / ") || "(空)");
	const g1 = row(store, gym.id)!;
	console.log(`  健身房: 基准=${g1.basis} 分母=${g1.units}${g1.unitLabel} 净=${g1.netCost} 均价=¥${g1.per}`);

	console.log("\n=== 2. 暂停（periods 为空的旧数据） ===");
	const pBefore = store.service(purifier.id)!;
	console.log("  暂停前 periods:", JSON.stringify(pBefore.periods), "retiredAt:", pBefore.retiredAt ?? "无");
	store.pauseService(purifier.id, "2026-11-10");
	const pAfter = store.service(purifier.id)!;
	console.log("  暂停后 periods:", JSON.stringify(pAfter.periods));
	const pr = row(store, purifier.id)!;
	console.log(`  卡片状态: active=${pr.active} 分母=${pr.units}天 均价=¥${pr.per}`);
	await store.flush();
	console.log("  写入磁盘次数:", written.length, "| 落盘的 periods 里有结束日:", (written[0] || "").includes('"to":"2026-11-10"'));
	console.log("  落盘字节:", written[0]?.length ?? 0);

	console.log("\n=== 3. 分次记录收编成大物（网球） ===");
	const before = store.data.services.length;
	const n = store.addServices([tennis.id]);
	const t = row(store, tennis.id)!;
	console.log(`  新增 ${n} 件（${before} → ${store.data.services.length}）`);
	console.log(`  网球: 基准=${t.basis} 总次数=${t.countTotal} 已用=${t.usedCount} 分母=${t.units}${t.unitLabel} 均价=¥${t.per}`);

	console.log("\n=== 4. 把网球也选进可归属 ===");
	const res = store.setAttributable([gym.id, tennis.id]);
	console.log("  新增条数:", res.added.length, "| 收编:", res.madeService.join(",") || "无", "| 改基准:", res.switched.join(",") || "无");
	console.log("  可归属:", store.attributableEntries().map((e) => `${e.note}(${row(store, e.id)?.basis})`).join(" / "));

	console.log("\n=== 5. 存盘再读回来，可归属别丢 ===");
	const saved = store.serialize();
	const back = store.migrate(store.parseContent(saved)!);
	console.log("  序列化里有这个字段:", saved.includes('"attributableEntryIds"'));
	const names = back.attributableEntryIds.map((id) => back.entries.find((e) => e.id === id)?.note || id);
	console.log("  读回来:", back.attributableEntryIds.length, "条 |", names.join(" / "));
	console.log("  暂停状态也保住了:", JSON.stringify(back.services.find((x) => x.entryId === purifier.id)?.periods));

	console.log("\n=== 6. 清空可归属后，重读不该被塞回来 ===");
	store.setAttributable([]);
	const back2 = store.migrate(store.parseContent(store.serialize())!);
	console.log("  读回来条数:", back2.attributableEntryIds.length, "（应为 0）");

	console.log("\n=== 7. 继续用（暂停后开新段） ===");
	store.resumeService(purifier.id, "2026-11-15");
	console.log("  periods:", JSON.stringify(store.service(purifier.id)!.periods));
	const pr2 = row(store, purifier.id)!;
	console.log(`  active=${pr2.active} 分母=${pr2.units}天`);
}

void main();
