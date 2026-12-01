# Issues explained in simple words

No app code has been changed. This file only explains. Money is in Rs. Examples use made-up numbers but real parts of your business (Magic Mug, Window Mug, flyers, Thermocol, Daraz, website orders).
"Verified" means I saw it in the code or in the test run. "Not sure" means I could not prove it without your real data.

---

## Read this first: 5 things I need to correct from my earlier report
1. **Product names are mostly NOT typed by hand.** The Inventory form and the Add Sales form use drop-down lists. A wrong name can only come in through **website orders** (the website's own product title), the **JSON importer**, **old data**, or later edits. I said "typed by hand" too strongly. (Item 4 below.)
2. **Returns:** I assumed returned goods go back on the shelf. You told me they cannot. The app **already does not add returned mugs back** (it only adds back Thermocol sheets). So for mugs the app already follows your rule. (Item 2 below.)
3. **Daraz 0% commission:** all 3 mugs and all 6 crochet items are on the commission list. **Today none of your products is affected.** It only bites when you add a new product. (Profit item 3.)
4. **The "Nov and January" problem** you first described has two more likely causes than I said: (a) the importer once read dates the wrong way round (a comment in `Uplaod/Upload.jsx` says `01/11/2025` used to become 11 January instead of 1 November), and (b) when staff press "Delivered", the app saves **the moment of the click** as the delivery date, not the real delivery day. Late clicking moves money into a later month. I did not see your real data, so both are "not sure".
5. **"Matched at every step"** only covers what I tested. See the last section.

---

# Part A. Why stock does not match the shelf

## A1. Stock is worked out, not stored (APPROVED: fix it)
**How it works now (verified):** there is no stock number saved anywhere. Every time someone opens the Inventory page, the app adds up all purchases and subtracts all sales that have been sent out.
*Example:* you buy 20 Magic Mugs on Oct 31. You send 2 (Delivered) and 1 is refused at the door (Declined). The page shows 20 − 2 − 1 = **17**. Now someone deletes the 2-mug sale by mistake. The page jumps to **19**. Nobody knows why, and nobody can see who did it.

**What it means for money/stock:** the stock number can change by itself when old records are edited or deleted. A difference with the shelf cannot be traced.

**How it will work after the fix:** every stock change becomes a line in a history ("+20 purchase, Ali, Oct 31", "−2 sale order #123", "−1 sent, refused, written off"). The stock shown = the total of those lines = 17. Deleting a sale does not erase anything: it adds a new line "+2 sale cancelled, reason: entered by mistake, by Ali". The number cannot change without a line that says who and why. (Item A3 describes the history tab.)
*Assumption:* a mug leaves stock when its status becomes In-Progress (sent), as it does today.

## A2. Returns and declined parcels (YOUR RULE: returned mugs cannot be resold)
**What happens now (verified in the code):**
- **Stock:** a returned or declined mug is **not** added back (right for you). Only Thermocol sheets marked "Fine" are added back. Flyers are never added back.
- **Profit:** a Return, Declined or broken order is counted as a loss on the Overview: blank mug cost + design cost + courier cost (`freeShipping` field) + payment fee. If the return is marked "Fine" the loss is reduced by a fixed **Rs 60**. This loss is calculated for Daraz, website and WhatsApp orders, **not for "self"** orders.
- **Money:** only Delivered orders count as money to receive. A returned order brings in nothing. The app has no refund record at all.

*Example:* Magic Mug. Blank mug Rs 100, design cost Rs 170, courier Rs 150. Customer in Lahore refuses it. The mug cannot be sold again. Now the app takes about Rs 420 off your profit (Rs 100 + 170 + 150) and the stock stays down by 1. That is already the right idea.

**What it means for money/stock:** stock is already right for mugs. Two things are unclear or weak: (a) the "Rs 60 if Fine" rule, (b) there is no separate "written off" line, so you cannot list all the losses, and "self" orders are skipped.

**How I would fix it:**
- A return/declined parcel creates a history line "Returned, written off: 1 Magic Mug, reason: customer refused" with stock change 0 (it already left) and loss Rs X.
- The loss goes on the Overview as its own line "Return and refusal losses", for every platform.
- Declined parcel: the lost mug **and** the courier cost count. Whether you pay the courier one way or both ways needs your answer.
- A "Fine" return does not add stock for mugs. For Thermocol and flyers, you decide (below).

**Questions for you (A2):**
1. Does the **blank mug cost** count as lost? (I say yes.) Does the **design cost** also count as lost, because the image was printed? (The app counts it today.)
2. Are your orders **cash on delivery**? If the customer only pays when delivered, a return means no refund. Do you have **prepaid** orders (card, JazzCash, Easypaisa) where you refund money?
3. The courier cost on a refused parcel: one way, or both ways?
4. What is the "Rs 60" for when a return is "Fine"? (Reusable Thermocol/flyer value?)
5. Can a returned **Thermocol sheet** or **flyer** be used again? Today the app says Thermocol yes, flyers no.
6. Is "broken" (broken in transit) treated the same as a refused parcel?

## A3. The stock history tab (APPROVED: yes) – description only, nothing built
**Name:** "Stock History" (new tab next to Inventory).
**One row per event.** Columns:
| Column | Example |
|---|---|
| Date and time (Pakistan time) | 03 Nov 2025, 11:05 AM |
| Who | ali@yourcompany.com |
| What happened | Purchase / Sale sent / Return written off / Damage / Adjustment / Stock count / Sale cancelled |
| Product | Magic Mug |
| Quantity change | −2 |
| Before → After | 20 → 18 |
| Reason | "Delivered to customer" / "Broken while packing" |
| Linked record | Order #123 or Purchase #45 (click to open) |
**Filters:** date range (same list as the Overview filters), product, event type, person, "only negative stock", "only manual changes".
**Search:** order ID, customer name, tracking ID, reason text.
**Export:** CSV (opens in Excel), exactly what is on screen after the filters.
**Rules:** every manual change (adjustment, damage, count, correction, cancel) **must have a reason** (cannot save without it). Lines cannot be edited or deleted; a mistake is fixed by a new opposite line. Automatic events (sale sent, purchase) get their reason from the order.
**Day one:** the first line for each product is an "opening balance" equal to what the app shows today (after a stock count), so the history starts clean.
*Not sure:* whether to write the history lines from the browser or from Cloud Functions (server code). Browser-only is simpler but a clever user could bypass it. Cloud Functions need a paid Firebase plan. Please tell me your plan if you know it.

## A4. Product names (EXPLAIN FULLY)
**Where it happens (verified):** the drop-downs (`Inventory/components/InventoryModel.jsx`, `AddSales/config/salesFormConfig.js`) stop typing mistakes. But the stock page matches names as **plain text**, so any entry with a slightly different spelling becomes a separate product. Sources: the **website order title** (`Website/components/WebsiteModal.jsx` uses the website's `products[0].title`), the **JSON importer** (`/upload`), **old records**, and edits.
*Example:* you bought 30 "Magic Mug". The website sends an order titled "Magic Mugs" and staff add it, qty 10.
- Inventory page: the "Magic Mug" box shows purchased 30, sold 0, **available 30**. The sold 10 are in a different line called "Magic Mugs", and **that line has no box**, so you never see it.
- Real stock is 20. Screen says 30. This is exactly the kind of difference you see.
- Profit: costs are looked up by exact name, so "Magic Mugs" finds no cost → cost 0. With a mug cost of Rs 100 you overstate profit by Rs 1,000 on those 10.
- Reports: the sale shows under "Magic Mugs" in lists and totals.

**What it means:** stock too high, profit too high, and it is invisible.

**How I would fix it:**
1. A **Product list** (name, type, unit, blank cost, selling price, Daraz commission, active/inactive). Purchases, sales and the stock all use the product, not the typed text.
2. Website orders: match the website title to a product (a small "website name → product" table). If there is no match, the app **stops and asks** instead of saving with a wrong name.
3. **Merging your existing duplicates safely:** (a) I give you a read-only list of every distinct name found in sales, purchases and website orders, with counts; (b) you tell me which names are the same product; (c) you take a **backup export first**; (d) I run the rename in small steps with before/after totals per product that must be equal; (e) I keep the old name in a "was called" field so it can be undone.

## A5. Website order with 2 products saves only the first (EXPLAIN FULLY)
**Where (verified in the test and the code):** `Website/components/WebsiteModal.jsx` reads only `editData.products?.[0]` (first product).
**Only website orders.** The dashboard Add Sales form has one product per entry by design (one "Product Type" and one "Quantity"), so a 2-product parcel entered by hand already needs 2 sales. No product is silently lost there.
*Example:* a website order: 1 Magic Mug Rs 1,200 + 1 Window Mug Rs 1,500 (total Rs 2,700). Staff press "Add to sales". One sale of Rs 1,200 is saved.
- Sales: Rs 1,500 missing.
- Stock: Window Mug still shows 1 more than the shelf.
- Profit: the Window Mug cost and profit are missing, and so is its commission/shipping.
- In my test: expected 1,150 / app 550 on the Overview.
With 10 such orders a month that is about Rs 15,000 of sales missing and 10 mugs of stock error.

**Finding old orders (not sure how many exist):** a read-only script compares each website order that has more than one product with its saved sale and lists the lost lines. I can write it; you or your developer run it with your own login (I never use your real keys), or you send me an export.

**Fix:** adding a website order creates **one sale per product line**, all linked to the same website order and line number. Old lost lines are listed by the script and you decide to add them.

## A6. Same sale saved twice (EXPLAIN FULLY)
**How it happens:**
- **Website sends the same order twice.** Two order documents with different ids. The app only checks "is this order id already added" (cached list), so both get added. (Verified in the test.)
- **Double click or slow internet:** staff click Save twice because nothing seems to happen. At the code level, saving the same sale twice makes two sales (verified). The website page has a button guard; I did **not** test real clicks, so for double clicks I am "not sure" whether the screen already stops it.
*Example:* one Rs 1,200 Magic Mug saved twice. Sales +Rs 1,200 extra, profit about +Rs 800 extra, stock −1 extra (when sent). Daraz payment tally later will not match.

**Finding existing duplicates:** a read-only script lists sales that share the same website order id, or the same order id/tracking id, or the same phone + product + date + price within a few minutes.
**How I would stop it:** (1) order id (and website order id + line) must be unique, checked inside the database itself so two clicks at once still make only one; (2) the button is disabled while saving; (3) if an order looks the same as a recent one (same phone, product, price, within 10 minutes), show "Possible duplicate – continue?".

## A7. Selling more than you have (APPROVED: warn, let them continue)
**What the warning looks like:** when saving a sale (and when moving it to In-Progress), if quantity is more than available, a pop-up:
> **Not enough stock.** Magic Mug: 12 on hand, 5 already promised to other orders. You are selling 10. **[Cancel]  [Continue anyway]**
It does not block. If they continue, the history records it ("sold more than stock", by who).
**If stock goes below zero:** the stock page shows it in red as "Oversold −3". It stays until a purchase or correction line fixes it. The History tab can filter "only negative stock". Profit uses the same cost rule (A8 below).
**Question:** "already promised" = orders confirmed but not yet sent. Should I count them? (I recommend yes, it avoids promising the same mug twice.)

## A8. Only 6 products have a stock box (EXPLAIN MORE FULLY)
**Is it a problem today? Partly.** The 6 boxes are: Simple Mug, Magic Mug, Window Mug, Thermocol Sheet, Single Flyer, Double Flyer. That covers the 3 mugs plus the 3 packing materials. But your **Add Sales form also sells 6 crochet items** (shoulder bag, ruffle bag, mesh bag, rose flower bag, gajras, keyrings) and the purchase form has "Crochet Item (Gajra)" and "Crochet Item (Bag)". **Crochet stock has no box today.** If you do not track crochet stock, there is no problem. If you do, it is a real gap.
**Why:** the box list is typed into the code (`ITEM_ORDER` in `Inventory.jsx`). The stock maths is done for any name but only these 6 are drawn.
**What goes wrong with a 7th product:** its purchases and sales are counted in a hidden line; no box appears; you see no stock for it and no warning.
**Fix:** boxes are drawn from the Product list (A4), so a new product appears by itself.
**Question:** do you want stock tracking for crochet items?

## A9. The Inventory page updates by itself (APPROVED: fix it)
**Now (verified):** the page loads the data once. If another person adds stock, you see it only after reloading.
**How it will work:** the page keeps a live connection to the database (Firestore "listener"). When something changes, the changed row is sent and the boxes update within a second or two, with a small "updated just now" note.
**What could go wrong:**
- **Cost:** Firebase charges per document read. Today every page already reads the whole sales list on open (not sure of your volume or plan). Live listeners add reads for each change. I would limit the live part to the history lines and totals.
- **Closing connections:** a listener left open after leaving the page keeps costing reads, so it must be closed (I will test this).
- **Two people at once:** with history lines, two people adding lines at the same time both succeed (nothing is overwritten).
- **Offline:** if internet drops, the page must say "not live" instead of showing old numbers as current.

---

# Part B. Dates and totals
You said everyone uses the dashboard in Pakistan.

## B1. Use Pakistan time everywhere (APPROVED: fix it)
**Why it still matters in Pakistan:** the app asks each computer "which time zone are you in?" and uses the answer to decide which day and month a record belongs to. It does not know the business is in Pakistan. In Pakistan the answer is usually right, so most things pass (see B6). It goes wrong when the computer's answer is not Pakistan:
- a PC/phone with the wrong time zone setting (common after reinstalling Windows or a new laptop)
- some browsers in privacy mode report UTC (e.g. Firefox with "resist fingerprinting")
- a person abroad (accountant, partner) or a laptop used while travelling
- anything that runs the app on a server
**Example (verified in the test):** you paid Rs 2,000 for ads at **12:30 AM on Dec 1 Pakistan time**, and Rs 1,000 on Nov 30 at 11:30 PM. On a Pakistan computer, November ad spend = Rs 1,000, December = Rs 2,000. On a computer set to UTC, 12:30 AM Dec 1 Pakistan is still Nov 30, so November shows Rs 3,000 and December Rs 0. Same data, different report.
**A second place that uses UTC no matter which computer you use (verified):** the product-cost calculation groups purchases by the UTC day. A purchase entered between **12:00 AM and 5:00 AM Pakistan time** belongs to the previous UTC day. I did not get a wrong number from this in my test (the other cost bug hid it), so that part is "not sure".
**Fix:** one shared function "what Pakistan day is this moment?" and "show this moment in Pakistan time" (fixed UTC+5; Pakistan has had no clock change since 2009 – assumption). Every filter, report, table, the date pickers and the cost lookup use it. A wrong PC setting then changes nothing.

## B2. Dates show one day early on computers outside Pakistan
**Is it real for you?** Only when a computer's time zone is not Pakistan (see B1). If every employee is on a correct Pakistan setting, you will not see it. Fixing B1 fixes this too, because the dates are then always shown in Pakistan time.

## B3. The date filters (EXPLAIN FIRST, you approve before I build)
**What exists now (verified, Overview and Sales pages):** buttons **Today, 30 Days, 90 Days, All**, plus a date-range picker, plus (Overview) platform buttons Daraz / Website / WhatsApp / Self / All.
- **Today:** records on today's calendar day on this computer.
- **30 Days / 90 Days:** records within 30 × 24 hours (720 hours) before **this exact moment**.
- **Range picker:** from the start of the first day to the end of the last day (this part is correct).
**"720 hours" example:** now is Jan 20, 3:00 PM. "30 Days" starts at Dec 21, 3:00 PM. An order on Dec 21 at 10 AM is **out**; an order on Dec 21 at 6 PM is **in**. A calendar "last 30 days" would be Dec 22 to Jan 20 (30 whole days) and would exclude **both**. In my test, a Rs 1,200 Daraz sale on Dec 21 at 6 PM was included by the app but is not in the last 30 calendar days.
It also includes records dated in the future.
**Which date does a sale use? (verified):** Delivered sales use the **delivered date**, Return/Declined/broken the **returned date**, In-Progress the **in-progress date**, others the **order date**. Those dates are saved at the moment staff press the status (the click time), not the real delivery day. So pressing "Delivered" on Feb 2 for a parcel that arrived Jan 30 puts the money in February. Total sales ("by order date") use the order date.

**Proposed filters (example: today is Tuesday, Jan 20, 2026). Please approve or change:**
| Filter | Includes |
|---|---|
| Today | Jan 20, 12:00 AM to 11:59 PM |
| Last 7 days | Jan 14 to Jan 20 (7 days, including today) |
| Last 30 days | Dec 22 to Jan 20 (30 days, including today) |
| This month | Jan 1 to Jan 20 (to today) |
| Last month | Dec 1 to Dec 31 (whole month) |
| This year | Jan 1, 2026 to today |
| Last year (optional) | Jan 1 to Dec 31, 2025 |
| Custom | from the start of the first day to the end of the last day, both days included; "to" before "from" shows an error |
| All time | everything |
The 90-days button goes away unless you want it. All use Pakistan time. Every filter works the same on Overview, Sales and the reports.
**Questions:** keep 90 days? Should reports use the **order date** or the **delivered date**? Should the delivered date be the day staff pressed the button, or a date they can pick?

## B4. A sale with no date disappears; "from" after "to" shows everything
**No date (verified in the test):** the Sales list asks the database for sales **sorted by date**. A sale without a date field is skipped by that request, so it is missing from the Sales page, the Overview and the stock numbers.
*Example:* a Rs 5,000 Daraz sale with no date. It is not in any list. The Overview total is Rs 5,000 lower. No error appears.
**How such a sale could exist:** the Add Sales form requires a date, so only imports, old records or manual database edits can do this (not sure, I have no data).
**Finding them:** a read-only script reads all sales **without** sorting and lists the ones with no date (the page itself cannot show them).
**Fix:** the date is required when saving (also in imports); old ones get a date from you or from "created at" after you check; the list never hides undated records (they appear in a "No date – fix me" list).
**"From" after "to" (verified in code and test):** the Overview then shows **everything** (all time) with no error. *Example:* from Jan 31, to Nov 1 shows Rs 8,750 total all-time instead of nothing. **Honest note:** the date-range picker normally does not let you pick an end before the start, so this is hard to trigger by hand. Low risk.
**Fix:** show "End date must be after start date" and show nothing until fixed.

## B5. Dates saved as text jump to the top of sorted lists
**Example (verified in the test):** a sale saved with the text "2020-01-05" instead of a real date. The database puts text after real dates when sorting, so in a "newest first" list this 2020 sale appears at the **top**, above this month's sales.
**How it could exist:** the importer (`Uplaod/Upload.jsx`) turns text into real dates, but its last step is "return the value untouched" when it cannot read it, so an unreadable text date can stay as text (not sure any exist).
**Finding them:** a read-only script lists every record whose date is text (type check), with its value.
**Fix without losing data:** keep the text in a new field "original date text", convert to a real date using the day/month/year order you confirm (your files use day first), show the converted list for your approval, then save. Backup first.

## B6. What the Pakistan-time test actually checked (and why passing is good news)
I made records at the hardest times: Oct 31 11:45 PM, Nov 1 12:20 AM, Nov 30 11:40 PM, Dec 1 12:10 AM, Dec 31 11:30 PM, Jan 1 12:30 AM, plus a sale from **January of the previous year**. Then I asked the Overview for: October, November, December, January, "Nov 30 only", "Dec 1 only", "Dec 31 to Jan 1", the whole of 2025, the whole of 2026, Nov 1 to Jan 31 across the year end, and "today" at Jan 1, 12:30 AM. With the computer set to Pakistan time, every date-only number (ad spend, payments received, sales by order date) matched my own calculation, the last day of a range was included, and January 2025 never mixed with January 2026.
**Why it is good news:** the app's date logic is sound. So the date fix is mostly "always use Pakistan time", not a rewrite. The remaining date problems come from computers with a different setting, undated or text-dated records, the click-time delivery date, and the old importer.

---

# Part C. Why profit is wrong

## C1. Same product bought twice on the same day (EXPLAIN WITH EXAMPLES)
**What the app does (verified):** for each day it keeps **one** price per product. If you buy twice on one day at two prices, the **older** one wins. After that the app uses that price for sales until your next purchase on a later day.
**Example:** morning: 100 mugs at Rs 200. Evening: 100 mugs at Rs 250. Next day you sell 10 Magic Mugs at Rs 600 = Rs 6,000.
| Method | Cost of the 10 mugs | Profit before design/courier |
|---|---|---|
| **App today** (uses the morning Rs 200) | Rs 2,000 | Rs 4,000 |
| Weighted average (Rs 225) | Rs 2,250 | Rs 3,750 |
| Newest price (Rs 250) | Rs 2,500 | Rs 3,500 |
So the app overstates profit by Rs 250 on this sale compared with average cost.
**How big in a month:** error = price gap × mugs sold at the wrong price. If you sell 300 mugs before the next purchase: Rs 25 × 300 = **Rs 7,500** compared with average, **Rs 15,000** compared with the newest price. How often it happens in your data: **not sure**; a read-only script can list every day with two purchases of one product at different prices.
**Methods:**
- **Weighted average:** cost = total spent ÷ total mugs bought (updated at each purchase). *Pros:* simple, stable, easy to explain, one number per product. *Cons:* not exact for a specific batch.
- **First in, first out (FIFO):** the oldest mugs are sold first, at their own price. *Pros:* matches real life if you use the oldest first. *Cons:* needs batch tracking; harder with returns and write-offs.
**My recommendation: weighted average.** You print custom mugs from the same blank stock, so you do not choose which batch a mug comes from; average is accurate enough and simple. Design cost stays a rate in force on the sale day.
*Your decision needed.*

## C2. Profit saved at the time of sale and never updated (EXPLAIN)
**Verified:** when a sale is saved, its cost and profit are calculated once and stored. Entering or correcting a purchase later does not change older sales. (A sale is recalculated only when you edit that sale.)
*Example:* on Nov 5 you sell 2 Window Mugs at Rs 600 = Rs 1,200, but the Window Mug purchase (Rs 90 each) is entered on Nov 15. The Nov 5 sale was saved with cost 0 and shows **Rs 1,200 profit** (before design cost); it should show Rs 1,020. It stays that way forever. A back-dated or corrected purchase has the same effect on later sales.
**Finding the sales (read-only list):** Delivered/In-Progress sales with `productCost = 0` or missing, and sales dated earlier than the first purchase of their product.
**What should happen:**
1. A sale made when no cost exists is marked **"cost missing"** (not silently 0) and appears in a "fix me" list.
2. When a purchase is added, edited, back-dated or deleted, the cost of the affected sales is recalculated automatically (with weighted average, from that date on) and the change is written to the history.
3. **Month lock:** once you "close" a month, old sales do not change unless you reopen it. Recommended. *Your decision needed.*

## C3. 0% Daraz commission for products not on the list (EXPLAIN)
**Verified:** the app has a fixed list of rates in the code: Simple/Magic/Window Mug 17.5%, shoulder/ruffle/mesh/rose bags 17%, gajras 20%, keyrings 15%. Any other Daraz product gets **0%** and only a hidden warning in the developer console.
**Products affected today:** none of the 3 mugs or 6 crochet items. Affected tomorrow: any **new** product, or a product whose name does not match the list exactly.
*Example:* you add a "Photo Frame" and sell one on Daraz for Rs 1,200. Commission should be about Rs 210 (17.5%), the app uses Rs 0, so profit is overstated by Rs 210 and "money to receive" by Rs 210 (in my test: 210 expected, 0 shown).
**Fix:** a commission rate lives on each product in the Product list (default 17.5% for new products, you can change it). If a Daraz product has no rate, the app asks before saving. You can change future rates without a code change.

---

# Part D. What works well (what I tested, how I checked, how far you can trust it)
**What I tested:** I created a make-believe business on a **test copy of the database on my own computer** (not your real data): 14 purchases, about 25 sales (normal, edited, deleted, returned, declined, broken, damaged, website, duplicate, sold-without-stock), marketing spend, payments and a damage record, with entries at month ends and year end, and entered in mixed order (including a back-dated purchase). It followed your real screens' logic: the real Inventory page and the real Overview calculation.
**How I checked:** I wrote my own separate calculation (not copied from the app) of what every number should be. After **each of the 61 steps** I compared about 35 numbers from the app with mine: 6 stock boxes (bought, sent, available), total purchase spend, the Overview tiles (sales, units, costs, profit, ad spend, money received, in-progress, returned) and each new sale's stored figures. I repeated all of it in three time zone settings (Pakistan, UTC, New York).
**"Matched at every step" means:** at all 61 steps, for those numbers, the app's number was exactly equal to mine (to the paisa). Fully matching: stock for Magic Mug, flyers and Thermocol; total purchase spend; sales and units sent; ad spend and money received (with a Pakistan-time computer); in-progress and returned totals; date sorting; the last day of a date range; January of two years kept apart; edit and delete of a sale.
**Why you can trust those parts:** an independent calculation agreed with the app on every one of those numbers, many times, through edits, deletes and boundary dates.
**What is NOT proven:**
- Things that depend on my assumptions about your business (flyer = 1 per order, Thermocol rules, Daraz 17.5% for all). Tell me which are wrong.
- Your **real data** (old imports, text dates, missing dates, duplicate names). I have never seen it.
- Screens I did not open: Sales page, Marketing, Payments, Damage, Sub-Inventory, Assets, and the real browser feel (clicks, double clicks, loading, errors).
- Who is allowed to read or change what (no security rules file in the project).
- Heavy use (thousands of sales, two people at the same second).
- The stock figures only cover sold/returned stock, not breakage or miscounts (that needs the history and stock count).

---

# Part E. Proposed order of fixes and what depends on what
**Step 0. Decisions I need from you (no code):** the questions listed below.
**Step 1. Read-only finder scripts** on a copy of your real data (you run them, or send an export). They tell us how big each problem really is: duplicate names, lost website lines, duplicates, undated and text-dated records, cost-0 sales, same-day price changes. Nothing is changed.
**Step 2. Pakistan time everywhere** (B1, B2) + date rules (B4 required date, error message) + new filters (B3). Small, safe, and everything else (history timestamps, cost day) depends on it.
**Step 3. Product list + merge duplicate names** (A4, A8). The history and cost need products, not typed text. Backup first.
**Step 4. Stock History tab** (A3), with opening balances after a physical count, "reason required", and the return/write-off rule (A2) built in. Needs your answers on returns.
**Step 5. Cost method (weighted average)** and recalculation / "cost missing" / month lock (C1, C2). Needs the history (it supplies purchases and quantities) and your cost decisions.
**Step 6. Website orders: all lines + duplicate protection** (A5, A6), and the same duplicate protection for dashboard sales.
**Step 7. Oversell warning** (A7) and **live updates** (A9). Need stock and history first.
**Step 8. Commission per product** (C3), then the **stock count screen** (physical count → difference → adjustment with reason, saved in the history).
For every step: a test for each fix, before/after numbers, and an entry in **CHANGES.md** (what, why, before, after). I start only when you approve.

## Questions I still need you to answer
1. Returns/refusals: does the **design cost** count as lost? Cash on delivery or prepaid refunds? Courier one way or both? What is the Rs 60?
2. Can a returned **Thermocol sheet** or **flyer** be reused?
3. Cost method: **weighted average** OK?
4. Recalculate old sales when a purchase changes, with a **month lock**?
5. Should "already promised" orders (confirmed, not sent) count in the oversell warning?
6. Reports by **order date** or **delivered date**, and should the delivered date be the click time or a date the staff can pick?
7. The date filter list in B3 (keep 90 days? "this month" to today?).
8. Do you want stock tracking for **crochet items**?
9. Website order with several products: one sale per product, same order id – OK?
10. Can you give me a read-only export, or will you run the finder scripts yourself? (I never use real keys.)
11. Do you know your Firebase plan (free or Blaze)? It decides whether the stock history can be written from the server.

---

# Later list (not now, nothing lost)
- Missing features: discounts/coupons, product variants, partial returns, cancelled/refunded status, margin %.
- **Security rules:** the project has no rules file; who can read or change data is untested. This should be done before the system grows.
- Package security warnings (6, 2 critical) and 42 code warnings; a small React warning on the Inventory page.
- Sales, Marketing, Payments, Damage, Sub-Inventory, Assets pages: not tested in the scenario.
- The page reads every sale on open: cost and speed will matter when you have many thousands of sales.
- Legacy duplicate folder `src/pages/extra` and unused file `prepareWebsiteOrderForSales.js` (dead code).
