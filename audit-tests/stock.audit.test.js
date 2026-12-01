// TRANSCRIPT of the stock formula in src/pages/Inventory/Inventory.jsx (stockSummary useMemo, ~lines 232-539).
// The app keeps this logic inside a React component so it cannot be imported; this is a faithful copy.
// If Inventory.jsx changes, re-sync. "BUG" tests state the expected-correct behaviour and fail today.
import { describe, it, expect } from "vitest";

const normalizeName = (s) => String(s || "").trim().toLowerCase();
const DISPATCH = ["In-Progress", "Return", "Delivered", "Reattempt-In-Progress", "Reattempt-Delivered", "Reattempt Returned", "Declined", "broken"];
const REATT = ["Reattempt-In-Progress", "Reattempt-Delivered", "Reattempt Returned"];

function stock(entries, sales) {
  const map = {};
  entries.forEach((i) => {
    const k = normalizeName(i.itemName);
    if (!k || k === "design cost") return;
    map[k] ??= { totalPurchased: 0, totalSold: 0, returnAdded: 0 };
    map[k].totalPurchased += Number(i.unitsPurchased || 0);
  });
  sales.forEach((s) => {
    const qty = parseInt(s.quantity, 10) || 0;
    if (!qty) return;
    const st = s.orderStatus || "";
    const re = REATT.includes(st);
    const dmg = s.damageCost != null && Number(s.damageCost) > 0;
    const tk = "thermocol sheet";
    map[tk] ??= { totalPurchased: 0, totalSold: 0, returnAdded: 0 };
    if (DISPATCH.includes(st)) map[tk].totalSold += re ? qty * 2 : qty;
    if ((st === "Return" || st === "Reattempt Returned") && s.productCondition === "Fine") map[tk].returnAdded += qty;
    if (DISPATCH.includes(st)) {
      const fk = qty <= 2 ? "single flyer" : "double flyer";
      map[fk] ??= { totalPurchased: 0, totalSold: 0, returnAdded: 0 };
      map[fk].totalSold += re ? 2 : 1;
    }
    const pk = normalizeName(s.productType);
    map[pk] ??= { totalPurchased: 0, totalSold: 0, returnAdded: 0 };
    if (DISPATCH.includes(st)) map[pk].totalSold += qty;
    if (re && dmg) map[pk].totalSold += qty;
  });
  return Object.fromEntries(Object.entries(map).map(([k, v]) => [k, v.totalPurchased - v.totalSold + v.returnAdded]));
}
const buy = (n, u) => ({ itemName: n, unitsPurchased: u });
const sale = (o) => ({ productType: "Magic Mug", quantity: 1, orderStatus: "Delivered", ...o });

describe("stock: available = purchased - sold + returnAdded", () => {
  it("delivered order deducts", () => expect(stock([buy("Magic Mug", 10)], [sale({})])["magic mug"]).toBe(9));
  it("order-confirm (production) does not deduct (no reservation concept)", () =>
    expect(stock([buy("Magic Mug", 1)], [sale({ orderStatus: "order-confirm" })])["magic mug"]).toBe(1));
  it("BUG: a returned mug in Fine condition is not put back (code adds 0)", () =>
    expect(stock([buy("Magic Mug", 10)], [sale({ orderStatus: "Return", productCondition: "Fine" })])["magic mug"]).toBe(10));
  it("BUG: 'Magic Mugs' (purchase) vs 'Magic Mug' (sale) become two stock lines", () => {
    const r = stock([buy("Magic Mugs", 10)], [sale({})]);
    expect(r["magic mug"] ?? 0).toBeGreaterThanOrEqual(0);
  });
  it("BUG: sale of a never-purchased product yields negative stock", () =>
    expect(stock([], [sale({ productType: "Window Mug" })])["window mug"]).toBeGreaterThanOrEqual(0));
  it("BUG: decimal quantity '2.5' is truncated to 2 by parseInt", () =>
    expect(stock([buy("Magic Mug", 10)], [sale({ quantity: "2.5" })])["magic mug"]).toBe(7.5));
  it("flyer rule: always 1 flyer per order, Single if qty<=2 (documenting)", () =>
    expect(stock([buy("Single Flyer", 5)], [sale({ quantity: 2 })])["single flyer"]).toBe(4));
  it("reattempt + damage deducts the product twice (documenting)", () =>
    expect(stock([buy("Magic Mug", 10)], [sale({ orderStatus: "Reattempt-Delivered", damageCost: 100 })])["magic mug"]).toBe(8));
  it("BUG if goods are physically back: 'Declined' is counted sold and never restocked", () =>
    expect(stock([buy("Magic Mug", 10)], [sale({ orderStatus: "Declined" })])["magic mug"]).toBe(10));
});
