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
| America/New_York | 2458 | 1995 | 463 |
| Asia/Karachi | 2458 | 2041 | 417 |
| UTC | 2458 | 2004 | 454 |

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

| Step | Entered (PKT) | Action | Product | Qty/Units | Price/Cost | Notes |
|---|---|---|---|---|---|---|
| B1 | 31 Oct 2025, 09:00 | purchase | Design cost | 1 | 170 | design cost opening |
| B2 | 31 Oct 2025, 10:00 | purchase | Magic Mug | 20 | 100 | opening stock Magic Mug |
| B3 | 31 Oct 2025, 23:30 | purchase | Simple Mug | 10 | 80 | month end 23:30 PKT |
| B4 | 1 Nov 2025, 00:30 | purchase | Magic Mug | 10 | 120 | restock @120, 00:30 PKT Nov 1 (= Oct 31 19:30 UTC) |
| S1 | 31 Oct 2025, 12:00 | sale (daraz) | Magic Mug | 2 | 500 | must cost 100 (B4 not yet effective in PKT) |
| S1d | 3 Nov 2025, 11:00 | status -> Delivered |  |  |  |  |
| S2 | 31 Oct 2025, 23:45 | sale (website) | Simple Mug | 1 | 450 | 23:45 PKT Oct 31 |
| S2p | 1 Nov 2025, 09:00 | status -> In-Progress |  |  |  |  |
| S3 | 1 Nov 2025, 00:20 | sale (website) | Simple Mug | 3 | 450 | 00:20 PKT Nov 1 (= Oct 31 UTC) |
| S3d | 2 Nov 2025, 10:00 | status -> Delivered |  |  |  |  |
| S4 | 5 Nov 2025, 15:00 | sale (whatsapp) | Window Mug | 2 | 600 | OVERSELL: no Window Mug purchased yet |
| S4d | 6 Nov 2025, 12:00 | status -> Delivered |  |  |  |  |
| B5 | 15 Nov 2025, 12:00 | purchase | Window Mug | 15 | 90 |  |
| B6 | 10 Nov 2025, 12:00 | purchase | Window Mug | 5 | 95 | BACK-DATED: entered after the Nov 15 entry |
| B7 | 15 Nov 2025, 13:00 | purchase | Premium...Edition (long name) | 10 | 300 | long product name |
| S5 | 15 Nov 2025, 10:00 | sale (daraz) | Magic Mug | 5 | 500 |  |
| S5p | 16 Nov 2025, 10:00 | status -> In-Progress |  |  |  |  |
| S5e |  | edit {"quantity":4} |  |  |  | edited after placing: 5 -> 4 |
| B8 | 30 Nov 2025, 23:30 | purchase | Thermocol Sheet | 30 | 50 | month end 23:30 PKT |
| S6 | 30 Nov 2025, 23:40 | sale (self) | Magic Mug | 1 | 400 | self sale, 23:40 PKT Nov 30 |
| S6d | 30 Nov 2025, 23:50 | status -> Delivered |  |  |  |  |
| B9 | 1 Dec 2025, 00:30 | purchase | Single Flyer | 40 | 5 |  |
| B10 | 1 Dec 2025, 00:31 | purchase | Design cost | 1 | 180 | design cost rises 170->180 on Dec 1 PKT |
| S7 | 1 Dec 2025, 00:10 | sale (website) | Magic Mug | 2 | 550 | 00:10 PKT Dec 1 |
| S7d | 5 Dec 2025, 12:00 | status -> Delivered |  |  |  |  |
| S8 | 1 Dec 2025, 10:00 | sale (daraz) | Window Mug | 3 | 600 |  |
| S8r | 10 Dec 2025, 10:00 | status -> Return |  |  |  |  |
| S9 | 5 Dec 2025, 10:00 | sale (whatsapp) | Simple Mug | 2 | 450 |  |
| S9x | 9 Dec 2025, 10:00 | status -> Declined |  |  |  |  |
| S10 | 10 Dec 2025, 10:00 | sale (daraz) | Magic Mug | 1 | 500 |  |
| S10b | 12 Dec 2025, 10:00 | status -> broken |  |  |  |  |
| S11 | 15 Dec 2025, 10:00 | sale (website) | Magic Mug | 2 | 550 | will be cancelled (no cancel status exists -> deleted) |
| S11x |  | delete sale S11 |  |  |  | cancellation workaround = delete |
| B11 | 15 Dec 2025, 12:00 | purchase | Magic Mug | -2 | 120 | MANUAL ADJUSTMENT workaround: negative purchase (no adjustment feature, no reason field) |
| S12 | 20 Dec 2025, 10:00 | sale (daraz) | Simple Mug | 2 | 450 |  |
| S12r | 28 Dec 2025, 10:00 | status -> Reattempt-Delivered |  | 100 |  |  |
| S13 | 21 Dec 2025, 18:00 | sale (daraz) | Premium...Edition (long name) | 1 | 1200 | long name; Daraz commission for an unlisted product |
| S13d | 22 Dec 2025, 10:00 | status -> Delivered |  |  |  |  |
| B12 | 31 Dec 2025, 23:30 | purchase | Double Flyer | 40 | 8 | year end 23:30 PKT |
| S14 | 31 Dec 2025, 23:30 | sale (website) | Magic Mug | 1 | 550 | year end 23:30 PKT |
| S14d | 2 Jan 2026, 10:00 | status -> Delivered |  |  |  |  |
| B13 | 1 Jan 2026, 00:30 | purchase | Magic Mug | 15 | 130 | New Year 00:30 PKT (= Dec 31 19:30 UTC) |
| S15 | 1 Jan 2026, 00:30 | sale (daraz) | Window Mug | 1 | 600 |  |
| S15d | 1 Jan 2026, 09:00 | status -> Delivered |  |  |  |  |
| B14 | 15 Jan 2026, 12:00 | purchase | Simple Mug | 10 | 85 |  |
| W1 | 5 Jan 2026, 11:00 | website order (2 products) | Magic Mug + Window Mug |  |  | website order with 2 products |
| W1dup |  | duplicate website order |  |  |  | duplicate website order event (second doc, same content) |
| S16 | 10 Jan 2026, 10:00 | sale (daraz) | Magic Mug | 30 | 500 | OVERSELL: more than available |
| S17 | 10 Jan 2025, 12:00 | sale (daraz) | Simple Mug | 1 | 450 | PREVIOUS January (2025) - must not merge with Jan 2026 |
| S17d | 12 Jan 2025, 12:00 | status -> Delivered |  |  |  |  |
| S18 | 12 Jan 2026, 10:00 | sale, double click (website) | Magic Mug | 1 | 550 | double click: same sale submitted twice at once |
| S19 | 8 Jan 2026, 10:00 | sale (self) | Simple Mug | 1 | 450 |  |
| S19r | 9 Jan 2026, 10:00 | status -> Return |  |  |  | self-platform return |
| M1 | 30 Nov 2025, 23:30 | marketing spend |  | 1000 |  |  |
| M2 | 1 Dec 2025, 00:30 | marketing spend |  | 2000 |  |  |
| M3 | 10 Jan 2026, 10:00 | marketing spend |  | 500 |  |  |
| P1 | 30 Nov 2025, 23:30 | payment received |  | 900 |  |  |
| P2 | 1 Dec 2025, 00:30 | payment received |  | 3000 |  |  |
| D1 | 31 Dec 2025, 23:30 | damage record |  | 200 |  |  |
| B4del |  | delete purchase B4 |  |  |  | purchase B4 deleted AFTER being used for costing/stock |

Expected results for each step are computed by the oracle from these rows (stock = purchased − dispatched + returned; sale cost from the purchase cost in force on the sale's Pakistan day; revenue/cost/profit per period).

## 4. Step-by-step results (Pakistan-time run)
Every step re-reads the app and compares 34–40 numbers: 6 stock cards × (purchased, sold, available), grand total investment, 15 Overview numbers (netSales, netUnits, directCosts, indirectCosts, grossProfit, advertisement, totalToReceive, totalReceived, pendingAmount, totalSalesDates, totalUnitsDates, netProfit, inProgress/inReturn/underProgress sales) and, for each created or edited sale, its 6 stored figures (total, productCost, designCost, commission, paymentToReceive, netProfit). "New failures" are the first time a wrong number appears; "persisting" are earlier failures still wrong.

| Step | checks | fail | new failures (area: check -> expected / actual) | persisting |
|---|---|---|---|---|
| tz | 1 | 0 |  | 0 |
| B1 buy - design cost opening | 34 | 0 |  | 0 |
| B2 buy - opening stock Magic Mug | 34 | 0 |  | 0 |
| B3 buy - month end 23:30 PKT | 34 | 0 |  | 0 |
| B4 buy - restock @120, 00:30 PKT Nov 1 (= Oct 31 19:30 UTC) | 34 | 0 |  | 0 |
| S1 sale - must cost 100 (B4 not yet effective in PKT) | 40 | 0 |  | 0 |
| S1d status | 34 | 0 |  | 0 |
| S2 sale - 23:45 PKT Oct 31 | 40 | 0 |  | 0 |
| S2p status | 34 | 0 |  | 0 |
| S3 sale - 00:20 PKT Nov 1 (= Oct 31 UTC) | 40 | 0 |  | 0 |
| S3d status | 34 | 0 |  | 0 |
| S4 sale - OVERSELL: no Window Mug purchased yet | 40 | 0 |  | 0 |
| S4d status | 34 | 0 |  | 0 |
| B5 buy | 34 | 3 | overview-all: directCosts -> 1810 / 1630<br>overview-all: grossProfit -> 1740 / 1920<br>overview-all: netProfit -> 1425 / 1605 | 0 |
| B6 buy - BACK-DATED: entered after the Nov 15 entry | 34 | 3 |  | 3 |
| B7 buy - long product name | 34 | 3 |  | 3 |
| S5 sale | 40 | 5 | sale-doc: S5.productCost -> 600 / 500<br>sale-doc: S5.netProfit -> 612.5 / 712.5 | 3 |
| S5p status | 34 | 3 |  | 3 |
| S5e edit - edited after placing: 5 -> 4 | 40 | 5 | sale-doc: S5e after edit .productCost -> 480 / 400<br>sale-doc: S5e after edit .netProfit -> 490 / 570 | 3 |
| B8 buy - month end 23:30 PKT | 34 | 3 |  | 3 |
| S6 sale - self sale, 23:40 PKT Nov 30 | 40 | 5 |  | 5 |
| S6d status | 34 | 3 |  | 3 |
| B9 buy | 34 | 3 |  | 3 |
| B10 buy - design cost rises 170->180 on Dec 1 PKT | 34 | 3 |  | 3 |
| S7 sale - 00:10 PKT Dec 1 | 40 | 5 |  | 5 |
| S7d status | 34 | 3 |  | 3 |
| S8 sale | 40 | 3 |  | 3 |
| S8r status | 34 | 4 | stock-card: Window Mug.available -> 18 / 15 | 3 |
| S9 sale | 40 | 4 |  | 4 |
| S9x status | 34 | 5 | stock-card: Simple Mug.available -> 6 / 4 | 4 |
| S10 sale | 40 | 7 |  | 7 |
| S10b status | 34 | 5 |  | 5 |
| S11 sale - will be cancelled (no cancel status exists -> deleted) | 40 | 7 |  | 7 |
| S11x delSale - cancellation workaround = delete | 34 | 5 |  | 5 |
| B11 buy - MANUAL ADJUSTMENT workaround: negative purchase (no adjustment feature, no reason field) | 34 | 5 |  | 5 |
| S12 sale | 40 | 5 |  | 5 |
| S12r status | 34 | 5 |  | 5 |
| S13 sale - long name; Daraz commission for an unlisted product | 40 | 8 | sale-doc: S13.darazCommission -> 210 / 0<br>sale-doc: S13.paymentToReceive -> 990 / 1200 | 6 |
| S13d status | 34 | 8 | overview-all: indirectCosts -> 682.5 / 472.5<br>overview-all: totalToReceive -> 6467.5 / 6677.5<br>overview-all: pendingAmount -> 6467.5 / 6677.5 | 5 |
| B12 buy - year end 23:30 PKT | 34 | 8 |  | 8 |
| S14 sale - year end 23:30 PKT | 40 | 8 |  | 8 |
| S14d status | 34 | 8 |  | 8 |
| B13 buy - New Year 00:30 PKT (= Dec 31 19:30 UTC) | 34 | 8 |  | 8 |
| S15 sale | 40 | 8 |  | 8 |
| S15d status | 34 | 8 |  | 8 |
| B14 buy | 34 | 8 |  | 8 |
| W1 web - website order with 2 products | 35 | 11 | overview-all: totalSalesDates -> 15100 / 14500<br>overview-all: totalUnitsDates -> 28 / 27<br>overview-all: underProgressSales -> 1150 / 550 | 8 |
| W1dup webDup - duplicate website order event (second doc, same content) | 36 | 11 | duplicate: W1dup duplicate website order creates no second sale -> 1 / 2 | 10 |
| S16 sale - OVERSELL: more than available | 40 | 10 |  | 10 |
| S17 sale - PREVIOUS January (2025) - must not merge with Jan 2026 | 40 | 10 |  | 10 |
| S17d status | 34 | 10 |  | 10 |
| S18 dbl - double click: same sale submitted twice at once | 35 | 12 | duplicate: S18 double click creates 1 sale -> 1 / 2 | 11 |
| S19 sale | 40 | 11 |  | 11 |
| S19r status - self-platform return | 34 | 11 |  | 11 |
| M1 marketing | 34 | 11 |  | 11 |
| M2 marketing | 34 | 11 |  | 11 |
| M3 marketing | 34 | 11 |  | 11 |
| P1 payment | 34 | 11 |  | 11 |
| P2 payment | 34 | 11 |  | 11 |
| D1 damag | 34 | 11 |  | 11 |
| B4del delBuy - purchase B4 deleted AFTER being used for costing/stock | 34 | 11 |  | 11 |
| END stored vs displayed dates (inventory) | 43 | 4 | date-stored: B9 UTC day == Pakistan day (2025-12-01) -> 2025-12-01 / 2025-11-30<br>date-stored: B10 UTC day == Pakistan day (2025-12-01) -> 2025-12-01 / 2025-11-30<br>date-stored: B13 UTC day == Pakistan day (2026-01-01) -> 2026-01-01 / 2025-12-31<br>sorting: fetchSales newest-first count of rows -> 20 / 21 | 0 |
| WINDOW Oct 2025 (2025-10-01..2025-10-31) | 15 | 0 |  | 0 |
| WINDOW Nov 2025 (2025-11-01..2025-11-30) | 15 | 3 | window: directCosts -> 2090 / 1900<br>window: grossProfit -> 1860 / 2050<br>window: netProfit -> 545 / 735 | 0 |
| WINDOW Dec 2025 (2025-12-01..2025-12-31) | 15 | 4 | window: indirectCosts -> 367.5 / 157.5<br>window: totalToReceive -> 2832.5 / 3042.5<br>window: pendingAmount -> -167.5 / 42.5 | 1 |
| WINDOW Jan 2026 (2026-01-01..2026-01-31) | 15 | 6 | window: totalSalesDates -> 17750 / 18250<br>window: totalUnitsDates -> 35 / 36<br>window: underProgressSales -> 16700 / 17200 | 3 |
| WINDOW Jan 2025 (prev year) (2025-01-01..2025-01-31) | 15 | 0 |  | 0 |
| WINDOW Nov 1 -> Jan 31 (crosses year) (2025-11-01..2026-01-31) | 15 | 9 |  | 9 |
| WINDOW Dec 31 -> Jan 1 (2 days) (2025-12-31..2026-01-01) | 15 | 0 |  | 0 |
| WINDOW Nov 30 only (2025-11-30..2025-11-30) | 15 | 0 |  | 0 |
| WINDOW Dec 1 only (2025-12-01..2025-12-01) | 15 | 0 |  | 0 |
| WINDOW Year 2025 (2025-01-01..2025-12-31) | 15 | 6 |  | 6 |
| WINDOW Year 2026 (this year) (2026-01-01..2026-12-31) | 15 | 6 |  | 6 |
| PRESET today @Jan 20 2026 12:00 PKT | 15 | 0 |  | 0 |
| PRESET today @Jan 1 2026 00:30 PKT | 15 | 0 |  | 0 |
| PRESET 30 days @Jan 20 2026 | 15 | 9 | preset: directCosts -> 1550 / 1570<br>preset: indirectCosts -> 522.5 / 312.5<br>preset: grossProfit -> 1700 / 1680<br>preset: totalToReceive -> 2727.5 / 2937.5<br>preset: pendingAmount -> 2727.5 / 2937.5<br>preset: totalSalesDates -> 18300 / 20000<br>preset: totalUnitsDates -> 36 / 38<br>preset: netProfit -> 177.5 / 567.5<br>(+1 more) | 0 |
| PRESET 90 days @Jan 20 2026 | 15 | 9 |  | 9 |
| PRESET all | 15 | 9 |  | 9 |
| PRESET unsupported | 4 | 4 | preset: last 7 days preset exists -> available / NOT AVAILABLE (only today/30/90/all + custom range)<br>preset: this month preset exists -> available / NOT AVAILABLE (only today/30/90/all + custom range)<br>preset: last month preset exists -> available / NOT AVAILABLE (only today/30/90/all + custom range)<br>preset: this year preset exists -> available / NOT AVAILABLE (only today/30/90/all + custom range) | 0 |
| OTHER | 10 | 9 | movement-log: stock movement log / history explains stock -> exists / NO collection or code - cannot trace<br>adjustment: manual stock adjustment with reason -> exists / NOT SUPPORTED (workaround B11 = negative purchase, no reason)<br>variants: product variants -> supported / NOT SUPPORTED (no product catalog; free-text names)<br>discount: discount/coupon -> supported / NOT SUPPORTED (only unit price, handleFee, freeShipping, paymentFee, tax)<br>cancel-refund: cancelled / refunded order status -> exists / NOT SUPPORTED (no such status; S11 deleted instead)<br>margin: margin % shown anywhere -> shown / NOT SHOWN (Overview shows profit only)<br>security: Firestore rules per role -> tested / NOT TESTED - no rules file in repo<br>stock-card: long-name product stock visible -> 9 units shown / NO CARD (page lists only 6 fixed products)<br>(+1 more) | 0 |
| LIVE UPDATE | 2 | 2 | cache: open Inventory page updates when another user adds stock (no reload) -> updated / NOT updated (one-shot fetch, no listener)<br>console: console.error calls during the whole run -> 0 / 1 | 0 |

### Sales documents that were wrong when stored (Pakistan run)
| Step | field | expected | app |
|---|---|---|---|
| S5.productCost | | 600 | 500 |
| S5.netProfit | | 612.5 | 712.5 |
| S5e after edit .productCost | | 480 | 400 |
| S5e after edit .netProfit | | 490 | 570 |
| S6.productCost | | 120 | 100 |
| S6.netProfit | | 110 | 130 |
| S7.productCost | | 240 | 200 |
| S7.netProfit | | 500 | 540 |
| S10.productCost | | 120 | 100 |
| S10.netProfit | | 112.5 | 132.5 |
| S11.productCost | | 240 | 200 |
| S11.netProfit | | 500 | 540 |
| S13.darazCommission | | 210 | 0 |
| S13.paymentToReceive | | 990 | 1200 |
| S13.netProfit | | 510 | 720 |

### Final state after the last step (B4del), Pakistan run
| check | expected | app | result |
|---|---|---|---|
| stock-card Double Flyer.purchased | 40 | 40 | pass |
| stock-card Double Flyer.sold | 3 | 3 | pass |
| stock-card Double Flyer.available | 37 | 37 | pass |
| stock-card Single Flyer.purchased | 40 | 40 | pass |
| stock-card Single Flyer.sold | 14 | 14 | pass |
| stock-card Single Flyer.available | 26 | 26 | pass |
| stock-card Thermocol Sheet.purchased | 30 | 30 | pass |
| stock-card Thermocol Sheet.sold | 30 | 30 | pass |
| stock-card Thermocol Sheet.available | 4 | 4 | pass |
| stock-card Window Mug.purchased | 20 | 20 | pass |
| stock-card Window Mug.sold | 6 | 6 | pass |
| stock-card Window Mug.available | 17 | 14 | FAIL |
| stock-card Magic Mug.purchased | 33 | 33 | pass |
| stock-card Magic Mug.sold | 11 | 11 | pass |
| stock-card Magic Mug.available | 22 | 22 | pass |
| stock-card Simple Mug.purchased | 20 | 20 | pass |
| stock-card Simple Mug.sold | 12 | 12 | pass |
| stock-card Simple Mug.available | 11 | 8 | FAIL |
| stock-card grand total investment | 12555 | 12555 | pass |
| overview-all netSales | 8750 | 8750 | pass |
| overview-all netUnits | 16 | 16 | pass |
| overview-all directCosts | 4450 | 4280 | FAIL |
| overview-all indirectCosts | 916.25 | 706.25 | FAIL |
| overview-all grossProfit | 4300 | 4470 | FAIL |
| overview-all advertisement | 3500 | 3500 | pass |
| overview-all totalToReceive | 7833.75 | 8043.75 | FAIL |
| overview-all totalReceived | 3900 | 3900 | pass |
| overview-all pendingAmount | 3933.75 | 4143.75 | FAIL |
| overview-all totalSalesDates | 31550 | 32050 | FAIL |
| overview-all totalUnitsDates | 61 | 62 | FAIL |
| overview-all netProfit | -2166.25 | -1586.25 | FAIL |
| overview-all inProgressSales | 2450 | 2450 | pass |
| overview-all inReturnSales | 3650 | 3650 | pass |
| overview-all underProgressSales | 16700 | 17200 | FAIL |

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

| Window | checks | PKT run fail | UTC run fail | New York run fail |
|---|---|---|---|---|
| WINDOW Oct 2025 (2025-10-01..2025-10-31) | 15 | 0 | 2 | 2 |
| WINDOW Nov 2025 (2025-11-01..2025-11-30) | 15 | 3 | 8 | 8 |
| WINDOW Dec 2025 (2025-12-01..2025-12-31) | 15 | 4 | 8 | 12 |
| WINDOW Jan 2026 (2026-01-01..2026-01-31) | 15 | 6 | 5 | 10 |
| WINDOW Jan 2025 (prev year) (2025-01-01..2025-01-31) | 15 | 0 | 0 | 0 |
| WINDOW Nov 1 -> Jan 31 (crosses year) (2025-11-01..2026-01-31) | 15 | 9 | 9 | 9 |
| WINDOW Dec 31 -> Jan 1 (2 days) (2025-12-31..2026-01-01) | 15 | 0 | 0 | 0 |
| WINDOW Nov 30 only (2025-11-30..2025-11-30) | 15 | 0 | 6 | 6 |
| WINDOW Dec 1 only (2025-12-01..2025-12-01) | 15 | 0 | 6 | 6 |
| WINDOW Year 2025 (2025-01-01..2025-12-31) | 15 | 6 | 8 | 10 |
| WINDOW Year 2026 (this year) (2026-01-01..2026-12-31) | 15 | 6 | 5 | 10 |
| PRESET today @Jan 20 2026 12:00 PKT | 15 | 0 | 0 | 0 |
| PRESET today @Jan 1 2026 00:30 PKT | 15 | 0 | 10 | 3 |
| PRESET 30 days @Jan 20 2026 | 15 | 9 | 9 | 9 |
| PRESET 90 days @Jan 20 2026 | 15 | 9 | 9 | 9 |
| PRESET all | 15 | 9 | 9 | 9 |
| PRESET unsupported | 4 | 0 | 0 | 0 |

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
- **A1**: Costing: a sale uses the unit cost of the latest purchase whose PAKISTAN calendar day is <= the sale's Pakistan day. If none exists yet, the earliest purchase cost is used.
- **A2**: Daraz commission is 17.5% for every product sold on Daraz (the app only knows rates for 9 named products, 0 for others).
- **A3**: A returned parcel in Fine condition goes back on the shelf for every product (the app only does this for Thermocol).
- **A4**: A Declined (refused) parcel comes back to the shelf; a 'broken' one does not.
- **A5**: Reattempt + damage consumes the product twice (same as the app).
- **A6**: Consumables: 1 flyer per dispatched order (Single if qty<=2 else Double, x2 on reattempt); Thermocol = qty (x2 on reattempt); thermocol returns to stock only for Return-Fine (same as the app).
- **A7**: Revenue/cost are reported on the date the status changed (delivered/returned/in-progress), others on the order date (same as the app).
- **A8**: Return loss = productCost + designCost - 60 if Fine + freeShipping + paymentFee, for ALL platforms (the app skips platform 'self').
- **A9**: A website order with several products must create one sale line per product.
- **A10**: Date pickers/filters mean Pakistan calendar days regardless of the viewer's computer time zone.
- **A11**: The 'Return', 'Declined' and 'broken' statuses count as dispatched first (stock left the shelf), as in the app.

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
