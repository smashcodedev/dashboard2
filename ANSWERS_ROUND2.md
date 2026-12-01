# Answers, round 2

No app code, real data or production was touched. "Verified" = I read it in the code (file and function given). "Guess" = I could not find the answer in the code.
Today's date used in examples: **Tuesday, 1 December 2026**. Money in Rs. A "document" in Firebase = one saved record (one sale, one purchase).

---

# Part 1. Your decisions, and what each one means

## Q2. Returned items (DECIDED)
- **Thermocol, marked "Fine", goes back to stock.** The app already does this (`Inventory/Inventory.jsx`, `stockSummary`: `returnAdded += qty` when status is Return or Reattempt Returned and `productCondition === "Fine"`).
- **Flyers: loss.** Today a flyer is taken out of stock when the parcel is sent and never comes back, so stock is already right. But a flyer's cost is **not in the sale's profit at all** (see Q1), so this loss never shows in your profit. I would add it.
- **Mugs: loss.** Already right in stock (never added back).
- **One small gap I found:** Thermocol is added back only for status *Return* and *Reattempt Returned*. A **Declined** (refused) parcel that comes back with a Fine Thermocol does not add it back. If you want Declined treated the same, say so (question 13 at the end).
- Where "Fine / Damaged" is set: `sales/sales.jsx` (condition drop-down, only shown when the parcel's place is "Ahmed", i.e. your warehouse). Verified.

## Q8. Crochet items (DECIDED in principle; I wait for your confirmation of the plan below)
**Everything in the app that mentions crochet (verified, whole `src` folder searched; `docs-site` has none):**
| # | File and place | What it does today |
|---|---|---|
| 1 | `sales/AddSales/config/salesFormConfig.js` (line 43, 50) | "Product Category" drop-down (Mug / Crochet) and 6 crochet items in "Product Type" |
| 2 | `sales/AddSales/AddSales.jsx` (lines 194-208) | Shows only crochet or only mug options; shows extra crochet cost fields; renames "Mug Cost" to "Product Cost" |
| 3 | `sales/AddSales/utils/calculateSalesValues.js` (lines 2, 10-15, 38-42) | Daraz commission for crochet (17% / 20% / 15%); adds crochet labour and packing cost |
| 4 | `sales/AddSales/config/crochetStaticConfig.js` (whole file) | Fixed product, labour and packing cost for each crochet item |
| 5 | `sales/utils/calculateFinancials.js` (lines 58, 82-95) | Same crochet calculation, used **when an old sale is edited** |
| 6 | `sales/components/SalesDetailedModal.jsx` (lines 234-255) | Crochet fields in the sale detail window |
| 7 | `sales/config/websiteFields.js` (lines 189-205) | Same category and 6 items in the website-order window |
| 8 | `Inventory/Inventory.jsx` (lines 41-42) | Purchase categories "Crochet Item (Gajra)" and "Crochet Item (Bag)" |
**Not mentioning crochet:** the Overview, charts, reports, the importer (`/upload` is generic), stock boxes.
**Important:** the Overview does not filter by product, so **old crochet sales are inside every total** (sales, units, profit). Removing the form items does not change old totals.

**How I would handle old crochet sales (my recommendation, option A):**
- **A. Stop new ones, keep old ones exactly as they are.** Remove crochet from the Add Sales form, the website window and the purchase categories. Old sales stay in the database and in all totals. I keep the crochet calculation in `calculateFinancials.js` (item 5) and the static costs (item 4) so an old crochet sale can still be opened and edited without its cost turning into 0. Old crochet purchases stay in "Grand Total Investment". Optionally mark old ones with a small "legacy" tag.
- B. Hide old crochet sales from totals. **I do not recommend it:** every past report would change.
- C. Delete them. **No** (your rule).
Nothing is removed until you confirm. Question 9 at the end.

## Q11. Spark (free) plan: what it means for the Stock History
**Short answer: the Stock History can be built fully on the free plan, with no server.**
**How it is written without a server:** the browser saves the history line **together with** the change itself (the sale, the purchase) in one "all or nothing" save (Firestore `writeBatch` / transaction). If one part fails, none is saved.
**How people are stopped from changing or deleting lines: the security rules** (they run on Google's side, free on Spark). The rules for the history collection would say:
- *create*: only signed-in admins; the "who" must be the signed-in person; the time must be Google's server time (so nobody can back-date a line); manual types must have a reason of at least 3 letters; quantity must be a whole number.
- *update and delete*: **never allowed**, for anybody. A mistake is fixed by a new opposite line.
**What this cannot do:** (1) a person with technical skill who is logged in as admin could still add a made-up line (it carries their name and cannot be erased); (2) the owner of the Firebase project can edit anything in the Firebase console; (3) rules cannot check that "before and after" are arithmetically right, so the app does it and a daily check compares the history total with the stock boxes. I think this is acceptable; tell me if not.
**Important and not yet possible:** the project has **no rules file** in the repo, so I do not know your current rules. Changing rules wrongly can lock the whole app. I will need a copy of your current rules (Firebase console → Firestore → Rules → copy), and I will test any new rules on the emulator first. You (or I with your OK) publish them.

**Free limits (Google's published daily limits for Firestore on Spark, as I know them; please confirm on Firebase console → Firestore → Usage):**
| What | Free per day / total |
|---|---|
| Document reads | 50,000 per day |
| Document writes | 20,000 per day |
| Document deletes | 20,000 per day |
| Stored data | 1 GiB |
| Data sent out | 10 GiB per month |
**Will your business stay inside them?**
- **Writes:** yes. 100 orders a day with about 3 history lines each is about 300-500 writes a day.
- **Storage:** yes. About 36,500 history lines a year at roughly half a KB each is about 20 MB a year.
- **Reads: this is the one to watch, and it already matters today.** A "read" is one document fetched. Every page that loads sales reads **all** sales every time (`api/Sales/getSales.js`, no limit). The app also uses the library's default settings (`main.jsx`: `new QueryClient()`), which re-fetches everything **every time someone returns to the browser tab** (library default; mark: from my knowledge of the library). *Example:* 2,000 sales + 500 payments + 300 marketing + 50 damage records = 2,850 reads each time the Overview loads. One person opening 20 pages and returning to the tab 30 times is about 50 loads = 140,000 reads. **That is already above 50,000 a day.** If that happened, you would see the dashboard stop loading data. I don't know your real numbers; you can see them in **Firebase console → Firestore → Usage → Reads**, or tell me the count of sales (the Repair-page export shows "totalSales").
**What breaks if you outgrow it:** when reads go over the daily limit, Firestore refuses further reads until the next daily reset, and the dashboard shows empty/error screens for the rest of the day. Writes may still work, so people could keep entering data while seeing nothing.
**What I would do (all free, no paid plan):** stop the "refetch on tab return" (one setting), load only the date range being viewed, show history 50 lines at a time (last 90 days by default), keep running totals so stock boxes need 1 read per product instead of thousands. Live updates would listen to those small totals only.
**Paid plan (Blaze):** nothing in my plan needs it. It is only needed for server code (Cloud Functions) and the console's Export/Import. If you ever choose it, it still includes the free amounts; you pay only above them, and you can set a budget alert. Please check current prices; I am not quoting numbers.

---

# Part 2. Things you asked me to explain before you decide

## Q1. Design cost on returns
**Costs the app has for a mug today (verified):**
| Cost | Stored on the sale as | How it is calculated | Where |
|---|---|---|---|
| Blank mug | `productCost` | unit cost of that product from your latest purchase × quantity | `AddSales/utils/calculateSalesValues.js`, `transformCosting.js` (costs come from the Inventory purchase rows) |
| Printing / design | `designCost` | the "Design cost" purchase-row rate (Rs per order unit) × quantity | same |
| Packaging (flyer, Thermocol) | **not stored** | **not in profit at all.** Only quantities go down in stock | `Inventory/Inventory.jsx` (stock only) |
| Courier | `freeShipping` ("Free Shipping Charges") | typed by staff | `salesFormConfig.js` line 81 |
| Handling | `handleFee` ("Handling Fee") | typed by staff | line 80 |
| Payment fee | `paymentFee` | typed by staff | line 82 |
| Tax | `tax` | typed by staff | line 83 |
| Daraz commission | `darazCommission` | order total × rate, Daraz only | `calculateSalesValues.js` |
| Extra charged to customer | `additionalCost` / `additionalCostUsed` | typed by staff | lines 84-88 |
All of these are fields on one record in the `sales` collection.

**What the Overview does on a return today (verified, `Overview/hooks/useOverviewCalculations.js`, "returns" block, ~lines 95-137):** for Return, Reattempt Returned, Declined and broken, for Daraz, Website and WhatsApp (**not "self"**):
`loss = productCost + designCost (minus Rs 60 if the return is "Fine") + freeShipping + paymentFee`.
That loss is subtracted from net profit. The returned order's money is not counted as received (only Delivered is).

**Example: a Rs 1,000 Magic Mug order is returned (numbers are made up: blank mug Rs 100, printing Rs 170, courier Rs 150, cash on delivery so payment fee 0, packaging Rs 40 not in the app):**
| | Loss | Overview net profit change |
|---|---|---|
| **App today** (mug + printing + courier one way) | 100 + 170 + 150 = **Rs 420** (Rs 360 if marked Fine) | −420 |
| **Your view** (mug and printing lost) with courier one way | **Rs 420** | −420 |
| Your view + courier **both ways** (if you pay the return trip too) | 100 + 170 + 300 = **Rs 570** | −570 |
| Your view + packaging (flyer, Thermocol lost) | + Rs 40 = **Rs 610** (Rs 570 if the Thermocol is reused) | −610 / −570 |
For comparison, the same order **delivered** on Daraz: profit = 1,000 − 100 − 170 − 150 − 175 (17.5% commission) = **Rs 405**. So a return swings the result by about Rs 825.
**So your view (mug and printing both lost) is what the app already does** (except the "Rs 60" and "self" orders).

**Cash on delivery vs prepaid (simple):** *Cash on delivery (COD):* the courier collects money from the customer at the door. If the customer refuses, **no money was ever received**, so there is nothing to refund; you lose the mug, the printing and the courier charge. *Prepaid* (card, JazzCash, Easypaisa): the customer already paid you; if they return it, you **refund** them (so you lose the sale money too, on top of the costs). The app has **no refund record at all** (verified: no refund field or status). Your warehouse names (PostEx) suggest COD (guess).
**Who pays the courier (one way or both ways):** if the customer refuses, the courier usually bills you for the trip there **and** the return, or only a return fee, depending on the courier contract (guess). The app has one field, `freeShipping`, so staff decide what to type there. I can't find in the code whether it means one way or both. **I need you to tell me** (question 2).
**The Rs 60 (guess):** found in `useOverviewCalculations.js` (inside the returns block: `designCost − (Fine and Return/Reattempt Returned ? 60 : 0)`). It was added in the commit of 24 March 2026 ("ads is now also in detailed model also date done"). There is **no comment saying why**. My guess: your design cost (about Rs 170) includes packing material, and Rs 60 of it is the Thermocol sheet that you reuse when a return comes back Fine. If so, the Rs 60 is a fixed number that does not follow the real Thermocol price. **This is a guess; please confirm** (question 3).

**What I need from you on Q1:** (1) confirm design cost counts as lost (I agree); (2) the courier question; (3) what the Rs 60 is. Also whether "self" orders should count returns (today they are skipped).

## Q3. Weighted average cost (explained)
**What "cost of a sale" means:** when you sell a mug you need to know what that mug cost you, to find the profit. If you bought mugs at different prices, which price is "the" cost?
**Your example:** morning you buy 100 mugs at Rs 200 (Rs 20,000). Evening you buy 100 mugs at Rs 250 (Rs 25,000). You then sell **150 mugs at Rs 600** (Rs 90,000), 10 of them on the first day.
| Method | How the cost is worked out | Cost of the first 10 sold | Cost of all 150 sold | Profit on all 150 (before design, courier) |
|---|---|---|---|---|
| **App today** | uses one price (the older one of that day, Rs 200) | Rs 2,000 | 150 × 200 = **Rs 30,000** | **Rs 60,000** |
| **First in, first out (FIFO)** | oldest mugs are sold first, each at its own price: first 100 at Rs 200, next 50 at Rs 250 | Rs 2,000 | 20,000 + 12,500 = **Rs 32,500** | **Rs 57,500** |
| **Weighted average** | average price of all mugs on hand: (20,000 + 25,000) ÷ 200 = **Rs 225** each | Rs 2,250 | 150 × 225 = **Rs 33,750** | **Rs 56,250** |
(The app method gives a figure that is Rs 2,500 higher than FIFO and Rs 3,750 higher than the average on these 150 mugs, so profit looks better than it is.)
**Pros and cons:**
- *Weighted average:* simple (one price per product at any moment), easy to explain, good when all mugs are the same and you do not pick a batch. It changes only when you buy. Cons: it is not the exact price of a particular batch.
- *FIFO:* closest to real life if you always use the oldest blanks first; exact per batch. Cons: the app must track batches (which batch is left); returns, write-offs and corrections make it complicated.
- *Today's method:* has no real logic (it depends on which record happens to be read last) and can go wrong, as the test showed.
**Over time they agree:** once all 200 mugs are sold, the total cost is Rs 45,000 under every method; they only differ in **which month** gets which cost.
**My recommendation: weighted average.** You print the same blanks from one pile and do not choose batches, so average is accurate enough, simple, and easy to check. Your decision.

## Q4. Recalculating old sales and the month lock (explained; assumption: no recalculation, no lock)
**Why it could matter:**
1. *A sale made before its purchase was entered.* Example (verified in the test): on 5 Nov you sell 2 Window Mugs at Rs 600 = Rs 1,200, but the Window Mug purchase (Rs 90 each) is entered on 15 Nov. The 5 Nov sale was saved with cost 0 and stays at **Rs 1,200 profit** forever. It should be Rs 1,020. **November profit is Rs 180 too high.** (The app already has a way to see these: `Repair/Repair.jsx` lists sales where `productCost === 0`; verified.)
2. *A purchase price corrected later.* You bought 100 mugs and typed Rs 200; the real price was Rs 220. The 100 mugs sold earlier keep Rs 200, so profit is **Rs 2,000 too high**.
**If we do not recalculate (your assumption):** your old reports **never change** (good: a month you already showed someone stays the same). But the wrong amounts above stay wrong.
**What a month lock does:** recalculation is allowed only for open months; a closed month never changes unless you reopen it, so old reports stay stable even when a price is corrected.
**Do I agree with "no recalculation, no lock"?** **Mostly yes.** I would change one small thing only: when a sale is saved with **no cost found**, mark it clearly **"cost missing"** (red flag and a list) instead of silently showing profit with cost 0. No automatic changes, no lock. You can then fix those few sales by hand, or press "recalculate this sale". Tell me if you accept (question 5).

## Q5. Confirmed-but-unsent orders and the oversell warning (explained; the idea does exist in your data)
**Where it is in the code (verified):** a sale has a status. Before it is sent, the statuses are **order-confirm, design-done, Printed, Pasted, Packed** (list `underAttemptStatuses` in `utils/Constants.js`; the Overview shows them as "under progress", `Overview/utils/OverviewFilteredData.js` `underProgressSalesRaw`). After sending: **In-Progress**. The stock page counts a mug as gone **only from In-Progress** (`Inventory/Inventory.jsx`, list `DISPATCH_STATUSES`).
**What that means:** mugs for orders still in production are **still counted as available** on the stock page, even though they are already promised, and (from "Printed") already printed with the customer's image, so they can't be sold to someone else.
*Example:* the shelf has 12 blank Magic Mugs. You have 5 confirmed orders (8 mugs) in production. The stock page says 12. A new order for 10 comes: 12 ≥ 10, so **no warning today**, but only 4 are really free. With "promised" counted, the warning says: "12 on the shelf, 8 already promised, 4 free; you are selling 10".
**This is also one more cause of "screen ≠ shelf":** once a mug is printed it is no longer a blank mug, but the page still counts it as blank stock until the parcel is sent.
**Question I need answered:** at which status do you physically take a blank mug and print it (Order Confirmed? Design Done? Printed?). I would show: *On shelf (blank)*, *In production (printed, not sent)*, *Free to promise*. (Question 6.)

## Q6. Delivered date (explained)
**What the app does (verified, `sales/sales.jsx`, `handleChange` of the status drop-down, ~line 852 onward):** when someone picks Delivered, it saves `deliveredAt = the exact moment of the click` and also adds a line to `statusHistory` with that time. The Overview's delivered numbers use `deliveredAt` (`Overview/utils/OverviewDateHelpers.js`, `getRelevantDate`).
**What happens in each case:**
- **Click late** (parcel arrived on 30 Nov, clicked on 2 Dec): the money moves to December. Example: a Rs 6,000 sale lands in the wrong month.
- **Forget:** the order stays "In-Progress". It is **not** in revenue, "to receive" or profit until someone clicks. Delivered totals look lower.
- **Mark several at once:** there is no bulk button (verified); each row is changed separately. So "several at once" means several clicks in one sitting; they all get nearly the same time, which is fine only if done the same day.
- **Click Delivered twice:** the app only blocks going **backwards** (`STATUS_PRIORITY`); clicking the same status again is allowed and **overwrites** the delivered time with the new click time. That can silently move a sale to another month.
- **Old sales:** a one-time migration (`hooks/Miagrate/useMiagrate.js`) gave old sales `deliveredAt = the order date`, so for those the delivered date equals the order date.
**Is a date picker worth adding? Yes, I think so.** A small date box next to Delivered, **defaulting to today**, so normal clicks stay one click, and anyone clicking late can pick the real day. The time of the click is still saved separately (so you can see who/when). Cost: tiny; benefit: no more wrong-month revenue from late clicks. Also: clicking the same status again would ask "already Delivered on 30 Nov, change?".
**Which date should each report use (my recommendation):**
| Report | Date | Why |
|---|---|---|
| Revenue, cost, profit ("delivered sales") | **Delivered date** | the sale becomes real when the customer has it |
| Returns / refusal losses | **Returned date** | the loss happens when it comes back |
| In progress / in production | Status date | shows what is open now |
| "Total sales placed" | **Order date** | measures demand |
| Ad spend, payments received, damage | Their own date | |
This is what the app already does; I would keep it. Your confirmation needed (question 7).

## Q7. Date filters (explained). Today is Tuesday, 1 Dec 2026
**What the old "30 days = 720 hours" did differently:** it counted back 30 × 24 hours from **this exact minute**. Example: it is 1 Dec, 3:00 PM. It starts on **1 Nov, 3:00 PM**: a record from 1 Nov at 10 AM is **out**, one at 6 PM is **in**. A calendar "last 30 days" starts at the **beginning of a day** and counts whole days. It also let future-dated records through.
**Proposed list (all in Pakistan time, whole days, start of first day to end of last day):**
| Filter | Start | End | Example with today = 1 Dec 2026 |
|---|---|---|---|
| Today | today 12:00 AM | today 11:59 PM | 1 Dec |
| Last 7 days | 6 days ago (start of day) | today | 25 Nov – 1 Dec |
| Last 30 days | 29 days ago | today | 2 Nov – 1 Dec |
| This month | 1st of this month | today | 1 Dec – 1 Dec (only today so far) |
| Last month | 1st of last month | last day of last month | 1 Nov – 30 Nov |
| This year | 1 Jan this year | today | 1 Jan 2026 – 1 Dec 2026 |
| Custom | the first day you pick | the last day you pick, **whole day included** | e.g. 1 Nov – 30 Nov. "To" before "from" shows an error |
| All | everything | | |
**Which ones I think you really need:** Today, This month, Last month, This year, Custom, All. "Last 7 days" is cheap and handy. **"Last 30 days" and 90 days can go** because this/last month cover the same need. You decide (question 8).

## Q9. Website order with several products (explained)
**Example:** a website order for **2 Magic Mugs at Rs 1,200 each and 1 Window Mug at Rs 1,500**, courier Rs 200 (Rs 3,900 + shipping). (Flyers are not products in your Add Sales list, so I use a mug; if your website sells flyers as items tell me, question 13.)
**Saved today (verified, `Website/components/WebsiteModal.jsx`, `reset()` uses `products?.[0]`):** **only the first line:** 2 Magic Mugs, Rs 2,400. The Window Mug (Rs 1,500) is lost from sales, stock, profit.
**Option (a): one sale per product, same order id.** Two rows: "Magic Mug ×2, Rs 2,400" and "Window Mug ×1, Rs 1,500", both marked with the same website order id and line 1/2. The courier charge goes on the first row only (so it is not counted twice).
- Stock: each product goes down by its own quantity (works with today's code). Profit and commission: per product (the cost and Daraz rules are per product). Reports and totals: **unchanged code**, units and money are the same as for 2 separate orders.
- Order count: the Overview **does not show a count of orders** at all (verified: it shows units and money). The sales table shows 2 rows. If we ever show "orders", we would group by the website order id so it counts as **1 order**.
- Downside: each row has its own status, so staff must change both rows to Delivered. I would add "apply to all lines of this order" later.
**Option (b): one order holding a list of items.** One row; the status is changed once; shows as 1 order. **But** every place that reads a sale's product and quantity (stock formula, Daraz commission, Overview totals, Repair, Sales table and windows) would have to be rewritten to loop through items. That is a big change in a system that otherwise works, so higher risk of new mistakes.
**My recommendation: (a).** Smallest change, keeps all current reports working, and fixes the lost product. Your decision (question 10).

## Q10. Read-only finder scripts and exports (explained simply)
**What a "finder script" is:** a short program that **only reads** your data and prints a list of suspicious records. Nothing is saved, changed or deleted. **"Read-only"** means it can look but cannot write: I would build it without any save or delete instruction in it, you can read the code, and I can prove it with a test.
**What they look for:**
1. Two sales for the same website order, or the same phone + product + price + date (duplicates).
2. Sales with **no date** (they are invisible in the app today).
3. Sales or purchases whose **date is text** instead of a real date.
4. Website orders with **more than one product**, and whether their other lines were ever saved.
5. Sales whose **cost is 0**.
6. Product names that are not on the official list (e.g. "Magic Mugs").
7. Days when the **same product was bought twice at different prices**.
**Why I can't use your real data myself:** I have no login or keys to your Firebase project, and your rule is that I never use real keys. I only see my own test copy.
**The simplest ways to give me the data, easiest first:**
1. **Already in your app, no new code (sales only):** log in as admin, open the page `/repair` (the Repair page) and click **only "Export Full Backup"**. It downloads `sales-backup-....json` to your computer. **Do not click** "Fix", "Fix All", "Run Audit" or "Dry Run": the Repair page has buttons that **write** changes (verified in `Repair/Repair.jsx`: `fixSale`, `fixAllSales`). Exporting dates: it turns real dates into text in the file, which is fine for looking. It covers sales only.
2. **Better, needs approval (my suggestion):** I add a **read-only "Data Check" page** (admin only) with one button per collection (sales, purchases, website orders, payments, marketing, damage) that downloads a JSON file, and shows the finder results on screen. It runs **inside your own logged-in browser**: no keys, no writes (I add a test showing there are no write calls), and the file stays on your computer. It reads each document once (for example 4,000 documents = 4,000 reads, fine).
3. **Do not do:** sending me a service-account key file (full access to everything; never share it), or using the console's "Export" (needs the paid plan, not on Spark).
**How you can be sure nothing is changed or exposed:** (1) the code is short and I show it to you; (2) afterwards, Firebase console → Usage → **Writes** should show no jump; (3) you send the file yourself, and **it contains customer names, phones and addresses**. I only need ids, dates, products, quantities, prices and statuses; I can also give a tiny "remove personal details" step so names/phones/addresses are blanked before you send it. Please send it only through a private channel.
**Please tell me which option you prefer** (question 11).

---

# Part 3. Updated order of fixes (with your decisions)
Nothing starts until you approve. Each step has a test, and `CHANGES.md` records what, why, before and after.
| Step | What | Depends on | Open questions that block it |
|---|---|---|---|
| 0 | Your answers to the open questions below | | |
| 1 | **Data Check** (read-only export + finder lists) so we know how big each problem is | Q10 | Q10 |
| 2 | **Free-plan safety (reads):** stop re-reading everything on tab return; load only the date range being viewed | none, tiny change | none (I recommend doing it first) |
| 3 | **Pakistan time everywhere + date filters + required date + "to before from" error + Delivered date picker** | Q6, Q7 | Q6, Q7 |
| 4 | **Crochet clean-up** (stop new crochet; keep old sales, totals and editing) | Q8 | Q8 confirm |
| 5 | **Product list + merge duplicate names + website title matching** | Step 1 results, Step 4 | |
| 6 | **Stock History tab + security rules for Spark** (first needs your current rules; tested on the emulator) | Step 5, your rules copy | rules copy, Q5 |
| 7 | **Returns / write-offs** (mugs, flyers loss; Thermocol Fine reused; Declined rule), loss shown in profit for all platforms, and **on shelf / in production / free** stock | Step 6, Q1 | Q1, Q5 |
| 8 | **Cost method** (weighted average) + "cost missing" flag | Step 6, Q3, Q4 | Q3, Q4 |
| 9 | **Website orders: one sale per product + duplicate protection** (also for dashboard sales) | Step 5, Q9 | Q9 |
| 10 | **Oversell warning** (warn, allow to continue) | Steps 6, 7 | Q5 |
| 11 | **Live updates** on the stock page (small totals only) | Steps 2, 6 | |
| 12 | **Commission per product** and the **stock count screen** | Steps 5, 6 | |

## Questions: where we stand
**Closed (2):** Q2 (returns rule), Q11 (free plan; nothing needs the paid plan).
**Still open: 12.** I need these from you:
1. **Q1a.** Design cost counts as lost on a return: confirm (I agree).
2. **Q1b.** Courier on a refused parcel: one way or both ways, and what does your team type in "Free Shipping Charges"? Cash on delivery or prepaid?
3. **Q1c.** What is the Rs 60 on a "Fine" return? (my guess is in Q1.)
4. **Q3.** Cost method: weighted average (my recommendation), FIFO, or something else?
5. **Q4.** OK with no recalculation and no lock, plus the "cost missing" flag?
6. **Q5.** At which status is the blank mug printed (so it is no longer a blank)? Should "in production" count as promised?
7. **Q6.** Add the delivered-date picker (default today)? Revenue by delivered date, returns by returned date: confirm.
8. **Q7.** Approve the filter list (Today, Last 7 days, This month, Last month, This year, Custom, All; drop 30/90 days)?
9. **Q8.** Confirm crochet plan A (stop new, keep old).
10. **Q9.** Website orders: option (a) one sale per product?
11. **Q10.** How do you want to give me the data: Repair-page export now, the new read-only Data Check page, or both?
12. **Rules copy.** Can you copy your current Firestore rules (console → Firestore → Rules) for me? Needed before Step 6.
**Three small facts, quick answers please:** (13) Does your website ever sell flyers as items? (14) Should a **Declined** parcel with a Fine Thermocol add it back, like a Return? (15) Roughly how many sales do you have in total, and how many orders a day? (the Repair export shows the total).

# Later list (unchanged, nothing lost)
- Missing features: discounts/coupons, variants, partial returns, cancelled/refunded status, margin %.
- **Security rules** for the existing collections (who can read or change data), only partly addressed in Step 6.
- Package security warnings (6, 2 critical), 42 code warnings, small React warning on Inventory.
- Sales, Marketing, Payments, Damage, Sub-Inventory, Assets pages not tested in the scenario.
- Legacy duplicate folder `src/pages/extra`; unused `prepareWebsiteOrderForSales.js`.
- Add an "apply status to all lines of the same website order" button (after Step 9).
