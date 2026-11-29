import "./shim";
import { readFileSync } from "fs";
import { LedgerStore } from "../src/store";
import { budgetPool } from "../src/selectors";

const disk = readFileSync(process.argv[2], "utf8");
const fakePlugin = { settings: { dataPath: "Life/记账/账本.md" } } as any;
const app = {
	vault: {
		adapter: { exists: async () => true, read: async () => disk, write: async () => {} },
		getAbstractFileByPath: () => null,
		create: async () => { throw new Error("exists"); },
		modify: async () => {}
	}
};

(async () => {
	const store = new LedgerStore(app as any, fakePlugin);
	await store.load();
	for (const y of [2026]) {
		const p = budgetPool(store.data, y);
		console.log(`== ${y} state=${p.state} 已结 ${p.setCount} 个月 budget=${p.budget} expense=${p.expense} balance=${p.balance}`);
		for (const r of p.rows) {
			console.log(`${r.key} 预算=${r.budget} 花=${r.expense} 差=${r.diff} future=${r.future} counted=${r.counted}`);
		}
	}
})();
