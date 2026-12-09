# Porting guide: advance money, order cohort report, status history, light/dark theme

For an AI (or developer) working on a **similar replica** of this project (React + Vite + Tailwind 3 + Firebase/Firestore + React Query v5 + react-hook-form). Source repo: `smashcodedev/dashboard2`, branch `main`. Every file named below exists there: read it first and copy the logic, **adapting names, paths and field names to your project**. Where your project differs (collection names, status names, field names), match your project and keep the behaviour described here.

## How to work (rules)

1. Work on a new branch (for example `staging`). Never commit to production. Use a test or empty Firebase project or the emulator, never real data.
2. Do the parts in order (A to E). After each: run lint, `npm run build` and the existing tests; fix only what you broke.
3. Add each part to a `CHANGES.md` (what, why, before and after, how to undo). Keep changes small: no extra features.
4. Display-only changes must not change stored data or any calculation unless the part says so.
5. Mark guesses as guesses. If two readings are possible, state your assumption in one line and carry on.

Words used: **order** = a document in the `sales` collection. `orderStatus` = production/delivery status. `paymentStatus` = whether the courier has paid ("Pending" or "Received"). Do not mix them.

Status groups (put them in one shared constants file, e.g. `src/utils/Constants.js`; reuse yours if present):
```js
export const deliveredStatuses  = ["Delivered", "Reattempt-Delivered"];
export const inProgressStatuses = ["In-Progress", "Reattempt-In-Progress"];      // with the courier
export const returnStatuses     = ["Return", "Reattempt Returned", "broken", "Declined"];
export const underAttemptStatuses = ["order-confirm","design-done","Pasting","Packed","Pasted","Printed"]; // being made
```

---

## Part A. Advance money (customer pays part up front)

**Problem:** a customer pays e.g. Rs 500 of a Rs 1,200 order up front. Staff typed it as a Payment, which marked the order "Received" at once; the courier's later Rs 700 could not be linked to the order, and Overview totals were wrong.

**Design (keep it minimal):** the advance is stored **on the sale** in a number field `advance` (default 0). It is **never** entered in Payments.

1. **Form field.** Add `{ name: "advance", label: "Advance Received", type: "number" }` to the Add Sale form config, placed before "Payment To Receive" (ours: `src/pages/sales/AddSales/config/salesFormConfig.js`, and the website-order form `src/pages/sales/config/websiteFields.js`). Include `"advance"` in the list of numeric fields converted to numbers when saving (`src/api/Sales/addSales.js`, `src/api/Sales/buildSaleUpdate.js`; `buildSaleUpdate` also passes `advance: merged.advance || 0`).
2. **Calculation.** Add a parameter `advance = 0` to the sale calculators (`src/pages/sales/AddSales/utils/calculateSalesValues.js` and `src/pages/sales/utils/calculateFinancials.js`). Only change: `paymentToReceive = (the old formula) - (Number(advance) || 0)` in every branch. **Do not touch `netProfit`**: profit is computed before the advance (the customer still pays the full price). `totalAmount` is unchanged. Callers pass `advance` through (`AddSales.jsx`, `SalesDetailedModal.jsx` `financials`).
3. **Edit later.** In the sale details popup (`SalesDetailedModal.jsx`) the advance field edit does NOT recalculate costs: `fullAmount = paymentToReceive + advance`; validate `0 <= newAdvance <= fullAmount`; save `{ advance, paymentToReceive: fullAmount - advance }`.
4. **Sales table.** In the Payment Status column show a small amber "Advance paid" badge when `Number(row.advance) > 0` (`src/pages/sales/sales.jsx`). No new column.
5. **Overview money cards** (display only). In `src/pages/Overview/hooks/useOverviewCalculations.js`, inside the memo, over the same date-filtered sales used for the other numbers:
   ```js
   const isDelivered = s => s?.orderStatus === "Delivered" || s?.orderStatus === "Reattempt-Delivered";
   summary.advanceDelivered = filteredSales.reduce((n, s) => isDelivered(s) ? n + (Number(s?.advance)||0) : n, 0);
   summary.advanceOpen      = filteredSales.reduce((n, s) => !isDelivered(s) ? n + (Number(s?.advance)||0) : n, 0);
   ```
   Add both to the `summary` initial object. In `PaymentsCards.jsx` add a first row with two cards: "Advance Received (delivered orders)" and "Advance Held (orders not delivered yet)", with no arrows between them. To Receive, Received, Pending and profit stay unchanged.
6. **Payments guard** (warning only, saving stays allowed):
   - `src/pages/Payments/utils/advanceCheck.js`: `checkPaymentAgainstOrders({ amount, selectedOrderIds, sales })` returns `{ orders, expected (sum of paymentToReceive of the chosen orders), advance, entered, tooMuch }` where `tooMuch = orders > 0 && entered > expected + 0.5`. Orders are matched by `orderId` (string compare).
   - `src/pages/Payments/components/PaymentAdvanceNote.jsx`: always shows "Add only money from the courier/Daraz/another payout here. A customer's advance is saved on the order itself (Sales, open the order, Advance Received), never as a payment." and, when `tooMuch`, an amber `role="alert"` box: "This payment is Rs X, but the chosen order(s) have only Rs Y still to receive (the advance of Rs Z is already taken off)... record it on the order, not here, or it will be counted twice."
   - Use it in both the Add Payment page (`AddPayments.jsx`) and the edit popup (`Modal/PaymentModal.jsx`): `const amountCheck = checkPaymentAgainstOrders({ amount: watch("amount"), selectedOrderIds, sales: Sales });` then `<PaymentAdvanceNote check={amountCheck} />` above/below the submit button.
7. **"Advance orders" tab on the Payments page.** New `src/pages/Payments/components/AdvancePending.jsx`: rows = sales where `Number(advance) > 0 && paymentStatus !== "Received"`; columns Date, Order ID, Customer, Order status, Order total, Advance paid, Still to receive (`paymentToReceive`); three totals on top (orders, advance held, still to receive). Reuse the project's table component. In `Payments.jsx` add a two-button tab switch ("Payments" / "Advance orders (balance not received)") and hide the normal table and the Add Payment button while the advance tab is open.

**Check with a test** (`audit-tests/fixes/advance.test.js`): order 1200, advance 500 gives `paymentToReceive` 700, `totalAmount` 1200, net profit unchanged; the warning fires for amount 1200 against that order and not for 700; no orders selected never warns.

**Known gaps (not built, tell the user):** old orders where the advance was typed as a Payment are still "Received" and unlinked (needs a reviewed one-time data fix with dry run, backup and restore); no "kept or refunded" field for returned orders; any payment still marks an order Received even if partial.

---

## Part B. Order status history (add-only log)

Goal: record every order status change (order, previous status, new status, who, exact time).

1. `src/api/Sales/statusHistory.js`: export `STATUS_HISTORY_COLLECTION = "orderStatusHistory"`, `buildStatusHistoryRow({ saleId, sale, newStatus, updatedBy })` returning `{ saleId, orderId, trackingId, previousStatus, newStatus, updatedBy, changedAt: serverTimestamp() }` or `null` if the status did not change (`updatedBy` defaults to `auth.currentUser.email || uid || "unknown"`), and `fetchStatusHistory(max = 1000)` (query ordered by `changedAt` desc, limited).
2. In the function that saves a sale update (ours `updateSaleSimple` in `src/api/Sales/updateSaleRecord.js`), **in the same batch/transaction** as the sale update, when `orderStatus` is part of the update: `const row = buildStatusHistoryRow({ saleId, sale: oldSale, newStatus: validUpdates.orderStatus }); if (row) batch.set(doc(collection(db, STATUS_HISTORY_COLLECTION)), row);`. If your update paths differ, find every place `orderStatus` is written (single edit, bulk edit, website-order import) and record there too.
3. `src/hooks/Sales/useStatusHistory.js`: React Query `queryKey ["orderStatusHistory"]`. The sale-update mutation hook must also `invalidateQueries({ queryKey: ["orderStatusHistory"] })`.
4. Firestore rules (add-only; adapt `isAdmin()` to your rules):
   ```
   match /orderStatusHistory/{rowId} {
     allow read: if isAdmin();
     allow create: if isAdmin() && request.resource.data.changedAt == request.time && request.resource.data.newStatus is string;
     allow update, delete: if false;
   }
   ```
5. History starts from the day this ships; old changes are not reconstructed (tell the user; the first view is empty on a fresh database).

---

## Part C. Order Cohorts page ("how did the orders of day X turn out")

New menu item "Order Cohorts" (route `/cohort`, lazy page `src/pages/Cohort/Cohort.jsx`, entry added in `src/App.jsx` and the sidebar menu in `src/pages/Layout/DashboardLayout.jsx`). Two tabs:

**Tab 1 "Cohort report".** Group orders by the day they were **created** (never delivery/return date) and show how those orders ended up **now** (latest status).
- Pure logic in `src/pages/Cohort/utils/cohort.js`:
  - `outcomeOf(status)` returns `"delivered"` | `"returned"` | `"inProgress"` | `"underProgress"` using the constants above; any unknown status counts as `underProgress` so every order is counted once.
  - `orderDay(sale)` = Pakistan-time day string of `sale.date ?? sale.createdAt` (`pkDay` from `src/utils/pkTime.js`; if your project has no such helper, use a timezone-safe YYYY-MM-DD in the business time zone, never `toISOString()` of local time).
  - `filterOrders(sales, { from, to, product, platform, manager })`: inclusive date range on order day; filters compare case-insensitively on `productType`, `platform`, `saleman`; an order with no date is excluded when a range is set.
  - `summarize(orders)`: `{ orders, units (sum quantity), value (totalAmount or qty*salesPrice), delivered:{orders,units}, returned:{..}, inProgress:{..}, underProgress:{..}, deliveryRate = delivered/orders*100, returnRate = returned/orders*100 }` (0 when no orders).
  - `byDay(orders)`: one summarized row per order day, newest first.
- UI: filters (from, to, product, platform, manager), stat tiles **Total orders, Order value, Delivery success rate, Return rate, Delivered, Returned, In-Progress (with the courier), Under Progress (being made)**, a per-day table (Order date, Orders, Units, Order value, Delivered, Returned, In-Progress, Under Progress, Delivery %, Return %) with a Total row, and an empty-range message.
- Invariant to test: `delivered + returned + inProgress + underProgress = orders` (also for units). Test example: 20 orders on 1 Jan = 15 delivered + 3 returned + 2 in progress; orders dated 2 Jan or 31 Dec are excluded; delivered later than the range still counts. File: `audit-tests/fixes/cohort.test.js`.
- Wording: do not call the total "Orders received" (it reads like money); call it "Total orders".

**Tab 2 "Status history".** Search box (order id, tracking id, status, user) plus a table of the rows from Part B: date and time (Pakistan time), order ID, tracking ID, previous status, new status, changed by. Newest first.

---

## Part D. Light / dark theme (visual only)

No data or calculation changes. Print/export must stay black on white.

1. **Tailwind:** `tailwind.config.js` add `darkMode: "class"` and colours `page: "rgb(var(--c-bg) / <alpha-value>)"`, `surface: "rgb(var(--c-surface) / <alpha-value>)"`.
2. **Tokens + overrides:** create `src/theme/theme.css` and `@import "./theme/theme.css";` at the top of `src/index.css` (before `@tailwind base`).
   - `:root` (light) and `html.dark` define RGB-channel variables: `--c-bg, --c-surface, --c-s2, --c-s3, --c-s4, --c-border, --c-strong, --c-text, --c-t2, --c-t3, --c-accent, --c-ring, --c-accent-bg`. Our dark palette is "graphite": bg `12 12 15`, surface `22 22 27`, s2 `28 28 34`, s3 `36 36 44`, s4 `48 48 58`, border `42 42 51`, strong `63 63 76`, text `237 237 242`, t2 `196 196 208`, t3 `148 148 164`, accent `129 140 248`, accent-bg `99 102 241`. Light = Tailwind slate values (bg `248 250 252`, surface white, text `15 23 42`...). A `@media print { html.dark { ...light values } }` block resets the variables.
   - `html { color-scheme: light } html.dark { color-scheme: dark }` (native scrollbars, inputs, date fields). Body: `background: rgb(var(--c-bg)); color: rgb(var(--c-text))`.
   - **Do not rewrite hundreds of class names.** Instead, inside `@media screen { ... }` (so printing is unaffected) override the existing Tailwind classes in dark mode: `bg-white, bg-slate-300, bg-gray-300` -> surface; `bg-slate/gray-50` -> s2; `-100` -> s3; `-200` -> s4; text `slate/gray-900,800,black` -> text; `-700,600` -> t2; `-500,400` -> t3; `border-*-100/200` -> border; `border-*-300/400` -> strong; the same for `hover:bg-*` variants; `bg-black` (selected buttons) -> accent-bg with white text; `bg-slate-900/gray-900/gray-800/slate-700` -> s4. Status chips: for each colour (blue, red, green, amber, rose, emerald, indigo, purple, yellow) `bg-X-50/100/200` -> `rgb(var(--x-X) / 0.16)`, `text-X-600..900` -> `rgb(var(--x-X))`, `border-X-100..300` -> `rgb(var(--x-X) / .35)`, where `--x-X` is that colour's 400 shade. Keep each hue, so Delivered (green), In-Progress (amber), Under Progress (blue), Returned (red) stay distinct.
   - Date pickers: dark overrides for `.react-datepicker*` and `.react-calendar` (background, header, day names, hover, selected = accent). Scrollbar: `html.dark * { scrollbar-color: rgb(var(--c-strong)) rgb(var(--c-s2)); }`.
   - Dark look chosen by the user: **no borders at all** (`html.dark *:not(.rounded-full):not(.animate-spin) { border-color: transparent; }`, so round spinners and the avatar keep theirs), inputs/selects/textarea fill = s3 with an accent outline on focus, rounder corners (controls 10px, `rounded-lg/xl/2xl` 16px), heavy shadows removed.
   - Smooth colour changes: a zero-specificity `:where(div, button, a, input, table, tr, td, span, ...) { transition: background-color .25s, color .25s, border-color .25s, box-shadow .25s, opacity .25s }` inside `@media screen and (prefers-reduced-motion: no-preference)`.
3. **Hook** `src/hooks/useTheme.js`: state from `localStorage["theme"]` ("light"|"dark") else `matchMedia("(prefers-color-scheme: dark)")`; effect toggles `document.documentElement.classList.toggle("dark", dark)`; listens for system changes only while the user has not chosen; `toggle()` saves the choice (try/catch for private mode). Returns `{ dark, toggle }`.
4. **No flash:** in `index.html` `<head>`, before the title, an inline script that reads the same localStorage key / media query and adds the `dark` class to `<html>` before first paint.
5. **Layout** (`DashboardLayout.jsx`): replace any existing dark-mode state with `useTheme()`; main wrapper `bg-page`; header `bg-page/80`; add a sun/moon toggle button in the top bar (with `aria-label`, `data-testid="theme-toggle"`) and keep the sidebar button calling the same `toggle`.
6. **Inline styles with hard-coded colours** must use the tokens, e.g. Overview card gradient `linear-gradient(145deg, rgb(var(--c-s4)), rgb(var(--c-s3)))`, label/title colour `rgb(var(--c-text))` (a title hard-coded `#000` stays black in dark mode: search the project for `#000`, `#fff`, `black`, `white` in `style={{}}` and in constants).
7. **Loader** (`src/components/Loader.jsx`): page colour background (`bg-page`), solid spinner arc (`border-emerald-500 border-t-transparent`), muted text. A pale arc (`border-emerald-200`) vanishes in dark mode.
8. Existing `dark:` classes now follow the toggle (because of `darkMode: "class"`); check they do not clash with the overrides.

**Verify** (needs a logged-in session or a static test page built from the real compiled CSS with `<html class="dark">`): headings are not black, selected buttons visible, chips readable and distinct, inputs visible without borders, date picker dark, loader visible, printing stays black on white, phone width OK. Reload with a saved dark choice: no light flash.

---

## Part E. Housekeeping and tests

- Run lint, build, and the project's tests before and after; note failures that already existed so they are not blamed on this work.
- Add the new tests: `advance.test.js` (Part A), `cohort.test.js` (Part C).
- Add the Firestore `orderStatusHistory` rule (Part B) to the rules file and deploy it to the test project first.
- Do not leave debug logging (for example printing `import.meta.env`) in code that goes to production.
- Commit in small steps, one per part. Do not push to or merge into production without the owner's approval.

## Decisions to ask the owner

1. Old orders whose advance was typed as a Payment: run the one-time data fix (dry run, backup, restore)? 
2. Returned orders that keep an advance: kept or refunded?
3. Should "Received" only turn on once courier payments cover the balance?
4. Wording of "Received/Pending" on Payments screens (left unchanged here).
