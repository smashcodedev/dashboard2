# Final checklist (everything that is left is here)

All 13 plan steps are built and committed on branch `updated-web`. Nothing is pushed or merged.
Run the app on the real data only after you have read this page. Test numbers: 115 pure, 51 emulator, 24 rules tests pass; the build passes.

## A. Publish the security rules (do this soon; your open rules expire 30 Dec 2026)

Why: today anyone who has the app's public Firebase settings can read, change and delete all your data.

**Before publishing**
1. Firebase console, your project, **Build, Firestore Database, Data**. Look at the collection list. The draft covers: `sales, inventory, things, assests, marketing, payments, damag, costing, users, ordersFromWebsite, stockMovements`. If you see any other collection, tell me its name first (the rules close everything else).
2. Open the `users` collection. Every person who uses the dashboard must have a document whose **id is their login id (uid)** with the field `role` = `admin`. Anyone without it is locked out after publishing. (The dashboard already checks this role at login, so people who can use it today already have it.)
3. Your website only saves orders, so it needs nothing else: the rules let the public **create** an order in `ordersFromWebsite` (it must contain a `products` list of 1 to 30 items); only admins can read, change or delete orders.

**Publish**
1. Firestore Database, **Rules** tab. Click inside the box, **Ctrl+A, Ctrl+C**, and paste it into a text file as a spare copy. (Your old rules are also saved in `D:\ecommerce\private-data\firestore-rules-BEFORE.txt`.)
2. Open `firestore.rules` from this repo, **Ctrl+A, Ctrl+C**, paste it into the Rules box (replace everything).
3. Press **Publish**.
4. Right away: reload the dashboard, log in, open Sales, Inventory, Stock History. Add a test website order from your website. If anything fails, go to step "Undo".

**Undo (30 seconds):** Rules tab, paste the old rules from the spare copy or from `firestore-rules-BEFORE.txt`, Publish. The Rules tab also has a history (the clock icon) to go back to an earlier version.

## B. Run the data fix (changes your real data, so you do it)
1. Log in to the dashboard, type `/data-fix` at the end of the address.
2. Read the tables. Expected: 26 number dates (Rs 35,394), 1 wrong name (ORD-280), 4 delivered-before-ordered sales (report only), 62 same-date sales (report only, left as they are), 1 old-formula profit (ORD-196, report only).
3. Press **1. Download backup**. Keep the file.
4. Type `APPLY`, press **2. Apply**. A **restore list** downloads: keep it.
5. Reload `/data-fix`: the "can be fixed" tables should be empty.
6. Correct the 4 delivered-before-ordered sales by hand in Sales (edit the Delivered date), and recalculate ORD-196 from its edit popup.
7. Tell me when done; I will delete the `/data-fix` page and its route.

## C. Look at these in the running app once (I tested the logic, not the clicks)
- Add a sale with more quantity than is free: popup "N on the shelf, N promised, N free. You are selling X. Continue anyway?"
- Change an order to In-Progress with too little stock: warning. Add a website order to sales: the same check.
- Delete a **Printed** order: asks for a reason; Stock History shows a **Write-off** line. Delete a purchase or change its units: asks for a reason.
- Change a status to Delivered, or edit the Delivered date to before the order date: "Save anyway?" popup.
- Inventory page: boxes show On shelf, In production, Promised, Free; a mis-spelled product shows a red "Unknown product name" box; a Fine Declined parcel adds its Thermocol back.
- Stock History tab: every sale status change and purchase edit appears as a line; "Check: does the history match the stock boxes?" Press **Set opening balances** once to start the history.
- Refresh button (top bar) and live updates: open two browsers, add a purchase in one, the other updates in seconds.
- Overview: one Fine Declined sale and one sale with a damage cost: loss and damage now count (Rs 60 relief, damage on any status). Past-period profit moves by about Rs 2,520 and Rs 3,564 in your file.
- Importer: a file with a bad date stops with the row number and saves nothing.
- Old crochet sales: a money edit now shows an error (by design); name, phone and status edits still work.

## D. The scenario report (248 failing checks in Pakistan time, all explained)
The end-to-end scenario still reports 248 failing checks. None is a new bug. They are:
- **Mugs and flyers do not come back to stock after a Return or Declined parcel** (Window Mug and Simple Mug stock checks, about 66, and the cost lines that follow from them): this is your decision, only Thermocol comes back. The scenario's expected numbers still assume the mug returns.
- **Costs after a back-dated purchase** (about 100 cost/profit lines): a saved sale keeps the cost it had when it was saved, by design; the scenario expects the cost to change retroactively.
- **Features that do not exist and were not in the plan:** variants, discounts, cancelled/refunded status, margin %.
- Date stored: 3 checks that look at the UTC day of an order saved at night; and 1 check that counts console errors during the run.

## E. Merge and push (only when you say)
`updated-web` is local only. When you are ready: I push it to GitHub (`dashboard2`, branch `updated-web`) and open a pull request into `main`; you merge after the checks above. Each step is its own commit, so any one step can be reverted (`git revert <commit>`); the list is in `CHANGES.md`.

## F. Small leftovers
- The empty folder `D:\ecommerce\uw-wt` can be deleted by hand.
- "Later" list items from `FIX_PLAN.md` section 10 were not part of this work.
