# SCENARIO REPORT – end-to-end run on the Firestore emulator

Branch `audit`. App source (`src/`) is **unchanged** (`git diff -- src` is empty). Everything below comes from an actual run; nothing is assumed to pass.

## 0. What I ran, and on what
- **Environment:** Firebase **Emulator Suite** (Firestore emulator, project id `demo-audit`, dummy API key, open rules). No real project, key or data. Chosen because it needs no real credentials and is wiped after every run.
- **How the app's numbers were obtained (not re-implemented):**
  - Writes use the app's real `src/api/*` functions, with the same inputs the forms build (`AddSales.jsx`, `WebsiteModal.jsx`, `sales.jsx` status change, `Inventory` form).
  - **Stock cards:** the real `<Inventory/>` page rendered in jsdom against the emulator; numbers read from the screen text.
  - **Overview tiles:** the real `useOverviewCalculations` hook (the exact function that feeds the Overview page), called with the same arguments the page passes (custom range = local-midnight Dates like the date picker).
- **Expected numbers** come only from `audit-tests/scenario/oracle.js`, an independent calculation from the ledger of what was typed. Its business assumptions are **A1–A11** (listed in section 9); where a mismatch depends on one, it is marked.
- **Not rendered:** the Sales page, Marketing, Payments, Damage, SubInventory and Assets screens (only their API/data and the Overview/Inventory screens were exercised), and nothing in a real browser. See section 8.
- **Time zones:** the whole scenario ran 3 times: `Asia/Karachi` (UTC+5), `UTC`, `America/New_York`.
- **Existing tests:** the repo has none. My earlier logic tests (`npm test` in `audit-tests`, 23 tests) gave **13 pass / 10 fail before and after** this pass (the failing ones are deliberate bug-checks from AUDIT.md). The app code did not change, so the result is identical.

## 1. Totals

| Time zone | checks | pass | fail |
|---|---|---|---|
{{TOTALS}}

Of the failures in the Pakistan run (the "best case" zone), 254 are Overview "all" numbers, 67 stock-card numbers and 15 sale documents – but these collapse into only a few root causes (section 3), because one wrong stored value repeats at every later step and every window.

## 2. How the app maps to your scenario

| You asked for | In this app | What I did |
|---|---|---|
| Products with variants | **No product catalog, no variants.** Products are free-text names (`inventory.itemName`, `sales.productType`) | 6 stock-card products + 1 long-name product + "Design cost" |
| Opening stock / purchases / restock | All are `inventory` purchase rows (`unitsPurchased`, `unitCost`, `date`) | B1–B14 |
| Zero opening stock | Product with no purchase yet | Window Mug until B5 (Nov 15) |
| Manual adjustment with reason | **Not supported** (no adjustment, no reason field) | Workaround B11: negative-units purchase |
| Back-dated entry | Possible (date field) | B6 entered after B5, dated Nov 10 |
| Discount / coupon | **Not supported** (only unit price, handleFee, freeShipping, paymentFee, tax) | not tested |
| Cancelled / refunded order | **No such status** (statuses: order-confirm … In-Progress, Return, Delivered, Reattempt-*, Declined, broken) | Cancellation = delete sale (S11); returns/declines/broken used for the rest |
| Partial return | Not supported (status applies to the whole sale) | whole-sale Return/Declined |
| Damaged return | `damageCost` + `productCondition` | S12 (reattempt + damage), S8 (Fine return) |
| Website orders | `ordersFromWebsite` -> `WebsiteModal.jsx` -> sale | W1 (2 products), W1dup |
| Edit/delete a product after sale | Purchases can be edited/deleted | B4del (deleted after use) |

## 3. The scenario (what was entered, in the order the staff entered it)
All times are Pakistan time. Month-end 23:xx and 00:xx entries are there to expose time zone errors. "Entered" order is not date order (B6 and S17 are back-dated).

{{SCENARIO_TABLE}}

Expected results for each step are computed by the oracle from these rows (stock = purchased − dispatched + returned; sale cost from the purchase cost in force on the sale's Pakistan day; revenue/cost/profit per period).

## 4. Step-by-step results (Pakistan-time run)
Every step re-reads the app and compares 34–40 numbers: 6 stock cards × (purchased, sold, available), grand total investment, 15 Overview numbers (netSales, netUnits, directCosts, indirectCosts, grossProfit, advertisement, totalToReceive, totalReceived, pendingAmount, totalSalesDates, totalUnitsDates, netProfit, inProgress/inReturn/underProgress sales) and, for each created or edited sale, its 6 stored figures (total, productCost, designCost, commission, paymentToReceive, netProfit). "New failures" are the first time a wrong number appears; "persisting" are earlier failures still wrong.

{{STEPS}}

### Sales documents that were wrong when stored (Pakistan run)
{{SALEDOCS}}

### Final state after the last step (B4del), Pakistan run
{{FINAL}}

## 5. Findings

### Critical
**C1. Product cost comes out wrong when a product is bought more than once on the same (UTC) day – profit is overstated and silent.**
- Where: `src/pages/sales/AddSales/utils/transformCosting.js` `transformCostingData`: groups inventory rows by `toISOString().split("T")[0]` and does `grouped[date].products[item.product] = Number(item.cost)` (last write wins). `getInventory` returns newest first, so the **oldest** purchase of that day wins. Used by `AddSales.jsx`, `WebsiteModal.jsx`, `sales.jsx`.
- Steps: B2 (Oct 31, 100) and B4 (Nov 1 00:30 PKT = Oct 31 19:30 UTC, 120) fall on the same UTC day. Every later Magic Mug sale used 100 instead of 120: **S5** (exp 600 / app 500), **S5e** edit (480/400), **S6** (120/100), **S7** (240/200), **S10** (120/100), **S11** (240/200). Net profit of each is overstated by 20 per unit.
- Impact on dashboard: directCosts, grossProfit, netProfit wrong in every period from Nov on (final all-time: directCosts 4280 vs 4450, netProfit −1586.25 vs −2166.25). Any two purchases of one product on the same day (also in Pakistan time) at different prices trigger it.
- Fix: do not merge by day. Keep one costing entry per purchase with its exact instant, choose the latest entry with instant (or Pakistan day) ≤ the sale; use `Asia/Karachi` day keys if day granularity is wanted. Regression test: two same-day purchases at 100 and 120 -> sale after both costs 120.
- Limit: the opposite trap (a sale on an earlier Pakistan day getting a later cost because of the UTC date) was **not exposed** by this data, because the collapse hid it (S1 got 100 only because of the "oldest wins" bug). Treat as a latent risk, not proven.

### High
**H1. Website order with several products keeps only the first product.** `Website/components/WebsiteModal.jsx` (`reset(...)` uses `editData.products?.[0]`). W1 (Magic Mug 550 + Window Mug 600) became one sale of 550. Window Mug 600 and 1 unit are lost from sales, units, in-progress totals (`underProgressSales` 1150 expected / 550 app) and stock. *(Correction to AUDIT.md: `prepareWebsiteOrderForSales.js` is dead code; this modal is the real path.)*

**H2. Duplicate website order / double click creates a second sale.** (a) W1dup: a second order document with the same content has a new id, so the guard `alreadyAdded` (`Sales.some(s => s.websiteOrderid === editData.id)` on the cached list) does not catch it -> 2 sales (expected 1). (b) S18: the same sale submitted twice at once through `addSalesRecord` creates 2 documents (no idempotency). The UI button/`addingId` state may stop a real double click – **I did not test the UI click, so (b) is confirmed at API level only**. Effect: revenue, units and stock double-counted (Overview totalSalesDates +550 each).

**H3. Every period number depends on the viewer's computer time zone (dates).** `Overview/utils/OverviewDateHelpers.js` `isInRange`, `DatesController.jsx` and all `toLocaleDateString` displays use the browser's zone; the business is in UTC+5. With the browser on UTC the same data gives (Nov 2025 window): advertisement 3000 vs correct 1000, totalReceived 3900 vs 900; "Nov 30 only": ad 3000 vs 1000; "Dec 1 only": ad 0 vs 2000, totalSalesDates 1800 vs 2900; "today" at Jan 1 00:30 PKT: netSales 0 vs 600. On New York time it is worse (Dec window 12 wrong numbers). Dates are also *shown* one day early outside Pakistan (B9, B10, B13 show 11/30, 11/30, 12/31). Sections 6 and 4 have the numbers.
- Fix: one shared helper `pkDay(date)` (Intl, `Asia/Karachi`); build ranges from picker Y-M-D as Pakistan days; format with the same zone.

**H4. Fine returns and Declined parcels never go back into stock (needs your confirmation – assumptions A3/A4).** `Inventory.jsx` (`returnAdded += 0` for products; only Thermocol is restocked). S8 (3 Window Mugs, Return, Fine): shelf should be 17, app 14. S9 (2 Simple Mugs, Declined): 11 vs 8. If those parcels physically return, the dashboard is lower than the shelf by that amount. This is the most direct cause of "dashboard ≠ shelf" in this scenario.

**H5. Stored profit figures are snapshots and never refresh.** `addSalesRecord` stores productCost/designCost/netProfit at entry time. S4 (Window Mug sold before any Window Mug purchase) stored cost 0 and stays 0 after B5/B6; a back-dated purchase (B6) or deleting a purchase (B4del) never changes earlier sales. (Oracle assumption A1 for the "what it should be"; the freezing itself is observed.) `updateSalesRecord` recalculates only when the sale itself is edited.

**H6. No stock movement log, no adjustment, no reason.** Stock is recomputed from raw rows, so editing/deleting a sale or purchase rewrites history silently. Opening + purchases − sales + returns can be reconstructed from raw records (that is exactly what my oracle did), but nothing records who changed what or why; breakage/theft/miscounts cannot be entered at all.

### Medium
- **M1. Daraz commission is 0 for a product not in the hard-coded list** (`AddSales/utils/calculateSalesValues.js` `COMMISSION_RATES`, default 0, only a `console.warn`). S13 (long-name product, Daraz): commission exp 210 / app 0; paymentToReceive 990/1200; netProfit 510/720. (Assumption A2: all Daraz sales pay 17.5%.)
- **M2. Inventory page shows stock cards for only 6 fixed names** (`Inventory.jsx` `ITEM_ORDER`). The long-name product had 9 units of stock but no card.
- **M3. No live updates.** An open Inventory page did not change when another user added stock (one-shot `getDocs`; no listener). `invalidateQueries(["sales"])` (array form, 18 places) invalidated all 5 queries (`damag, inventory, marketing, payments, sales`) – more reads than intended, but not stale data.
- **M4. Overview presets.** Only Today / 30 / 90 / All + custom range. No last 7 days, this month, last month, this year (**not available**). "30 days" is a rolling 720 hours: with "now" = Jan 20 12:00 PKT it also included S13 (Dec 21 18:00 PKT, 1200) that a calendar "last 30 days" (from Dec 22) excludes.
- **M5. Oversell is accepted without a warning.** S4 (2 Window Mugs, no stock) and S16 (30 Magic Mugs vs ~20 on hand) were saved. The cards showed Window Mug −2 between S4d and B5. (S16 stayed `order-confirm`, so the stock page ignored it – stock only reacts at dispatch statuses; there is no "reserved".)
- **M6. Missing features vs your list:** discount/coupon, variants, partial return, cancel/refund status, margin % (Overview shows profit only).
- **M7. Date entry stored in UTC:** inventory date stored as a Timestamp at the intended instant (pass), but for late-night entries the UTC calendar day differs from the Pakistan day (B9, B10, B13) – the source of H3's display shift and of the UTC grouping in C1.

### Low
- React warning "Each child in a list should have a unique key" in `Inventory` (the only console.error in the run).
- No Firestore rules were available, so **role security was not tested**.

## 6. Time zone comparison (Pakistan UTC+5 vs UTC vs New York)
Numbers wrong per window (out of 15 compared, from the three runs; the Pakistan failures are the cost/website/duplicate bugs above, the extra ones in UTC/NY are pure time zone effects):

{{WINDOWS}}

Notable differences, same data, only the computer's time zone changed:
- Pakistan run: all date-only windows (Jan 2025, Dec 31–Jan 1, Nov 30 only, Dec 1 only, today) matched the oracle exactly. Records at 23:30 / 00:30 were bucketed correctly **because the viewer is in Pakistan**.
- UTC and New York: records near midnight move to the neighbouring day/month (examples in H3). "Nov 30 only" and "Dec 1 only" break completely.
- Year boundary: Jan 2025 never merged with Jan 2026 in any zone; ordering of Oct 31 → Jan 15 was right in all zones (`fetchSales`, inventory table).
- The complete list of differing checks is in `scenario/out/RESULTS.md`.

## 7. What passed and should keep passing
- Purchased, Sold and Available for **Magic Mug, Single Flyer, Double Flyer, Thermocol Sheet** at every one of the ~60 steps (including the damaged reattempt rule and thermocol returns); Window/Simple Mug **purchased** and **sold** counts too (only `available` differs, H4).
- Grand Total Investment at every step (12,555 at the end), including after deleting a purchase.
- netSales, netUnits, advertisement, totalReceived, inProgress and inReturn totals in the Pakistan run, at every step and window.
- Sorting: `fetchSales` newest-first at the end; back-dated B6 appears in the right place; Jan 2025 sale is last (does not merge with Jan 2026); window Nov 1 → Jan 31 includes Dec 31 and Jan 1; end-of-last-day (Nov 30 23:40) is included by custom ranges.
- Dates are stored as Firestore Timestamps at the intended instant for every purchase.
- Editing a sale (S5 5 → 4) correctly recalculates total, commission and payment (its cost was wrong only because of C1).
- Deleting a sale (S11) removes it from every total; deleting a purchase (B4del) removes it from stock and grand total.

## 8. What I could not verify
- Sales, Marketing, Payments, Damage, SubInventory, Assets pages were not rendered; only their data was checked through the Overview hook and API functions. The Sales page uses its own copy of the date logic (see AUDIT.md 3.1-5) – **its numbers are untested**.
- No real browser: real clicks, double-click timing, console in a live browser, listener cleanup, loading/empty states, charts (the Overview has no month chart; the Damage page's month grouping was tested only in AUDIT.md's logic test).
- Security rules per role (no rules file in the repo).
- Oracle assumptions A1–A11 are mine. Tell me which are wrong and the affected rows change status.
- Large data volumes, concurrency between two real users, offline retries.

## 9. Oracle assumptions (confirm or correct)
{{ASSUMPTIONS}}

## 10. How to rerun
```
cd audit-tests
npm i                # first time only
npm run scenario     # starts a throw-away emulator, wipes it, runs Pakistan + UTC + New York, writes scenario/out/RESULTS.md
npm test             # the 23 earlier logic tests (no emulator)
```
Needs JDK 21+ (portable copy at `D:\ecommerce\jdk21` is detected automatically) and Node 18+. The emulator data is discarded at the end of each zone (reset step = `DELETE` on the emulator at start and end; nothing persists). One zone only: `SCEN_ZONES=UTC npm run scenario`.
Files: `scenario/data.js` (scenario), `scenario/oracle.js` (independent expected values), `scenario/scenario.test.jsx` (runner), `scenario/report-gen.mjs`, `scenario/out/*` (results).

## 11. Fix plan (nothing applied) with regression tests
1. **C1 costing** – per-purchase costing entries; choose latest ≤ sale (Pakistan day or instant). *Test:* two same-day purchases (100, 120) -> sale after both = 120; B4/S1 boundary case (sale Oct 31 PKT must use 100, sale Nov 1 PKT must use 120).
2. **H3 time zone** – shared `pkDay`/range helpers used by Overview, Sales, Damage, Inventory display. *Test:* run `scenario` in UTC and New York -> identical numbers to Pakistan.
3. **H1/H2 website orders** – one sale per product line (or a multi-line sale); idempotency key = website order id **and** content hash; transaction or `setDoc` with deterministic id (`web-<orderId>-<line>`) so double clicks/webhooks cannot duplicate. *Test:* W1 gives two lines; W1dup and S18 give one.
4. **H4/H6 stock** – decide the returns policy (A3/A4); add `stockMovements` (who, what, when, reason, before/after) written in the same transaction as each sale/status/purchase change; soft-delete instead of delete. *Test:* Fine return restocks; ledger sum equals the stock card at every scenario step.
5. **Stock-take screen** (not built): count screen -> system quantity vs counted -> difference -> adjustment movement with mandatory reason; weekly cycle; variance report.
6. **H5 snapshots** – recompute derived sale fields from costing on read (or run a recalculation after any purchase change); show "cost not available yet" instead of 0. *Test:* S4 gets a cost after B5.
7. **M1/M2/M4/M5** – commission default/prompt for unknown products; stock cards from data (not a fixed list); add this month/last month/this year presets; oversell warning. *Tests:* S13 commission 210; long-name product visible; presets match calendar windows.
8. Hygiene: React key warning, listeners or refetch interval for stock, `invalidateQueries({queryKey})`.

Waiting for your approval before changing any app code.
