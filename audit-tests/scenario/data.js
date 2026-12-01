// Scenario definition: plain data, in the ORDER the staff would enter it (not date order).
// Times are written in Pakistan time (+05:00) so month-end / midnight cases are explicit.
const p = (s) => new Date(s + ":00+05:00");

export const MM = "Magic Mug", SM = "Simple Mug", WM = "Window Mug", TH = "Thermocol Sheet", SF = "Single Flyer", DF = "Double Flyer";
export const LONG = "Premium Handcrafted Personalised Colour-Changing Ceramic Magic Mug With Luxury Gift Box (Limited Eid Edition) 350ml";
export const DESIGN = "Design cost";
export const CARD_PRODUCTS = [DF, SF, TH, WM, MM, SM]; // the only products the Inventory page shows as stock cards

// Business rules the oracle assumes (state of knowledge: NOT confirmed by the owner). Each mismatch cites an id.
export const ASSUMPTIONS = {
  A1: "Latest price (your decision, 1 Dec 2026): a sale uses the NEWEST purchase made on or before it, by exact time; a sale saved with no time counts as the end of its day; same moment: the one entered last wins; if no purchase exists yet, the earliest one is used.",
  A2: "Daraz commission is 17.5% for the 3 listed mugs. A Daraz product with no listed rate gets 0% (you decided: warn before saving, then let the user continue).",
  A3: "A returned parcel in Fine condition goes back on the shelf for every product (the app only does this for Thermocol).",
  A4: "A Declined (refused) parcel comes back to the shelf; a 'broken' one does not.",
  A5: "Reattempt + damage consumes the product twice (same as the app).",
  A6: "Consumables: 1 flyer per dispatched order (Single if qty<=2 else Double, x2 on reattempt); Thermocol = qty (x2 on reattempt); thermocol returns to stock only for Return-Fine (same as the app).",
  A7: "Revenue/cost are reported on the date the status changed (delivered/returned/in-progress), others on the order date (same as the app).",
  A8: "Return loss = productCost + designCost - 60 if Fine + freeShipping + paymentFee, for ALL platforms (the app skips platform 'self').",
  A9: "A website order with several products must create one sale line per product.",
  A10: "Date pickers/filters mean Pakistan calendar days regardless of the viewer's computer time zone.",
  A11: "The 'Return', 'Declined' and 'broken' statuses count as dispatched first (stock left the shelf), as in the app.",
};

// kind: buy | sale | status | edit | delSale | delBuy | web | webDup | dbl | marketing | payment | damag
export const EVENTS = [
  { id: "B1", kind: "buy", product: DESIGN, units: 1, cost: 170, at: p("2025-10-31T09:00"), note: "design cost opening" },
  { id: "B2", kind: "buy", product: MM, units: 20, cost: 100, at: p("2025-10-31T10:00"), note: "opening stock Magic Mug" },
  { id: "B3", kind: "buy", product: SM, units: 10, cost: 80, at: p("2025-10-31T23:30"), note: "month end 23:30 PKT" },
  { id: "B4", kind: "buy", product: MM, units: 10, cost: 120, at: p("2025-11-01T00:30"), note: "restock @120, 00:30 PKT Nov 1 (= Oct 31 19:30 UTC)" },
  { id: "S1", kind: "sale", product: MM, qty: 2, price: 500, platform: "daraz", at: p("2025-10-31T12:00"), note: "must cost 100 (B4 not yet effective in PKT)" },
  { id: "S1d", kind: "status", of: "S1", status: "Delivered", at: p("2025-11-03T11:00") },
  { id: "S2", kind: "sale", product: SM, qty: 1, price: 450, platform: "website", at: p("2025-10-31T23:45"), note: "23:45 PKT Oct 31" },
  { id: "S2p", kind: "status", of: "S2", status: "In-Progress", at: p("2025-11-01T09:00") },
  { id: "S3", kind: "sale", product: SM, qty: 3, price: 450, platform: "website", at: p("2025-11-01T00:20"), freeShipping: 120, paymentFee: 20, note: "00:20 PKT Nov 1 (= Oct 31 UTC)" },
  { id: "S3d", kind: "status", of: "S3", status: "Delivered", at: p("2025-11-02T10:00") },
  { id: "S4", kind: "sale", product: WM, qty: 2, price: 600, platform: "whatsapp", at: p("2025-11-05T15:00"), note: "OVERSELL: no Window Mug purchased yet" },
  { id: "S4d", kind: "status", of: "S4", status: "Delivered", at: p("2025-11-06T12:00") },
  { id: "B5", kind: "buy", product: WM, units: 15, cost: 90, at: p("2025-11-15T12:00") },
  { id: "B6", kind: "buy", product: WM, units: 5, cost: 95, at: p("2025-11-10T12:00"), note: "BACK-DATED: entered after the Nov 15 entry" },
  { id: "B7", kind: "buy", product: LONG, units: 10, cost: 300, at: p("2025-11-15T13:00"), note: "long product name" },
  { id: "S5", kind: "sale", product: MM, qty: 5, price: 500, platform: "daraz", at: p("2025-11-15T10:00") },
  { id: "S5p", kind: "status", of: "S5", status: "In-Progress", at: p("2025-11-16T10:00") },
  { id: "S5e", kind: "edit", of: "S5", updates: { quantity: 4 }, note: "edited after placing: 5 -> 4" },
  { id: "B8", kind: "buy", product: TH, units: 30, cost: 50, at: p("2025-11-30T23:30"), note: "month end 23:30 PKT" },
  { id: "S6", kind: "sale", product: MM, qty: 1, price: 400, platform: "self", at: p("2025-11-30T23:40"), note: "self sale, 23:40 PKT Nov 30" },
  { id: "S6d", kind: "status", of: "S6", status: "Delivered", at: p("2025-11-30T23:50") },
  { id: "B9", kind: "buy", product: SF, units: 40, cost: 5, at: p("2025-12-01T00:30") },
  { id: "B10", kind: "buy", product: DESIGN, units: 1, cost: 180, at: p("2025-12-01T00:31"), note: "design cost rises 170->180 on Dec 1 PKT" },
  { id: "S7", kind: "sale", product: MM, qty: 2, price: 550, platform: "website", at: p("2025-12-01T00:10"), note: "00:10 PKT Dec 1" },
  { id: "S7d", kind: "status", of: "S7", status: "Delivered", at: p("2025-12-05T12:00") },
  { id: "S8", kind: "sale", product: WM, qty: 3, price: 600, platform: "daraz", at: p("2025-12-01T10:00") },
  { id: "S8r", kind: "status", of: "S8", status: "Return", at: p("2025-12-10T10:00"), condition: "Fine" },
  { id: "S9", kind: "sale", product: SM, qty: 2, price: 450, platform: "whatsapp", at: p("2025-12-05T10:00") },
  { id: "S9x", kind: "status", of: "S9", status: "Declined", at: p("2025-12-09T10:00") },
  { id: "S10", kind: "sale", product: MM, qty: 1, price: 500, platform: "daraz", at: p("2025-12-10T10:00") },
  { id: "S10b", kind: "status", of: "S10", status: "broken", at: p("2025-12-12T10:00") },
  { id: "S11", kind: "sale", product: MM, qty: 2, price: 550, platform: "website", at: p("2025-12-15T10:00"), note: "will be cancelled (no cancel status exists -> deleted)" },
  { id: "S11x", kind: "delSale", of: "S11", note: "cancellation workaround = delete" },
  { id: "B11", kind: "buy", product: MM, units: -2, cost: 120, at: p("2025-12-15T12:00"), note: "MANUAL ADJUSTMENT workaround: negative purchase (no adjustment feature, no reason field)" },
  { id: "S12", kind: "sale", product: SM, qty: 2, price: 450, platform: "daraz", at: p("2025-12-20T10:00") },
  { id: "S12r", kind: "status", of: "S12", status: "Reattempt-Delivered", at: p("2025-12-28T10:00"), damageCost: 100 },
  { id: "S13", kind: "sale", product: LONG, qty: 1, price: 1200, platform: "daraz", at: p("2025-12-21T18:00"), note: "long name; Daraz commission for an unlisted product" },
  { id: "S13d", kind: "status", of: "S13", status: "Delivered", at: p("2025-12-22T10:00") },
  { id: "B12", kind: "buy", product: DF, units: 40, cost: 8, at: p("2025-12-31T23:30"), note: "year end 23:30 PKT" },
  { id: "S14", kind: "sale", product: MM, qty: 1, price: 550, platform: "website", at: p("2025-12-31T23:30"), handleFee: 30, tax: 20, note: "year end 23:30 PKT" },
  { id: "S14d", kind: "status", of: "S14", status: "Delivered", at: p("2026-01-02T10:00") },
  { id: "B13", kind: "buy", product: MM, units: 15, cost: 130, at: p("2026-01-01T00:30"), note: "New Year 00:30 PKT (= Dec 31 19:30 UTC)" },
  { id: "S15", kind: "sale", product: WM, qty: 1, price: 600, platform: "daraz", at: p("2026-01-01T00:30") },
  { id: "S15d", kind: "status", of: "S15", status: "Delivered", at: p("2026-01-01T09:00") },
  { id: "B14", kind: "buy", product: SM, units: 10, cost: 85, at: p("2026-01-15T12:00") },
  { id: "W1", kind: "web", orderId: "web-order-1", products: [{ title: MM, quantity: 1, price: 550 }, { title: WM, quantity: 1, price: 600 }], at: p("2026-01-05T11:00"), note: "website order with 2 products" },
  { id: "W1dup", kind: "webDup", orderId: "web-order-1-dup", of: "W1", note: "duplicate website order event (second doc, same content)" },
  { id: "S16", kind: "sale", product: MM, qty: 30, price: 500, platform: "daraz", at: p("2026-01-10T10:00"), note: "OVERSELL: more than available" },
  { id: "S17", kind: "sale", product: SM, qty: 1, price: 450, platform: "daraz", at: p("2025-01-10T12:00"), note: "PREVIOUS January (2025) - must not merge with Jan 2026" },
  { id: "S17d", kind: "status", of: "S17", status: "Delivered", at: p("2025-01-12T12:00") },
  { id: "S18", kind: "dbl", product: MM, qty: 1, price: 550, platform: "website", at: p("2026-01-12T10:00"), note: "double click: same sale submitted twice at once" },
  { id: "S19", kind: "sale", product: SM, qty: 1, price: 450, platform: "self", at: p("2026-01-08T10:00") },
  { id: "S19r", kind: "status", of: "S19", status: "Return", at: p("2026-01-09T10:00"), condition: "Fine", note: "self-platform return" },
  { id: "M1", kind: "marketing", amount: 1000, at: p("2025-11-30T23:30") },
  { id: "M2", kind: "marketing", amount: 2000, at: p("2025-12-01T00:30") },
  { id: "M3", kind: "marketing", amount: 500, at: p("2026-01-10T10:00") },
  { id: "P1", kind: "payment", amount: 900, at: p("2025-11-30T23:30"), orderOf: ["S1"] },
  { id: "P2", kind: "payment", amount: 3000, at: p("2025-12-01T00:30"), orderOf: [] },
  { id: "D1", kind: "damag", damageCost: 200, at: p("2025-12-31T23:30") },
  { id: "B4del", kind: "delBuy", of: "B4", note: "purchase B4 deleted AFTER being used for costing/stock" },
];

// Fixed 'now' values for the preset-filter checks (Pakistan time)
export const NOWS = { jan20: p("2026-01-20T12:00"), jan1: p("2026-01-01T00:30") };

// Custom windows. from/to are Pakistan calendar days (inclusive) the owner means to pick.
export const WINDOWS = [
  ["Oct 2025", "2025-10-01", "2025-10-31"], ["Nov 2025", "2025-11-01", "2025-11-30"], ["Dec 2025", "2025-12-01", "2025-12-31"],
  ["Jan 2026", "2026-01-01", "2026-01-31"], ["Jan 2025 (prev year)", "2025-01-01", "2025-01-31"],
  ["Nov 1 -> Jan 31 (crosses year)", "2025-11-01", "2026-01-31"], ["Dec 31 -> Jan 1 (2 days)", "2025-12-31", "2026-01-01"],
  ["Nov 30 only", "2025-11-30", "2025-11-30"], ["Dec 1 only", "2025-12-01", "2025-12-01"], ["Year 2025", "2025-01-01", "2025-12-31"],
  ["Year 2026 (this year)", "2026-01-01", "2026-12-31"],
];
