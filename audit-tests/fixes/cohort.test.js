// Order cohort tests (pure): orders are grouped by the day they were placed, outcome = latest status.
import { describe, it, expect } from "vitest";
import { outcomeOf, orderDay, filterOrders, summarize, byDay } from "../../src/pages/Cohort/utils/cohort.js";

const P = (s) => new Date(s + ":00+05:00");
const mk = (n, status, day, extra = {}) => Array.from({ length: n }, (_, i) => ({ id: `${status}-${day}-${i}`, orderStatus: status, date: P(`${day}T${String(9 + (i % 12)).padStart(2, "0")}:00`), quantity: 1, salesPrice: 1000, totalAmount: 1000, productType: "Magic Mug", platform: "whatsapp", saleman: "Usama", ...extra }));

describe("outcomeOf", () => {
  it("groups every status; unknown counts as being made", () => {
    expect(["Delivered", "Reattempt-Delivered"].map(outcomeOf)).toEqual(["delivered", "delivered"]);
    expect(["Return", "Reattempt Returned", "broken", "Declined"].map(outcomeOf)).toEqual(["returned", "returned", "returned", "returned"]);
    expect(["In-Progress", "Reattempt-In-Progress"].map(outcomeOf)).toEqual(["inProgress", "inProgress"]);
    expect(["order-confirm", "Packed", "Printed", "something-new", undefined].map(outcomeOf).every((x) => x === "underProgress")).toBe(true);
  });
});

describe("cohort of 1 January: 20 orders = 15 delivered + 3 returned + 2 in progress", () => {
  const jan1 = [...mk(15, "Delivered", "2026-01-01"), ...mk(3, "Return", "2026-01-01"), ...mk(2, "In-Progress", "2026-01-01")];
  const others = [...mk(4, "Delivered", "2026-01-02"), ...mk(2, "Delivered", "2025-12-31")];
  const all = [...jan1, ...others];
  it("only the orders placed on 1 Jan are counted (2 Jan and 31 Dec are left out)", () => {
    const o = filterOrders(all, { from: "2026-01-01", to: "2026-01-01" });
    expect(o).toHaveLength(20);
    const s = summarize(o);
    expect(s).toMatchObject({ orders: 20, units: 20, value: 20000 });
    expect(s.delivered.orders).toBe(15); expect(s.returned.orders).toBe(3); expect(s.inProgress.orders).toBe(2); expect(s.underProgress.orders).toBe(0);
    expect(s.deliveryRate).toBeCloseTo(75); expect(s.returnRate).toBeCloseTo(15);
  });
  it("delivered later than the range still counts (the day is the ORDER day)", () => {
    const late = mk(1, "Delivered", "2026-01-01", { deliveredAt: P("2026-03-01T10:00") });
    expect(filterOrders(late, { from: "2026-01-01", to: "2026-01-01" })).toHaveLength(1);
  });
  it("delivered + returned + inProgress + underProgress = orders, also for units", () => {
    const mixed = [...mk(3, "Delivered", "2026-01-01", { quantity: 2 }), ...mk(2, "Packed", "2026-01-01", { quantity: 3 }), ...mk(1, "weird", "2026-01-01")];
    const s = summarize(mixed);
    expect(s.delivered.orders + s.returned.orders + s.inProgress.orders + s.underProgress.orders).toBe(s.orders);
    expect(s.delivered.units + s.returned.units + s.inProgress.units + s.underProgress.units).toBe(s.units);
  });
  it("byDay gives one row per order day, newest first", () => {
    expect(byDay(all).map((r) => r.day)).toEqual(["2026-01-02", "2026-01-01", "2025-12-31"]);
  });
});

describe("filters and edge cases", () => {
  const data = [...mk(2, "Delivered", "2026-01-05", { productType: "Magic Mug", platform: "daraz", saleman: "Mahir" }), ...mk(1, "Delivered", "2026-01-05", { productType: "Window Mug", platform: "website", saleman: "Usama" })];
  it("product, platform and manager filters ignore case", () => {
    expect(filterOrders(data, { product: "window mug" })).toHaveLength(1);
    expect(filterOrders(data, { platform: "DARAZ" })).toHaveLength(2);
    expect(filterOrders(data, { manager: "usama", platform: "all" })).toHaveLength(1);
  });
  it("an order with no date is left out when a range is set, kept otherwise", () => {
    const nd = [{ id: "n", orderStatus: "Delivered", quantity: 1, totalAmount: 500 }];
    expect(filterOrders(nd, { from: "2026-01-01" })).toHaveLength(0);
    expect(filterOrders(nd, {})).toHaveLength(1);
    expect(byDay(nd)).toHaveLength(0);
  });
  it("the day is the Pakistan day: 00:30 on 2 Jan in Pakistan is 2 Jan, not 1 Jan", () => {
    expect(orderDay({ date: P("2026-01-02T00:30") })).toBe("2026-01-02");
    expect(orderDay({ createdAt: P("2026-01-01T23:50") })).toBe("2026-01-01");
  });
  it("value falls back to quantity x price when there is no total; empty list gives zeros", () => {
    expect(summarize([{ quantity: 3, salesPrice: 400, orderStatus: "Delivered" }]).value).toBe(1200);
    expect(summarize([])).toMatchObject({ orders: 0, deliveryRate: 0, returnRate: 0 });
  });
});
