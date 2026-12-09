import { describe, test, expect } from "vitest";
import { byDay, filterOrders, outcomeOf, summarize } from "../../src/pages/Cohort/utils/cohort";

// order dates are 12:00 Pakistan time (07:00 UTC) so they land on the intended Pakistan day in any computer time zone
const day = (d) => new Date(`2026-01-${String(d).padStart(2, "0")}T07:00:00Z`);
const sale = (id, d, status, extra = {}) => ({ id, date: day(d), orderStatus: status, quantity: 1, totalAmount: 1000, productType: "Mug", platform: "website", saleman: "Ali", ...extra });

describe("cohort report", () => {
  test("outcome from the latest status", () => {
    expect(outcomeOf("Delivered")).toBe("delivered");
    expect(outcomeOf("Reattempt-Delivered")).toBe("delivered");
    expect(outcomeOf("Return")).toBe("returned");
    expect(outcomeOf("Declined")).toBe("returned");
    expect(outcomeOf("In-Progress")).toBe("inProgress");
    expect(outcomeOf("Reattempt-In-Progress")).toBe("inProgress");
    expect(outcomeOf("order-confirm")).toBe("underProgress");
    expect(outcomeOf("Packed")).toBe("underProgress");
  });

  test("the 1 January example: 20 orders = 15 delivered + 3 returned + 2 pending, outcomes after the range still count", () => {
    const jan1 = [
      ...Array.from({ length: 15 }, (_, i) => sale(`d${i}`, 1, "Delivered", { deliveredAt: day(8) })),
      ...Array.from({ length: 3 }, (_, i) => sale(`r${i}`, 1, "Return", { returnedAt: day(9) })),
      ...Array.from({ length: 2 }, (_, i) => sale(`p${i}`, 1, "In-Progress")),
    ];
    const other = [sale("later", 2, "Delivered"), sale("earlier", 31, "Delivered", { date: new Date("2025-12-31T07:00:00Z") })];
    const orders = filterOrders([...jan1, ...other], { from: "2026-01-01", to: "2026-01-01" });
    expect(orders).toHaveLength(20);
    const t = summarize(orders);
    expect([t.orders, t.delivered.orders, t.returned.orders, t.inProgress.orders + t.underProgress.orders]).toEqual([20, 15, 3, 2]);
    expect(t.deliveryRate).toBeCloseTo(75);
    expect(t.returnRate).toBeCloseTo(15);
  });

  test("each order once, units and value add up", () => {
    const orders = [sale("a", 1, "Delivered", { quantity: 3, totalAmount: 3000 }), sale("b", 1, "Return", { quantity: 2, totalAmount: 2000 }), sale("c", 2, "Packed")];
    const t = summarize(orders);
    expect(t.orders).toBe(3);
    expect(t.units).toBe(6);
    expect(t.value).toBe(6000);
    expect(t.delivered.orders + t.returned.orders + t.inProgress.orders + t.underProgress.orders).toBe(t.orders);
    expect(t.delivered.units + t.returned.units + t.inProgress.units + t.underProgress.units).toBe(t.units);
    const rows = byDay(orders);
    expect(rows.map((r) => r.day)).toEqual(["2026-01-02", "2026-01-01"]);
    expect(rows.reduce((n, r) => n + r.orders, 0)).toBe(3);
  });

  test("filters: product, platform, manager; empty range gives zero rates", () => {
    const all = [sale("a", 1, "Delivered"), sale("b", 1, "Delivered", { productType: "Magic Mug" }), sale("c", 1, "Delivered", { platform: "daraz" }), sale("d", 1, "Delivered", { saleman: "Sara" })];
    expect(filterOrders(all, { product: "magic mug" })).toHaveLength(1);
    expect(filterOrders(all, { platform: "Daraz" })).toHaveLength(1);
    expect(filterOrders(all, { manager: "sara" })).toHaveLength(1);
    const none = summarize([]);
    expect(none.deliveryRate).toBe(0);
    expect(none.returnRate).toBe(0);
  });

  test("orders without a date are not placed in a date range", () => {
    expect(filterOrders([{ id: "x", orderStatus: "Delivered" }], { from: "2026-01-01", to: "2026-01-31" })).toHaveLength(0);
  });
});
