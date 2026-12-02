// Step 12 tests (pure): what the dry run finds and the changes it would make.
import { describe, it, expect } from "vitest";
import { findDataProblems, buildChanges } from "../../src/pages/DataFix/dataFix.js";

const P = (s) => new Date(s + ":00+05:00");
const base = (o) => ({ id: "i" + Math.random(), orderId: "O" + Math.random().toString(36).slice(2, 6), productType: "Magic Mug", totalAmount: 1000, orderStatus: "Delivered", date: P("2026-11-01T10:00"), ...o });

describe("dry run", () => {
  it("finds number dates with their real date and total", () => {
    const ms = P("2026-11-24T14:44").getTime();
    const p = findDataProblems([base({ orderId: "FP1", date: ms, totalAmount: 1300 }), base({})]);
    expect(p.applicable.numberDates).toHaveLength(1);
    expect(p.applicable.numberDates[0]).toMatchObject({ orderId: "FP1", before: ms, afterText: "24 Nov 2026, 2:44 PM" });
    expect(p.totals.numberDates).toEqual([1, 1300]);
  });
  it('finds "WIndow Mug" and leaves correct names alone', () => {
    const p = findDataProblems([base({ productType: "WIndow Mug" }), base({ productType: "Window Mug" }), base({ productType: "Window  mug " })]);
    expect(p.applicable.names.map((r) => r.after)).toEqual(["Window Mug", "Window Mug"]);
  });
  it("reports delivered-before-ordered, long gaps and same-date, but never offers them as changes", () => {
    const p = findDataProblems([
      base({ orderId: "A", date: P("2026-11-10T10:00"), deliveredAt: P("2026-11-05T10:00") }),
      base({ orderId: "B", date: P("2026-01-01T10:00"), deliveredAt: P("2026-06-01T10:00") }),
      base({ orderId: "C", date: P("2026-11-10T10:00"), deliveredAt: P("2026-11-10T10:00") }),
      base({ orderId: "D", orderStatus: "Return", date: P("2026-11-10T10:00"), deliveredAt: P("2026-11-01T10:00") }),
    ]);
    expect(p.reports.deliveredBeforeOrdered.map((r) => r.orderId)).toEqual(["A"]);
    expect(p.reports.longGap.map((r) => r.orderId)).toEqual(["B"]);
    expect(p.reports.sameAsOrder.map((r) => r.orderId)).toEqual(["C"]);
    expect(buildChanges(p)).toEqual([]);
  });
  it("lists the old-formula sale by id only", () => {
    expect(findDataProblems([base({ orderId: "ORD-196", netProfit: -1226 })]).reports.oldFormula).toHaveLength(1);
  });
  it("changes: one entry per sale with new and old values; unticked groups are skipped", () => {
    const p = findDataProblems([base({ id: "x", orderId: "N", date: 1795513474000, productType: "WIndow Mug" })]);
    const c = buildChanges(p);
    expect(c).toHaveLength(1);
    expect(Object.keys(c[0].changes).sort()).toEqual(["date", "productType"]);
    expect(c[0].old).toEqual({ date: 1795513474000, productType: "WIndow Mug" });
    expect(buildChanges(p, { numberDates: false, names: true })[0].changes).toEqual({ productType: "Window Mug" });
    expect(buildChanges(p, {})).toEqual([]);
  });
  it("a clean database gives an empty dry run", () => {
    const p = findDataProblems([base({}), base({})]);
    expect(buildChanges(p)).toEqual([]);
  });
});
