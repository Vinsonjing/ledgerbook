import "./shim";
import { LedgerStore } from "../src/store";
import { createDefaultData } from "../src/defaults";
import { IDLE_DAYS, habitStats, periodDays, serviceRows, serviceSummary, spreadOccurrences, workoutStats, workoutsBetween } from "../src/selectors";
import { goalTargetOf, todayISO } from "../src/utils";

/* 大物三种基准 + 训练打卡 + 习惯统计 + 目标金额解析。
   除了「开放段算到今天」这一类，其余日期全写死；依赖今天的断言一律跟 todayISO() 比，不写死天数。 */

const fail: string[] = [];
const ok = (cond: boolean, msg: string) => {
	console.log(`${cond ? "ok  " : "FAIL"}  ${msg}`);
	if (!cond) fail.push(msg);
};
const near = (a: number, b: number) => Math.abs(a - b) < 0.005;
/** 两个日期差几天（b - a） */
const dayGap = (a: string, b: string) => Math.round((new Date(b + "T00:00:00").getTime() - new Date(a + "T00:00:00").getTime()) / 86400000);

function freshStore() {
	// 存盘路径全打桩：只测算术，不碰磁盘
	const fakePlugin = {
		settings: { dataPath: "x.md" },
		app: { vault: { getAbstractFileByPath: () => null, adapter: { exists: async () => false, read: async () => "", write: async () => {} } } }
	} as any;
	const store = new LedgerStore({} as any, fakePlugin);
	store.data = createDefaultData();
	(store as any).hydrated = true;
	return store;
}

/* ---------------- 1. 区间并集：搁置期不进分母 ---------------- */

ok(periodDays([{ from: "2026-01-01", to: "2026-01-31" }], "2026-06-01") === 31, "单段 1/1–1/31 = 31 天");
ok(periodDays([{ from: "2026-01-01", to: "2026-01-10" }, { from: "2026-02-01", to: "2026-02-10" }], "2026-06-01") === 20, "断开两段 = 20 天（中间的搁置不算）");
ok(periodDays([{ from: "2026-01-01", to: "2026-01-15" }, { from: "2026-01-10", to: "2026-01-20" }], "2026-06-01") === 20, "重叠两段只算一次 = 20 天");
ok(periodDays([{ from: "2026-01-01", to: "2026-12-31" }], "2026-03-01") === 60, "结束点写在未来 → 只算到今天（1/1–3/1 = 60 天）");
ok(periodDays([{ from: "2026-05-01" }], "2026-05-11") === 11, "开放段算到今天");
ok(periodDays([], "2026-05-11") === 0, "没有区间 = 0 天，不会除出 Infinity");

/* ---------------- 2. 三种基准的均价 ---------------- */

const store = freshStore();

// 按天：买来就开始用，3100 块，用了正好 31 天
const lamp = store.upsertEntry({ kind: "expense", amount: 3100, date: "2026-01-01", categoryId: "c-shopping", note: "台灯" });
store.addServices([lamp.id]);
ok(store.service(lamp.id)?.basis === "calendar", "普通东西默认按天");
store.updateService(lamp.id, { periods: [{ from: "2026-01-01", to: "2026-01-31" }] });

// 按活跃天：健身房年卡，只有打卡的那几天才算
const gym = store.upsertEntry({ kind: "expense", amount: 2400, date: "2026-03-01", categoryId: "c-fun", note: "健身房年卡" });
store.addServices([gym.id]);
store.updateService(gym.id, { basis: "active", periods: [{ from: "2026-03-01" }] });
for (const d of ["2026-11-02", "2026-11-04", "2026-11-04", "2026-11-07"]) {
	store.addWorkout({ date: d, activityId: "w-strength", minutes: 60, serviceEntryId: gym.id });
}
ok(store.data.workouts.filter((w) => w.serviceEntryId === gym.id).length === 4, "4 条打卡记录（其中两条同一天）");

// 按次：网球班 2560 / 16 次
const tennis = store.upsertEntry({
	kind: "expense",
	amount: 2560,
	date: "2026-08-05",
	categoryId: "c-fun",
	note: "网球班",
	spread: { count: 16, freq: "week", from: "2026-08-05" }
});
store.addServices([tennis.id]);
ok(store.service(tennis.id)?.basis === "count", "分次记录收编进大物时自动落到按次基准");

const rows = serviceRows(store.data);
const byNote = (n: string) => rows.find((r) => r.entry.note === n)!;

const rLamp = byNote("台灯");
ok(rLamp.units === 31 && rLamp.unitLabel === "天", `按天：31 天（实际 ${rLamp.units}）`);
ok(near(rLamp.per, 100), `按天：3100/31 = 100（实际 ${rLamp.per}）`);

const rGym = byNote("健身房年卡");
ok(rGym.basis === "active" && rGym.units === 3, `按活跃天：4 条记录只算 3 天（实际 ${rGym.units}）`);
ok(near(rGym.per, 800), `按活跃天：2400/3 = 800（实际 ${rGym.per}）`);

const rTennis = byNote("网球班");
const tennisDays = new Set(
	spreadOccurrences(store.getEntry(tennis.id)!).filter((o) => o.date <= todayISO()).map((o) => o.date)
).size;
ok(rTennis.basis === "active" && rTennis.units === tennisDays && rTennis.unitLabel === "天", `分次课也按天：已上 ${tennisDays} 天（实际 ${rTennis.basis} ${rTennis.units} ${rTennis.unitLabel}）`);
ok(near(rTennis.per, Math.round((2560 / tennisDays) * 100) / 100), `按天：2560/${tennisDays} = ${rTennis.per}`);

/* 一天上两节课仍然算一天 */
const doubleS = freshStore();
const klass2 = doubleS.upsertEntry({
	kind: "expense",
	amount: 2400,
	date: "2026-11-01",
	categoryId: "c-fun",
	note: "私教（一天两节）"
});
doubleS.addServices([klass2.id]);
doubleS.updateService(klass2.id, { basis: "active" });
for (const d of ["2026-11-02", "2026-11-02", "2026-11-09"]) {
	doubleS.addWorkout({ date: d, activityId: "w-strength", minutes: 60, serviceEntryId: klass2.id });
}
const rDouble = serviceRows(doubleS.data)[0];
ok(rDouble.units === 2 && near(rDouble.per, 1200), `一天两练 = 1 天：2400/2 天 = 1200（实际 ${rDouble.units} 天 ${rDouble.per}）`);

/* 关键：搁置不让均价变好看 */
const seen = freshStore();
const cam = seen.upsertEntry({ kind: "expense", amount: 2000, date: "2026-01-01", categoryId: "c-shopping", note: "相机" });
seen.addServices([cam.id]);
seen.updateService(cam.id, { periods: [{ from: "2026-01-01", to: "2026-01-31" }] });
const before = serviceRows(seen.data)[0].per;
seen.updateService(cam.id, { periods: [{ from: "2026-01-01", to: "2026-01-31" }, { from: "2026-06-01", to: "2026-06-10" }] });
const after = serviceRows(seen.data)[0].per;
ok(near(before, 2000 / 31), "闲置前：2000/31");
ok(after < before && near(after, 2000 / 41), `补上一段闲置后又用 10 天，只按 41 天摊（${before} → ${after}）`);

/* ---------------- 3. 净成本、回本线、到不了 ---------------- */

const nr = freshStore();
const pc = nr.upsertEntry({ kind: "expense", amount: 8000, date: "2026-01-01", categoryId: "c-shopping", note: "笔记本" });
const ssd = nr.upsertEntry({ kind: "expense", amount: 600, date: "2026-02-01", categoryId: "c-shopping", note: "加装硬盘" });
nr.addServices([pc.id]);
nr.updateService(pc.id, {
	periods: [{ from: "2026-01-01", to: "2026-01-31" }],
	extraEntryIds: [ssd.id],
	soldPrice: 5000,
	target: 30
});
const rPc = serviceRows(nr.data)[0];
ok(near(rPc.netCost, 3600), `净成本 = 8000 + 600 − 5000 = 3600（实际 ${rPc.netCost}）`);
ok(near(rPc.per, 3600 / 31), "均价按净成本摊");
ok(rPc.reached === false && rPc.toTarget === 89, `没回本，还差 89 天（实际 ${rPc.toTarget}）`);

const doneS = freshStore();
const phone = doneS.upsertEntry({ kind: "expense", amount: 300, date: "2026-01-01", categoryId: "c-shopping", note: "旧手机" });
doneS.addServices([phone.id]);
doneS.updateService(phone.id, { periods: [{ from: "2026-01-01", to: "2026-01-20" }], target: 20 });
const rPhone = serviceRows(doneS.data)[0];
ok(rPhone.reached && rPhone.progress === 1 && rPhone.toTarget === 0, "300/20 天 = 15/天，低于目标 20 → 已回本");

const cant = freshStore();
const ball = cant.upsertEntry({
	kind: "expense",
	amount: 2560,
	date: "2026-08-05",
	categoryId: "c-fun",
	note: "网球班",
	spread: { count: 16, freq: "week", from: "2026-08-05" }
});
cant.addServices([ball.id]);
cant.updateService(ball.id, { basis: "count", totalCount: 16, target: 100 });
const rBall = serviceRows(cant.data)[0];
ok(rBall.wontReach === true, "一共只有 16 次，2560/16=160 永远摊不到 100 → 标记「到不了」");
ok(rBall.toTarget === undefined, "到不了的时候不再给「还差几次」");

/* ---------------- 4. 闲置判定 ---------------- */

const idleS = freshStore();
const bike = idleS.upsertEntry({ kind: "expense", amount: 1200, date: "2026-01-01", categoryId: "c-shopping", note: "单车" });
idleS.addServices([bike.id]);
idleS.updateService(bike.id, { basis: "active", periods: [{ from: "2026-01-01" }] });
idleS.addWorkout({ date: "2026-01-05", activityId: "w-treadmill", minutes: 40, serviceEntryId: bike.id });
const rBike = serviceRows(idleS.data)[0];
const gap = dayGap("2026-01-05", todayISO());
ok(rBike.idleDays === gap, `闲置天数从最后一次打卡算起（${rBike.idleDays}）`);
ok((serviceSummary(serviceRows(idleS.data)).idle.length === 1) === gap >= IDLE_DAYS, `超过 ${IDLE_DAYS} 天才进「疑似闲置」`);

/* 按天基准没有使用信号，不许瞎提示闲置 */
const plain = freshStore();
const pillow = plain.upsertEntry({ kind: "expense", amount: 100, date: "2026-01-01", categoryId: "c-daily", note: "枕头" });
plain.addServices([pillow.id]);
ok(serviceRows(plain.data)[0].idleDays === 0, "按天基准不判闲置（没有使用信号）");

/* ---------------- 5. 汇总：每天合计 = 所有按天摊的 ---------------- */

const sum = serviceSummary(serviceRows(store.data));
ok(near(sum.dailyTotal, 800 + rTennis.per), `每天合计 = 健身卡 800 + 网球班 ${rTennis.per}（实际 ${sum.dailyTotal}）`);
ok(sum.count === 3 && sum.activeCount === 2, `3 件里 2 件在役（台灯的段已关 = 暂停）`);

/* ---------------- 6. 训练统计 ---------------- */

const tr = freshStore();
tr.addWorkout({ date: "2026-11-02", activityId: "w-strength", minutes: 60 });
tr.addWorkout({ date: "2026-11-02", activityId: "w-treadmill", minutes: 30 });
tr.addWorkout({ date: "2026-11-05", activityId: "w-treadmill", minutes: 45 });
const st = workoutStats(tr.data, "2026-11");
ok(st.days === 2 && st.count === 3, `2 天 3 次（实际 ${st.days} 天 ${st.count} 次）`);
ok(st.minutes === 135, `总时长 135 分钟（实际 ${st.minutes}）`);
ok(st.byKind.length === 2, "按类型分成 2 组");
ok(st.byKind.find((k) => k.kind === "cardio")!.minutes === 75, "有氧合计 75 分钟");
ok(st.byActivity[0].minutes === 75, "按项目排序，分钟多的在前");

const wk = workoutsBetween(tr.data, "2026-11-01", "2026-11-03");
ok(wk.days === 1 && wk.count === 2 && wk.minutes === 90, "区间统计：11/1–11/3 是 1 天 2 次 90 分钟");

/* ---------------- 7. 习惯 ---------------- */

const hb = freshStore();
const hid = hb.data.habits[0].id;
hb.toggleHabit("2026-11-02", hid);
hb.toggleHabit("2026-11-03", hid);
hb.toggleHabit("2026-11-03", hid);
ok(hb.habitLog("2026-11-03") === undefined, "再点一次是取消，空记录整条删掉");
const hs = habitStats(hb.data, "2026-11").find((s) => s.habit.id === hid)!;
ok(hs.days === 1 && hs.lastDate === "2026-11-02", `习惯本月 1 天（实际 ${hs.days}），最后一次 ${hs.lastDate}`);

/* ---------------- 8. 目标金额解析 ---------------- */

ok(goalTargetOf("存下 3 万\n把相机买了") === 30000, "「存下 3 万」→ 30000");
ok(goalTargetOf("攒 35000") === 35000, "「攒 35000」→ 35000");
ok(goalTargetOf("今年存 4.5w") === 45000, "「4.5w」→ 45000");
ok(goalTargetOf("2026 年存 3 万") === 30000, "年份不干扰：优先取带单位的");
ok(goalTargetOf("多读书，少熬夜") === 0, "没有金额 → 0（退回储蓄率）");
ok(goalTargetOf("每月读 3 本书") === 0, "量词不算金额");

console.log(fail.length ? `\n${fail.length} 项没过` : "\n全部通过");
if (fail.length) process.exit(1);
