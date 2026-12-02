// Step 8 tests (pure): the stock rules, the lines a sale change produces, line checks, filters and the CSV.
import { describe, it, expect } from "vitest";
import { computeStock, saleEffect, movementsForSaleChange } from "../../src/utils/stockModel.js";
import { buildMovementLine } from "../../src/api/StockHistory/buildMovementLine.js";
import { filterMovements, sortNewestFirst } from "../../src/pages/StockHistory/utils/filterMovements.js";
import { movementsToCsv } from "../../src/pages/StockHistory/utils/exportCsv.js";

const P = (s) => new Date(s + ":00+05:00");
const buy = (itemName, unitsPurchased) => ({ itemName, unitsPurchased });
const sale = (o) => ({ productType: "Magic Mug", quantity: 1, orderStatus: "Delivered", ...o });
const avail = (purchases, sales) => Object.fromEntries(Object.entries(computeStock(purchases, sales)).map(([k, v]) => [k, v.available]));

describe("stock rules (the same as the Inventory page)", () => {
  it("a sent order takes the mug, one Thermocol sheet per mug and one flyer out", () => {
    const s = avail([buy("Magic Mug", 20), buy("Thermocol Sheet", 30), buy("Single Flyer", 40)], [sale({ quantity: 2 })]);
    expect(s).toEqual({ "magic mug": 18, "thermocol sheet": 28, "single flyer": 39 });
  });
  it("an order in production (not sent yet) takes nothing", () => {
    expect(avail([buy("Magic Mug", 20)], [sale({ orderStatus: "Printed" })])["magic mug"]).toBe(20);
  });
  it("3 or more mugs use a Double Flyer", () => expect(saleEffect(sale({ quantity: 3 }))["double flyer"].change).toBe(-1));
  it("a reattempt uses two Thermocol sheets and two flyers", () => {
    const e = saleEffect(sale({ orderStatus: "Reattempt-Delivered" }));
    expect(e["thermocol sheet"].change).toBe(-2); expect(e["single flyer"].change).toBe(-2);
  });
  it("reattempt with damage takes the mug twice", () => expect(saleEffect(sale({ orderStatus: "Reattempt-Delivered", damageCost: 100 }))["magic mug"].change).toBe(-2));
  it("a Fine returned parcel gives its Thermocol back; mugs and flyers do not come back", () => {
    const e = saleEffect(sale({ orderStatus: "Return", productCondition: "Fine", quantity: 2 }));
    expect(e["thermocol sheet"].change).toBe(0); // -2 sent, +2 back
    expect(e["magic mug"].change).toBe(-2); expect(e["single flyer"].change).toBe(-1);
  });
  it("Design cost rows are not stock", () => expect(computeStock([buy("Design cost", 1)], [])).toEqual({}));
});

describe("lines for a change to a sale", () => {
  const by = (lines) => Object.fromEntries(lines.map((l) => [l.product, l.qtyChange]));
  it("order moves from Packed to In-Progress: mug -1, Thermocol -1, flyer -1", () => {
    const l = movementsForSaleChange(sale({ orderStatus: "Packed" }), sale({ orderStatus: "In-Progress" }));
    expect(by(l)).toEqual({ "Magic Mug": -1, "Thermocol Sheet": -1, "Single Flyer": -1 });
    expect(l.every((x) => x.type === "sale")).toBe(true);
  });
  it("In-Progress to Delivered changes nothing (no lines)", () => expect(movementsForSaleChange(sale({ orderStatus: "In-Progress" }), sale({ orderStatus: "Delivered" }))).toEqual([]));
  it("In-Progress to Return (Fine): Thermocol comes back, type is return", () => {
    const l = movementsForSaleChange(sale({ orderStatus: "In-Progress" }), sale({ orderStatus: "Return", productCondition: "Fine" }));
    expect(by(l)).toEqual({ "Thermocol Sheet": 1 }); expect(l[0].type).toBe("return");
  });
  it("quantity edited on a sent order 2 -> 5: sale-edit lines", () => {
    const l = movementsForSaleChange(sale({ quantity: 2 }), sale({ quantity: 5 }));
    expect(by(l)).toEqual({ "Magic Mug": -3, "Thermocol Sheet": -3, "Double Flyer": -1, "Single Flyer": 1 });
    expect(l.every((x) => x.type === "sale-edit")).toBe(true);
  });
  it("deleting a sent sale puts everything back (sale-delete)", () => {
    const l = movementsForSaleChange(sale({ quantity: 2 }), null);
    expect(by(l)).toEqual({ "Magic Mug": 2, "Thermocol Sheet": 2, "Single Flyer": 1 }); expect(l.every((x) => x.type === "sale-delete")).toBe(true);
  });
  it("deleting a sale that was never sent changes nothing", () => expect(movementsForSaleChange(sale({ orderStatus: "order-confirm" }), null)).toEqual([]));
  it("the lines always add up to the change in the stock numbers", () => {
    const purchases = [buy("Magic Mug", 20), buy("Thermocol Sheet", 30), buy("Single Flyer", 40), buy("Double Flyer", 40)];
    const a = sale({ orderStatus: "Packed", quantity: 4 }), b = sale({ orderStatus: "Return", quantity: 4, productCondition: "Fine" });
    const before = avail(purchases, [a]), after = avail(purchases, [b]);
    movementsForSaleChange(a, b).forEach((l) => expect(after[l.product.toLowerCase()] - before[l.product.toLowerCase()]).toBe(l.qtyChange));
  });
});

describe("buildMovementLine", () => {
  const user = { uid: "u1", email: "a@x.com" };
  const ok = { user, type: "sale", product: "Magic Mug", qtyChange: -2, before: 20 };
  it("a normal line: after = before + change, with the person and server time", () => {
    const l = buildMovementLine(ok);
    expect(l).toMatchObject({ userId: "u1", userEmail: "a@x.com", type: "sale", product: "Magic Mug", qtyChange: -2, before: 20, after: 18 });
    expect(l.createdAt).toBeTruthy();
  });
  it("manual types need a reason of at least 3 letters", () => {
    for (const type of ["adjustment", "damage", "count", "correction", "cancel", "write-off", "purchase-edit", "purchase-delete", "sale-edit", "sale-delete"]) {
      expect(() => buildMovementLine({ ...ok, type })).toThrow("reason");
      expect(() => buildMovementLine({ ...ok, type, reason: "ab" })).toThrow("reason");
      expect(buildMovementLine({ ...ok, type, reason: "Broken in packing" }).reason).toBe("Broken in packing");
    }
  });
  it("refuses 0, decimals, a missing product or user, and numbers that do not add up", () => {
    expect(() => buildMovementLine({ ...ok, qtyChange: 0 })).toThrow("whole number");
    expect(() => buildMovementLine({ ...ok, qtyChange: 1.5 })).toThrow("whole number");
    expect(() => buildMovementLine({ ...ok, product: " " })).toThrow("product");
    expect(() => buildMovementLine({ ...ok, user: null })).toThrow("signed in");
    expect(() => buildMovementLine({ ...ok, after: 19 })).toThrow("add up".replace("add up", "after"));
  });
});

describe("filters, order and CSV", () => {
  const now = P("2026-12-01T16:00").getTime();
  const rows = [
    { id: "1", createdAt: P("2026-11-30T23:30"), userEmail: "ali@x.com", type: "purchase", product: "Magic Mug", qtyChange: 20, before: 0, after: 20, reason: "", orderId: "" },
    { id: "2", createdAt: P("2026-12-01T00:30"), userEmail: "sara@x.com", type: "damage", product: "Magic Mug", qtyChange: -2, before: 20, after: 18, reason: "Broken while packing", orderId: "" },
    { id: "3", createdAt: P("2026-12-01T10:00"), userEmail: "ali@x.com", type: "sale", product: "Window Mug", qtyChange: -3, before: 2, after: -1, reason: "", orderId: "FP-77" },
  ];
  it("periods use Pakistan days: 12:30 AM on 1 Dec is December, 11:30 PM on 30 Nov is November", () => {
    expect(filterMovements(rows, { range: "today" }, now).map((r) => r.id)).toEqual(["2", "3"]);
    expect(filterMovements(rows, { range: "lastMonth" }, now).map((r) => r.id)).toEqual(["1"]);
  });
  it("product, type, person, only negative, only manual, search", () => {
    expect(filterMovements(rows, { product: "magic mug" }, now)).toHaveLength(2);
    expect(filterMovements(rows, { type: "sale" }, now)[0].id).toBe("3");
    expect(filterMovements(rows, { person: "sara@x.com" }, now)[0].id).toBe("2");
    expect(filterMovements(rows, { onlyNegative: true }, now).map((r) => r.id)).toEqual(["3"]);
    expect(filterMovements(rows, { onlyManual: true }, now).map((r) => r.id)).toEqual(["2"]);
    expect(filterMovements(rows, { search: "fp-77" }, now).map((r) => r.id)).toEqual(["3"]);
    expect(filterMovements(rows, { search: "BROKEN" }, now).map((r) => r.id)).toEqual(["2"]);
  });
  it("newest first", () => expect(sortNewestFirst(rows).map((r) => r.id)).toEqual(["3", "2", "1"]));
  it("CSV: one header and one line per row, commas and quotes handled", () => {
    const csv = movementsToCsv([{ ...rows[1], reason: 'Broke, "two" mugs' }]);
    const lines = csv.replace("﻿", "").split("\r\n");
    expect(lines[0]).toBe("Date and time (Pakistan),Who,What happened,Product,Quantity change,Before,After,Reason,Order or record");
    expect(lines[1]).toBe('1 Dec 2026, 12:30 AM,sara@x.com,Damage,Magic Mug,-2,20,18,"Broke, ""two"" mugs",'.replace('1 Dec 2026, 12:30 AM', '"1 Dec 2026, 12:30 AM"'));
  });
});
