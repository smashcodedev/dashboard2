# The 30 loopholes explained (with your real backup file)

Nothing was changed in the app, the real data or production. The checks ran on a **local copy** of your file (`D:\ecommerce\private-data\work\sales.json`, copy of `sales-backup-1796124255186.json`), never on the real Firebase project. This report has **no names, phones or addresses**, only order ids, products, dates and amounts.
Today is **1 Dec 2026**. All dates are Pakistan time. "Seen in code" = I read it; "test" = I ran it on my own test database; "not verified" = I can't tell.
Scripts used (read-only, no network): `audit-tests/backup-checks/profile.mjs`, `checks.mjs`, `checks2.mjs`. Their raw output is in `D:\ecommerce\private-data\work\` (outside the repo).

---

# Part 0. What your file contains

| | |
|---|---|
| File exported | 1 Dec 2026, 4:24 PM |
| Sales in file | **981** (the file says 0 "faulty") |
| Order dates | 1 Nov 2025 to 30 Nov 2026 |
| Platforms | WhatsApp 663, Daraz 306, self 6, website 6 |
| Products | Simple Mug 472, Magic Mug 391, Window Mug 111, crochet 6, one named "WIndow Mug" (capital I) 1 |
| Status | Delivered 730, Return 107, Declined 70, Reattempt-Delivered 39, broken 13, In-Progress 11, Reattempt Returned 10, design-done 1 |
| Delivered sales (incl. reattempt) | 769, revenue **Rs 987,242**, stored sale profit **Rs 313,409** |
| Return-type sales (Return, Declined, broken, Reattempt Returned) | 200 |
| Main fields | order id, tracking id, product, quantity, price, total, product cost, design cost, commission, fees, payment to receive, net profit, status, order date, delivered / returned / in-progress dates, status history, ad cost, damage cost, condition, phone, city, courier status |
| Leftover fields | `Phone` as well as `phone` (246 and 413 sales), `month` (8), `type` (37), `__breakdown` debug data (203), `repairedAt` / `repairedBy` (314) |
| Dates | 955 order dates are real dates; **26 are plain numbers** (see N1); **no text dates** |

**What this file cannot show:** sales with no date (the page never loads them, so they are not in the file), website orders that lost items, purchases, negative stock, payments, ad entries, damage entries. The other export or screen that would show each is named in every item below. The app has only the sales export. For purchases you can copy the table on the Inventory page; for website orders, the Website orders page.

## How big is the real damage (your numbers)
| Question | Answer from your file |
|---|---|
| Profit overstated because sales have cost 0? | **Rs 0. There are no sales with cost 0** (0 of 981). The Repair tool was used on 314 sales around 12-13 Jan 2026, which probably fixed them (a guess from the `repairedAt` stamps). |
| Profit overstated because of same-day purchase prices (P1)? | **Cannot be measured with this file.** It needs your purchases (Inventory page table: date, item, units, unit cost). |
| Month changes if someone opens the dashboard on a computer set to UTC (D1)? | Delivered revenue by month moves: **Nov 2025 Rs 137,568 becomes Rs 141,215 (+3,647); Dec 2025 Rs 153,371 becomes Rs 150,924 (−2,447); Jan 2026 Rs 108,293 becomes Rs 107,093 (−1,200).** 4 delivered sales (Rs 4,847) change month. Later months are unchanged. |
| Duplicate sales? | **0 certain.** 3 possible pairs (Rs 760, Rs 1,150, Rs 1,169) that only you can confirm. |
| Damage cost typed but not counted (N2)? | **14 sales, Rs 3,564.** |
| Fine returns on Declined/broken that get no Rs 60 and no Thermocol back (S10, P5)? | 42 sales, 43 units, Rs 2,520 at Rs 60. |
| Return losses the Overview subtracts (all time, by the app's own formula) | about **Rs 143,808** |

---

# Summary table of all loopholes
Size: small / medium / big. Sureness: **test** (ran it), **code** (read it), **not verified**. "Cases" = how many sales in your file.

| # | Loophole | Size | Sureness | Cases in your file |
|---|---|---|---|---|
| **Stock** | | | | |
| S1 | No stock history; edit/delete changes past stock | big | test | cannot be checked |
| S2 | Products matched by typed text | medium | test | 1 ("WIndow Mug", harmless today) |
| S3 | Website order with several products saves only the first | big (for those orders) | test | cannot be checked (only 6 website sales in file) |
| S4 | Same sale saved twice | medium | test | 0 certain, 3 possible pairs |
| S5 | Orders in production count as on the shelf; a printed mug of a cancelled order never leaves stock | medium | code + test | 1 order in production now; cancellations cannot be checked |
| S6 | No warning when selling more than you have | medium | test | cannot be checked (needs purchases) |
| S7 | Only 6 stock boxes | medium | test | 6 crochet sales have no box |
| S8 | No auto refresh; every page re-reads everything (free-plan limit) | medium | test / not verified | 981 sales = 981 reads per page that loads sales |
| S9 | A failed save can look successful on the Inventory page | medium | code | cannot be checked |
| S10 | Thermocol is added back for Return only, not Declined | small | code | 42 sales, 43 units |
| S11 | "Grand Total Investment" includes design cost rows | small | test | cannot be checked (needs purchases) |
| S12 | Reattempt + damage subtracts the product twice | small | test (intent not verified) | 49 sales, 51 extra units |
| **Dates** | | | | |
| D1 | The computer's time zone decides the day and month | big if a PC is not on Pakistan time | test | 376 orders on another day, 8 in another month, 4 delivered sales in another month |
| D2 | Delivered date = moment of the click | medium | code | 138 delivered in a later month than ordered; 10 with no delivered date |
| D3 | Sales with no date are not loaded anywhere | medium | test | cannot be checked |
| D4 | Dates saved as text sort to the top | small to medium | test | 0 text dates |
| D5 | Old imports may have read day and month the wrong way | medium | not verified | cannot be checked; 4 hints |
| D6 | "30 days" = 720 hours from this minute | small | test | 0 sales hit the edge today |
| D7 | "To" date before "from" date shows everything | small | test | cannot be checked |
| D8 | Cost lookup uses the UTC day | small | code | cannot be checked |
| D9 | The Sales page has its own copy of the date rules | small | code | cannot be checked |
| D10 | Old sales got delivered date = order date | small | not verified | 62 sales (Rs 87,065) |
| **Profit** | | | | |
| P1 | Two purchases of one product on the same day: older price wins | big | test | cannot be checked (needs purchases) |
| P2 | Editing any field of a sale re-prices its cost from today's inventory | medium | test | edits can't be seen; Repair tool used on 314 sales |
| P3 | A sale made before its purchase keeps cost 0 | medium | test | **0 now** |
| P4 | 0% Daraz commission for products not on the list | small now | test | **0 of 306** Daraz sales |
| P5 | Return loss rules (self skipped, typed Rs 60, courier typed once, no payment type) | medium | code | 200 return-type sales |
| P6 | Design cost: new sale gets 0, edited sale gets a hard-coded Rs 170 | medium | code | 0 sales with design cost 0 |
| P7 | Repair page buttons rewrite data with no question ("Alter Data" etc.) | big if clicked | code | traces of use: 314 repaired sales |
| P8 | Lost website lines also lose revenue, cost and commission | big (for those orders) | test | cannot be checked |
| **New from your file** | | | | |
| N1 | 26 sales have the date saved as a plain number; they appear at the bottom of the Sales list | medium | test | **26 sales, Rs 35,394** |
| N2 | Damage cost typed on Declined / broken / Return sales is ignored | small | code | **14 sales, Rs 3,564** |
| N3 | 4 delivered sales have a delivered date before the order date | small | data | **4 sales, Rs 4,978** |
| N4 | 1 sale has a stored profit that does not match the app's formula | small | data | **1 sale** |

---

# Part 1. Stock

### S1. No stock history; edit or delete changes past stock
1. **What it is:** the app has no stock number saved anywhere. It adds up all purchases and all sales every time the Inventory page opens. If someone changes or deletes an old sale or purchase, the answer changes and nothing records it.
2. **Example:** you bought 20 Magic Mugs on 1 Nov 2026 and sent 2 on 3 Nov. Stock shows 18. On 1 Dec a staff member deletes the 3 Nov sale by mistake. The page now shows 20. The shelf still has 18. Nobody can tell who did it or when.
3. **Numbers hit:** stock boxes. Whoever counts the shelf would notice a difference and could not explain it.
4. **Where:** `Inventory/Inventory.jsx` (`stockSummary`); `api/Sales/deleteSales.js` (`deleteSale`); `api/Inventory/deleteInventory.js`.
5. **Size / sure:** big. Test (in my scenario, deleting a sale and a purchase changed stock with no trace).
6. **In your file:** cannot be checked with this file (a deleted sale leaves nothing behind). It would need a copy of the data from a past date to compare.

### S2. Products matched by typed text
1. **What it is:** the stock page matches names as text (ignoring capital letters). "Magic Mug" and "Magic Mugs" would be two different products.
2. **Example:** you buy 30 "Magic Mug". A website order arrives titled "Magic Mugs" and staff add 10. The Magic Mug box shows 30 available (the 10 sold sit on a hidden line with no box). The shelf has 20. Profit: the cost is looked up by exact name, so the odd name finds no cost.
3. **Numbers hit:** stock too high on the box, cost too low for the odd name.
4. **Where:** `Inventory/Inventory.jsx` (`normalizeName`); `Website/components/WebsiteModal.jsx` (takes the website's product title); `Uplaod/Upload.jsx` (importer). The dashboard forms use drop-downs, so typing mistakes can't happen there.
5. **Size / sure:** medium. Test for the matching behaviour; not verified for how often bad names arrive.
6. **In your file:** **1 case:** order ORD-280, "WIndow Mug" (capital I), WhatsApp, Delivered, 25 Dec 2025, Rs 1,300. It is harmless for stock (the page ignores capital letters, so it joins Window Mug) and it is a WhatsApp sale (no commission). All other names are clean. Website titles are not in this file (website orders export needed).

### S3. A website order with several products saves only the first
1. **What it is:** when staff add a website order to sales, the app takes only the first product of the order.
2. **Example:** a website order for 2 Magic Mugs at Rs 1,200 and 1 Window Mug at Rs 1,500. One sale is saved (Magic Mug x2, Rs 2,400). The Window Mug Rs 1,500 is missing from sales, stock and profit. 10 such orders a month is about Rs 15,000 missing.
3. **Numbers hit:** sales, units, stock and profit are lower than real. You would notice when the website order list and the sales list don't match.
4. **Where:** `Website/components/WebsiteModal.jsx` (`reset()` uses `editData.products?.[0]`).
5. **Size / sure:** big for orders with more than one product. Test.
6. **In your file:** cannot be checked with this file. It needs the **website orders list** (Website orders page). **Context:** only 6 of 981 sales are on the website platform (13 Aug 2026 and earlier, none after), so the exposure is small today. Your staff already enter multi-product orders by hand as separate sales sharing one order id (ORD-123, Fb001, FP06681023069188), which is the same shape as the approved fix.

### S4. The same sale saved twice
1. **What it is:** nothing stops the same order being saved two times (a website order sent twice, or a double save).
2. **Example:** a Rs 1,200 Magic Mug order saved twice. Revenue +Rs 1,200, profit about +Rs 800, stock −1 more.
3. **Numbers hit:** sales, profit, stock; the Daraz payout later won't match.
4. **Where:** `Website/components/WebsiteModal.jsx` (`alreadyAdded`: only the same website order id, on the loaded list); `api/Sales/addSales.js` (no duplicate check).
5. **Size / sure:** medium. Test (at data level). A real double click was not tested.
6. **In your file:** **0 certain duplicates** (no two sales with the same product, quantity, amount and day under one order id). **3 possible pairs, which only you can confirm:** (a) Daraz order id 237247548088406, Simple Mug Rs 760, Delivered, ordered 7 Feb and 9 Feb 2026, two days apart; (b) ORD-PEX-0295 and ORD-PEX-0296, Simple Mug Rs 1,150 each, 14 Mar 2026, two minutes apart, same phone; (c) two Daraz orders (244536328124346 and 243400674024346), Magic Mug Rs 1,169, 10 Jun 2026, one minute apart, different order ids. Sales sharing an order id with different products (ORD-123, Fb001, FP06681023069188) are multi-product orders, not duplicates. Many Daraz sales share one tracking id (22 sales), so tracking ids are not unique and were not used.

### S5. Orders in production count as on the shelf; a printed mug of a cancelled order never leaves stock
1. **What it is:** stock goes down only when the status becomes In-Progress. While an order is Order Confirmed, Design Done, Printed, Pasted or Packed the mug is still counted as available, even though from "Printed" it can't be sold to someone else.
2. **Example:** 20 blank Magic Mugs on the shelf; 5 orders are printed and waiting. The app says 20; counting blank mugs gives 15. When the parcels go, the app drops by 5 and agrees again. But if one printed order is **cancelled and deleted**, that printed mug is never subtracted: the app stays 1 too high forever.
3. **Numbers hit:** stock box (temporary gap, or permanent for cancelled printed orders).
4. **Where:** `Inventory/Inventory.jsx` (`DISPATCH_STATUSES` inside `stockSummary`); `utils/Constants.js` (`underAttemptStatuses`); `api/Sales/deleteSales.js`.
5. **Size / sure:** medium. Code, plus a test for the delete case. (You confirmed the mug is printed at "Printed".)
6. **In your file:** **1 order is in production now:** FP06681045011734, Window Mug, WhatsApp, design-done, 30 Nov 2026, Rs 1,100. Cancelled orders that were deleted cannot be checked (they are gone from the file).

### S6. No warning when you sell more than you have
1. **What it is:** the app accepts a sale of any quantity.
2. **Example:** Window Mug stock is 0 on 5 Nov; staff enter a sale of 2 and send it. The stock box shows −2 until you buy more (seen in my test).
3. **Numbers hit:** stock goes negative with no warning; nobody is told the order can't be filled.
4. **Where:** `sales/AddSales/AddSales.jsx` (`onSubmit`), `api/Sales/addSales.js` (no stock check).
5. **Size / sure:** medium. Test.
6. **In your file:** cannot be checked with this file. It needs your purchases (Inventory page table) to compare with the units sent: 419 Magic Mug, 563 Simple Mug, 159 Window Mug (+1 "WIndow Mug"), 6 crochet.

### S7. Only 6 stock boxes
1. **What it is:** the Inventory page draws a box only for Simple Mug, Magic Mug, Window Mug, Thermocol Sheet, Single Flyer and Double Flyer.
2. **Example:** you sell a crochet shoulder bag. The sale is counted, but no box ever shows its stock. In my test a long-named product had 9 units and no box.
3. **Numbers hit:** stock for any other item is invisible.
4. **Where:** `Inventory/Inventory.jsx` (`ITEM_ORDER`, the card list).
5. **Size / sure:** medium. Test.
6. **In your file:** **6 crochet sales** (3 shoulder bags, 1 rose flower bag, 1 mesh bag, 1 gajras) have no stock box. Example: Crochet gajras x1, Delivered. (Crochet removal is on your waiting list.)

### S8. No auto refresh; every page re-reads everything
1. **What it is:** the page loads data once. It does not update when another person changes something. The app also re-reads all sales on every page and every time you return to the browser tab, which uses your free daily reads (Firebase free plan: about 50,000 reads a day, as I know it; please confirm in the Firebase console).
2. **Example:** Ali adds 50 mugs at 10:00; Sara's Inventory page still shows the old stock at 10:30 until she reloads. On reads: with 981 sales, each page that loads sales costs 981 reads; about 50 such page loads use the day's 50,000 reads (plus the other collections).
3. **Numbers hit:** two people see different stock; if the daily reads run out, screens stop loading for the rest of the day.
4. **Where:** `hooks/Inventory/useInventory.js`; `main.jsx` (`new QueryClient()`, library defaults re-read on tab return); `api/Sales/getSales.js` (reads everything).
5. **Size / sure:** medium. Test for "no refresh". The read limit is **not verified**: it depends on all your collections and how many people use it.
6. **In your file:** 981 sales (981 reads per load). Payments, marketing, damage, purchases and website orders are not in this file, so the total reads per day can't be worked out. You can see the real number in Firebase console, Firestore, Usage.

### S9. A failed save can look successful on the Inventory page
1. **What it is:** when you add a purchase, the page shows the new row first and saves in the background. If the save fails (no internet, rule refused), the row still shows.
2. **Example:** staff add 100 mugs on a bad connection. The page shows +100; the database never got it. Stock looks 100 too high until reload.
3. **Numbers hit:** stock on screen, purchase table, Grand Total Investment.
4. **Where:** `Inventory/Inventory.jsx` (`handleSave`, `handleDelete`: `setEntries` before `addInventory`/`deleteItem`).
5. **Size / sure:** medium. Seen in code only.
6. **In your file:** cannot be checked with this file.

### S10. Thermocol is added back for Return only, not Declined
1. **What it is:** a Fine Thermocol sheet goes back to stock only when the status is Return or Reattempt Returned. For Declined (and broken) it does not, although it may be reusable.
2. **Example:** a parcel is Declined on 20 Nov 2026 and comes back with the Thermocol "Fine". The app does not add the sheet back; the shelf has it.
3. **Numbers hit:** Thermocol stock lower than the shelf; the Rs 60 relief is also missing in profit (P5).
4. **Where:** `Inventory/Inventory.jsx` (`stockSummary`, `returnAdded`).
5. **Size / sure:** small. Code only.
6. **In your file:** **42 sales** (43 units) are marked Fine with status Declined or broken, so the app does not add those sheets back. 66 Fine returns (68 units) are added back. Whether those 43 sheets are really reusable is your call (not verified).

### S11. "Grand Total Investment" includes design cost rows
1. **What it is:** the total at the bottom of the Inventory table adds every row, including "Design cost" and "Daraz commission" rows, which are not stock you bought.
2. **Example:** a Design cost row of Rs 170 x 1 is added into "Grand Total Investment", so the total is Rs 170 higher than the money spent on goods.
3. **Numbers hit:** the Grand Total Investment number only.
4. **Where:** `Inventory/Inventory.jsx` (`grandTotal`).
5. **Size / sure:** small. Test (my scenario's total included the design rows).
6. **In your file:** cannot be checked with this file. It needs the purchases list.

### S12. Reattempt + damage subtracts the product twice
1. **What it is:** when a Reattempt sale has a damage cost, the stock page subtracts the product a second time.
2. **Example:** a Reattempt-Delivered Simple Mug with damageCost Rs 250: stock drops by 2 mugs (the sold one, plus the damaged first attempt). That fits the real world (the first mug was ruined) but it is a rule typed in code.
3. **Numbers hit:** stock lower by those extra units.
4. **Where:** `Inventory/Inventory.jsx` (`stockSummary`: `isReattempt && isDamaged`).
5. **Size / sure:** small. Test shows it works as coded; whether it is intended is not verified.
6. **In your file:** **49 sales** (Rs 12,793 damage cost) with 51 extra units subtracted. Example: a Reattempt-Delivered Simple Mug, whatsapp (many in the file).

---

# Part 2. Dates

### D1. The computer's time zone decides the day and month
1. **What it is:** the app asks each computer which time zone it is in, and uses that to decide which day and month a record belongs to. In Pakistan it works. On a computer set to another zone (wrong Windows setting, some privacy browsers, someone abroad) records near midnight move to another day or month.
2. **Example:** an order is placed with date 1 Jan 2026, 12:00 AM Pakistan time (ORD-308, Simple Mug, WhatsApp, Rs 1,149). On a UTC computer it shows as **31 Dec 2025**. In my test, November ad spend showed Rs 3,000 instead of Rs 1,000.
3. **Numbers hit:** every date filter, month total and displayed date; the owner or accountant opening it from another zone would see different months.
4. **Where:** `Overview/utils/OverviewDateHelpers.js` (`isInRange`, `getRelevantDate`); `Overview/components/DatesController.jsx`; every `toLocaleDateString` (Inventory, Marketing, Payments, Damage).
5. **Size / sure:** big only if some computer is not on Pakistan time; none if all are correct. Test.
6. **In your file:** **276 of 981 orders are saved at exactly 12:00 AM Pakistan time** (date picked without a time). On a UTC computer **376 orders** fall on a different calendar day and **8 orders (Rs 10,891)** fall in a different month, for example ORD-192, Simple Mug, 1 Dec 2025. **4 delivered sales (Rs 4,847)** change month. Delivered revenue by month, Pakistan computer vs UTC computer: Nov 2025 Rs 137,568 vs Rs 141,215; Dec 2025 Rs 153,371 vs Rs 150,924; Jan 2026 Rs 108,293 vs Rs 107,093. All months from Feb 2026 are identical.

### D2. Delivered date = the moment of the click
1. **What it is:** when staff set Delivered, the app saves the time of the click as the delivered date. Revenue and profit are filed under that date.
2. **Example:** FP06681043846568 (Window Mug, WhatsApp, Rs 1,100) was ordered 21 Nov 2026 and marked delivered 1 Dec 2026. Its revenue is **December's**. If the parcel actually arrived on 28 Nov, November loses Rs 1,100. Forgotten clicks stay In-Progress and are not in revenue at all. A repeat chain (Delivered, Reattempt In-Progress, Reattempt Delivered) stamps the date again.
3. **Numbers hit:** monthly revenue, cost, profit and money to receive. You would notice that month totals don't match your own records.
4. **Where:** `sales/sales.jsx` (`handleChange` inside the status cell); `sales/components/SalesDetailedModal.jsx` (`saveField`, status branch).
5. **Size / sure:** medium. Seen in code; whether any click was late cannot be seen in the file.
6. **In your file:** **138 delivered sales (Rs 170,008)** were delivered in a later month than they were ordered (normal when delivery takes days, but the order sits in two months). **10 delivered sales (Rs 32,548; 6 self, 4 Daraz)** have **no delivered date** and fall back to the order date. **192 delivered sales have a delivered date of exactly 12:00 AM** (a picked date, not a click). On **15 Mar 2026, 20** deliveries were stamped on the same day (a mass update); 8 were stamped within the same minute on 10 Dec 2025 and 7 Nov 2025. Median time from order to delivery is 4 days, the longest 173 days.

### D3. Sales with no date are not loaded anywhere
1. **What it is:** the sales list is requested "sorted by date". A sale with no date field is skipped by that request, so it is missing from the Sales page, the Overview and stock, with no error.
2. **Example:** a Rs 5,000 Daraz sale was saved without a date. It appears nowhere. The Overview total is Rs 5,000 lower.
3. **Numbers hit:** every total built on sales.
4. **Where:** `api/Sales/getSales.js` (`orderBy("date","desc")`); same in `api/Inventory/getInventory.js`.
5. **Size / sure:** medium. Test for the behaviour; not verified whether any exist.
6. **In your file:** **cannot be checked with this file** (an undated sale is never loaded, so it is not in the export). The app has no other way to see them. Counting the documents directly in the Firebase console and comparing with 981 would show a difference, but the console does not show counts on the free plan, so I can't give you an easy way. Marked not verified.

### D4. Dates saved as text sort to the top
1. **What it is:** a date saved as text (instead of a real date) sorts above all real dates in "newest first" lists.
2. **Example:** a sale with the text date "2020-01-05" appears at the top of the Sales list above 30 Nov 2026.
3. **Numbers hit:** list order; filters may skip it.
4. **Where:** `Uplaod/Upload.jsx` (`normalizeToTimestamp`: unreadable values are returned untouched); `api/Sales/getSales.js`.
5. **Size / sure:** small to medium. Test for the sorting.
6. **In your file:** **0 text dates** in any date field. (But see N1: 26 dates are saved as plain numbers.)

### D5. Old imports may have read day and month the wrong way
1. **What it is:** the importer's own comment says `01/11/2025` used to be read as 11 January instead of 1 November. It was fixed, but data imported before the fix may still be wrong.
2. **Example:** a sale for 1 Nov 2025 imported as 11 Jan 2026 sits in the wrong month for years.
3. **Numbers hit:** monthly totals for the affected months.
4. **Where:** `Uplaod/Upload.jsx` (`normalizeToTimestamp`, comment about DD/MM/YYYY).
5. **Size / sure:** medium. Not verified.
6. **In your file:** cannot be checked directly (no original files). **Hints (a guess, not proof):** 4 delivered sales have a delivered date **before** the order date; one is 236079581260790 (Magic Mug, Daraz, Rs 1,030), ordered 26 Mar 2026 but delivered 26 Jan 2026. See N3.

### D6. "30 days" means 720 hours from this minute
1. **What it is:** the "30 Days" button counts back 30 x 24 hours from the exact current time, not 30 calendar days. It also includes future-dated records.
2. **Example:** it is 1 Dec 2026, 4:24 PM. "30 Days" starts on 1 Nov, 4:24 PM. A record from 1 Nov at 6 PM is in; one from 1 Nov at 10 AM is out; a calendar "last 30 days" (2 Nov to 1 Dec) would exclude both.
3. **Numbers hit:** edge records on the first day of the window.
4. **Where:** `Overview/utils/OverviewDateHelpers.js` (`isInRange`, the "last X days" branch); same code in `sales/sales.jsx`.
5. **Size / sure:** small. Test.
6. **In your file:** with today's date **0 sales** fall in the edge hours (no delivery was stamped on 1 Nov between the two start times). It changes every day.

### D7. "To" date before "from" date shows everything
1. **What it is:** if the end date is before the start date, the Overview shows all-time numbers instead of an error.
2. **Example:** from 30 Nov, to 1 Nov: you see everything ever (about Rs 987,242 delivered revenue) instead of nothing.
3. **Numbers hit:** all Overview tiles, silently.
4. **Where:** `Overview/hooks/useOverviewData.js` (`isCustomRangeValid`), `Overview/utils/OverviewFilteredData.js` (`if (!isCustomRangeValid) return true`).
5. **Size / sure:** small. Test. The date picker normally does not let you choose this, so it is hard to trigger by hand.
6. **In your file:** cannot be checked with this file (it is about how you press the filters, not about data).

### D8. Cost lookup uses the UTC day
1. **What it is:** when finding the price for a sale, purchases are grouped by their UTC day. A purchase typed between 12:00 AM and 5:00 AM Pakistan time counts as the previous day.
2. **Example:** you enter a new mug price on 1 Dec at 2:00 AM. For cost, the app thinks it is 30 Nov, so a sale made on 30 Nov evening may use the new price.
3. **Numbers hit:** product and design cost on sales around that purchase.
4. **Where:** `sales/AddSales/utils/transformCosting.js` (`toISOString().split("T")[0]`).
5. **Size / sure:** small. Seen in code only (my test data did not expose it).
6. **In your file:** cannot be checked with this file. It needs your purchases with their times.

### D9. The Sales page has its own copy of the date rules
1. **What it is:** the Sales page repeats the "which date does this sale use" rules separately from the Overview, with a different last fallback (`createdAt` first on the Sales page, `date` first on the Overview).
2. **Example:** a sale with no status date could be in November on one page and December on the other (only when dates are missing).
3. **Numbers hit:** rare mismatches between the Sales page and the Overview.
4. **Where:** `sales/sales.jsx` (lines 90-112) vs `Overview/utils/OverviewDateHelpers.js` (`getRelevantDate`).
5. **Size / sure:** small. Code only.
6. **In your file:** cannot be checked with this file (every sale here has a date, so the fallback seldom matters).

### D10. Old sales got delivered date = order date
1. **What it is:** a one-time migration gave old sales a delivered or returned date equal to their order date.
2. **Example:** an old sale ordered 5 Nov and really delivered 10 Nov shows delivered 5 Nov, so it is in November either way, but across a month end it would be in the wrong month.
3. **Numbers hit:** old delivered revenue sits on order dates.
4. **Where:** `hooks/Miagrate/useMiagrate.js` (`migrateOldSales`).
5. **Size / sure:** small. Not verified (I can't tell migrated sales from others).
6. **In your file:** **62 delivered sales (Rs 87,065)** have a delivered date identical to the order date to the second. Some may come from the migration (a guess).

---

# Part 3. Profit

### P1. Two purchases of one product on the same day: the older price wins
1. **What it is:** for each day the app keeps one price per product. With two purchases on one day at different prices, it keeps the older one.
2. **Example:** morning 100 mugs at Rs 200, evening 100 at Rs 250. You sell 150 at Rs 400 (Rs 60,000). App cost: 150 x 200 = Rs 30,000, profit Rs 30,000. First in first out: Rs 32,500 cost, profit Rs 27,500. Weighted average (Rs 225): Rs 33,750, profit Rs 26,250. The app's profit is Rs 2,500 to Rs 3,750 too high, and the Rs 250 price is never used.
3. **Numbers hit:** product cost and profit on every later sale until your next purchase day.
4. **Where:** `sales/AddSales/utils/transformCosting.js` (`transformCostingData`: `grouped[date].products[item.product] = ...`, last write wins; newest-first input means the oldest wins). Same for Design cost rows.
5. **Size / sure:** big. Test (Rs 20 per mug in my scenario).
6. **In your file:** cannot be checked with this file. It needs your **purchases** (Inventory page table: date, item, units, unit cost) to find days with two purchases at different prices. A small hint that prices do change: the design cost per unit on sales is Rs 100 (655 sales), Rs 170 (278) and Rs 180 (42).

### P2. Editing any field of a sale re-prices its cost from today's inventory
1. **What it is:** a sale's cost is saved when the sale is created. But saving **any** field in the sale detail window (even a name) works out the whole sale's cost again from today's inventory.
2. **Example:** 10 Magic Mugs sold on 10 Nov 2026, cost saved Rs 2,000. On 1 Dec you correct the 1 Nov purchase from Rs 200 to Rs 220. The sale still shows Rs 2,000. Then someone fixes the customer name: the sale becomes **Rs 2,200** and profit drops by Rs 200, while its untouched neighbours keep Rs 2,000.
3. **Numbers hit:** profit of an old sale changes silently; month totals can shift after the fact.
4. **Where:** `sales/components/SalesDetailedModal.jsx` (`saveField`) calling `api/Sales/updateSales.js` (`updateSalesRecord`). The Repair page's "Fix" and "Fix All Errors" do the same on purpose.
5. **Size / sure:** medium. Test (2,000 became 2,200).
6. **In your file:** edits cannot be seen. **Trace of the same effect:** **314 sales have `repairedAt`** (208 by "audit-tool", 106 by "bulk-admin-tool"), around 12-13 Jan 2026 (the date is read from the stamp, so it is a guess of a day). Those 314 were re-priced once from the inventory of that time (220 Delivered, 46 Declined, 34 Return, and others).

### P3. A sale made before its purchase keeps cost 0
1. **What it is:** if you sell something before its purchase is entered, the sale is saved with product cost 0 and it stays 0.
2. **Example:** 5 Nov 2026 you sell 2 Window Mugs at Rs 600; the Rs 90 purchase is entered on 15 Nov. The sale shows Rs 1,200 profit instead of Rs 1,020.
3. **Numbers hit:** profit too high by the whole cost.
4. **Where:** `api/Sales/addSales.js` and `sales/AddSales/utils/calculateSalesValues.js` (no cost found gives 0).
5. **Size / sure:** medium. Test.
6. **In your file:** **0 cases now.** No sale has a product cost of 0 (in 981). Return-type sales also have cost. The Repair run in Jan 2026 probably cleaned up earlier cases (a guess). New cases could appear again.

### P4. 0% Daraz commission for products not on the list
1. **What it is:** the app has a fixed list of commission rates (mugs 17.5%, crochet 15% to 20%). Any other product on Daraz gets 0%.
2. **Example:** a new "Photo Frame" sells for Rs 1,200 on Daraz. Real commission about Rs 210; the app uses Rs 0, so profit and money to receive are Rs 210 too high.
3. **Numbers hit:** profit and "money to receive" for new products.
4. **Where:** `sales/AddSales/utils/calculateSalesValues.js` (`COMMISSION_RATES`, `DEFAULT_COMMISSION_RATE = 0`).
5. **Size / sure:** small today. Test.
6. **In your file:** **0 of 306 Daraz sales** have commission 0. Rates seen: 17.5% on 304 mugs, 17% and 20% on 2 crochet sales. No non-Daraz sale carries a commission.

### P5. Return loss rules
1. **What it is:** the Overview subtracts a loss for returned, declined and broken parcels: blank mug cost + design cost (minus a typed Rs 60 if Fine) + courier amount typed on the sale + payment fee. It skips "self" orders; courier is counted once; no cash-on-delivery vs prepaid logic; no refund record; the Rs 60 and the Thermocol add-back apply only to Return and Reattempt Returned.
2. **Example:** a Rs 1,000 order is refused. Loss: 100 + 170 + 150 = Rs 420 (Rs 360 if Fine and a Return). A Declined Fine parcel gets no Rs 60 even though the Thermocol may be reusable.
3. **Numbers hit:** net profit on the Overview.
4. **Where:** `Overview/hooks/useOverviewCalculations.js` (returns block, `platforms.forEach`).
5. **Size / sure:** medium. Code only (the Rs 60 history is in ANSWERS_ROUND3.md).
6. **In your file:** **200 return-type sales** (WhatsApp 190, Daraz 8, website 2). **0 are "self"**, so skipping self costs nothing today. **66** Fine Return/Reattempt Returned get the Rs 60 (Rs 3,960 less loss); **42** Fine Declined/broken get none (Rs 2,520 at Rs 60). Courier cost typed on 181 of 200 returns, totalling Rs 48,403 (**19 returns have 0 courier**, so their loss is likely understated; unknown amount). By the app's formula the all-time return loss is about **Rs 143,808**.

### P6. Design cost: new sale gets 0, edited sale gets Rs 170
1. **What it is:** if no "Design cost" row exists on or before a sale's date, a new sale gets design cost 0, but the same sale, when edited, gets a hard-coded Rs 170.
2. **Example:** a sale dated before your first Design cost row is saved with design cost 0; after someone edits its phone number it jumps to Rs 170 per unit, so profit drops by Rs 170.
3. **Numbers hit:** profit of early sales when edited.
4. **Where:** `sales/AddSales/utils/calculateSalesValues.js` (`costing?.designCost * quantity || 0`) vs `sales/utils/calculateFinancials.js` line 92 (`|| 170`).
5. **Size / sure:** medium. Code only.
6. **In your file:** **0 non-crochet sales have design cost 0**, so none is exposed today. The design cost per unit is Rs 100 (655), Rs 170 (278), Rs 180 (42).

### P7. Repair page buttons rewrite data with no question
1. **What it is:** the Repair page has buttons that change saved data immediately: "Alter Data" (changes **every website sale to WhatsApp**), "Fix All Errors" and "Fix" (re-price sales), "Start Migration" (rewrites old sale dates).
2. **Example:** someone clicks "Alter Data" to look at the page: all website sales become WhatsApp. Platform totals on the Overview change at once and can't be undone from the app.
3. **Numbers hit:** platform breakdown, commission rules, costs, dates.
4. **Where:** `Repair/Repair.jsx` (`handleCl`, `fixSale`, `fixAllSales`, `handleCli`); `Uplaod/update.js` (`updatePlatform`).
5. **Size / sure:** big if clicked. Code only (I did not click anything).
6. **In your file:** signs of past use: 314 sales were repaired (see P2). Your file has only **6 website** sales and **663 WhatsApp**, which fits "Alter Data" having been used once (a guess).

### P8. Lost website lines also lose revenue, cost and commission
1. **What it is:** the same as S3, seen from profit: the missing product's price, cost and commission never reach any total.
2. **Example:** the Window Mug Rs 1,500 line of a website order: revenue Rs 1,500, cost about Rs 415 + design Rs 170, profit about Rs 900, all missing.
3. **Numbers hit:** revenue, direct cost, profit.
4. **Where:** `Website/components/WebsiteModal.jsx`.
5. **Size / sure:** big for those orders. Test.
6. **In your file:** cannot be checked with this file (needs the website orders list).

---

# Part 4. New findings from your file (not in the first 30)

### N1. 26 sales have the date saved as a plain number
1. **What it is:** 26 sales have an order date stored as a number (like 1795513474000) instead of a real date. The Overview reads them correctly, but the database sorts numbers **after** all real dates.
2. **Example:** FP06681044708611 (Simple Mug, WhatsApp, Rs 2,250, ordered 24 Nov 2026) sits at the **bottom** of the "newest first" Sales list, below sales from 2025. In my test, a number-dated 24 Nov sale came after a 5 Jan sale.
3. **Numbers hit:** list order only; the Overview totals read them fine. Someone looking for last week's sale would not find it near the top.
4. **Where:** how it got there: the importer leaves numbers untouched (`Uplaod/Upload.jsx`, `normalizeToTimestamp`, final "return value untouched"); that is a **guess**, since the ids (ORD-PEX..., FP...) look imported. The sorting: `api/Sales/getSales.js`.
5. **Size / sure:** medium. Test for the sorting; the origin is a guess.
6. **In your file:** **26 sales, Rs 35,394**, ordered 23 Feb to 24 Nov 2026 (WhatsApp 21, Daraz 5), mostly Reattempt-Delivered (16). All have real delivered/returned dates.

### N2. Damage cost typed on Declined, broken or Return sales is ignored
1. **What it is:** the Overview and the stock page count damage cost only for the three Reattempt statuses. Damage typed on other statuses is never counted.
2. **Example:** ORD-150, Magic Mug, Declined on 26 Dec 2025, damage cost Rs 280: not in the damage total.
3. **Numbers hit:** damage cost and profit slightly too high.
4. **Where:** `Overview/hooks/useOverviewCalculations.js` (`VALID_DAMAGE_STATUSES`); `Inventory/Inventory.jsx`.
5. **Size / sure:** small. Code only.
6. **In your file:** **14 sales, Rs 3,564** (Declined 11, broken 2, Return 1). The 49 Reattempt sales with damage (Rs 12,793) are counted.

### N3. 4 delivered sales have a delivered date before the order date
1. **What it is:** the delivered date is earlier than the order date, which can't be true. It moves revenue into the wrong (earlier) month.
2. **Example:** 236079581260790, Magic Mug, Daraz, Rs 1,030: ordered 26 Mar 2026, delivered 26 Jan 2026 (two months earlier, probably a typed or imported month slip: a guess).
3. **Numbers hit:** revenue sits in January instead of March.
4. **Where:** bad data from the importer/picker (`Uplaod/Upload.jsx`, `sales/components/SalesDetailedModal.jsx` date edit); nothing checks order vs delivered date.
5. **Size / sure:** small. Seen in your data.
6. **In your file:** **4 sales, Rs 4,978**: the one above, ORD-PEX-0177 (24 Feb vs 21 Feb 2026), ORD-138 (24 Dec vs 20 Dec 2025), 231761974596029 (26 Nov vs 25 Nov 2025).

### N4. 1 sale's stored profit does not match the app's formula
1. **What it is:** ORD-196 (Magic Mug, WhatsApp, Delivered, 2 Dec 2025, Rs 1,300) stores net profit **−Rs 1,226**. With its own numbers (payment to receive 984, product cost 440, design cost 170, additional cost 1,600) today's formula gives **+Rs 1,974**; the stored number subtracts the additional cost instead of adding it (probably saved by an older version of the formula: a guess).
2. **Example:** that sale makes the sales-level profit Rs 3,200 lower than the formula would give.
3. **Numbers hit:** the stored per-sale profit; the Overview does not use it for its profit tile.
4. **Where:** an older version of `sales/utils/calculateFinancials.js` (guess).
5. **Size / sure:** small. Seen in your data.
6. **In your file:** **1 sale.** The other 980 match the formula.

### Checked and found fine (so nothing is lost)
- **Ad cost:** 360 sales carry an ad cost (Rs 88,036 total); in **none** of them is it taken out of "money to receive" (0 of 360). I had suspected this and it is not a problem. The Overview takes advertising from the marketing entries instead.
- Quantities (none zero, negative or decimal), prices (none 0), and total = quantity x price (all 981).
- Platform spellings are clean (4 values).

---

# Later list (not now)
- Delivered-date box, "cost missing" flag, other cost methods, product list, history tab, oversell warning, live refresh, Pakistan-time helper, new filters, one sale per website product, crochet removal, security rules copy, read limit: **approved or waiting, not built**.
- Leftover fields in the data (`Phone`, `month`, `type`, `__breakdown`): clean-up later.
- Missing features: discounts, variants, partial returns, cancel/refund status, margin %.
- Package and code warnings; the legacy `src/pages/extra` folder; unused `prepareWebsiteOrderForSales.js`.

---

# Where we stand
**Blockers: 0.** Nothing needs your answer to continue. These are optional, only to improve the checks:
1. Your **purchases** (Inventory page table) would let me measure P1, S6, S11, D8.
2. Your **website orders list** would let me measure S3 and P8.
3. Tell me if the 3 possible duplicate pairs in S4 are real duplicates.
No code is changed. I wait for your approval before touching the app.
