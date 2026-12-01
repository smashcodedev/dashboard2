# Issues in simple words

Based on the audit and the test run. Nothing has been fixed yet.

## Why stock does not match the shelf
1. **The app has no real stock number.** It works it out each time from your purchases and sales. If anyone edits or deletes an old sale or purchase, past stock changes and nothing records it.
2. **Returned goods are not added back.** A returned mug in good condition, or a declined parcel that comes back to you, is not put back in stock. The dashboard then shows less than the shelf. (Please confirm this is how your shop works.)
3. **No stock count or adjustment.** Breakage, theft and counting mistakes cannot be entered anywhere. There is also no history of who changed stock and why.
4. **Names are typed by hand.** "Magic Mug" and "Magic Mugs" count as two different products.
5. **Website orders lose items.** If a customer orders 2 different products, only the first is saved. The second is missing from sales and stock.
6. **Duplicates.** The same website order can be added twice, and the same sale can be saved twice. Stock and sales are then counted twice.
7. **Selling more than you have is allowed.** There is no warning. Stock can show a negative number.
8. **Only 6 products show a stock box.** Any other product has stock but no box on the Inventory page.
9. **The page does not refresh by itself.** If another person adds stock, you see it only after reloading.

## Why dates and totals go wrong
1. **The computer's time zone changes the numbers.** The dashboard uses the time zone of whoever opens it. Anything between 12 midnight and 5 AM in Pakistan can fall on the wrong day or month on another computer. In my test, November ad spend showed 3000 instead of 1000.
2. **Dates show one day early** on computers outside Pakistan.
3. **Date filters are limited.** There is no "last 7 days", "this month", "last month" or "this year". "30 days" is the last 720 hours, not a calendar month.
4. **Sales with no date disappear** from the sales list. If you pick a "from" date that is after the "to" date, the app shows everything instead of an error.
5. **Some lists sort wrongly** when old records have dates saved as text. They jump to the top.
6. **Good news:** with Pakistan time, month ends, year end and January of two different years all worked correctly.

## Why profit is wrong
1. **Cost uses the wrong price.** If you buy the same product twice on the same day at different prices, the app uses the older price. Profit is then too high. This is the most serious bug.
2. **Profit is saved at the time of sale and never updated.** A sale made before you entered the purchase keeps a cost of 0 forever. Back-dated or corrected purchases do not fix old sales.
3. **Unknown products pay 0% Daraz commission.** Only a fixed list of products has a commission rate.

## Other things
- Missing features: discounts and coupons, product variants, partial returns, cancelled or refunded status, profit margin percentage.
- Security rules are not in the project, so who can read or change data is not checked.
- 6 package security warnings (2 critical), and 42 code warnings.

## What works well
- Stock for Magic Mug, flyers and Thermocol matched at every step.
- Total money spent on purchases matched.
- Sorting by date across Oct, Nov, Dec and Jan was correct.
- Editing and deleting a sale updated the totals correctly.

## Suggested order of fixes
1. Fix the product cost bug, because it makes profit wrong.
2. Make all dates use Pakistan time, whoever opens the app.
3. Stop website order losses and duplicates.
4. Decide the rules for returns and declined parcels, then fix stock.
5. Add a stock history and a stock count screen with a reason for every change.
6. Add the missing date filters and an oversell warning.

I will not change anything until you approve.
