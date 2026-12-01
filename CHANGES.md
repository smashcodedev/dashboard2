# CHANGES

Branch `fixes`. One entry per fix: what, why, before and after, test, how to undo. Plan: FIX_PLAN.md.
How to run the tests: `cd audit-tests && npm run test:fixes:pk` (also `:utc`, `:ny`), and `npm run scenario` (emulator, 3 time zones).
`npm run test:legacy` runs the old audit checks that describe the OLD behaviour; failures there now mean "fixed or changed on purpose".

---

## Step 1 and 2: Pakistan time everywhere, and the new date filters (D1, D6, D7, D9)

**What changed**
- New `src/utils/pkTime.js`: one place that reads any saved date (Firestore date, number, text) and works out the Pakistan day, month and display text (UTC+5, no daylight saving).
- New `src/components/PkDatePicker.jsx`: a date picker that shows and saves Pakistan time on any computer. Used in `components/form/FormInput.jsx`, `sales/AddSales/form/FormInput.jsx`, `InventoryModel`, `SubInventoryModal`, `DamagModal`, `SalesDetailedModal` and the call-date box in `sales/sales.jsx`.
- `Overview/utils/OverviewDateHelpers.js` rewritten: `isInRange`, `getRelevantDate`, new `getFilterRange`, `isRangeValid`, `DATE_FILTERS`. All filters are whole Pakistan calendar days.
- The Sales page (`sales/sales.jsx`) no longer has its own copy of the date rules; it uses the same helpers as the Overview (D9).
- New filter buttons on the Overview and Sales pages: Today, Last 7 days, Last 30 days, This month, Last month, This year, All, plus the date-range picker. The "90 days" button is gone.
- "To" date before "from" date now shows the red message and **no numbers** (before: everything) (`OverviewFilteredData.js`, `useOverviewData.js`, `DashboardStats.jsx`, Sales page).
- Every date shown on screen now uses Pakistan time and looks like `1 Dec 2026` (Inventory, Assets, SubInventory, Marketing, Payments, Damage, Website orders, Sales, sale detail window, status history).
- A record with no date or an unreadable date is now only inside "All" (before it passed every filter).

**Why**: before, the computer's time zone decided which day and month a record belonged to. With a computer set to UTC or New York, the same data gave different monthly totals.

**Before and after (my scenario, same data, three computer time zones)**
- Before: Pakistan vs UTC differed in 50 checks, Pakistan vs New York in 73 (for example November ad spend Rs 3,000 instead of Rs 1,000).
- After: **1 difference in each case, and it is only the check that reads the computer's own time zone.** All totals, windows and "today" results are identical.
- Last 30 days used to be 720 hours from this minute; it is now whole days (1 Dec 2026 -> 2 Nov to 1 Dec).

**Tests**: `audit-tests/fixes/pkTime.test.js` (12) and `filters.test.js` (12) pass in Pakistan, UTC and New York time; `npm run scenario` shows the 1-difference result above.
**Risk**: touches many screens (dates only). Dates already saved at 12:00 AM Pakistan time display exactly as before.
**Undo**: `git revert` the commit. Nothing was written to your data.
