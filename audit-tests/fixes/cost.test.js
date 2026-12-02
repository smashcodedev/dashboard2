// Step 6 tests (pure): "Latest price". A sale uses the newest purchase made on or before it. Never random, never the older one.
import { describe, it, expect } from "vitest";
import { transformCostingData } from "../../src/pages/sales/utils/transformCosting.js";
import { transformCostingData as transformAddSales } from "../../src/pages/sales/AddSales/utils/transformCosting.js";
import { getCostingByDate } from "../../src/pages/sales/utils/getCostingByDate.js";
import { calculateSalesValues, getCostingWarnings } from "../../src/pages/sales/AddSales/utils/calculateSalesValues.js";
import { calculateSalesValues as calculateEdited } from "../../src/pages/sales/utils/calculateFinancials.js";

const P = (s) => new Date(s + ":00+05:00");
const buy = (id, price, at, created, product = "Magic Mug") => ({ id, product, cost: price, effectiveFrom: P(at), createdAt: P(created) });
const unit = (items, saleAt, product = "Magic Mug") => getCostingByDate(P(saleAt), transformCostingData(items)).products[product];

describe("same day, different times (9 AM Rs 200, 6 PM Rs 250)", () => {
  const morningFirst = [buy("a", 200, "2026-12-01T09:00", "2026-12-01T09:05"), buy("b", 250, "2026-12-01T18:00", "2026-12-01T18:05")];
  const eveningFirst = [morningFirst[1], morningFirst[0]]; // the list can arrive in any order
  it("the newest purchase wins, whatever order the list arrives in", () => {
    for (const items of [morningFirst, eveningFirst]) expect(unit(items, "2026-12-02T12:00")).toBe(250);
  });
  it("during the day: before 9 AM the first price is used, noon uses 200, evening uses 250", () => {
    expect(unit(morningFirst, "2026-12-01T07:00")).toBe(200);
    expect(unit(morningFirst, "2026-12-01T12:00")).toBe(200);
    expect(unit(morningFirst, "2026-12-01T22:00")).toBe(250);
  });
  it("prices swapped (9 AM Rs 250, 6 PM Rs 200): still the newest purchase, not the cheaper or the older", () => {
    const swapped = [buy("a", 250, "2026-12-01T09:00", "2026-12-01T09:05"), buy("b", 200, "2026-12-01T18:00", "2026-12-01T18:05")];
    expect(unit(swapped, "2026-12-02T12:00")).toBe(200);
    expect(unit([swapped[1], swapped[0]], "2026-12-02T12:00")).toBe(200);
  });
});

describe("same moment (date only, both at 12:00 AM): the one saved last wins, every time", () => {
  it("200 saved first, then 250 -> 250; 250 first, then 200 -> 200 (30 shuffles each)", () => {
    const a = buy("zzz", 200, "2026-12-01T00:00", "2026-12-01T10:00"), b = buy("aaa", 250, "2026-12-01T00:00", "2026-12-01T10:01");
    for (let i = 0; i < 30; i++) {
      expect(unit([a, b].sort(() => Math.random() - 0.5), "2026-12-02T12:00")).toBe(250);
      const c = { ...a, createdAt: P("2026-12-01T10:02") };
      expect(unit([c, b].sort(() => Math.random() - 0.5), "2026-12-02T12:00")).toBe(200);
    }
  });
  it("a sale with no time counts as the end of its day: it sees a purchase made later that day", () => {
    const items = [buy("a", 200, "2026-12-01T00:00", "2026-12-01T09:00"), buy("b", 250, "2026-12-01T18:00", "2026-12-01T18:05")];
    expect(unit(items, "2026-12-01T00:00")).toBe(250); // sale entered as date only (12:00 AM)
    expect(unit(items, "2026-11-30T00:00")).toBe(200); // the day before has no purchase yet: first price is used (earliest known)
  });
});

describe("around midnight (Pakistan days differ, UTC day is the same)", () => {
  it("11 PM 30 Nov = 200, 1 AM 1 Dec = 250 -> a sale on 2 Dec uses 250, in either order", () => {
    const a = buy("a", 200, "2026-11-30T23:00", "2026-11-30T23:05"), b = buy("b", 250, "2026-12-01T01:00", "2026-12-01T01:05");
    expect(unit([a, b], "2026-12-02T12:00")).toBe(250);
    expect(unit([b, a], "2026-12-02T12:00")).toBe(250);
  });
  it("a sale at 12:30 AM on 1 Dec uses the price bought at 11 PM the day before, not the 1 AM one", () => {
    const a = buy("a", 200, "2026-11-30T23:00", "2026-11-30T23:05"), b = buy("b", 250, "2026-12-01T01:00", "2026-12-01T01:05");
    expect(unit([a, b], "2026-12-01T00:30")).toBe(200);
  });
});

describe("design cost uses the same rule, and is the same on a new sale and an edited sale", () => {
  const items = [buy("d1", 170, "2025-10-31T09:00", "2025-10-31T09:01", "Design cost"), buy("d2", 180, "2025-12-01T00:31", "2025-12-01T00:32", "Design cost"), buy("m", 100, "2025-10-31T10:00", "2025-10-31T10:01")];
  const cfg = transformCostingData(items);
  const sale = { quantity: 2, salesPrice: 500, productType: "Magic Mug", platform: "whatsapp", handleFee: 0, freeShipping: 0, paymentFee: 0, tax: 0, additionalCost: 0, costingConfig: cfg, COSTING_CONFIG: cfg, userDesignCost: 0, isSelf: false, additionalCostUsed: 0 };
  it("00:10 on 1 Dec still pays 170; 12:00 on 1 Dec pays 180", () => {
    expect(calculateSalesValues({ ...sale, date: P("2025-12-01T00:10") }).designCost).toBe(340);
    expect(calculateSalesValues({ ...sale, date: P("2025-12-01T12:00") }).designCost).toBe(360);
  });
  it("new sale and edited sale give the same design cost", () => {
    const d = P("2025-12-01T12:00");
    expect(calculateEdited({ ...sale, date: d }).designCost).toBe(calculateSalesValues({ ...sale, date: d }).designCost);
  });
  it("with NO Design cost row at all: a new sale gets 0 and an edited sale gets the old hard-coded Rs 170 (kept as before, at your request); the warning before saving still shows", () => {
    const only = transformCostingData([items[2]]);
    expect(calculateSalesValues({ ...sale, costingConfig: only, date: P("2025-12-01T12:00") }).designCost).toBe(0);
    expect(calculateEdited({ ...sale, COSTING_CONFIG: only, date: P("2025-12-01T12:00") }).designCost).toBe(340);
  });
});

describe("messages before saving", () => {
  const cfg = transformCostingData([buy("d1", 170, "2025-10-31T09:00", "2025-10-31T09:01", "Design cost"), buy("m", 100, "2025-10-31T10:00", "2025-10-31T10:01")]);
  it("Daraz sale of a product with no commission rate", () => {
    const w = getCostingWarnings({ platform: "daraz", productType: "Photo Frame", date: P("2025-12-01T12:00"), costingConfig: cfg });
    expect(w.join(" ")).toContain('no Daraz commission rate for "Photo Frame"');
  });
  it("normal Daraz mug sale: no message", () => {
    expect(getCostingWarnings({ platform: "daraz", productType: "Magic Mug", date: P("2025-12-01T12:00"), costingConfig: cfg })).toEqual([]);
  });
  it("no Design cost row, or no purchase price for the product", () => {
    const none = transformCostingData([buy("m", 100, "2025-10-31T10:00", "2025-10-31T10:01")]);
    expect(getCostingWarnings({ platform: "whatsapp", productType: "Magic Mug", date: P("2025-12-01T12:00"), costingConfig: none }).join(" ")).toContain("No Design cost");
    expect(getCostingWarnings({ platform: "whatsapp", productType: "Window Mug", date: P("2025-12-01T12:00"), costingConfig: cfg }).join(" ")).toContain('No purchase price was found in Inventory for "Window Mug"');
  });
});

describe("one shared copy; purchases without a date are skipped instead of crashing", () => {
  it("both import paths give the same table", () => {
    const items = [buy("a", 200, "2026-12-01T09:00", "2026-12-01T09:05")];
    expect(transformAddSales(items)).toEqual(transformCostingData(items));
  });
  it("a purchase with no date or no name is ignored", () => {
    expect(transformCostingData([{ id: "x", product: "Magic Mug", cost: 100 }, { id: "y", cost: 100, effectiveFrom: P("2026-12-01T09:00") }])).toEqual([]);
  });
});
