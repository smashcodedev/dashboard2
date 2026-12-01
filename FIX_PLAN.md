# FIX PLAN

Nothing in this plan has been built. No app code, real data or production was changed. Work starts only after you approve, on a new branch called `fixes`, step by step, with a test for each fix and an entry in `CHANGES.md` (what, why, before, after).
Plain words. "Seen in code" = I read it. "Test" = I ran it on my test database. "Guess" = marked.
Today is 1 Dec 2026. Money in Rs. All times in Pakistan time.

---

# 0. The short version

| | Count |
|---|---|
| Loopholes in the plan | **34** (S1-S12, D1-D10, P1-P8, N1-N4) |
| **1. Fix now** (follows a decision you already made) | **23** |
| **2. Fix, but you must decide something first** | **5** (3 questions, see section 2) |
| **3. Data fix** (the saved data is wrong, not only the code) | **2** (D5, N4) plus the list work for N1 and N3 |
| **4. Leave as it is** | **4** (S12, D2, D10, P3) |
| Part B features | Marketing edit; Sales list in true date order |

**What I still need from you (before I start):**
1. **1 decision left** (section 2): Repair page buttons. (Cost method: Latest price. Declined/broken Fine parcels: yes to all three. Both decided.)
2. **1 action:** copy your Firestore security rules for me (section 2, item 5). Needed only before Step 8 (Stock History).
3. **Later, not now:** your OK on the crochet list (section 6), asked again at Step 11.
4. Your **approval of this plan**.

Two small things I will assume unless you tell me otherwise (one line each): (a) sales with **no date** are shown in a separate group at the end with a "No date" label and a count banner (they have no true place); (b) the data fixes run through a **temporary admin-only page** in your own logged-in browser (dry run first, backup first, deleted from the code afterwards), because I can't touch your real data and I won't use keys.

---

# 1. Decisions you already made (I will follow these)
- Pakistan time (UTC+5) everywhere (D1, D8, D9).
- Edits to an old sale: non-money edits never recalculate cost; money edits show a before/after popup (Keep old cost / Recalculate); Repair "Fix" buttons get a popup with how many sales change and by how much (P2).
- Stock History tab: one line per stock change, free-plan friendly, no edit or delete of lines, a reason for every manual change (S1, S9).
- Oversell: warn, let them continue (S6).
- Orders in production: show "on shelf (blank)", "in production", "free"; cancelled printed orders are written off in the history (S5).
- Date filters: Today, Last 7 days, Last 30 days, This month, Last month, This year, Custom, All, in calendar days; "to" before "from" shows an error (D6, D7).
- Website order with several products: one sale per product, same order id (S3, P8).
- Delivered date = click time: not an issue (D2). No recalculation of old sales when a purchase changes, no month lock (P3).
- Crochet: stop new entries, keep old sales and totals exactly as they are. **I wait for your OK on the exact list before removing anything.**
- Returns: a Fine Thermocol goes back to stock; mugs and flyers do not.

---

# 2. Decisions I need (ask once)

### Decision 1. Cost method for same-day purchases (P1): **DECIDED: A. Latest price** (you chose it on 1 Dec 2026)
Rule that will be built: a sale uses the price of the newest purchase on or before the sale (by exact time); if two purchases have the same time, the one saved last wins, so it is never random. Old sales keep the cost they already have.
The options I gave you, for the record:
The story: 1 Dec you buy 100 mugs at Rs 200, then 100 mugs at Rs 250. On 2 Dec you sell 10 Magic Mugs at Rs 1,000 each.
- **Today's app (what you have now):** uses **one price per day**. If the purchases are at different times, the **earlier** one wins (Rs 200). If they have the same time (date only), it is a **coin flip** (I tested: about 60/40, not decided by entry order). Cost of the 10 mugs: Rs 2,000 or Rs 2,500.
- **A. Latest price (fix the bug only):** the sale uses the price of the **newest purchase on or before the sale**. Same time? the one entered **last** wins (so it's never random). 10 mugs = **Rs 2,500**, profit Rs 7,500. All 200 mugs would be costed at Rs 250 = Rs 50,000 while you really paid Rs 45,000, so profit is **Rs 5,000 too low** (safe side).
- **B. Average:** mix all 200 mugs into one pile, Rs 225 each. 10 mugs = Rs 2,250, profit Rs 7,750. All 200 mugs = **Rs 45,000**, exact in the long run. The price changes only when you buy.
- **C. First in, first out:** the first 100 sold cost Rs 200, the next 100 cost Rs 250. 10 mugs = Rs 2,000. 200 mugs = Rs 45,000, exact. Needs the app to remember batches, so it is the biggest change.
**Closest to how the app works now: A** (the app already means "the price in force on the sale day", it just picks the wrong one). **My recommendation: A** (smallest change, nothing new to learn; B is the more exact one if you want it later).

### Decision 2. Declined and broken parcels marked "Fine" (S10, P5, N2): **DECIDED: yes to all three** (1 Dec 2026)
So S10, P5 (Rs 60 part) and N2 become **Fix now** in Step 9: a Fine Declined/broken parcel adds its Thermocol back, gets the Rs 60 relief, and a typed damage cost counts on any status. Mugs and flyers still do not go back to stock.
The question as I asked it:
Today: Thermocol is not added back, the Rs 60 relief is not given, and a typed damage cost is ignored (in your file: 42 sales / 43 Thermocol sheets / Rs 2,520 / 14 damage entries of Rs 3,564).
Three yes/no parts. **My recommendation: yes to all three** (it is the same physical situation as a Return):
- (a) add the Thermocol back when the parcel is Fine,
- (b) give the Rs 60 relief when the parcel is Fine,
- (c) count a typed damage cost on any status (today only on Reattempt).

### Decision 3. Repair page buttons (P7)
- **Option 1:** remove "Alter Data" and "Start Migration" (one-time tools, already used; the code stays in git history), and put "Fix" and "Fix All Errors" behind the popup you already approved (count and amount of change). **My recommendation.**
- Option 2: keep all four, each behind a red warning popup.
- Option 3: keep as they are (not recommended: one click on "Alter Data" changes every website sale to WhatsApp).

### 4. Duplicate sales in future (S4): no decision needed
The 3 possible pairs are for you to check. For the future the app will stop duplicates like this (details in S4 below): a second sale with the same order id **and** same product, quantity and price is blocked with a message; same phone + product + price within 10 minutes shows "Possible duplicate, continue?"; website orders can only be added once per website order line; the Save button is locked while saving.

### 5. Your security rules (needed before Step 8)
How to copy them, step by step:
1. Open the Firebase console in your browser and open your project.
2. Left menu: **Build, then Firestore Database**.
3. Click the **Rules** tab (top).
4. Click inside the box, press **Ctrl+A**, then **Ctrl+C**.
5. Paste it into a plain text file called `firestore-rules.txt` and save it in `D:\ecommerce\private-data`. Tell me when it is there.
Rules are code, not data, so they hold no customer information. I won't change them in the console; I write new rules, test them on my emulator, and you publish them after you've read them.

---

# 3. Order of work (each step is a small, separate commit you can test and undo)

| Step | What | Fixes | Needs first |
|---|---|---|---|
| **0** | Branch `fixes`, `CHANGES.md`, baseline tests green, your 3 decisions + rules copy | | your answers |
| **1** | **Pakistan time** shared date helper; all pickers and displays use it | D1, D8 (part), D9 | none |
| **2** | **Date filters** (new list) and the range error | D6, D7 | Step 1 |
| **3** | **Lists in true date order** (Sales and every other date list), "No date" label, number dates | N1 (code), D3, D4, Part B2 | Step 1 |
| **4** | **Marketing edit** | Part B1 | Step 1 |
| **5** | **Editing an old sale**: keep cost on harmless edits, popup on money edits, Repair popup and buttons | P2, P7 | Decision 3 |
| **6** | **Cost rules**: same-day price, design cost rule, Daraz commission warning | P1, P6, P4, D8 (cost day) | Decision 1, Step 1 |
| **7** | **Duplicates and website orders** | S3, S4, P8 | none |
| **8** | **Stock History tab** and its security rules, opening balance | S1, S9 | your rules copy |
| **9** | **Stock page**: in production / on shelf / free, write-off of cancelled printed orders, oversell warning, return rules, unknown names, boxes, grand total | S2, S5, S6, S7, S10, S11, P5, N2 | Step 8, Decision 2 |
| **10** | **Refresh and reads**: stop re-reading on tab return, refresh button, live stock | S8 | Step 8 |
| **11** | **Crochet** stop-new | (your decision) | your OK on the list |
| **12** | **Bad data in your files**: dry run, backup, then your run | N1 (data), N3, N4, D5, D10 list, "WIndow Mug" | Steps 1-3, 5 |
| 13 | Guards on new data (delivered date before order date) | N3 (guard) | Step 1 |

Why this order: dates first (everything else shows or sorts dates); cost rules before the stock work is not needed, but the cost decision must be made before any profit number changes; the Stock History comes before the stock-page fixes because those write history lines.

### "How I test it myself" (per step, 3 or 4 checks you can do in the app)
- **Step 1:** set your Windows time zone to UTC and open the dashboard: dates and Overview months must be the same as on Pakistan time. An order dated 1 Jan 12:00 AM shows 1 Jan, never 31 Dec.
- **Step 2:** press each filter on 1 Dec 2026 and compare with the table in section 5 (e.g., Last month = 1 Nov to 30 Nov). Pick "to" before "from": an error shows, not all-time numbers.
- **Step 3:** open Sales: it starts oldest first (Oct/Nov 2025 on top, then Dec, then Jan 2026). Press the toggle: newest first. The 26 number-date sales (for example FP06681044708611, 24 Nov 2026) sit between the correct neighbours. Sales without a date show "No date" in a group at the end.
- **Step 4:** edit the Rs 2,000 Dec 1 entry to Rs 2,500: the Overview ad total changes straight away. Move it to 30 Nov: a popup shows November and December before and after. Delete still works.
- **Step 5:** change a customer name on an old sale: the cost and profit don't move. Change the quantity: the popup shows the cost and profit before and after.
- **Step 6:** enter 100 mugs at Rs 200 at 9 AM and 100 at Rs 250 at 6 PM, then a sale: cost is Rs 250 per mug (under Decision 1 option A), on any entry order, and the same when the two have the same time.
- **Step 7:** add a website order with 2 products: you get 2 sales with the same order id. Add the same order again: blocked with a message. Double-click Save: one sale.
- **Step 8:** every purchase, sale sent, return, delete and manual change appears as one line in Stock History; you cannot edit or delete a line; a manual change without a reason can't be saved.
- **Step 9:** with 20 blank mugs and 5 printed orders you see "on shelf 15, in production 5, free 10"; selling 12 shows the warning with Continue.
- **Step 10:** two browsers: add stock in one, the other shows it within seconds; returning to the tab no longer reloads everything.
- **Step 12:** the dry-run list shows each change (before and after) and nothing is saved until you type APPLY.

**Common undo:** every step is its own commit on `fixes`. Undo = revert that commit (nothing in Steps 1-7, 9-11 writes data). Steps 8 and 12 write data; their undo is described in those steps.

---

# 4. The 34 loopholes, one by one

Format: **Type** (Fix now / Decide / Data fix / Leave). Then what changes (file and function), how you see it working, the test, the risk, how to undo.

## Stock

**S1. No stock history; edit or delete changes past stock.** Type: **Fix now** (approved Stock History tab). Step 8.
- Change: new collection `stockMovements`; one line per event written in the **same all-or-nothing save** as the change itself: `api/Sales/*` (create, status to In-Progress/Delivered/Return, delete), `api/Inventory/*` (add, edit, delete). Deleting a sale or purchase now asks for a reason and writes a reverse line. New tab `pages/StockHistory/`. Rules for the free plan (create-only, no edit/delete, server time, reason required for manual types).
- See it: the new tab; buy 20 Magic Mugs, send 2: two lines, "20 before, 18 after".
- Test: emulator: every scenario step writes the right line; a line can't be edited or deleted (rules test); stock boxes equal the sum of lines.
- Risk: medium (touches every stock-changing save). Mitigation: lines are written beside the change; if the line fails the change is not saved (so history and data can't disagree).
- Undo: revert the commit; the `stockMovements` collection stays (harmless) and can be deleted from the Firebase console.

**S2. Products matched by typed text.** Type: **Fix now (small version, no new product list)**. Step 9.
- Change: `Inventory/Inventory.jsx` `stockSummary`: any name that is not one of the known products shows as an **"Unknown product name"** row with its units (so it never hides); cost lookup (`getCostingByDate`) and commission lookup compare names ignoring capitals and spaces; the website modal blocks "Add to sales" until the product is one of the known names.
- See it: a sale named "Magic Mugs" shows in a red row on the Inventory page instead of vanishing.
- Test: unit test for name matching; emulator: "Magic Mugs" sale appears as unknown row; "WIndow Mug" matches Window Mug for cost and commission.
- Risk: low. Undo: revert.
- Your file: 1 case ("WIndow Mug", ORD-280); fixed in the data step (Step 12).

**S3. Website order with several products saves only the first.** Type: **Fix now** (approved: one sale per product). Step 7.
- Change: `Website/components/WebsiteModal.jsx` (`reset`, `onSubmit`) and `WebsiteOrder.jsx` (`handleAddToSales`): save one sale per product line, same order id and a line number. Shipping/handling fee goes on the first line only so it isn't counted twice.
- See it: a website order with 2 Magic Mugs and 1 Window Mug creates 2 sales, total Rs 3,900.
- Test: emulator scenario W1 gives 2 sales; totals match the order; second click blocked.
- Risk: low to medium (the modal form is built around one product). Undo: revert.

**S4. Same sale saved twice.** Type: **Fix now**. Step 7.
- Change: `api/Sales/addSales.js`: (1) block a second sale with the same order id + product + quantity + price (message "already exists"); (2) website lines get a fixed id `web-<website order id>-<line>` and are saved with a "create only" check, so a second save can't make a copy; (3) Save buttons locked while saving (`AddSales.jsx`, `WebsiteModal.jsx`); (4) same phone + product + price within 10 minutes: "Possible duplicate, continue?".
- See it: press Save twice quickly: one sale. Add the same Daraz order id twice: message.
- Test: emulator: double save, retry, duplicate website event all give one sale (extends S18/W1dup).
- Risk: low. A real second order of the same item for the same customer needs the "Continue" button. Undo: revert.
- Your 3 possible pairs are for you to check; nothing is changed in your data.

**S5. Orders in production count as on the shelf; cancelled printed mugs never leave stock.** Type: **Fix now** (approved). Step 9.
- Change: `Inventory/Inventory.jsx`: from status **Printed** onward (your answer) count the order as "in production"; boxes show **On shelf (blank)** = purchased − sent − in production, **In production**, **Free**. Deleting or cancelling an order that was Printed or later asks "write off the printed mug?" and writes a **write-off** line in Stock History (`api/Sales/deleteSales.js`).
- See it: 20 blank mugs, 5 printed orders: on shelf 15, in production 5.
- Test: emulator: 5 printed orders then 1 cancelled: on shelf, in production and write-off all correct.
- Risk: medium (changes what the number on the box means). Undo: revert.

**S6. No warning when you sell more than you have.** Type: **Fix now**. Step 9.
- Change: `AddSales.jsx` (`onSubmit`), `WebsiteModal.jsx`, and the status change to In-Progress in `sales/sales.jsx` (`handleChange`): if quantity is more than "free" stock, a popup "12 on the shelf, 8 promised, 4 free; you are selling 10" with **Cancel / Continue anyway**. If they continue, the line in Stock History says "sold more than stock" and the box shows red "Oversold".
- Test: unit test of the check; emulator: the warning appears, Continue saves.
- Risk: low. Undo: revert.

**S7. Only 6 stock boxes.** Type: **Fix now (small)**. Step 9.
- Change: `Inventory/Inventory.jsx` (`ITEM_ORDER` and the card list): the 6 fixed boxes stay first, any other product that has purchases or sales gets its own box after them.
- Test: a product named anything with purchases shows a box.
- Risk: low. Undo: revert. (Crochet: see Step 11.)

**S8. No auto refresh; every page re-reads everything.** Type: **Fix now (small)**; the full reads reduction is **Later**. Step 10.
- Change: `main.jsx` (`QueryClient`): stop re-reading on tab return and keep data fresh for 5 minutes; a visible **Refresh** button; the Inventory stock boxes and Stock History update live from small totals (not whole collections). Hooks use `invalidateQueries({ queryKey })` (the correct form).
- See it: two browsers; change in one shows in the other within seconds. Reads per day on Firebase Usage drop.
- Test: emulator test counts reads per page before and after.
- Risk: medium (live listeners must be closed when you leave the page). Undo: revert.
- Later: loading only the date range being viewed.

**S9. A failed save can look successful on the Inventory page.** Type: **Fix now** (with Stock History). Step 8.
- Change: `Inventory/Inventory.jsx` (`handleSave`, `handleDelete`): the row appears only after the save succeeds; an error message shows when it fails.
- Test: emulator with a refused write: no row appears, error shown.
- Risk: low. Undo: revert.

**S10. Thermocol back on Return only.** Type: **Decide** (Decision 2). Step 9.
- If yes: `Inventory/Inventory.jsx` `stockSummary` adds Thermocol back for Fine Declined/broken too. Test: Fine Declined adds back. Risk low. Undo revert.

**S11. Grand Total Investment includes design cost rows.** Type: **Fix now (tiny)**. Step 9.
- Change: `Inventory/Inventory.jsx` (`grandTotal`): leave out "Design cost" and "Daraz commission" rows (they are rates, not purchases).
- Test: total equals the sum of stock purchases only. Risk: low (the number gets smaller). Undo: revert.

**S12. Reattempt + damage subtracts the product twice.** Type: **Leave as it is.** It matches the real world (the first mug was ruined, a second one was sent). With Stock History it will show as two clear lines ("sent" and "damaged"), so it is visible. Not verified whether you intended it.

## Dates

**D1. The computer's time zone decides the day and month.** Type: **Fix now** (approved). Step 1.
- Change: new `src/utils/pkTime.js`: `pkDay(date)`, `startOfPkDay`, `endOfPkDay`, `formatPk(date)`, `fromPickerDay(date)` (a picked calendar day becomes 12:00 AM Pakistan time whatever the computer says). Used by `Overview/utils/OverviewDateHelpers.js` (`isInRange`, `getRelevantDate`), `DatesController.jsx`, every `toLocaleDateString` (Inventory, Marketing, Payments, Damage, Assets, SubInventory, Sales), the date pickers' saving (`InventoryModel`, `AddSales`, `PaymentModal`, marketing form).
- See it: set Windows to UTC: same dates and same month totals as Pakistan time.
- Test: the scenario runs in Pakistan time, UTC and New York time and must give **identical** numbers (today they differ).
- Risk: medium (touches many screens; dates already saved at 12:00 AM Pakistan time stay correct). Undo: revert.

**D2. Delivered date = click time.** Type: **Leave as it is** (your decision).

**D3. Sales with no date are not loaded anywhere.** Type: **Fix now**. Step 3.
- Change: `api/Sales/getSales.js` and `api/Inventory/getInventory.js`: read all documents without the "sorted by date" request (same number of reads) and sort in the app. A **"No date" group with a count banner** at the end of the list.
- Test: emulator: a sale with no date appears in the list and in the Overview "no date" count. Risk: low. Undo: revert.

**D4. Dates saved as text sort to the top.** Type: **Fix now**. Steps 3 and 13.
- Change: the new shared sort understands text dates; `Uplaod/Upload.jsx` (`normalizeToTimestamp`) now turns numbers into real dates too and **rejects** a row it cannot read instead of saving it untouched.
- Test: import of text, number and unreadable dates. Risk: low. Undo: revert. (0 text dates in your file.)

**D5. Old imports may have read day/month wrongly.** Type: **Data fix**. Step 12.
- Change: no code; a dry-run list of suspicious sales (delivered before ordered, order date after export date, more than 90 days between order and delivery) for you to review one by one. Nothing guessed or changed automatically.
- Undo: backup restore.

**D6. "30 days" = 720 hours.** Type: **Fix now**. Step 2.
- Change: `Overview/utils/OverviewDateHelpers.js` (`isInRange`) and the copy in `sales/sales.jsx` replaced by one function with the approved list. Exact ranges on 1 Dec 2026 (see section 5).
- Test: each filter on fixed "today" values (1 Dec, 1 Jan 00:30). Risk: low. Undo: revert.

**D7. "To" before "from" shows everything.** Type: **Fix now**. Step 2.
- Change: `Overview/hooks/useOverviewData.js` (`isCustomRangeValid`) and `OverviewFilteredData.js`: show "End date must be after start date" and zero numbers. Test: reversed range shows the error. Risk: low. Undo: revert.

**D8. Cost lookup uses the UTC day.** Type: **Fix now** (with the cost step). Step 6.
- Change: `sales/AddSales/utils/transformCosting.js` and `sales/utils/transformCosting.js` (same code twice, merged into one): group by Pakistan day, not UTC day (and see P1 for which price wins).
- Test: purchase at 1:00 AM Pakistan time counts as that Pakistan day. Risk: low. Undo: revert.

**D9. The Sales page has its own copy of the date rules.** Type: **Fix now**. Step 1.
- Change: `sales/sales.jsx` (lines ~90-112 and its own `isInRange`) uses the shared `OverviewDateHelpers` + `pkTime` functions. Test: same sale in the same period on Sales and Overview. Risk: low. Undo: revert.

**D10. Old sales got delivered date = order date.** Type: **Leave as it is** (it is a past migration; with D2 accepted these dates are as good as your clicks). I list the 62 sales (Rs 87,065) in the Step 12 report so you can look; nothing is changed.

## Profit

**P1. Two purchases of one product on the same day: older price wins.** Type: **Decide** (Decision 1). Step 6.
- Change (if A): `transformCostingData` (both copies, merged) keeps **one entry per purchase** with its exact time; `getCostingByDate` picks the newest purchase on or before the sale; same moment: the one saved last wins (uses the purchase's `createdAt`, so it is never random).
- See it: the "9 AM Rs 200, 6 PM Rs 250" story gives Rs 250 per mug, in any entry order.
- Test: the `sameday` test becomes a regression test (all cases must give the newest price, same-moment cases must be stable).
- Risk: medium (changes the cost on **new** sales; old sales keep their saved cost). Undo: revert.

**P2. Editing a sale re-prices its cost from today's inventory.** Type: **Fix now** (approved). Step 5.
- Change: `sales/components/SalesDetailedModal.jsx` (`saveField`) and `api/Sales/updateSales.js` (`updateSalesRecord`): fields that don't affect money (name, phone, city, address, notes, tracking id, images) are saved with `updateSaleSimple` (no recalculation). Money fields (product, quantity, price, platform, date, fees, additional cost, damage) show the popup: "Cost Rs 2,000 becomes Rs 2,200; profit Rs 8,000 becomes Rs 7,800. **[Keep old cost] [Recalculate]**". Quantity or product edits can't keep the old cost, so the popup only shows before and after. `Repair/Repair.jsx` "Fix" and "Fix All Errors": popup "N sales will change, total profit change Rs X".
- Test: emulator: name edit leaves cost 2,000 (today it becomes 2,200); money edit shows the popup values; Keep old cost saves the field only.
- Risk: medium. Undo: revert.

**P3. A sale made before its purchase keeps cost 0.** Type: **Leave as it is** (your decision: no recalculation). In your file: **0 cases**. The "cost missing" flag is on the Later list.

**P4. 0% Daraz commission for products not on the list.** Type: **Fix now (small)**. Step 6.
- Change: `sales/AddSales/utils/calculateSalesValues.js`: on Daraz, an unknown product shows a popup "No commission rate for X" with Continue (like the oversell popup) instead of a hidden console message. Test: unknown product on Daraz shows the popup. Risk: low. Undo: revert. (0 of 306 Daraz sales affected today.)

**P5. Return loss rules.** Type: **Decide** (Decision 2), with these safe parts **Fix now**: Step 9.
- Change: `Overview/hooks/useOverviewCalculations.js` returns block: count **every** platform (self too; 0 cases today); Rs 60 and the damage cost follow Decision 2; flyers are written off in Stock History on a return. Courier stays as typed (one number).
- Test: scenario S8/S9/S19 returns match the oracle. Risk: medium (Overview profit changes for past periods by a few thousand: Rs 2,520 and Rs 3,564 in your file). Undo: revert.

**P6. Design cost: new sale 0, edited sale Rs 170.** Type: **Fix now**. Step 6.
- Change: `calculateSalesValues.js` (new sale) and `sales/utils/calculateFinancials.js` (edit) use **one** function: the newest Design cost row on or before the sale; if none, the earliest row; if there are no rows at all, 0 with a visible warning. The hard-coded 170 goes away.
- Test: both paths give the same number. Risk: low. Undo: revert.

**P7. Repair page buttons rewrite data with no question.** Type: **Decide** (Decision 3). Step 5.
- If Option 1: remove the "Alter Data" button and the "Sales Data Migration" box; "Fix" and "Fix All Errors" get the popup. Files: `Repair/Repair.jsx` (`handleCl`, `handleCli`, `fixSale`, `fixAllSales`), `Uplaod/update.js`. Test: no button writes without a confirm. Risk: low. Undo: revert.

**P8. Lost website lines lose revenue, cost and commission.** Type: **Fix now** (same as S3). Step 7.

## New from your file

**N1. 26 sales with a number date.** Type: **Fix now** (code, Step 3) **and Data fix** (Step 12).
- Code: the shared date reader understands numbers, so these 26 sort in their true place (Step 3); the importer no longer saves numbers (Step 13).
- Data: Step 12 dry run lists the 26 (order id, product, old number, new real date, e.g. FP06681044708611: 1795513474000 becomes 24 Nov 2026, 2:44 PM). You approve; then they are converted.
- Test: the dry run equals the list in my checks (26 sales, Rs 35,394). Undo: backup restore.

**N2. Damage cost on non-reattempt statuses is ignored.** Type: **Decide** (Decision 2c). Step 9.

**N3. 4 delivered sales dated before their order.** Type: **Fix now (guard)** and **Data fix**. Steps 12, 13.
- Guard: saving a delivered date earlier than the order date shows a warning popup.
- Data: the 4 are listed (236079581260790, ORD-PEX-0177, ORD-138, 231761974596029); you correct them by hand in the app (edit the date) or approve a fix.
- Test: guard popup appears. Undo: edit back.

**N4. 1 sale with an old-formula profit.** Type: **Data fix** (ORD-196: stored −Rs 1,226, formula gives +Rs 1,974). Step 12: listed in the dry run; you decide Recalculate (using the popup from Step 5) or leave.

---

# 5. Date filters, exact ranges (approved list; example today = Tuesday, 1 Dec 2026)

| Filter | From (start of day) | To (end of day) |
|---|---|---|
| Today | 1 Dec | 1 Dec |
| Last 7 days | 25 Nov | 1 Dec |
| Last 30 days | 2 Nov | 1 Dec |
| This month | 1 Dec | 1 Dec (month so far) |
| Last month | 1 Nov | 30 Nov |
| This year | 1 Jan 2026 | 1 Dec 2026 |
| Custom | first picked day | last picked day, whole day included; "to" before "from" shows an error |
| All | everything | everything |
All in Pakistan time, same on Overview and Sales. "90 days" goes away.

---

# 6. Crochet: everything I would change (nothing is touched until you say OK)
| # | File and place | Change |
|---|---|---|
| 1 | `sales/AddSales/config/salesFormConfig.js` (Product Category, Product Type) | remove "Crochet" and its 6 items |
| 2 | `sales/AddSales/AddSales.jsx` (lines ~194-208) | remove the crochet-only fields and label switch |
| 3 | `sales/config/websiteFields.js` (lines ~189-205) | remove crochet items from the website window |
| 4 | `Inventory/Inventory.jsx` (lines 41-42 purchase categories) | remove "Crochet Item (Gajra)" and "(Bag)" from the **new-entry** choices; old rows keep their name and still show |
| 5 | `sales/AddSales/utils/calculateSalesValues.js`, `config/crochetStaticConfig.js`, `sales/utils/calculateFinancials.js`, `sales/components/SalesDetailedModal.jsx` | **kept** so the 6 old crochet sales can still be opened and edited with the right cost; marked "legacy" in a comment |
Not touched: old crochet sales, totals, Overview, charts, importer. Your file has 6 crochet sales (5 delivered or returned). Old totals stay exactly the same.

---

# 7. Part B1. Marketing edit

**What the Marketing tab does today (seen in code):**
- `pages/Marketing/Marketing.jsx`: a table with Date, Expense Type, Ad ID, Amount and a **Delete** button only. No Edit. `formatDate` uses the computer's zone (`toLocaleDateString`).
- `pages/Marketing/AddMarketing.jsx` + `config/MarketingFormConfig.js`: a separate Add page (date, expense type, ad id, amount). The form only checks "required"; **amount can be 0 or negative**.
- `api/Marketing/addMarketing.js`: saves the amount as a number; date as given, or the server time if empty. There is **no update function and no update hook**. `fetchMarketing` reads all entries unsorted.
- Who uses marketing: the Overview ad total (`useOverviewCalculations.js`: `summary.advertisement`, filtered by `date`); and sales: when a sale is given an Ad ID, its `adCost` = the amount of the **first** marketing entry with that Ad ID ÷ number of sales with that ad id (`sales/utils/ComputeAdCost.js`), saved on the sale at that moment. `adCost` is not used in the Overview profit or money to receive (my check: 0 of 360 sales).

**What I will build (Step 4):**
- An **Edit** button next to Delete on each row (`Marketing.jsx`), opening the same form as Add, pre-filled (`AddMarketing.jsx` form reused as a window).
- New `api/Marketing/updateMarketing.js` + `hooks/Marketing/useUpdateMarketing.js` (saves with `updatedAt`).
- Checks (also added to Add): amount above 0, a valid date, expense type and Ad ID required; the date saved as 12:00 AM Pakistan time of the picked day.
- **Month-move popup:** if the new date is in another month: "Moves Rs 2,000 from Nov 2026 to Dec 2026. Overview Nov ad spend 5,000 becomes 3,000; Dec 1,000 becomes 3,000. [Cancel] [Save]". A popup also shows old and new values for any amount change.
- After saving, the data is re-read right away (correct `invalidateQueries({queryKey:["marketing"]})`), so the Overview and every total update at once.
- Delete keeps working, and also asks before deleting (same popup style).
- Note shown in the popup: sales that already took an ad cost from this entry keep their saved number (no recalculation, as you decided).
- **Test:** emulator: totals before and after an edit (amount change, date moved across a month, delete), validation refusals, dates in Pakistan time under three time zones.
- **Risk:** low. **Undo:** revert the commit (edited entries keep their new values; the old value is in the popup you saw).

**Found while reading (not fixing now, Later):** if two marketing entries share the same Ad ID, sales use only the first one (`computeAdCost` uses `Marketing.find`).

---

# 8. Part B2. Sales list in true date order

**Reproduced** (`audit-tests/scenario/sortrepro.mjs`, the table's real sort code with real Firestore dates):
With the default sort the Sales list reads **newest first**: Jan 2026, Dec 31, Dec 1, Nov 30, Nov 1, Oct 31 2025 (top to bottom). That is correct newest-first order but it is the opposite of what you want, and it is why Jan appears "before" Nov.
**Exact causes:**
1. **Default direction is newest first** (`components/Table/Table.jsx`, `useState({ key: columns[0]?.key, dir: "desc" })`). The Sales, Marketing, Payments, Inventory and Assets tables all use this table.
2. **Number dates always jump to the top** (newest first) or to the bottom (oldest first). The table compares them as numbers; a number date like 1,795,496,400,000 is always bigger than a real date's internal number (63,931,093,200), so a sale from 24 Nov 2026 with a number date is shown above 29 Feb 2028. Your 26 number-date sales are affected (N1).
3. **Sales with no date are never loaded** (`api/Sales/getSales.js`, `orderBy("date")`), so they can't appear at all (D3).
4. **The comparison is shaky for missing or equal values** (`valA > valB ? factor : -factor`): with several rows without a date, the order can change from refresh to refresh. One missing row stayed at the end in my test; I have not proven the shaky case with many rows (guess).
5. The Damage page has its own sorts: `Damag/index.jsx` lines 46-47 and 56 use `new Date(date)` on a Firestore date, which gives an invalid date (the comparison returns NaN), so its "my damage" list is not date-ordered (found in the first audit).
6. Not a cause: sorting by month name or dropping the year: the table compares the full date (year included). January 2025 and January 2026 never mix.
**Where the records come from:** number dates = imported or edited outside the dashboard form (guess); no date = never loaded; I find both with the Step 12 dry run (number = type check on the `date` field; no date = a read of all documents without sorting).

**What I will build (Step 3):**
- One shared `compareDates(a, b)` in `src/utils/pkTime.js` that turns **any** date (real date, number, ISO text, or missing) into a real moment first, then compares moments; ties are broken by `createdAt`, then by id, so the order never changes between refreshes.
- Sales default = **oldest first** (Oct/Nov 2025 on top, then Dec, then Jan 2026, reading down), as you asked. One-line reason newest first can be better: it puts today's work at the top without scrolling through a year of old sales. I follow your wish.
- A visible **Oldest first / Newest first** toggle above the table; clicking the Date header does the same.
- Number-date sales sort at their **real** date. Sales with **no date** show "No date" in a group at the end, with a banner "N sales have no date".
- The same helper and default for **Inventory, Marketing, Payments, Assets, SubInventory, Website orders, Damage** and the Overview damage table.
- Dates always display with the year (for example "1 Jan 2026").
- **Tests:** sales on 31 Oct, 1 Nov, 30 Nov, 1 Dec, 31 Dec, 1 Jan, 29 Feb (leap year 2028), plus a number-date sale, a text-date sale and a missing-date sale, in both directions, repeated 20 times (stable), under Pakistan, UTC and New York time; Jan 2025 and Jan 2026 stay apart.
- **Risk:** low to medium (one shared sort for many tables). **Undo:** revert.

---

# 9. Bad data that already exists (Step 12)

Your data has these problems on its own: 26 number dates (N1), 4 delivered-before-ordered sales (N3), 1 old-formula profit (N4), possible wrong months from old imports (D5), 62 delivered dates equal to order dates (D10, list only), 1 name "WIndow Mug" (S2).

**Process (nothing changes without you):**
1. **Backup first.** You press "Export Full Backup" on the Repair page again (or a new backup button) and I check the file's count (981 or more). The same backup is the way back.
2. **Dry run.** A temporary, admin-only page in your own logged-in dashboard reads the sales, **changes nothing**, and shows a table: order id, field, **before**, **after**, reason. It also saves the list as a file in `D:\ecommerce\private-data`. I check it against my local copy of your file.
3. **Your approval** of each group of changes (N1, N3, N4, "WIndow Mug", D5 suspects), one group at a time.
4. **First on a copy:** I run the whole thing on my emulator with your backup file loaded, and give you the before/after totals (Overview by month, before and after) to read.
5. **Then on real data, by you:** the page's Apply button needs you to type `APPLY`, makes its own backup file first, writes in small batches, and shows a final count. The page is **deleted from the code** after use.
6. **I never change your real data and never use real keys.**
**Undo:** the backup file plus a "Restore" list from the dry run (every changed field with its old value) restores each document. I give you the restore steps with the dry-run file.
**Assumption:** a temporary page in your own login is the safest way without keys; a service-account key script would give full power over everything and I recommend against it. Tell me if you want something else.

---

# 10. Later list (one line each, not in this plan)
- "Cost missing" flag for sales saved with no cost.
- Average or first-in-first-out cost method (after Decision 1).
- Delivered-date box next to "Delivered".
- Product list with website-name matching and merging of old names.
- Loading only the date range being viewed (reads on the free plan); security rules for the existing collections.
- Same Ad ID on two marketing entries: sales use only the first.
- Missing features: discounts, variants, partial returns, cancel/refund status, margin %.
- Leftover fields in data (`Phone`, `month`, `type`, `__breakdown`); package and code warnings; `src/pages/extra` folder; unused `prepareWebsiteOrderForSales.js`.

---

# 11. Where this stands
- **Questions needing your answer now: 3 decisions + 1 action (copy the rules).** Crochet list: your OK needed only at Step 11.
- I wait for your approval of this plan. When you approve I start Step 0 on branch `fixes`, test on the emulator and my local copy only, and update `CHANGES.md` after each fix.
