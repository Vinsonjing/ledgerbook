/**
 * 英词典：键是代码里的中文原文，值是英文。
 *
 * 只放**静态界面文案**。分类名、条目备注这类用户数据不进这里 ——
 * 它们被翻译了就等于改了用户的账本。
 *
 * 覆盖进度见仓库根目录的 i18n-catalog.md：目前是外壳、首页卡片、记账表单前半段。
 */
export const EN: Record<string, string> = {
	// ---- 插件外壳 / 命令面板 ----
	"财务账本": "Ledgerbook",
	"打开财务账本": "Open Ledgerbook",
	"打开年度汇总": "Open yearly summary",
	"打开明细（筛选 / 批量修改）": "Open details (filter / bulk edit)",
	"打开大物（服役中的耐用品）": "Open durable items",
	"打开储蓄（每月抄一次余额）": "Open savings (monthly balance)",
	"打开物品（比单价）": "Open goods (unit price)",
	"打开出差报销单（总览）": "Open trip reimbursements",
	"新建出差报销单": "New trip reimbursement",
	"记一件物品（容量 + 价格）": "Log a goods purchase (size + price)",
	"记一笔": "Add an entry",
	"记一笔收入": "Add income",
	"搜索账目": "Search ledger",
	"从磁盘重新读取账本（数据不显示时用）": "Reload ledger from disk",
	"立即备份账本": "Back up ledger now",

	// ---- 首页卡片 ----
	"年度目标": "Yearly goal",
	"大物": "Durable items",
	"糟糕的支出": "Bad spending",
	"好运多多": "Lucky money",
	"卡片标题": "Card title",
	"改这张卡片的标题和图标": "Change this card's title and icon",
	"换图标": "Change icon",
	"恢复默认": "Reset to default",
	"这张卡片叫什么，由你定。": "Name this card whatever you like.",
	"标题前面会自动带上 {year}，这里只写后半句。": "The year {year} is added automatically; write only the rest.",

	// ---- 记账弹窗 ----
	"支出分类": "Expense category",
	"收入分类": "Income category",
	"管理这一组分类：改名、颜色、图标、排序、归档、合并": "Manage this group: rename, color, icon, order, archive, merge",
	"备注": "Note",
	"可以空着。写点细节：和谁、在哪、为什么": "Optional. Add detail: with whom, where, why",
	"自定义属性": "Custom fields",
	"右键字段可以删掉它": "Right-click a field to delete it",
	"加一个自己的字段（支付方式、报销人、项目代号…）": "Add your own field (payment method, approver, project code…)",
	"新建": "New",
	"分类名": "Category name",
	"填点": "Fill in",
	"金额": "Amount",
	"下拉字段至少要有两个选项": "A dropdown needs at least two options",
	"选项，用逗号隔开（现金,刷卡,转账）": "Options, comma separated (cash, card, transfer)",
	"字段名（支付方式 / 报销人）": "Field name (payment method / approver)",

	// ---- 分类管理浮层 ----
	"分类": "Categories",
	"物品分类": "Goods categories",
	"改完回原页面继续填，不会丢。双击分类芯片也能直接进到这里。": "Your form stays open — go back and keep typing. Double-click a chip to come back here.",
	"这里的单位决定「物品」页怎么比价：同类同单位才比得了。改完回原页面继续填，不会丢。": "Units decide how goods are compared: same category, same unit. Your form stays open.",
	"还没有分类。下面起个名字就能加一个。": "No categories yet. Type a name below to add one.",
	"删除分类": "Delete category",
	"删除": "Delete",
	"取消": "Cancel",
	"上移": "Move up",
	"下移": "Move down",
	"归档": "Archive",
	"取消归档": "Unarchive",
	"合并": "Merge",
	"已经有叫「{name}」的分类了": "A category named “{name}” already exists",
	"已经有叫「{name}」的分类了，直接用那个就行": "“{name}” already exists — using that one",

	// ---- 设置页 ----
	"数据": "Data",
	"界面": "Interface",
	"记账": "Bookkeeping",
	"分类与单位": "Categories and units",
	"导入与导出": "Import and export",
	"使用提示": "Tips",
	"管理": "Manage",
	"界面语言": "Interface language",
	"跟随 Obsidian": "Follow Obsidian",
	"界面语言。跟随 Obsidian 走；英文目前只翻了外壳、首页卡片和记账表单。": "Interface language. “Follow Obsidian” tracks the app language; English currently covers the shell, cards, and the entry form.",
	"记账时点「支出分类」右边的铅笔就能改名、换色、归档；这里适合批量收拾和调整顺序。": "Use the pencil next to a category while recording to rename, recolor or archive it. This page is for bulk cleanup and reordering.",
	"「算进池子」在这里改 —— 勾上之后，这类收入会拿去抵当月超支。": "“Counts toward the pool” lives here: income flagged this way offsets this month's overspending.",
	"单位决定物品页怎么比价：同类同单位才比得了。": "The unit decides how goods are compared: only the same category and unit are comparable."
};
