# Answers, round 3: checking for loopholes only

No app code, real data or production was touched. No real keys were used. Nothing is built.
"Confirmed by test" = I ran it on my own test database. "Seen in code" = I read the code, did not run it. "Not verified" = I can't tell without your real data.
Today is 1 December 2026. Money is in Rs.

## What changed in my understanding (read first)
1. **I was wrong about packaging and flyers.** I said "packaging and flyer cost is not in any sale's profit". The code has no *separate* packaging or flyer cost, true. But the design cost is **one number you keep in the Inventory page, as a purchase row named "Design cost"**, and the code just multiplies it by the quantity. If you type a Design cost that already includes printing, packaging and flyer, then they **are** in your profit through that number. The code can't tell what you put inside it. So "packaging missing" was **wrong for your business**. Details and the corrected example are in Q1.
2. **I was wrong that clicking "Delivered" twice overwrites the date.** A drop-down box does not fire again when you choose the value that is already selected, so a second click on "Delivered" does nothing. What is true is in Q6.
3. **The Rs 60 is not a leftover from before the dynamic design cost.** It came later. See Q1.
4. **A dangerous button:** the Repair page has an "Alter Data" button. It changes **every website sale to platform "WhatsApp"** with no question asked. See Q10 and the loophole list.

## Your answers, recorded
- **Q4:** no recalculation of old sales, no month lock. The "cost missing" flag is on the Later list.
- **Q7:** the filter list is approved (waiting, not built).
- **Q9:** website order with several products becomes one sale per product, same order id (approved, waiting, not built).
- **Q10:** you will send the export from the existing page. No new Data Check page.
- **Waiting list (nothing changes now):** security rules copy, the free-plan read limit, crochet removal.

---

# Q1. Design cost (rechecked from the code)

**How the design cost is worked out (seen in code):**
1. On the **Inventory page** you add a purchase row with item **"Design cost"** (it is one of the item choices, `Inventory/Inventory.jsx` line 40). You type its date and its "unit cost" (for example 170).
2. When a sale is saved, `sales/AddSales/utils/transformCosting.js` (`transformCostingData`, line 16-19) takes every "Design cost" row and keeps its unit cost as `designCost` for that date.
3. `sales/utils/getCostingByDate.js` then picks the **latest Design cost row whose date is on or before the sale date** (it walks the rows oldest to newest and keeps the last one that fits).
4. The sale's design cost = that number × the quantity (`AddSales/utils/calculateSalesValues.js` line 70: `costing?.designCost * quantity`).
5. The result is **saved on the sale** as `designCost` (`api/Sales/addSales.js`), and the Overview reads that saved number (`Overview/hooks/useOverviewCalculations.js` lines 118 and 189). It is **not** worked out again each time a page opens.
**Which inventory items it uses:** only the "Design cost" rows. It does **not** add up the blank mug, printing materials, packaging or flyers by itself. The blank mug has its own number, `productCost` (the latest purchase price of that mug). Packaging and flyers are in the design cost **only if you typed them into the Design cost number**. The code can't tell (not verified; your statement says they are included).
**Which price it takes:** the latest Design cost row on or before the sale date. **With one exception that is a bug:** if you add two Design cost rows on the same (UTC) day, the older one wins (same bug as for mug prices, confirmed by test for mug prices, seen in code for design cost).
**Edge cases (seen in code):**
- If no Design cost row exists on or before the sale date, a **new** sale gets design cost **0** (`calculateSalesValues.js`), but when the same sale is **edited**, `sales/utils/calculateFinancials.js` line 92 uses a hard-coded **Rs 170** instead. So the same sale can get 0 or 170 depending on whether it is new or edited.
- For "self" sales the design cost is typed by hand (`AddSales.jsx` line 178-184).
- Design cost rows also count in the Inventory "Grand Total Investment" (`Inventory.jsx`, `grandTotal`), so that total includes these non-stock numbers (confirmed in my scenario: 12,555 included them).

**Corrected return example.** A Rs 1,000 Magic Mug order is refused. Blank mug Rs 100, design cost Rs 170 (already includes printing, packaging and flyer), courier Rs 150, cash on delivery.
| | Amount |
|---|---|
| Blank mug | 100 |
| Design cost (printing + packaging + flyer, as you keep it) | 170 |
| Courier (`freeShipping`) | 150 |
| **Loss the app subtracts from profit today** | **Rs 420** (Rs 360 if the return is "Fine" because of the Rs 60) |
My earlier extra lines "+ packaging Rs 40 = Rs 610 / 570" were **wrong** (they counted packaging twice) and should be ignored. The Rs 420 stands. The delivered comparison (Rs 405 profit on Daraz) stands too.

**Can an old sale's cost change when an inventory price changes later? Yes, in one situation (confirmed by test).**
- A sale is saved with its cost. Changing an inventory price afterwards does **not** change old sales. *Example:* 10 Magic Mugs sold on 10 Nov, cost saved Rs 2,000 (Rs 200 each). On 1 Dec you correct the 1 Nov purchase from Rs 200 to Rs 220. The sale still shows Rs 2,000. Clicking a status (In-Progress, Delivered) also does not change it. (Test: stayed 2,000.)
- **But editing any field in the sale detail window** (even just the customer name) saves the sale again through `api/Sales/updateSales.js`, which **works the cost out again from today's inventory**. In the same example, after editing only the name, the cost became **Rs 2,200** and net profit dropped by Rs 200. (Test: 2,000 became 2,200; design cost 1,700.)
- So an old sale can silently change when anyone edits it, while its neighbours that nobody touched keep the old cost. The Repair page's "Fix" and "Fix All Errors" do the same re-pricing on purpose.

**The Rs 60 on a "Fine" return (history, seen in code):**
- Where: `Overview/hooks/useOverviewCalculations.js`, returns block: `designCost − (Fine and status Return or Reattempt Returned ? 60 : 0)`.
- When: first written on **9 March 2026** (commit "whatsapp preparations"), narrowed to Return/Reattempt Returned on **10 March 2026** (commit message: "some fixes towards the +60 in design cost"). The design cost from inventory already existed since **December 2025/January 2026**. So the Rs 60 is **not** a leftover from before the dynamic cost: it was added later, by hand, as a fixed number.
- **My guess (a guess):** it is the value of the reusable part of the design cost (the Thermocol sheet) that comes back when the parcel is Fine. That fits your rule that a Fine Thermocol goes back to stock. But Rs 60 is typed into the code, so it does not follow the real Thermocol price or the current design cost.

**Courier on a returned or declined parcel (seen in code):** the loss uses the `freeShipping` number typed on that sale **once**. The code has no "one way" or "both ways" and does not look at the trip. Whatever staff typed is what counts.
**Cash on delivery vs prepaid (seen in code):** the code does **not** treat them differently. There is no field for payment type; `paymentStatus` is only "Pending/Received" and is changed by the Payments page. Returned orders never count as money to receive, and there is no refund record.
**Declined and broken:** same formula as Return, but the Rs 60 and the Thermocol add-back apply only to Return and Reattempt Returned.

---

# Q3. Cost methods, like talking to a shopkeeper
**The story:** morning you buy 100 mugs at Rs 200 (Rs 20,000). Evening you buy 100 mugs at Rs 250 (Rs 25,000). You sell 150 mugs at Rs 400 each (Rs 60,000) over the next days. You are asking: **what did those 150 mugs cost me?**
| | What it means in everyday words | Cost used for mug 1-100 | Cost used for mug 101-150 | Total cost of 150 | Profit |
|---|---|---|---|---|---|
| **1. App now** | "take the older price of that day and use it for every mug until your next purchase day" | Rs 200 each | Rs 200 each | 150 × 200 = **Rs 30,000** | **Rs 30,000** |
| **2. First in, first out** | "sell the first mugs you bought first, each at the price you paid for it" | Rs 200 each (= Rs 20,000) | Rs 250 each (= Rs 12,500) | **Rs 32,500** | **Rs 27,500** |
| **3. Weighted average** | "mix all 200 mugs in one pile and use one average price: 45,000 ÷ 200 = Rs 225" | Rs 225 each | Rs 225 each | 150 × 225 = **Rs 33,750** | **Rs 26,250** |
**Gaps:** the app's profit is **Rs 2,500 higher** than first in first out and **Rs 3,750 higher** than weighted average. The 50 mugs left on the shelf are worth Rs 12,500 (FIFO) or Rs 11,250 (average) in the other two methods; the app never uses the Rs 250 price at all in this story, so **Rs 5,000 of cost never shows up** until you buy again on another day.
**How the gap grows in a month:** each time you buy twice in one day with a price gap, the app uses the lower (older) price until the next purchase day. If the gap is Rs 50 and you sell 600 mugs before the next purchase day, the app is up to **Rs 30,000** too high against the later price, about **Rs 15,000** against the average. If you rarely buy twice in a day at different prices, the gap stays near zero. How often this happens in your data: not verified (needs your purchases).
**Which is closest to what the app does now?** None exactly. The app is closest to first in first out *for the first batch only*: it uses the first price and never moves on to the second. **Simplest to understand:** weighted average ("one price for all mugs"). I'm not recommending; you decide.

---

# Q5. Orders in production: how it makes the screen and the shelf differ
**Where the stock goes down (seen in code):** `Inventory/Inventory.jsx`, list `DISPATCH_STATUSES` inside `stockSummary`: In-Progress, Return, Delivered, the three Reattempt statuses, Declined, broken. **Order Confirmed, Design Done, Printed, Pasted and Packed are not in the list** (`utils/Constants.js`, `underAttemptStatuses`). While an order is in those statuses the Inventory page shows the stock as if the mug was still on the shelf.
**Example:** 20 blank Magic Mugs on the shelf. 5 confirmed orders (1 mug each) are being printed.
| | Count |
|---|---|
| Inventory page | 20 (it only subtracts when parcels are sent) |
| Blank mugs you can count on the shelf | 15 (5 are printed or being printed) |
| Difference | **5** |
**Does it change the numbers I see? Yes while the orders are in production, and it fixes itself when the parcel is sent** (the app then subtracts them). It is only a timing difference **if every order is sent**. It becomes a **permanent** difference when an order is **cancelled or deleted after the mug was printed**: that printed mug can't be sold, but the app never subtracts it (in my scenario, deleting the sale S11 put the mugs back as available). Confirmed by test for the delete case; the printing step itself is not tested.
**One question (not blocking anything):** at which status is the blank mug actually printed, so it is no longer a blank? The code can't tell. I assumed "Printed".

---

# Q6. Delivered date, with real dates (seen in code unless marked)
**What is saved:** when staff change the status to Delivered, the app saves **the exact moment of the click** as the delivered date (`sales/sales.jsx`, `handleChange`: `deliveredAt = new Date()`, also a line in `statusHistory`). The same happens when the status is changed in the sale detail window (`SalesDetailedModal.jsx`, `saveField`).
- **Delivered on 30 Nov, clicked on 1 Dec at 9:00 AM:** delivered date = **1 Dec, 9:00 AM** → the revenue, cost and profit land in **December**. November's delivered revenue misses it. The same order still counts in November under "total sales placed" (order date, say 28 Nov). So one order sits in two months.
- **Click twice:** nothing happens the second time (the box does not fire when the value does not change). But if the status goes **Delivered → Reattempt In-Progress → Reattempt Delivered** the delivered date is stamped again with the new click. Also **Return → Delivered** is allowed, stamping a new delivered date and keeping the old return date.
- **Click late:** same as the example: the month of the click.
- **Forget:** the order stays In-Progress. It is **not** in delivered revenue, money to receive or profit. It shows only in the in-progress total. Stock is already reduced (In-Progress counts as sent).
- **Several orders at once:** there is no "select many" button. Each row is changed on its own, each gets its own click time. Changing 30 orders on 1 Dec puts all 30 into December, even if they arrived over the month.
- **Old orders:** a one-time migration (`hooks/Miagrate/useMiagrate.js`) gave old sales a delivered date equal to their **order date**.
**Which date each report uses right now (seen in code, `Overview/utils/OverviewDateHelpers.js` `getRelevantDate`, `Overview/hooks/useOverviewCalculations.js`):**
| Number | Date used |
|---|---|
| Delivered sales, units, direct costs, indirect costs, gross profit, money to receive | **Delivered date** (falls back to order date if missing) |
| Return, Declined, broken amounts and the return loss in profit | **Returned date** (falls back to order date) |
| In-progress totals | **In-progress date** |
| Orders in production | Date of entering that status (`underAttempt`) |
| "Total sales / units" tiles (by order date) | **Order date** |
| Damage from reattempt sales | Status date |
| Payments received | The payment's own date |
| Ad spend | The marketing entry's own date |
| Damage records | The damage entry's own date |
| Sales page list order | Order date (`date`) |
| Inventory purchases | The purchase date |
| Stock numbers | No date at all (everything ever bought minus everything ever sent) |
The Sales page keeps its own copy of the date rules (`sales/sales.jsx` lines 90-112) with a slightly different last fallback.

---

# Q10. How you give me the data (exact steps)
**What the page does (seen in code, `Repair/Repair.jsx`):** the "Export Full Backup" button (`handleBackupExport`) builds a file from the sales the page has **already loaded** and downloads it. It does not write anything.
**Steps:**
1. Log in as admin. Open your dashboard address followed by **/repair** (for example `https://your-dashboard-address/repair`). Wait until the page has finished loading. If you see "Sales not loaded", wait and try again.
2. Press **only "Export Full Backup"** (top row, first button).
3. The file `sales-backup-<number>.json` is saved in your browser's **Downloads** folder.
4. **Do NOT press** these buttons on the same page:
   - **"Alter Data"**: changes **every website sale to platform WhatsApp** immediately, no question (`handleCl` → `Uplaod/update.js` `updatePlatform`).
   - **"Fix All Errors"** and the green **"Fix"** on any row: rewrite saved costs and profit.
   - **"Start Migration"** (in the green "Sales Data Migration" box): rewrites dates on old sales.
   - "Run Audit", "Dry Run" and the Errors/Warnings tabs only calculate on the screen and change nothing (seen in code), but you do not need them.
5. Move the file out of Downloads to a folder that is **outside the project**: I created an empty folder **`D:\ecommerce\private-data`** for it (it is next to the project, not inside it). I also added `private-data/` and `*-backup-*.json` to the project's `.gitignore` so it can never be committed by mistake. Tell me the file name when it is there. I read it only from that folder.
**How you can be sure nothing was changed or exposed:**
- The export button only reads what is already on the screen; the code has no save instruction in it.
- Afterwards open Firebase console → Firestore → **Usage** and look at **Writes**: the number for today should not jump because of the export. Opening the page counts as reads only.
- The file has customer names, phone numbers and addresses. Keep it on your computer. Do not paste it into chat or upload it anywhere; just put it in the folder.
**What this export does NOT contain, and what each check needs:**
| Check | Possible with this file? |
|---|---|
| Duplicate sales | **Yes** |
| Sales with cost 0 | **Yes** |
| Dates saved as text | **Mostly.** Real dates are turned into text like `2026-11-30T10:00:00.000Z`; anything else that looks different is a text date |
| Sales with **no date** | **No.** The page loads sales sorted by date, and a sale with no date is not loaded at all, so it is not in the file either (`api/Sales/getSales.js`) |
| Website orders that lost items | **No.** Needs the website orders list (not in this export) |
| Negative stock | **No.** Needs your purchases (Inventory page) |
**For the missing ones:** the app has **no other export button**. The Inventory page table (purchases: date, item, units, unit cost) and the Website orders page can be copied or photographed if they are short. The Firebase console on the free plan has no export. I won't ask for more now; tell me later if you want a tiny read-only way (it is on the Later list).
**After your file arrives:** I run read-only checks on the local copy only (never the real project): duplicate sales, text dates, cost 0, and sold totals per product. I report counts and examples, and wait for your approval before any fix. **I will not run anything before the file is there.**

---

# Final list of loopholes found so far
Size: small / medium / big. "How sure": **test** = confirmed by a test, **code** = seen in the code only, **not verified** = needs your real data.

## Stock
| # | Loophole | Where | What it does to the numbers | Size | How sure |
|---|---|---|---|---|---|
| S1 | No history; editing or deleting a sale or a purchase silently changes past stock | `Inventory.jsx` `stockSummary`; `api/Sales/deleteSales.js`; `api/Inventory/deleteInventory.js` | Stock moves with no trace; a difference with the shelf can't be explained | big | test |
| S2 | Products matched by typed text ("Magic Mug" vs "Magic Mugs"); names can arrive from the website title, the importer, old data | `Inventory.jsx` `normalizeName`; `WebsiteModal.jsx`; `Uplaod/Upload.jsx` | Stock too high on one line and a hidden line on another; cost 0 for the odd name | medium | test (matching), not verified (whether bad names exist) |
| S3 | A website order with several products saves only the first | `Website/components/WebsiteModal.jsx` `reset()` (`products?.[0]`) | Missing sales, stock and profit for the other lines | big for those orders | test |
| S4 | The same sale saved twice (website sends it twice, or a double save) | `WebsiteModal.jsx` `alreadyAdded` (only checks the same order id on the loaded list); `api/Sales/addSales.js` has no duplicate check | Revenue and units counted twice; stock reduced twice | medium | test (data level); real double-click not tested |
| S5 | Orders in production still count as on the shelf; a printed mug for a cancelled or deleted order never leaves stock | `Inventory.jsx` `DISPATCH_STATUSES`; `deleteSales.js` | Screen higher than the blank-mug shelf; permanent gap for cancelled printed mugs | medium | code + test (delete case) |
| S6 | Selling more than you have gives no warning; stock can go negative | no check in `AddSales.jsx` / `addSales.js` | Window Mug showed −2 for a while in my test | medium | test |
| S7 | Only 6 stock boxes; any other item or oddly named product has no box | `Inventory.jsx` `ITEM_ORDER` | Stock for those items is invisible | medium | test (long-name product had no box) |
| S8 | The Inventory page does not refresh by itself; the app re-reads all sales on every page and every return to the tab | `hooks/Inventory/useInventory.js`; `main.jsx` (`new QueryClient()`); `api/Sales/getSales.js` | Two people see different stock; on the free plan many reads could hit the daily limit and the screens stop loading | medium | test (no refresh); the limit is not verified (depends on your size) |
| S9 | A failed save can look successful: the Inventory page adds the row to the screen first, then saves | `Inventory.jsx` `handleSave`, `handleDelete` | Stock on screen higher than saved data until reload | medium | code |
| S10 | Returned Thermocol is added back only for Return and Reattempt Returned, not for Declined; flyers never | `Inventory.jsx` `stockSummary` | Matches your rules except a Fine Thermocol from a Declined parcel | small | code |
| S11 | "Grand Total Investment" includes Design cost and commission rows | `Inventory.jsx` `grandTotal` | The total is higher than the money spent on stock | small | test |
| S12 | Reattempt + damage subtracts the product twice | `Inventory.jsx` `stockSummary` | Stock lower by the damaged unit; whether intended is not verified | small | test (it matched my assumption); intent not verified |

## Dates
| # | Loophole | Where | What it does to the numbers | Size | How sure |
|---|---|---|---|---|---|
| D1 | The computer's time zone decides which day and month a record belongs to | `Overview/utils/OverviewDateHelpers.js` `isInRange`; `DatesController.jsx`; all `toLocaleDateString` | Wrong month for records between 12 AM and 5 AM Pakistan time on a computer not set to Pakistan (Nov ad spend 3,000 instead of 1,000 in my test) | big if any PC is not set to Pakistan time, none on a correct one | test |
| D2 | Delivered date is the click time (late, forgotten, many at once, status chains re-stamp it) | `sales/sales.jsx` `handleChange`; `SalesDetailedModal.jsx` `saveField` | Revenue lands in the wrong month; a forgotten order is missing from revenue | medium | code |
| D3 | Sales with no date are not loaded anywhere | `api/Sales/getSales.js`, `api/Inventory/getInventory.js` (`orderBy("date")`) | Totals lower by those sales, no error | medium | test (behaviour); not verified (whether any exist) |
| D4 | Dates saved as text sort to the top and may not filter correctly; the importer leaves unreadable dates as text | `Uplaod/Upload.jsx` `normalizeToTimestamp` | Old records show as newest | small to medium | test (sorting); not verified (whether any exist) |
| D5 | Old imports may have read day and month the wrong way (a comment in the importer says so) | `Uplaod/Upload.jsx` | Some old records could be on 11 January instead of 1 November | medium | not verified |
| D6 | "30 days" and "90 days" are 720 and 2,160 hours from this minute and include future dates | `isInRange` | Edge records in or out; future-dated records included | small | test |
| D7 | "To" date before "from" date shows everything | `Overview/hooks/useOverviewData.js` `isCustomRangeValid` | All-time totals instead of nothing; the picker normally prevents it | small | test |
| D8 | Cost lookup uses the UTC day, so a purchase between 12 AM and 5 AM Pakistan counts as the previous day | `transformCosting.js` (`toISOString().split("T")[0]`) | Wrong cost for sales around that purchase | small | code |
| D9 | The Sales page has its own copy of the date rules with a different last fallback | `sales/sales.jsx` lines 90-112 | The same sale could show in a different period than on the Overview | small | code |
| D10 | Old sales got delivered date = order date by a migration | `hooks/Miagrate/useMiagrate.js` | Old delivered revenue sits on order dates | small | not verified |

## Profit
| # | Loophole | Where | What it does to the numbers | Size | How sure |
|---|---|---|---|---|---|
| P1 | Two purchases of one product on the same (UTC) day: the older price wins | `AddSales/utils/transformCosting.js` `transformCostingData`; same for Design cost rows | Product cost too low, profit too high (Rs 20 per mug in my test; see Q3 for the story) | big | test |
| P2 | A sale is saved with its cost, but **editing any field** in the sale window re-prices it from today's inventory | `SalesDetailedModal.jsx` `saveField` → `api/Sales/updateSales.js` | Old sale profit changes silently when someone edits a name (2,000 became 2,200 in my test); untouched neighbours keep the old cost | medium | test |
| P3 | A sale made before its purchase was entered keeps cost 0 | `addSales.js` / calculation | Profit too high by the whole product cost until someone edits it | medium | test |
| P4 | Daraz commission is 0 for a product name not on the fixed list | `AddSales/utils/calculateSalesValues.js` `COMMISSION_RATES` | Profit and money to receive too high; none of your current products are affected | small now | test |
| P5 | Return loss: skips "self" orders, Rs 60 is a typed number, courier counted once, Declined gets no Rs 60 and no Thermocol add-back, no payment-type or refund logic | `Overview/hooks/useOverviewCalculations.js` returns block | Profit lower or higher than the real loss depending on what staff typed | medium | code |
| P6 | Design cost: new sale with no Design cost row gets 0, but an edited sale gets a hard-coded Rs 170 | `calculateSalesValues.js` vs `sales/utils/calculateFinancials.js` line 92 | The same sale can change by Rs 170 per unit when edited | medium | code |
| P7 | The Repair page has buttons that rewrite data with no question: "Alter Data" (all website sales → WhatsApp), "Fix All Errors", "Fix", "Start Migration" | `Repair/Repair.jsx` `handleCl`, `fixAllSales`, `fixSale`, `handleCli`; `Uplaod/update.js` | One wrong click changes platform totals or re-prices every sale | big if clicked | code (not clicked) |
| P8 | The lost lines of S3 also lose revenue, cost and commission for those products | see S3 | Revenue and profit missing | big for those orders | test |

---

# Later list (not now, one line each)
- Delivered-date box next to "Delivered" (default today).
- "Cost missing" flag for sales saved with no cost.
- Weighted average (or other) cost method.
- Stock History tab, oversell warning, live refresh, Pakistan-time helper, new date filters, one sale per website product: **approved, waiting** (built only after you approve the work order).
- Product list with website-name matching and merge of old names.
- Security rules copy and rules for the history lines; free-plan read limit; crochet removal: **waiting list**.
- A tiny read-only way to export purchases, website orders, payments, ad spend and damage.
- Missing features: discounts, variants, partial returns, cancel/refund status, margin %.
- Package security warnings, code warnings, the small React warning on the Inventory page, legacy `src/pages/extra` folder, unused `prepareWebsiteOrderForSales.js`.

---

# What still needs your answer
**Blockers: 0.** One small question that blocks nothing (Q5): at which status is the blank mug printed (Order Confirmed, Design Done, or Printed)? And the one action I am waiting for: **your sales export file in `D:\ecommerce\private-data`**. I will wait for it and for your approval before any check or code change.
