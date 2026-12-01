# AUDIT – ecommerce-dashboard-company (branch `audit`, commit base 51b0fe6)

Scope: read-only code audit + runnable tests. **No app source was changed.** Added only `AUDIT.md` and `audit-tests/`.
Legend: **[CONFIRMED]** = reproduced by a test or read directly in code. **[UNVERIFIED]** = inferred, needs real data / emulator / your confirmation.

## 0. Setup, safety, what was (not) run
- Cloned public repo `https://github.com/smashcodedev/ecommerce-dashboard-company` into `D:\ecommerce\ecommerce-dashboard-company`; branch `audit`; nothing pushed. Node 22, npm 11.
- Install/run: `npm ci` -> `npm run lint` -> `npm run build` -> `npm audit --omit=dev`; tests: `cd audit-tests && npm i && npm run test:pk` (also `test:utc`, `test:ny`).
- **Secrets:** no `.env`, service account, or key file is committed (checked `git ls-files` and history for added `.env`/key files). Firebase config is read from `VITE_FIREBASE_*` env vars (`src/firebase/firebase.js`). **But `.gitignore` does not ignore `.env`** (only `*.local`) – an accidental `git add .env` would leak it. (Web API keys are not secret by themselves; security rules are what protect data – see 1.6.)
- **Emulator: RUN (update).** Java 8 was too old, so with your OK I downloaded a portable Temurin JDK 21 to `D:\ecommerce\jdk21` (outside the repo; system Java untouched). Firestore emulator, project `demo-audit`, dummy API key, open rules; no real project/key/data touched. Tests call the app's real `api/*` functions.
- No test suite existed in the repo (no test script, no test files).

## 1. Project map
### 1.1 Stack (from code)
React 18 + Vite 4 + Tailwind, React Router 7, TanStack Query 5 (one-shot `getDocs`, **no `onSnapshot` real-time listeners anywhere**), react-hook-form, react-datepicker, date-fns (dependency, barely used), Firebase JS SDK 12 (**Firestore + Auth only**). Extras: EmailJS (`Website/utils/sendOrderEmail.js`), a separate Vite+TS `docs-site/` (business docs), Netlify-style `public/_redirects`. **Not present in repo:** Cloud Functions, `firebase.json`, `firestore.rules`, Firebase Storage usage code (config has bucket; `api/UploadImage.js` – image upload, not analysed deeply), webhooks/sync jobs. How website orders get into `ordersFromWebsite` is **outside this repo [UNVERIFIED]**.

### 1.2 Routes (`src/App.jsx`) – all behind ProtectedRoute + AdminRoute (role === "admin" read from `users/{uid}`)
`/` Overview · `/inventory` Inventory (purchases + stock summary) · `/inventory/sub` SubInventory (“things”, orders-left estimate) · `/inventory/assests` Assets · `/sales` Sales · `/addSales` · `/marketing` · `/addMarketing` · `/payments` · `/addPayments` · `/upload` JSON importer · `/damag` Damage · plus Repair, Website orders, costing, playground, underground (rest of the list in App.jsx). `src/pages/extra/**` is a **legacy duplicate copy** of Inventory/Sales/Marketing/Costing/Stocks – not routed from the lines read; confirm it is dead code [UNVERIFIED].

### 1.3 Collections (inferred from `src/api/**`)
`sales`, `inventory`, `things` (sub-inventory), `assests`, `marketing`, `payments`, `damag`, `costing`, `ordersFromWebsite`, `users`.

### 1.4 Date field types today
| Field | Written as | Where |
|---|---|---|
| inventory.date | JS Date -> Timestamp | `addInventory.js` |
| inventory.createdAt/lastUpdated | serverTimestamp | same |
| sales.date | whatever the form gives (react-datepicker -> JS Date -> Timestamp; **website conversion: `Timestamp.now()`**); `addSalesRecord` stores it unchanged | `AddSales.jsx`, `prepareWebsiteOrderForSales.js` |
| sales.createdAt | serverTimestamp (client-created) / `Timestamp.now()` (website) | |
| sales.deliveredAt / returnedAt / inProgressAt / underAttempt | Timestamp via `Timestamp.fromDate(new Date(x))` in `updateSales.js`; `underAttempt` at creation = `data.date` | |
| sales.callDate | **ISO string** (`date.toISOString()`) – the only string date | `sales.jsx:575` |
| sales.statusHistory[].`data` | note the typo: key is `data`, not `date` | `AddSales.jsx:239` |
| marketing/payments.date | `paymentData.date ? date : serverTimestamp()` – whatever caller passes | |
| assets/damag/things.date | `x.date || new Date()` | |
| costing.effectiveFrom | `new Date(ISO string)` | `addCosting.js` |
| ordersFromWebsite.updatedAt | **JS Date** (`new Date()`, client clock) | `editWebsiteOrder.js` |
| imports (`/upload`) | “DD/MM/YYYY” strings parsed manually -> Timestamp; fallback `Date.parse` | `Uplaod/Upload.jsx` |

### 1.5 Where stock/sales/dates are read or written
Reads: `useSales()` and `useInventory()`/`useThings()` (full-collection `getDocs`, cached by React Query). Writes: `addSales`, `updateSales`/`updateSaleSimple`, `deleteSales`, `addInventory`, `updateInventory`, `deleteInventory`, `addThing…`, `editWebsiteOrder`, `Upload.jsx` (bulk), `Repair.jsx` (bulk recalculation). **There is no function that “deducts stock”.**

### 1.6 Security rules
**Not in the repo.** Only the UI route guard (`AdminRoute`) exists, which is client-side only. Whether Firestore rules actually restrict reads/writes is **[UNVERIFIED]** – please export them from the Firebase console. If rules are “signed-in users can read/write”, any registered user can edit any stock/sale directly.

## 2. Inventory mismatch audit
### 2.1 The real design (important)
There is **no stock counter**. Stock is *computed in the browser* every time the Inventory page opens (`Inventory.jsx`, `stockSummary` useMemo, ~L232-539):

`available = Σ inventory.unitsPurchased(by normalised itemName) − Σ sold + returnAdded`

- **purchased** = sum of `inventory` docs (`unitsPurchased`), name-matched, “design cost” ignored.
- **sold** = for sales whose `orderStatus ∈ {In-Progress, Return, Delivered, Reattempt-In-Progress, Reattempt-Delivered, Reattempt Returned, Declined, broken}` add `quantity` to `normalizeName(productType)`.
- Thermocol Sheet: `qty` (×2 if reattempt) per dispatched sale; Flyers: 1 per dispatched sale (2 if reattempt), “Single Flyer” if qty ≤ 2 else “Double Flyer”.
- Reattempt + `damageCost > 0` -> deducts the product **again**.
- **returnAdded**: only Thermocol, only status Return/Reattempt Returned with `productCondition === "Fine"`. For products the code literally does `returnAdded += 0`.
- **reserved**: does not exist. Orders in production (`order-confirm … Packed`) do not reduce stock. “available” therefore means *units purchased minus units already handed to courier*.
- `SubInventory.calculateInventoryUsage`: `used = sales.length × perOrder` (**counts ALL sales of every status/product, including cancelled/returned, and ignores the product**) and `left = max(purchased − used, 0)`, `maxOrders = floor(purchased/perOrder)`. It disagrees with the Inventory page formula.

Words that mean different things: “Available” (Inventory.jsx L781/828 vs L797/844 where `Available:` actually prints `soldFromPurchased`), “used” vs “sold”, “left” vs “available”, “Returned Fine”.

### 2.2 Findings (stock)
**Critical**
1. **No physical-count / adjustment / movement log [CONFIRMED]** – no collection or code records who changed stock, why, before/after. Breakage, theft, miscounts, loose units and unrecorded returns cannot be represented at all, so the screen will *always* drift from the shelf. (No code can know these; the app needs a stock-take feature – see plan.)
2. **Stock is derived from mutable records [CONFIRMED]** – editing or **deleting** a sale (`deleteSales.js`, hard `deleteDoc`) or an inventory purchase (`deleteInventory.js`) silently changes historic stock with no trace. Changing a sale’s status/quantity/`productType` later changes stock retroactively.
3. **Name-string matching [CONFIRMED by test]** – purchase `itemName` and sale `productType` are matched with `trim().toLowerCase()`. “Magic Mugs” vs “Magic Mug”, typos, extra words create separate lines; a sold product never purchased shows **negative** stock; purchased-but-never-sold shows full. Test: `stock.audit.test.js` “BUG: ‘Magic Mugs’…”, “BUG: never-purchased…”.
**High**
4. **Returned goods in Fine condition are not restocked for mugs/flyers [CONFIRMED]** (`returnAdded += 0`; flyers have no return logic). `Declined`/`broken` count as sold and are never restocked. If returned parcels physically go back on the shelf, dashboard shows less than the shelf. Test “BUG: returned mug…”, “Declined…”.
5. **Website orders -> stock (CORRECTED in the scenario pass)** – the real conversion is `Website/components/WebsiteModal.jsx` (`prepareWebsiteOrderForSales.js` is unused dead code; my first claim about it was wrong). The modal uses only `products[0]` (its own quantity and price), so extra products on a website order are lost. Duplicates are blocked only by `websiteOrderid` against the cached Sales list: a second order doc with the same content creates a second sale. See SCENARIO_REPORT.md (W1, W1dup).
6. **Non-atomic / unsafe writes [CONFIRMED in code, concurrency not executed]** – `updateSalesRecord` does `getDoc` -> merge -> `updateDoc` (no transaction, can overwrite concurrent edits; also re-runs `calculateSalesValues` with the *current* costing config). Inventory page “merge” in SubInventory computes new totals client-side from cached data (`handleSave` merge path) – two users = lost update. No `increment()`.
7. **Optimistic local state ignores failures [CONFIRMED]** – `Inventory.jsx handleSave`: adds the row to local `entries` with a temp id **before** `addInventory` resolves; `addInventory(newData)` has no error handling there. A failed write (rules/offline) still shows the purchase on screen -> stock too high until refresh. Same for `handleDelete`.
8. **Stale cache [CONFIRMED]** – one-shot `getDocs`, no listeners, no `staleTime`/refetch settings; two staff or two tabs see different stock until reload. Hooks call `invalidateQueries(["sales"])` (array form; the v5 API expects `{queryKey}`) in 18 places – behaviour under v5 is to treat the array as filters, which probably matches everything **[UNVERIFIED – verify in browser]**.
**Medium**
9. Quantities parsed with `parseInt` – “2.5” becomes 2; `unitsPurchased` stored via `Number()` (NaN possible, not validated) [test “BUG: decimal”]. Flyer rule “1 per order regardless of qty” is a business assumption – confirm.
10. `SubInventory` “orders left” uses `sales.length` of all products/status [CONFIRMED] – different number from Inventory page for the same item.
11. `inventory` query `orderBy("date","desc")` silently **drops any doc missing `date`** (also `sales` query `orderBy("date")`) [CONFIRMED by Firestore semantics]. Imported or website-created docs without `date` vanish from stock and Overview.
12. `fetchWebsiteOrder` loads all docs without ordering; `updateWebsiteOrder` only toggles `active` – no stock hook.
**Cannot be prevented by code:** breakage, theft, miscounts, unrecorded returns, wrong packing, units given away, supplier shortfalls.

### 2.3 Ranked likely causes of the inventory mismatch
1. No stock-take/adjustment log – real-world losses are invisible (2.2-1).
2. Fine returns/declined/broken goods never added back (2.2-4).
3. Product-name mismatches between purchases and sales (2.2-3).
4. Edited/deleted sales or purchases rewriting history (2.2-2).
5. Website orders: qty=1, first product only, possible duplicates (2.2-5).
6. Failed/optimistic writes and stale caches (2.2-7, 2.2-8).
7. Flyer/thermocol multipliers (rules of thumb, not counts) (2.1).

## 3. Date audit
### 3.1 Findings
**High**
1. **Month grouping/filters rely on the viewer’s browser time zone [CONFIRMED by test].** All logic uses local `getMonth()/getDate()/setHours()`. Timestamps are UTC instants; a sale at 2025-11-30 20:00Z is Dec 1 in Pakistan. Tests “Month bucketing…” **fail with `TZ=UTC` and `America/New_York`, pass with `Asia/Karachi`**. Any staff/laptop/VPN not in PKT sees different months. Business time zone is never set explicitly.
2. **Reversed custom range returns ALL records [CONFIRMED]** – `useOverviewData.js`: `isCustomRangeValid = start<=end`; `filteredSalesRaw`/`filteredPaymentsRaw` etc. do `if (!isCustomRangeValid) return true`. Entering from > to shows everything instead of nothing/an error. Test “reversed range”.
3. **Records with no/invalid date pass every filter** – `isInRange` returns `true` for missing date even in a custom range **[CONFIRMED]** (invalid date returns false – inconsistent). Overview totals include undated records in any window.
4. **“30/90 days” presets** include **future-dated** records (no upper bound) and are rolling 24h blocks, not “this/last month” **[CONFIRMED]**. The Overview has **no this-month / last-month / this-year presets** – only today/30/90/all + custom.
5. **Overview date per status** (`getRelevantDate`): Delivered -> `deliveredAt`, Return -> `returnedAt`, etc., **silently falling back to `date`** when the field is missing; `sales.jsx` has a *separate copy* of this logic whose last fallback order differs (`createdAt || date` vs `date || createdAt`) **[CONFIRMED]** – the same sale can land in different periods on Sales vs Overview. Payments/marketing/damag are filtered by their own `date`.
6. `Damag/index.jsx myDamageSorted`: `new Date(b.date) - new Date(a.date)` on Firestore Timestamps -> NaN comparator, so the list is not date-ordered **[test passes only with a Timestamp-shaped stub; real `Timestamp.valueOf()` is a string so very likely the same – UNVERIFIED in browser]**. Another sort in the same file uses `d2 - d1` correctly.
**Medium**
7. `new Date("YYYY-MM-DD")` (UTC) is used in `addCosting.js`, `updateSales.js` (`Timestamp.fromDate(new Date(updates[key]))`), and the importer fallback: in a viewer TZ behind UTC the day shifts back by one **[test “BUG(TZ)” fails for US zones]**. In PKT it is harmless (+5h).
8. **Importer `/upload`**: DD/MM/YYYY parsed by hand (good), but ambiguous strings fall through to `Date.parse`, which is MM/DD in JS; mixed formats within one file are accepted silently **[CONFIRMED in code, not run]**.
9. `statusHistory[].data` typo (should be `date`); `callDate` is an ISO string while all others are Timestamps; `ordersFromWebsite.updatedAt` uses client clock (`new Date()`) not `serverTimestamp()`; `createdAt` for website sales is client `Timestamp.now()`.
10. Display uses `toLocaleDateString()` (browser locale: could show DD/MM or MM/DD) in Inventory/Marketing/Payments and `en-US` in Damag – same record formatted differently per page.
11. Costing config chosen by sale `date` vs `effectiveFrom` (`getCostingByDate*`): boundary-day comparisons use local/UTC mixed dates **[UNVERIFIED – needs numerical test with emulator data]**.
**Low**
12. “30 days” test: Dec 16 00:00 is excluded on Jan 15 12:00 (30.5 days) – minor but surprising.
13. Year boundary itself (Nov->Dec->Jan) sorts correctly where Timestamps are used (Firestore `orderBy`, `monthKey = YYYY-MM`). **No evidence of month-name-only grouping** was found in the files read – the “Nov 1 vs Jan next year” symptom is therefore most likely from (a) undated/fallback-dated records, (b) the TZ shift at month ends, (c) sales whose relevant date is `deliveredAt` while the Sales page sorts by `date` (Firestore `orderBy("date")`), and (d) possibly imported text dates **[UNVERIFIED – need a real data export]**.

### 3.2 Which date each part uses
Sales list/sort: `sales.date`. Overview totals (“Total” tiles): `date` via `getRelevantDate(sale, true)`; Overview status tiles: per-status date (delivered/returned/…); payments/marketing/damage: own `date`; inventory table: `date` (purchase date); costing lookup: sale `date` vs `effectiveFrom`.

### 3.3 Ranked likely causes of the date problems
1. Browser-TZ dependence of every grouping/filter (3.1-1).
2. Two different “relevant date” rules between pages (3.1-5).
3. Missing/fallback dates silently pass or drop out (3.1-3, 2.2-11).
4. Reversed/invalid range returning everything (3.1-2).
5. Mixed date types/imported strings (3.1-8,9).

## 4. Other findings
- **Security (High):** rules not in repo; role check client-side only; `users/{uid}.role` — if rules let users write own user doc, privilege escalation **[UNVERIFIED]**.
- **Security (Medium):** `.gitignore` lacks `.env`; `Repair.jsx` has an “audit-tool” writing `repairedAt`/recalculating sales in bulk – verify it cannot run unintentionally.
- **Dependencies:** `npm audit --omit=dev`: **6 vulnerabilities (2 critical, 3 high, 1 moderate)** incl. `websocket-driver` (critical, via firebase), `react-router(-dom)` 7.0–7.11 (high). `npm audit fix` available – not applied.
- **Lint:** `npm run lint` -> **0 errors, 42 warnings; script is `--max-warnings 0` so lint fails.** Build passes (`vite build` OK, main chunk 486 kB).
- **Noise/perf:** many `console.log` calls in hot paths (e.g. `Inventory.jsx` per sale, `addSales.js`, `updateSales.js` logs full records); `ReactQueryDevtools` mounted unconditionally in `App.jsx` (ships to production); full-collection reads on every page (cost grows with data); 2088-line `Inventory.jsx`; duplicated `pages/extra/**` tree.
- **Money:** floats everywhere (`Number(...)`), no rounding policy; `damagePay`/`paymentToReceive` computed client-side and stored – recomputed on edit using *today’s* costing config unless date lookup applies [UNVERIFIED]. Not numerically tested (needs costing data).
- **Error handling:** most hooks have no `onError`; Query errors surface only in `console.error`.

## 5. Test results
| What | Result |
|---|---|
| Existing tests | none exist |
| `npm run build` | pass |
| `npm run lint` | fails policy (42 warnings, 0 errors) |
| `npm audit --omit=dev` | 6 vulns (2 critical) |
| `audit-tests` TZ=Asia/Karachi (machine zone) | 23 tests: 13 pass / 10 fail |
| `audit-tests` TZ=UTC | 11 pass / 12 fail (adds 2 month-bucket failures) |
| `audit-tests` TZ=America/New_York, Pacific/Honolulu | extra failures: month bucketing + `new Date('YYYY-MM-DD')` |
| `emulator.audit.test.js` (real api functions on emulator) | PK/UTC: 2 pass / 6 fail; New York: 1 pass / 7 fail (adds the date-string day shift) |
| Per-tab UI checks, console errors, listener leaks, empty/large datasets | **NOT RUN** (needs emulator data + browser) |
Failures are intentional: each `BUG:` test encodes the correct behaviour and currently fails. The stock tests run on a **transcribed copy** of the formula (it lives inside a React component; see header of `stock.audit.test.js`) – re-sync if Inventory.jsx changes.

Rerun:
```
cd audit-tests
npm i
npm run test:pk      # Pakistan
npm run test:utc
npm run test:ny
```
(Use cross-env scripts; plain `TZ=Region/City` is ignored in Git Bash on Windows.)

### 5.1 Emulator results (CONFIRMED by execution)
- PASS: Timestamp sales across Oct 31, Nov 1, Nov 30, Dec 1, Dec 31, Jan 1, Feb 29 (leap) sort correctly newest-first. The year boundary itself is fine when dates are Timestamps.
- FAIL (bug): a sale document with no `date` is dropped by `fetchSales` (orderBy). Also true for inventory.
- FAIL (bug): a text date (e.g. "2020-01-05") sorts at the TOP of the newest-first list, because Firestore orders strings after Timestamps. Mixed formats put old records first.
- FAIL (bug, TZ): inventory date "YYYY-MM-DD" is stored as UTC midnight; local day shifts to the previous day in New York (OK in Pakistan).
- (Corrected) The earlier test of `prepareWebsiteOrderForSales` tested unused code and was removed; website flow is covered in SCENARIO_REPORT.md.
- FAIL (bug): negative sale quantity and non-numeric purchase units (stored as NaN) are accepted with no validation.
- Still NOT run: update/cancel/return/refund flows (needs costing data), two-writer race on `updateSalesRecord`, security rules per role (no rules in repo), browser/UI checks.
Run: `cd audit-tests && npm run test:emu` with JDK 21 on PATH and dummy VITE_FIREBASE_* env vars (see `audit-tests/.env.test`).

## 6. Recommended fix plan (priority order – nothing started)
1. Export Firestore rules + a data sample; set rules: admin-only writes, no client edits to `users.role`.
2. Add a **stock movement log** (`stockMovements`: itemId, delta, before, after, reason, refType/refId, userId, `serverTimestamp`). Stop deriving stock from edits/deletes: soft-delete sales/purchases; write a movement on each status change via a transaction/Cloud Function.
3. Introduce product IDs (SKU) shared by purchases and sales instead of name strings; validate on save; block/flag unknown names.
4. Fix returns policy: restock Fine returns for all products (or an explicit “back in stock” step), decide Declined/broken handling; reconcile `SubInventory` formula with `Inventory`.
5. **Stock-take process (do not build yet):** screen “Count stock”: list items with system qty -> staff enter physical qty -> system shows difference -> on confirm, a movement (`type: "stock_take"`, delta, mandatory reason, user, before/after) is written transactionally and the baseline resets. Weekly/monthly cycle; variance report by reason.
6. Dates: store business-date as `YYYY-MM-DD` (Asia/Karachi) next to the Timestamp, or format everything with `Intl`/date-fns-tz `Asia/Karachi`; one shared `getRelevantDate`; add this-month/last-month/this-year presets with upper bounds; reject reversed ranges; treat missing dates explicitly (show “No date” bucket); fix Damag sort; use `serverTimestamp()` for audit fields.
7. Website orders: dedupe on `websiteOrderId`, import all line items and quantities, idempotent conversion (transaction).
8. Hygiene: `.env` in `.gitignore`; remove unconditional devtools/console.logs; `npm audit fix`; zero lint warnings; delete `pages/extra`; add `onSnapshot` or refetch policy; error toasts on failed writes.

## 7. Not verified / what I need from you
- JDK 21 (or approval to install it / a separate test Firebase project) to run the emulator scenario tests (concurrency, rules per role, website flow, cancel/refund paths).
- Firestore rules and indexes export; whether Cloud Functions exist outside this repo.
- A real data export (sales, inventory, ordersFromWebsite) or sanitised sample, to check mixed date types and undated docs.
- How the website writes `ordersFromWebsite` (fields, webhook, duplicates) and what “cancel/refund” means in your process (there is no Cancelled status in code).
- How the physical count is done today (who, how often, which items; are thermocol/flyers counted by unit or sheet?).
- Confirm the business rules for flyer/thermocol multipliers and whether Fine returns go back on the shelf.
- Browser-level checks (UI totals, console errors, listener leaks, invalidateQueries behaviour) were not performed.
