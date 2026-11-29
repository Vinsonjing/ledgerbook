# Ledgerbook

A markdown-native personal ledger for Obsidian: expenses by day, income by month, budgets with a carry-over total, subscription and prepaid-card tracking, and a cost-per-use view for the big purchases.

Everything lives in one Markdown file inside your vault — no database, no account, no network calls.

## Screenshots

All screenshots use sample data — no real ledger is shown.

**Monthly view** — calendar, four summary cards, subscriptions and the monthly recap in one screen.

![Monthly view](docs/screenshots/month.png)

**Recording an entry** — amount, date, categories in one sheet. “Manage” next to the category row opens rename / recolor / reorder without losing what you typed.

![Entry form](docs/screenshots/entry.png)

**Details** — filter, multi-select, batch edit, CSV export.

![Details](docs/screenshots/list.png)

**Year over year** — totals, savings, yearly comparison.

![Stats](docs/screenshots/stats.png)

## What it does

- **Monthly calendar** — click any day to record an expense, drag an existing entry to another day, press `n` to add, `/` to search.
- **Income by month** — salary, bonus, side income; no need to pick a day.
- **Budgets** — one table edits all twelve months, with overspend reasons and an annual carry-over total. Income categories can be marked as "counts toward the total", so side work offsets overspending.
- **Subscriptions & prepaid cards** — renewal reminders per name, gift-card balances, bonus credit split from real cash.
- **Big purchases** — cost per day, per active day, or per use. Idle periods can be paused so the average stops dropping while the item sits in a drawer.
- **Installments** — pay once, spread across N uses; the calendar and monthly totals amortize, the ledger keeps one entry.
- **Trips** — one reimbursement sheet per trip: advances, per-diem, arrival; only the net amount becomes income.
- **Projects** — group expenses that span months (dental work, renovation) and record the reimbursement on the project, not as income.
- **Goods price log** — how much a unit cost this time versus last time (cat food per kg, lotion per ml).
- **Savings snapshots** — one balance check per month; investments tracked separately so they are not counted twice.
- **Details view** — filter, multi-select, batch re-categorize/re-date, merge entries, export to CSV.
- **Stats** — year-over-year comparison, category heat matrix, seasonality, records.

Categories, goods categories and their units can be edited **while you are filling in an entry** — the “Manage” link next to a group opens an inline sheet, and the entry you were typing stays exactly where it was.

## Data

One Markdown file holds everything as a JSON code block (default `Ledgerbook/Ledger.md`, configurable):

- entries, categories, budgets and notes
- subscriptions, prepaid cards, projects, trips
- goods and their price history
- savings snapshots
- settings such as currency and decimal places

The file is rewritten atomically and a dated backup is kept before the first write of each day. Records are stored one per line, so the file stays diffable and reasonably small (2,000 entries ≈ 480 KB).

> The data file is a database, not a note. Browse records in the plugin's own views instead of opening it in the editor.

## Install

**Community plugins** — search for "Ledgerbook" in Settings → Community plugins.

**Manual** — copy `main.js`, `manifest.json`, `styles.css` into `<vault>/.obsidian/plugins/ledgerbook/`, then enable the plugin.

## Privacy and disclosures

- **No network access.** The plugin never sends or receives anything. No telemetry, no analytics, no crash reporting, no update checks.
- **Vault-only file access.** It reads and writes the single Markdown file you configure, plus the backup folder next to it. It does not touch anything else on your disk.
- **CSV import reads a file you choose.** When you import from CSV, the system file picker returns one file that you selected; the plugin does not scan other files.
- **Clipboard, only on request.** The import preview has a "copy" button for rows that were skipped; it writes to the clipboard only when you click it, and never reads from the clipboard.
- **No account, no payment.** Free, MIT licensed.

## Compatibility

Obsidian 1.4.0 or newer, desktop and mobile. All UI is currently in Chinese; an English interface is in progress.

## Development

```bash
npm install
npm run dev        # build to the plugin folder in a local vault
npm run typecheck
npm run build      # production build into dist/
```

Source lives in `src/`. Selectors (aggregation) are pure functions in `src/selectors.ts`; the store owns persistence and migrations.

## License

MIT — see [LICENSE](LICENSE).
