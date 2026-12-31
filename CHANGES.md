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

---

## Step 3: lists in true date order, "No date" records, number dates (D3, D4, N1 code part, Part B2)

**What changed**
- New `src/components/Table/sortRows.js`, used by the shared table (`components/Table/Table.jsx`, so Sales, Marketing, Payments, Inventory, Assets, Sub-inventory and Website orders all get it). Date columns are now sorted as real moments: Firestore dates, number dates and text dates all land in their true place; records with no date go last in both directions; ties fall back to `createdAt`, then id, so the order never changes between refreshes.
- The default is now **oldest first** (Oct/Nov 2025, then Dec, then Jan 2026, reading down). A new button next to the search box switches between **Oldest first** and **Newest first**. Clicking the Date heading does the same.
- A note above the table says how many records have no date ("N record(s) have no date and are shown at the end").
- `api/Sales/getSales.js` and `api/Inventory/getInventory.js` no longer ask the database to sort by date (that silently skipped any record with no date). They read everything and sort in the app (newest first, no date last). Same number of reads.
- Damage page (`Damag/index.jsx`): its three own date sorts now use the same date comparison (before, two of them compared invalid dates).
- Every date on these lists shows the year (for example `1 Jan 2026`), so January 2025 and January 2026 can't be confused.

**Why**: the Sales list showed newest first (so Jan 2026 sat above Nov 2025), number-date sales were always pushed to the very top, and sales without a date never appeared at all.

**Before and after (sort of the table's real code, oldest first)**
- Before: `NUMBER date 24 Nov 2026` was **last** (after Feb 29 2028); with newest first it was **first**; a no-date row was first when oldest first.
- After: the number-date sale sits between 1 Jan 2026 and 29 Feb 2028 in both directions; the no-date record is always last; the list starts with the oldest date.

**Tests**: `audit-tests/fixes/sorting.test.jsx` (7 tests, including 20 shuffles for stability and the real table rendered) passes in Pakistan, UTC and New York time (`npm run test:fixes:pk|utc|ny`); `fixes/dates-in-lists.emu.test.js` (emulator, `npm run test:fixes:emu`): a number date is in its true place and an undated sale and an undated purchase are still loaded.
**Risk**: low to medium (one shared sort for many tables). New default order means today's sales are on the last page; use the button for newest first.
**Undo**: `git revert` the commit. Nothing was written to your data.

---

## Step 4: Marketing edit (Part B1)

**What the Marketing tab did before**: a table (date, type, Ad ID, amount) with **Delete only**. No edit existed (no update code at all), and the Add form accepted an amount of 0.

**What changed**
- New **Edit** (pencil) button on every row of the Marketing tab (`pages/Marketing/Marketing.jsx`). It opens the **same form as Add**, filled in (`pages/Marketing/components/MarketingEditModal.jsx`, uses the same field list `config/MarketingFormConfig.js`).
- After you press Save, a check popup shows **Before / After** for every field that changed, and what happens to the **monthly ad total** (for example "Dec 2026: Rs. 2,500 becomes Rs. 3,000"; if the date moves to another month it shows both months). Then **Confirm and save**.
- New `api/Marketing/updateMarketing.js`, `api/Marketing/validateMarketing.js`, `hooks/Marketing/useUpdateMarketing.js`. Checks (also applied to the Add form now): amount above 0, a valid date (Add may still leave it empty = server time, as before), expense type chosen, Ad ID filled. The date is saved as the Pakistan moment picked in the form.
- After saving, the list is read again straight away (`invalidateQueries({ queryKey: ["marketing"] })`), so the Overview and every total use the new value. The Add hook now uses the same correct form.
- Delete works as before (it already asked first).
- The popup says that sales which already took an ad cost from this entry keep the number they saved (no recalculation, as you decided).

**Tests** (`audit-tests/fixes/marketing.test.js` pure, 12 tests; `marketing.emu.test.jsx` emulator + the real Marketing page, 6 tests; both pass in Pakistan and UTC time): Add refuses 0 and an empty Ad ID; Edit refuses a bad date, negative amount, missing id (nothing saved); real flow: press Edit, change Rs 2,000 to Rs 2,500, popup shows both numbers and "Dec 2026: Rs. 2,500 becomes Rs. 3,000", Confirm; Overview December ad spend goes 2,500 to 3,000 and November stays 1,000; moving the entry from 1 Dec to 30 Nov changes Nov to 3,500 and Dec to 500; delete updates the totals.
**Risk**: low. The Add form now refuses an amount of 0.
**Undo**: `git revert` the commit. Edited entries keep their new values (the old values were shown in the popup).

---

## Step 5: editing an old sale, and the Repair page (P2, P7, and the cause of N1)

**What changed**
- Editing a field in the **sale detail window** now depends on the field (`pages/sales/components/SalesDetailedModal.jsx`, `saveField`):
  - **Names, phone, city, notes, tracking id, images and the status** are saved exactly as typed and **never recalculate the cost or profit** (new `updateSaleAsync`, the same simple save the table already used).
  - **Fields that change money** (quantity, price, product, platform, order date, handling, shipping, payment fee, tax, additional cost) show a **popup** (`pages/sales/components/SaleChangePopup.jsx`) with a table: **Saved now / Keep old cost / Recalculate** for product cost, design cost, payment to receive and profit. You choose **Keep old cost** (the change is saved, product cost and design cost stay as saved), **Recalculate** (re-priced with today's purchase prices) or **Cancel** (nothing saved). For quantity and product edits only Recalculate is offered (the cost depends on them). If nothing would change, it saves without a popup.
- New `api/Sales/buildSaleUpdate.js` holds the shared calculation, so the popup shows exactly what will be saved. `api/Sales/updateSales.js` uses it and accepts `keepCost`.
- **Repair page** (`pages/Repair/Repair.jsx`): the **"Alter Data"** button (changed every website sale to WhatsApp) and the **"Sales Data Migration / Start Migration"** box are removed, and `pages/Uplaod/update.js` is deleted (the code stays in git history). **"Fix"** and **"Fix All Errors"** now open a popup first: "N sale(s) will change, total product cost +/- Rs X, total profit +/- Rs Y", then "Yes, change N sale(s)".

**A second bug fixed on the way (found while reading the code, confirmed by test):** the old money-save turned every number-looking value into a number, including **order ids, tracking ids and phone numbers**, and it saved an edited **order date as a plain number** (a date picker value was converted with `Number(...)`). That is how your file got **26 sales with a number date, 183 with a number tracking id, 36 with a number order id and 23 with a number phone** (some of these can also come from imports, so the counts are consistent with this cause, not proof of it). Now only real money fields are turned into numbers; dates are saved as real dates; everything else is saved as typed (leading zeros stay).

**Before and after (the plan's story: 10 mugs sold with cost Rs 2,000, then the purchase price corrected to Rs 220)**
- Before: editing only the customer name changed the cost to Rs 2,200 and the profit by Rs 200.
- After: the same edit leaves the cost at Rs 2,000. Changing the price from 1,000 to 1,100 shows: profit now 6,300; Keep old cost 7,300; Recalculate 7,100 (cost 2,200). Keep old cost saves product cost 2,000.

**Tests**: `audit-tests/fixes/editsale.emu.test.jsx` (9 tests, emulator + the real sale detail window): name/phone/tracking id edit leaves cost 2,000 and keeps `03009998888` and `00456`; preview numbers above; Keep old cost vs Recalculate saved values; quantity/product cannot keep cost; an edited date is saved as a real date; the money path keeps `00789`/`00012` as text; in the real window a name edit shows no popup, a price edit shows the popup with Rs 2,000 / 2,200 / 7,300, Keep old cost saves price 1,100 with cost 2,000, Cancel saves nothing. All fix tests pass in Pakistan and UTC time; the full scenario is unchanged (417 checks still open in Pakistan time, all on later steps).
**Risk**: medium (edit paths of the sale window). **Undo**: `git revert` the commit. No data was written by the code change.
**Found while reading, for the Later list:** the sale detail window shows "payment to receive" and profit with the ad cost subtracted, but the saved values do not subtract it, so the screen and the saved numbers can differ for sales with an Ad ID.

---

## Step 6: cost rules, "Latest price" (P1, D8, P6, P4)

**What changed**
- **Same-day purchase prices (P1, your decision: Latest price).** A sale now uses the price of the **newest purchase made on or before it, by exact time**. If two purchases have the same moment (date only), the one **saved last** wins, so it is never random. Old sales keep the cost they already have. (`pages/sales/utils/transformCosting.js` now keeps **one entry per purchase** instead of merging purchases per UTC day and letting the oldest win.)
- A sale saved with **no time** (exactly 12:00 AM Pakistan time) counts as the **end of its day**, so a purchase made later that day applies (`pages/sales/utils/getCostingByDate.js`). If no purchase exists yet, the earliest one is used (as before).
- The two copies of the cost-table code are now one (`sales/AddSales/utils/transformCosting.js` re-exports it). A purchase with no date or no name is skipped (before it crashed).
- **Design cost (P6)** uses the same rule. With no Design cost row at all, a **new sale and an edited sale both give 0** (an edited sale used to get a hard-coded Rs 170: `sales/utils/calculateFinancials.js`).
- **Messages before saving (P4, P6)** in Add Sales (`AddSales.jsx`, new `getCostingWarnings`): a Daraz sale of a product with no commission rate ("The commission will be Rs 0"), no Design cost found for the date, or no purchase price found for the product. You can still press OK to save anyway.
- Cost lookups no longer depend on the UTC day (D8): everything is by exact time.

**Before and after (your story: 9 AM Rs 200, 6 PM Rs 250, sale on 2 Dec)**
- Before: Rs 200 (the older one wins); same moment (date only): a coin flip (about 60/40), not decided by the order you typed.
- After: **Rs 250 in every case and every order**; 6 PM Rs 200 after 9 AM Rs 250 gives Rs 200 (newest, not cheapest); same moment: the one saved last; 11 PM 30 Nov and 1 AM 1 Dec: the 1 AM price. A sale at 7 AM on 1 Dec uses the first purchase of that day (Rs 200), noon Rs 200, 10 PM Rs 250.
- In my scenario the sale cost/profit checks went from 15 wrong stored values to 1 (the remaining one is the unlisted Daraz product, which now shows the warning).

**Tests**: `audit-tests/fixes/cost.test.js` (15 tests, pass in Pakistan/UTC/New York time); scenario oracle updated to the Latest price rule (`scenario/oracle.js`, assumption A1) and Daraz rule (A2).
**Risk**: medium (changes the cost of **new** sales only). **Undo**: `git revert` the commit; saved sales were never rewritten.

---

## Step 7: website orders with several products, and duplicate sales (S3, S4, P8)

**What changed**
- **A website order with several products now becomes one sale per product** (`pages/Website/components/WebsiteModal.jsx` + new `pages/Website/utils/buildWebsiteSales.js`). Line 1 is what is on the screen (you can still change price, fees, status). Every other line takes its own product, quantity and price from the order, and the customer, date and status from line 1. **The courier/handling/payment fee and tax stay on line 1 only**, so they are not counted twice. If a product title on the website is not a known mug, the app says so and does not add the order (before, the extra products were silently lost).
- All lines are saved **together, all or nothing** (`api/Sales/addWebsiteSales.js`), with fixed ids `web-<website order id>-1`, `-2`. The email to the customer now shows the **total of all lines**.
- **A second save of the same sale is refused.** (`api/Sales/addSales.js`): a website order line can be saved once; a dashboard sale with the **same order id + product + quantity + price** can be saved once. The check is made inside the database, so a **double click or a retry at the same moment still makes only one sale**. The message: "This sale already exists ..." / "This website order was already added to sales."
- **"Possible duplicate" question** (never blocks): Add Sales asks if a sale with the same phone, product and amount was saved in the last 10 minutes; the website order page asks if a sale with the same phone, product and amount came from another website order within 10 minutes of this order's date (`pages/sales/utils/possibleDuplicate.js`). This catches the website sending an order twice as two separate order documents.
- `hooks/Sales/useAddSales.js` refreshes the lists with the correct call form.

**Before and after (the plan's order: 2 Magic Mugs at Rs 1,200 + 1 Window Mug at Rs 1,500, courier Rs 200)**
- Before: one sale of Rs 2,400 (the Window Mug line was lost); saving twice made two sales.
- After: **two sales** (Magic Mug x2 Rs 2,400 with courier Rs 200; Window Mug x1 Rs 1,500 with its own cost and design cost) = Rs 3,900; saving it again changes nothing.

**Tests**: `audit-tests/fixes/website.test.js` (12, pure) and `duplicates.emu.test.js` (8, emulator): two saves at the same moment give ONE sale; a retry is refused; a different product, quantity or price on the same order id is allowed; both website lines are saved together; the same website order twice saves nothing the second time; if line 2 already exists nothing is saved (all or nothing); possible-duplicate rules. The scenario's website (W1, W1dup) and double-click (S18) steps now pass. All fix tests pass in Pakistan, UTC and New York time.
**Risk**: medium (changes how new sales are numbered in the database: dashboard sales with an order id now get a fixed id instead of a random one; old sales are untouched). Two sales with the same order id, product, quantity and price are no longer possible; change the price or quantity, or edit the existing sale.
**Undo**: `git revert` the commit. Sales already saved keep working (their ids are just text).

---

## Step 8a: security rules (DRAFT, not published) (found while preparing the Stock History)

**What I found in your pasted rules (urgent, seen in the text you sent):** the rules are Firebase's "test mode": `allow read, write: if request.time < timestamp.date(2026, 12, 30)`.
- **Anyone** who has your app's public Firebase settings (they are inside the website/dashboard code that browsers download) can **read, change and delete all your data** (sales with customer names, phones, addresses; purchases; payments) until then. I have no way to tell if anyone did.
- **On 30 Dec 2026 (29 days from today) every request is refused: the dashboard and the website orders would stop working completely** until new rules are published.

**What I added (nothing is published, nothing was changed in Firebase)**
- `firestore.rules` (repo root): a full replacement.
  - Dashboard data (`sales`, `inventory`, `things`, `assests`, `marketing`, `payments`, `damag`, `costing`): only a signed-in user whose profile (`users/<id>`) says `role = admin`, which is the same check the dashboard login already does in the browser (`AdminRoute`).
  - `users`: you can read your own profile; nobody can change a profile from the app (no promoting yourself).
  - `ordersFromWebsite`: the public website may **create** an order (it must have a list of 1 to 30 products); only admins can read, change or delete orders.
  - `stockMovements` (for the Stock History): admins can **add** a line; nobody can change or delete one; the line must carry your own id, the server's time, numbers that add up (before + change = after), and a reason of at least 3 letters for manual changes.
  - Any collection not on the list is closed.
- `audit-tests/fixes/rules.rules.test.js`: 22 tests on the emulator against the real file (`npm run test:rules`): not logged in = refused everywhere; a signed-in non-admin = refused; admin = allowed on the 8 dashboard collections and refused on unknown ones; profiles; website order create/read rules; Stock History add-only rules.
- A copy of your current rules is saved in `D:\ecommerce\private-data\firestore-rules-BEFORE.txt` (to put back if ever needed).

**Not verified (I cannot see your website):** (1) that the website saves orders straight from the browser into this Firebase project (the draft allows that, no login needed); (2) that the website does **not read** anything else from this database. Any collection the dashboard code does not use is closed by these rules, so a website that reads, for example, a `products` collection would stop working. Check the list of collections in Firebase console, Firestore, Data tab, before publishing.
**Risk**: medium: wrong rules can lock the dashboard or the website. That is why I only wrote and tested them; you publish them after the check above.
**Undo**: paste `firestore-rules-BEFORE.txt` back in the Rules tab (it expires on 30 Dec 2026, so change that date if you need more time).

---

## Step 8b: the Stock History tab (S1, S9 first part)

**What changed**
- New menu item and page **Stock History** (`/stock-history`, `pages/StockHistory/StockHistory.jsx`). One row per event with: date and time (Pakistan time), who, what happened, product, change, before, after, reason, order or record. Newest first, 50 per page; negative stock rows are red.
- **Filters:** period (Today, Last 7 days, Last 30 days, This month, Last month, This year, All), product, event type, person, "Only negative stock", "Only manual changes", and a **search** box (order id, reason, product, person). **Export CSV** (opens in Excel) saves exactly the rows on screen.
- **Add manual change:** product, what happened (adjustment, damage, write-off, correction), quantity (minus = take out), and a **required reason**. It shows "Stock now 18, after this change 16" before you save. A line **cannot be edited or deleted** afterwards (database rules).
- **Set opening balances:** starts the history with one line per product holding the stock the Inventory page shows now (count your shelf first if you want the history to start from real numbers). It can only be done once per product.
- **Check box:** "Does the history match the stock boxes?" compares the history total of each product with the stock page and shows "Matches" or "Differs by N".
- New shared stock rules in `src/utils/stockModel.js` (`computeStock`, `saleEffect`, `movementsForSaleChange`): the same rules the Inventory page uses (a sale takes the mug, one Thermocol sheet per mug and one flyer out from In-Progress onward; reattempt doubles Thermocol and flyers; reattempt with damage takes the mug twice; a Fine returned parcel gives its Thermocol back).
- New `api/StockHistory/` (`buildMovementLine`, `addStockMovements` saves lines together all or nothing, `fetchStockMovements`) and hooks. `firestore.rules` now also asks for a reason on `purchase-edit`, `purchase-delete`, `sale-edit`, `sale-delete`.

*(Step 8c below now writes the lines by itself.)*

**Tests**: `audit-tests/fixes/stockhistory.test.js` (21 pure, passing in Pakistan/UTC/New York time), `stockhistory.emu.test.jsx` (4, the real page: newest first with Pakistan times, filters, manual change needs a reason and saves the right before/after and my name, opening balances once), 24 rules tests (lines built by the app are accepted for every type). The scenario now also checks that the stock model equals the Inventory page stock boxes at every one of the 60 steps for all 6 products: **360 of 360**.
**Risk**: low (new page; no existing screen changed except one menu item). **Undo**: `git revert` the commit.

---

## Step 8c: the app writes Stock History lines by itself, in the same save

**What changed**: every save that moves stock now also saves its history lines in the *same* all-or-nothing write (`writeBatch`), so a change can never be saved without its line, or the other way round.
- Sale status change (e.g. Packed to In-Progress): mug, Thermocol and flyer lines. Moves that do not touch stock (Packed to Pasted) write nothing. Covers the status dropdown, the detail popup and money-path edits (quantity/product).
- Deleting a sale that had taken stock: put-back lines (`sale-delete`); the page asks for a reason first.
- Purchase added: `purchase` line. Purchase edited (product or units changed): net `purchase-edit` line, reason asked first (a price-only edit writes nothing). Purchase deleted: `purchase-delete` line, reason asked first.
- Each line carries who did it (signed-in user), before/after read fresh from the database, the order id and the record id.
- Code: `api/StockHistory/stockLines.js` (new), `updateSaleRecord.js`, `updateSales.js`, `deleteSales.js`, `addInventory.js`, `updateInventory.js`, `deleteInventory.js`; prompts in `sales.jsx` and `Inventory.jsx`.

**Tests**: `fixes/autolines.emu.test.js` (6: status change lines with right before/after, no-stock change writes nothing, delete puts stock back, never-sent delete writes nothing, purchase add/edit/delete incl. reason refusal leaving nothing half-saved, price-only edit). Emulator tests now run as a signed-in user (`emuSetup.js`). All 36 emulator, 87 pure, 24 rules tests pass; build passes.
**Risk**: medium (touches every stock-moving save; each now does 2 extra reads of inventory and sales). **Undo**: `git revert` the commit.

---

## Step 9a: stock page rules (shelf / in production / free, return rules, unknown names, boxes, grand total)

**What changed** (the Inventory page now uses the same stock rules as Stock History, `src/utils/stockModel.js`, instead of its own copy):
- **S5** Each box shows **On shelf (blank)**, **In production (printed)** (Printed, Pasted, Packed), **Promised** (order-confirm, design-done) and **Free** = shelf - promised. Example: 20 blank mugs, 5 printed, 5 confirmed gives shelf 15, in production 5, free 10. "Sold" is still counted from In-Progress onward, so Stock History numbers are unchanged.
- **S6 (display)** A box with free below 0 shows **OVERSOLD** in red ("Free: -2 (oversold)"). The warning popup when selling is the next sub-step (9b).
- **S2** A product name with sales but no purchase (e.g. "Magic Mugs") gets its own red box "Unknown product name" instead of vanishing. Names now ignore capitals and extra spaces ("WIndow Mug" = Window Mug).
- **S7** Any other product with purchases or sales gets a box after the 6 fixed ones.
- **S10 / Decision 2a** A Fine Declined or broken parcel adds its Thermocol back, like a Return. Mugs and flyers still do not come back.
- **S11** Grand Total Investment leaves out Design cost and Daraz commission rows.

**Tests**: `fixes/stockpage.test.js` (16 pure, in Pakistan/UTC/New York), `fixes/stockpage.emu.test.jsx` (5, the real Inventory page: shelf/production/promised/free, oversold, unknown name and new box, grand total, Fine Declined Thermocol). Scenario: Pakistan 258 failures (same as before; the 60 grand-total checks pass again once the oracle ignores rate rows and the scenario reads the new boxes). All 41 emulator and 103 pure tests pass; build passes.
**Risk**: medium (the numbers on the boxes mean something new). **Undo**: `git revert`.

**(9b, below, is now done)** Was still to do: oversell warning popup (AddSales, website modal, status to In-Progress), write-off prompt when deleting or cancelling a Printed order, Rs 60 relief and damage-cost-on-any-status in the Overview returns block (P5, N2).

---

## Step 9b: oversell warning, write-off of printed orders, Overview return/damage rules

- **S6 oversell warning** (`oversellMessage` in `api/StockHistory/stockLines.js`, reads stock fresh): a popup with **OK / Cancel** (Continue anyway) when
  - adding a sale (AddSales; not for "self") with more than the free stock: "15 Magic Mug on the shelf, 5 promised, 10 free. You are selling 12. Continue anyway?";
  - adding a website order to sales (each product line);
  - moving an order to In-Progress/sent when the stock cannot cover it.
  It warns, never blocks.
- **S5 write-off:** deleting (cancelling) an order that was Printed, Pasted or Packed asks for a reason and saves a **write-off** line (the printed mug is gone) in the same save as the delete. Orders only confirmed write nothing; sent orders put their stock back as before.
- **P5 / N2 / Decision 2** (`Overview/hooks/useOverviewCalculations.js`): the Return loss now counts **every** platform (self too, new `returnsOther`, also in the Delivered/Returns card total); the Rs 60 relief applies to a Fine Declined/broken parcel too; a typed damage cost counts on **any** status (not only reattempts). Overview profit for past periods changes by about Rs 2,520 (relief) and Rs 3,564 (damage) in your file.

**Tests**: `fixes/oversell.emu.test.js` (6: the 20 blank/5 printed/5 confirmed example, name matching, send check, unknown product, write-off on delete, no write-off for confirmed or sent). All 47 emulator tests pass; scenario unchanged at 258 failures in Pakistan time; build passes. The Overview rule changes have no own unit test (the scenario has no case that hits them); please check one Fine Declined sale and one damage-cost sale on the Overview.
**Risk**: medium (changes Overview profit numbers; adds popups). **Undo**: `git revert`.

---

## Step 10: no re-read on tab return, Refresh button, live stock (S8)

- `main.jsx`: the query client no longer re-reads everything when you return to the tab; data stays fresh for 5 minutes.
- **Refresh button** in the top bar (spins while loading): reloads everything on demand.
- **Live lists** (`hooks/Live/useLiveSync.js`, started once in `DashboardLayout`): one listener each on purchases and sales. A change made in another browser shows in the stock boxes and lists within seconds; after the first load only changed documents are read. Listeners close when you log out or leave the layout. Stock History refreshes when either list changes.
- All `invalidateQueries(["x"])` calls now use `{ queryKey: ["x"] }` (the array form invalidated every query). Deleting a purchase now refreshes its list.
- **Test**: `fixes/live.emu.test.jsx` (new purchase and sale appear in the cache, a delete disappears, nothing arrives after unmount). 48 emulator tests pass; build passes.
- **Not measured**: the plan asked for a reads-per-page count before and after; I did not build that. The first load still reads each big list twice (the page query and the listener), so check Firebase Usage over a few days.
- **Risk**: medium (live listeners). **Undo**: `git revert`.

---

## Step 11: crochet removed (you asked for all of it, not only the approved list)

- Removed from: the sales form (category and 6 items, crochet fields, label switch), the website window, the new-purchase choices ("Crochet Item (Gajra)/(Bag)"), the Daraz commission rates, the cost code (`calculateSalesValues`, `calculateFinancials`: labour and packing are now always 0) and the file `crochetStaticConfig.js` (deleted).
- **Old data is untouched.** The 6 old crochet sales stay in the database and in all totals, Overview and charts (those use the saved numbers). Old purchase rows named "Crochet Item ..." still show.
- **Consequence:** the cost of an old crochet sale can no longer be recalculated, so editing a **money field** of one now shows an error and saves nothing. Other fields (name, phone, status ...) still edit normally.
- Tests: `fixes/crochet.emu.test.js` (forms have no crochet; money edit refused and unchanged; name edit works). 50 emulator and 103 pure tests pass; build passes.
- **Undo**: `git revert` (restores the deleted file too).

---

## Step 12: data fixes, temporary admin page `/data-fix` (nothing applied yet)

- New temporary page (`src/pages/DataFix/`, route `data-fix`, admin only). It **changes nothing on load**: it reads the sales and shows a dry run. No menu item; open it by typing `/data-fix` in the address bar.
- **Can be fixed (tick boxes):** 26 sales whose date was saved as a number become real dates; the 1 "WIndow Mug" becomes "Window Mug".
- **Report only (you correct by hand in Sales):** delivered before ordered, more than 90 days between order and delivery, the old-formula profit (ORD-196), and the 62 sales whose delivered date equals the order date (left as they are).
- **Process on the page:** Download dry-run list (CSV), **1. Download backup** (all sales as JSON), then type `APPLY` to enable **2. Apply**. Apply is disabled until the backup is downloaded; it writes in batches of 400, then downloads a **restore list** (every changed field's old value). `restoreFixes` puts them back.
- **Checked against your local copy** (`private-data/work/sales.json`, 981 sales): 26 number dates = Rs 35,394, 1 name (ORD-280), the same 4 delivered-before-ordered sales (236079581260790, ORD-PEX-0177, ORD-138, 231761974596029), 62 same-date sales = Rs 87,065, 1 old-formula profit. All as in the audit.
- **Tests**: `fixes/datafix.test.js` (6 pure), `fixes/datafix.emu.test.js` (apply in several batches changes only the approved fields, the dry run is then empty, restore returns the exact old values). 51 emulator tests pass; build passes.
- **Not done:** the planned before/after Overview totals on the emulator, and running it on your real data (that is your step). The page and its route must be deleted after use.

---

## Step 13: guards on new data (N1 importer, N3 delivered before ordered)

- **Warning popup (Save anyway? / Cancel)** when a delivered date would be earlier than the order date: changing the status to Delivered (Sales list), editing the Order date or Delivered date in the detail popup. It warns, never blocks (`pages/sales/utils/dateGuards.js`).
- **Importer** (`pages/Uplaod/normalizeDate.js`, used by `Upload.jsx`): a number is turned into a real date (milliseconds or seconds), never saved as a number; dd/mm/yyyy is day first and means 12:00 AM Pakistan time; `deliveredAt`, `returnedAt`, `inProgressAt` and `underAttempt` are converted too; a value that is not a real date stops the upload with the row number and **nothing is saved**; delivered-before-ordered rows show a confirm with the row numbers.
- Tests: `fixes/guards.test.js` (6, in Pakistan/UTC/New York time). 103+6 pure and 51 emulator tests pass; build passes.
- Not clicked through in a running app: the popups and the importer screen.
- **Risk**: low. **Undo**: `git revert`.

---

## Correction after review: self orders are NOT counted in the Overview return loss (as before)

I had made the Return loss count "self" orders too (P5). You asked to keep it as it was: the Overview return loss counts only Daraz, Website and WhatsApp returns. Reverted (`returnsOther` removed from `useOverviewCalculations.js` and `DeliveredShowCase.jsx`). The Rs 60 relief for Fine Declined/broken parcels and damage cost on any status stay. Build passes.

---

## Final: crochet stays removed; the old Rs 170 design-cost fallback is kept

You asked to keep crochet removed but bring back the old hardcoded values. The only other hardcoded value I had removed was the **Rs 170 fallback** for an edited sale with no Design cost row (`calculateFinancials.js`): it is back. Everything else hardcoded (17.5% Daraz commission, Rs 60 return relief, Thermocol and flyer rules, fixed lists, LOW STOCK 10) was never changed. Crochet is removed as in Step 11.

---

## Stock boxes: original look back, extra numbers in a dropdown

The Inventory boxes look as before: name and status (EMPTY at 1 or less, LOW STOCK at 10 or less, by **Available**), Purchased, Sold, Damaged, **Available**, Returned Fine Available. The numbers I added (On shelf, In production, Promised, Free, and "(oversold)") are inside a closed **More details** dropdown on each box. A box still turns red for an unknown product name or when Free is below 0. Emulator tests updated for this; **not re-run yet** (my test emulator was in use).

---

## Real popups, plain words

- New `components/Modal/dialogs.jsx`: `confirmDialog` and `promptDialog` are in-page popups (title, text, Cancel / action button, Esc closes). They replace the browser's `window.confirm` / `window.prompt` for: the oversell warnings (Add Sale, website order, sending an order), the pre-save checks and possible-duplicate questions, the delivered-before-ordered warning (Sales list, detail popup, importer), and the reason questions when deleting a sale or deleting / changing a purchase (the reason box shows an error until you write at least 3 letters).
- Oversell wording has no technical terms: "Not enough stock. You are selling 60 Magic Mug. You have 33 in stock, and 27 of them are already reserved by other orders, so only 6 can still be sold." and "You are sending 21 Magic Mug but only 20 are in stock."
- Checked in the running app: the Add Sale popup shows and Cancel keeps the form. Oversell tests updated; emulator suite not re-run yet. Helper script used for the edit: `audit-tests/run/apply-dialogs.cjs` (one-off).

---

## Stock History is not shown in the menu

The "Stock History" menu item is hidden (`DashboardLayout.jsx`). The page, its route `/stock-history` and the lines the app writes are unchanged; open it by typing `/stock-history` in the address bar. To show it again, restore the one menu line.

---

## Advance money: shown on Overview, warned about on Payments (staging)

**Why:** a customer's advance (e.g. Rs 500 of a Rs 1,200 order) was kept on the sale and lowered "To Receive", but appeared nowhere as money in hand, and if it was also typed as a Payment it was counted twice (Received 1,200 for a 700 balance, Pending -500).

**What changed (display and warning only, no stored data, no profit change):**
- Overview money flow: two new cards, "Advance Received (delivered orders)" and "Advance Held (orders not delivered yet)". Source: `advance` on each sale in the chosen range (`useOverviewCalculations.js`, `PaymentsCards.jsx`). To Receive, Received, Pending and profit are unchanged.
- Add Payment and Edit Payment: a note that advances go on the order, and an amber warning when the amount is more than the chosen orders still have to receive (`PaymentAdvanceNote.jsx`, `utils/advanceCheck.js`). It warns only; saving is still allowed.

**Before:** Rs 1,200 order, Rs 500 advance, delivered, courier pays 700 -> Overview showed Received 700 and the 500 was nowhere. **After:** the same, plus Advance Received 500.

**Test:** `audit-tests/fixes/advance.test.js`. **Undo:** revert this commit.

---

## Payments: "Advance orders (balance not received)" tab (staging)

**Why:** to see at a glance every order where the customer paid an advance and the rest is still owed.
**What:** new tab on the Payments page listing sales with `advance > 0` and `paymentStatus` not "Received": date, order ID, customer, order status, total, advance, still to receive, plus totals on top (`components/AdvancePending.jsx`). Read-only, no data changed.
**Undo:** revert this commit.

---

## Order Cohorts: clearer words, In-Progress and Under Progress split (staging)

**Why:** "Orders received" read like money received, and "Pending" mixed orders still being made with orders with the courier.
**Before:** Orders received / Delivered / Returned / Pending. **After:** Total orders / Delivered / Returned / In-Progress (with the courier) / Under Progress (being made). Delivered + Returned + In-Progress + Under Progress = Total orders (checked in `audit-tests/fixes/cohort.test.js`). Rates are unchanged. Display only, no stored data changed. An unknown status counts as Under Progress so every order is counted once.
**Undo:** revert this commit.

---

## Light / dark theme (staging)

**Why:** the app had a dark switch that did nothing useful (no dark styles, always "on").
**What:** `src/theme/theme.css` holds the colour tokens (CSS variables) for light and dark, and maps the existing Tailwind colours (white, slate and gray backgrounds, text, borders, hover states) to them in dark mode only. It also covers the date pickers, scrollbars and native inputs. `useTheme` (`src/hooks/useTheme.js`) starts from the saved choice, else the computer's setting, and remembers a manual choice. A small script in `index.html` sets the theme before the page paints, so there is no flash. Toggle in the top bar (and the sidebar button). `tailwind.config.js` now uses `darkMode: "class"`, so the old `dark:` badge styles in Inventory follow the toggle. Overview cards use the tokens too. Printing always uses the light colours.
**Not changed:** colours of badges and status chips, the dark Overview sales table, and light mode itself. Visual only; no data or calculations.
**Undo:** revert this commit.

**Dark mode follow-up (staging):** fixed the Overview heading (was hard-coded black), the grey stat/finance panels (now normal dark surfaces with softer borders), selected filter buttons (black on dark was invisible, now the blue accent), dark chips/headers and heavy dark borders, and status chips (green/amber/blue/red/rose/emerald/indigo/purple/yellow pastel fills become soft translucent fills with light text, hues unchanged). All dark rules are screen-only, so printing stays black on white.

**Dark mode palette and loader (staging):** replaced the navy dark palette with a graphite one (near-black, faint cool tint, indigo accent), by changing only the dark tokens in `src/theme/theme.css`. The full-page loader (`components/Loader.jsx`) now uses the page colour and a solid green spinner (it was a faint ring in dark mode).

**Dark mode borders (staging):** the 4px boxes (Overview stat and finance panels) and the 4px column dividers become thin 1px soft lines in dark mode only; round spinners and the avatar are untouched. Light mode unchanged.

**Dark mode borders, second pass (staging):** the 4px Overview boxes lose their border and get 16px rounded corners in dark mode; the column dividers inside them are removed. Table lines inside stay as thin soft lines. Light mode unchanged.

**Dark mode, borderless and smooth (staging):** all borders are hidden in dark mode (buttons, inputs, tables, cards, popups); edges now come from the surface shades. Inputs and selects get a slightly lighter fill and an indigo focus outline, corners are rounder (10px controls, 16px cards), and heavy shadows are removed. Colours now fade smoothly (0.25s) on theme switch, hover and focus in both themes (not when the computer asks for reduced motion). Spinners and the avatar keep their rings. Light mode keeps its borders.

---

# Roles, approval and activity trace (branch `roles-and-trace`)

**What changed**
- **Sign-up and approval.** Anyone can sign up and starts as `visitor`, who only sees "Waiting for your approval". An admin approves on **Approve Users**. A role change applies at once, and losing access clears the business data held in the browser.
- **Roles** are in `src/utils/roles.js`: `visitor`, `admin`, `super-admin`. Nobody changes their own role, except an admin becoming super admin with the password on `/make-super-admin`.
- **Trace.** Every add, edit, delete, bulk action, import, role change, sign-up and sign-in writes a line in `trace`, in the same save as the change. Nobody can edit or delete a line. **Trace User** shows it: admins their own, super admins everyone's.
- **Rules** (`firestore.rules`) were rewritten: business data only for admins, no change without its line, everything else closed. The public website can still create a valid order (these are not traced).
- **Indexes** are in `firestore.indexes.json`.
- **Calculations** were moved into plain functions so the trace can use them (`Overview/utils/overviewCalc.js`, `Inventory/utils/usage.js`). Results are unchanged.
- **Writes** all go through `src/api/trace/tracedWrite.js`. Payments now save together with their linked sales (all or nothing). Upload only accepts known collections.
- Removed unused files (`useMiagrate.js`, `useUser.js`), an unreachable write in Payments, and `console.log` calls. Fixed the Sign Out button and the sign-up link.

**Why:** to know who did what, and to keep unapproved accounts away from the data.

**Existing accounts:** `node scripts/setup-accounts.mjs` (prints only; `--apply` to save; see the top of the file).

**Tests:** `audit-tests/fixes/rules.rules.test.js` (every rule, allowed and refused) and `writes.rules.test.js` (every write function against the real rules, Effect numbers against the app's totals). Set `FS_PORT` if the emulator is not on 8080.

**Limits**
- The rules cannot check that a line's wording or Effect numbers are true; for bulk actions they check the first record only.
- Changes made in the Firebase console are not traced. Failed sign-ins are not recorded.
- Guesses at the super admin password are not limited, so make it long.
- The trace starts empty.

**Later (not done):** the image upload key is written in `src/api/UploadImage.js`.

**Undo:** put back both the old code and the old rules together.

---

## New sign-in page; accounts are made by a super admin (no more sign-up)

**Why:** nobody should be able to make their own account.
**What:** the Sign up page is removed (`/signup` goes to `/login`). Approve Users has a "Create an account" box for super admins only (`api/Users/createAccount.js`): it makes the email and password on a second Firebase app, so the super admin stays signed in, and saves the profile as `admin` with its trace line. `firestore.rules`: only a super admin can create a `users` profile; self sign-up is refused. A sign-in without a profile sees "No access yet". New sign-in page design (`pages/Auth/Login.jsx`), light and dark.
**Publish needed:** the new `firestore.rules` must be published, or Create account is refused.
**Limits:** Firebase itself still lets anyone create a bare sign-in account with the public key; it gets no profile and sees nothing. Changing another person's password is done in the Firebase console.
**Tests:** `audit-tests/fixes/rules.rules.test.js` updated but NOT run (the emulator needs Java 21).
**Undo:** revert this commit and publish the old rules.
