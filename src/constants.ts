export const VIEW_TYPE_MONTH = "ledgerbook-month";
export const VIEW_TYPE_YEAR = "ledgerbook-year";
export const VIEW_TYPE_STATS = "ledgerbook-stats";
export const VIEW_TYPE_SERVICE = "ledgerbook-service";
export const VIEW_TYPE_LIST = "ledgerbook-list";
export const VIEW_TYPE_SAVING = "ledgerbook-saving";
export const VIEW_TYPE_GOODS = "ledgerbook-goods";
export const VIEW_TYPE_TRIP = "ledgerbook-trip";
export const VIEW_TYPE_TRAIN = "ledgerbook-train";

/** 旧视图 ID（改名前）→ 新 ID：老标签页在 onLayoutReady 时原地换过来 */
export const LEGACY_VIEW_TYPES: Record<string, string> = {
	"finance-ledger-month": VIEW_TYPE_MONTH,
	"finance-ledger-year": VIEW_TYPE_YEAR,
	"finance-ledger-stats": VIEW_TYPE_STATS,
	"finance-ledger-service": VIEW_TYPE_SERVICE,
	"finance-ledger-list": VIEW_TYPE_LIST,
	"finance-ledger-saving": VIEW_TYPE_SAVING,
	"finance-ledger-goods": VIEW_TYPE_GOODS,
	"finance-ledger-trip": VIEW_TYPE_TRIP,
	"finance-ledger-train": VIEW_TYPE_TRAIN
};

export const PLUGIN_ICON = "wallet";
