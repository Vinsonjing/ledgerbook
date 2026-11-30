import { Notice } from "obsidian";
import type FinanceLedgerPlugin from "../main";
import type { Entry } from "../types";
import { spreadOccurrences } from "../selectors";
import { fmtMoney } from "../utils";
import { ConfirmModal } from "./modals";
import { openMenu } from "./menu";
import type { MenuItem } from "./menu";

/**
 * 一条记录上的右键菜单。日历胶囊和明细行共用，行为必须完全一致：
 * 复制是「一样的再来一笔」，编辑 / 删除针对这条记录本身。
 *
 * 「复制到下周」是为固定支出准备的 —— 每周的房租、网球课、牛奶，右键一下就完事。
 */
export function openEntryMenu(plugin: FinanceLedgerPlugin, entry: Entry, x: number, y: number): void {
	const cur = plugin.store.data.settings.currency;
	const dec = plugin.store.data.settings.decimal;

	const copy = (shift: "same" | "day" | "week" | "month", tail = "") => () => {
		const made = plugin.store.duplicateEntry(entry.id, shift);
		if (!made) return;
		new Notice(`已复制一笔到 ${made.date}${tail}`);
	};

	const project = plugin.store.projectOfEntry(entry.id);
	const trip = plugin.store.tripOfEntry(entry.id);
	const tripOn = plugin.moduleOn("trip");
	const items: MenuItem[] = [
		{ label: "编辑这一笔", onClick: () => plugin.openEntry({ entry }) },
		{
			// 拔牙、装修这种一趟趟花钱的事：一笔一笔归进去，看的是整件事的净支出
			label: project ? `项目：${project.name}` : "归到项目…",
			hint: project ? "改归属" : "一串支出放一起",
			onClick: () => plugin.openProjectPicker(entry)
		},
		// 出差：垫付的交通住宿挂到报销单上，到账后核销；到账的收入挂上去，只算净收入。
		// 模块关掉就整项收起来 —— 没这张单子，挂上去也无处核销
		...(tripOn
			? [
					{
						label: trip ? `出差：${trip.name}` : "归到出差报销…",
						hint: trip ? "改归属" : entry.kind === "income" ? "到账挂到单子上" : "垫付核销",
						onClick: () => plugin.openTripForEntry(entry)
					}
				]
			: []),
		{ label: "复制一笔", hint: "同一天", onClick: copy("same", "（同一天）") },
		{ label: "复制到下一天", hint: "+1 天", onClick: copy("day") },
		{ label: "复制到下周", hint: "+7 天", onClick: copy("week", "（下周同一天）") },
		{ label: "复制到下个月", hint: "+1 月", onClick: copy("month", "（下个月同一天）") }
	];

	if (entry.kind === "expense") {
		// 长期要买的东西（猫粮、水乳）：这笔支出顺手记成物品，之后就能按单价和上次比。
		// 拆了明细的（一笔水乳里五样东西）列出来一项一项记；全记过了再点进去就是改
		const total = entry.items?.length || 0;
		const recorded = total
			? [...plugin.store.goodsOfEntryItems(entry.id).keys()].filter((i) => i < total).length
			: 0;
		const already = total ? undefined : plugin.store.goodsOfEntry(entry.id);
		items.splice(1, 0, {
			// 分项全记过了再进来就是挑一条改
			label: already || (total > 0 && recorded === total) ? "改物品记录" : "记成物品",
			hint: total ? `${recorded}/${total} 已记` : already ? "记过了" : "比单价",
			onClick: () => plugin.openGoods({ entry })
		});

		/**
		 * 出差垫付：钱已经花出去了，但公司会给报回来（往往要等到下个月月底）。
		 * 标上就先不算支出 —— 当月工资那点钱才不会被一趟出差撑得看不清。
		 * 挂在报销单上的时候也点得动：这条进了单子、但钱还没到账，一样可以先摘出去。
		 */
		const tripAt = items.findIndex((i) => i.label === "归到出差报销…" || i.label.startsWith("出差："));
		const markPending: MenuItem = {
			label: entry.pendingReimb ? "取消「出差待报销」" : "标为出差待报销",
			hint: entry.pendingReimb ? "重新算进支出" : "先不计支出",
			onClick: () => {
				const on = !entry.pendingReimb;
				if (!plugin.store.setPendingReimb(entry.id, on)) return;
				new Notice(on ? "已标为出差待报销：这笔先不计入支出" : "已取消：这笔重新算进支出");
			}
		};
		// 出差模块关掉时不给这个标记：没有报销单，标了也无处核销。
		// 已经标过的老记录另外算 —— 取消标记永远留着，不然这笔会被永久卡在「不算支出」。
		if (tripOn || entry.pendingReimb) {
			if (tripAt >= 0) items.splice(tripAt + 1, 0, markPending);
			else items.push(markPending);
		}
	}

	if (entry.spread) {
		const occ = spreadOccurrences(entry);
		items.push({
			label: "拆开成一条一条",
			hint: `${occ.length} 条`,
			onClick: () => {
				new ConfirmModal(plugin.app, {
					title: "拆开这一笔？",
					message:
						`「${entry.note || "这笔"}」会变成 ${occ.length} 条独立记录，每条 ${fmtMoney(entry.amount / occ.length, cur, dec)}，日期按现在的节奏排。\n` +
						"合计金额不变，但之后就当成普通支出了，日历上不再有虚线和 3/16 的角标。",
					confirmText: "拆开",
					onConfirm: () => {
						const n = plugin.store.unmergeSpread(entry.id);
						new Notice(`已拆成 ${n} 条`);
					}
				}).open();
			}
		});
	}

	items.push({ label: "", divider: true, onClick: () => undefined });
	items.push({
		label: "删除这一笔",
		danger: true,
		onClick: () => {
			new ConfirmModal(plugin.app, {
				title: "删除记录",
				message: entry.spread
					? `「${entry.note || "这笔"}」是一笔分 ${entry.spread.count} 次的支出（整笔 ${fmtMoney(entry.amount, cur, dec)}），删掉它会一起从日历里消失。`
					: entry.items?.length
						? `「${entry.note || "这笔"}」是 ${entry.items.length} 项攒成的一笔（合计 ${fmtMoney(entry.amount, cur, dec)}），删掉会连里面那几项一起没。`
						: `确定删掉「${entry.note || "这笔"}」吗？`,
				confirmText: "删除",
				danger: true,
				onConfirm: () => {
					plugin.store.deleteEntry(entry.id);
					new Notice("已删除");
				}
			}).open();
		}
	});

	openMenu(x, y, items);
}

/** 给元素挂右键菜单：拿到记录就弹，拿不到就放过（比如点在行内空白处） */
export function attachEntryMenu(plugin: FinanceLedgerPlugin, node: HTMLElement, getEntry: () => Entry | undefined): void {
	node.addEventListener("contextmenu", (ev) => {
		const entry = getEntry();
		if (!entry) return;
		ev.preventDefault();
		ev.stopPropagation();
		openEntryMenu(plugin, entry, ev.clientX, ev.clientY);
	});
}
