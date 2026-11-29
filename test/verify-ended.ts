/* 用真实账本核对「分次到期 = 自动结束」：网球这种卡过了最后一天就不该再算在役 */
import "./shim";
import { readFileSync } from "fs";
import { LedgerStore } from "../src/store";
import { serviceRows, serviceSummary, spreadEndDate, serviceEndedAt } from "../src/selectors";

const path = process.argv[2] || "D:/AllForOne/_data/finance-ledger/账本.md";
const raw = readFileSync(path, "utf8");

const fakePlugin = { settings: { dataPath: "_data/finance-ledger/账本.md" } } as any;
const app = {
	vault: {
		adapter: {
			exists: async () => true,
			read: async () => raw,
			write: async () => {}
		},
		getAbstractFileByPath: () => null,
		create: async () => {
			throw new Error("exists");
		},
		modify: async () => {}
	}
};

async function main(): Promise<void> {
	const store = new LedgerStore(app as any, fakePlugin);
	await store.load();
	const rows = serviceRows(store.data);
	const sum = serviceSummary(rows);
	console.log(`大物 ${rows.length} 件，在役 ${sum.ownedCount} 件，每天合计 ${sum.dailyTotal}\n`);
	for (const r of rows.slice().sort((a, b) => (a.startDate < b.startDate ? 1 : -1))) {
		const tag = r.autoEnded ? "已到期(自动)" : r.retiredAt ? "已退役(手动)" : r.active ? "在役" : "已暂停";
		const sp = r.entry.spread;
		console.log(
			[
				(r.entry.note || "未命名").padEnd(10, "　"),
				tag.padEnd(12),
				`基准=${r.basis}`,
				sp ? `分次 ${sp.count} 次 ${sp.from}→${spreadEndDate(r.entry)}` : "一次付清",
				`均价 ${r.per}/${r.unitLabel}`,
				`结束日 ${r.retiredAt || "—"}`,
				`分母 ${r.units}`
			].join("  ")
		);
	}

	/* 断言：所有分次到期的大物都不该再算在役 */
	const today = new Date().toISOString().slice(0, 10);
	const bad = rows.filter((r) => {
		const e = serviceEndedAt(r.item, r.entry, today);
		return e.at && e.at < today && r.active;
	});
	console.log(`\n${bad.length ? "FAIL" : "ok  "} 到期却仍在役的大物：${bad.length}`);
	process.exitCode = bad.length ? 1 : 0;
}

void main();
