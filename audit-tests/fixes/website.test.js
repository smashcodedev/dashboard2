// Step 7 tests (pure): one sale per product of a website order, and the "possible duplicate" check.
import { describe, it, expect } from "vitest";
import { buildWebsiteSales } from "../../src/pages/Website/utils/buildWebsiteSales.js";
import { findPossibleDuplicate } from "../../src/pages/sales/utils/possibleDuplicate.js";
import { duplicateSaleId } from "../../src/api/Sales/addSales.js";
import { transformCostingData } from "../../src/pages/sales/utils/transformCosting.js";
import { calculateSalesValues } from "../../src/pages/sales/AddSales/utils/calculateSalesValues.js";

const P = (s) => new Date(s + ":00+05:00");
const buy = (id, product, cost, at) => ({ id, product, cost, effectiveFrom: P(at), createdAt: P(at) });
const cfg = transformCostingData([
  buy("m", "Magic Mug", 400, "2026-11-01T10:00"), buy("w", "Window Mug", 450, "2026-11-01T10:05"), buy("d", "Design cost", 170, "2026-11-01T10:10"),
]);

// the order from the plan: 2 Magic Mugs at Rs 1,200 and 1 Window Mug at Rs 1,500, courier Rs 200
const order = { id: "WEB1", products: [{ title: "Magic Mug", quantity: 2, price: 1200 }, { title: "Window Mug", quantity: 1, price: 1500 }] };
const firstValues = { quantity: 2, salesPrice: 1200, productType: "Magic Mug", platform: "website", date: P("2026-11-20T11:00"), handleFee: 0, freeShipping: 200, paymentFee: 0, tax: 0, additionalCost: 0, costingConfig: cfg, userDesignCost: 0, isSelf: false };
const first = { ...firstValues, customerName: "Ali", phone: "0300-1234567", city: "Lahore", email: "a@b.c", orderStatus: "order-confirm", paymentStatus: "Pending", websiteOrderid: "WEB1", ...calculateSalesValues(firstValues) };

describe("buildWebsiteSales", () => {
  const { lines, problems } = buildWebsiteSales({ first, order, costingConfig: cfg });
  it("creates one sale per product, same website order id, line 1 and 2", () => {
    expect(problems).toEqual([]);
    expect(lines.map((l) => [l.productType, l.quantity, l.salesPrice, l.websiteOrderid, l.websiteLine, l.websiteLines])).toEqual([
      ["Magic Mug", 2, 1200, "WEB1", 1, 2], ["Window Mug", 1, 1500, "WEB1", 2, 2],
    ]);
  });
  it("the money adds up to the whole order: Rs 2,400 + Rs 1,500 = Rs 3,900", () => {
    expect(lines.map((l) => l.totalAmount)).toEqual([2400, 1500]);
    expect(lines.reduce((t, l) => t + l.totalAmount, 0)).toBe(3900);
  });
  it("the courier charge is on line 1 only (not counted twice); line 2 has its own cost and design cost", () => {
    expect(lines[0].freeShipping).toBe(200); expect(lines[1].freeShipping).toBe(0);
    expect(lines[1]).toMatchObject({ productCost: 450, designCost: 170, paymentToReceive: 1500, netProfit: 1500 - 450 - 170 });
  });
  it("line 2 takes the customer, date and status from line 1", () => {
    expect(lines[1]).toMatchObject({ customerName: "Ali", phone: "0300-1234567", platform: "website", orderStatus: "order-confirm", paymentStatus: "Pending" });
    expect(lines[1].date).toEqual(first.date);
  });
  it("an order with one product stays one sale; an unknown title is reported", () => {
    expect(buildWebsiteSales({ first, order: { id: "WEB2", products: [order.products[0]] }, costingConfig: cfg }).lines).toHaveLength(1);
    const r = buildWebsiteSales({ first, order: { id: "WEB3", products: [order.products[0], { title: "Magic Mugs", quantity: 1, price: 500 }] }, costingConfig: cfg });
    expect(r.problems.join()).toContain('"Magic Mugs" is not a known product');
    expect(r.lines).toHaveLength(1);
  });
});

describe("fixed ids that make a second save impossible", () => {
  it("a website order line: web-<order id>-<line>", () => expect(duplicateSaleId({ websiteOrderid: "WEB1", websiteLine: 2 })).toBe("web-WEB1-2"));
  it("a dashboard sale: same order id + product + quantity + price gives the same id; any difference gives another", () => {
    const a = { orderId: "FP-1", productType: "Magic Mug", quantity: 1, salesPrice: 1200 };
    expect(duplicateSaleId(a)).toBe(duplicateSaleId({ ...a }));
    expect(duplicateSaleId({ ...a, salesPrice: 1100 })).not.toBe(duplicateSaleId(a));
    expect(duplicateSaleId({ ...a, productType: "Window Mug" })).not.toBe(duplicateSaleId(a));
    expect(duplicateSaleId({ ...a, quantity: 2 })).not.toBe(duplicateSaleId(a));
  });
  it("no order id: nothing to build an id from (random id as before)", () => expect(duplicateSaleId({ productType: "Magic Mug" })).toBe(null));
});

describe("findPossibleDuplicate", () => {
  const existing = [{ id: "s1", phone: "03001234567", productType: "Magic Mug", totalAmount: 2400, createdAt: P("2026-12-01T10:00"), date: P("2026-11-20T11:00"), websiteOrderid: "WEB1" }];
  const mine = { phone: "0300 1234567", productType: "magic mug", totalAmount: 2400, date: P("2026-11-20T11:03"), websiteOrderid: "WEB1-DUP" };
  it("website: same phone, product, amount and an order date within 10 minutes", () => {
    expect(findPossibleDuplicate(mine, existing, { by: "date" })?.id).toBe("s1");
    expect(findPossibleDuplicate({ ...mine, date: P("2026-11-20T11:30") }, existing, { by: "date" })).toBe(null);
    expect(findPossibleDuplicate({ ...mine, totalAmount: 2500 }, existing, { by: "date" })).toBe(null);
  });
  it("the same website order is not its own duplicate", () => expect(findPossibleDuplicate({ ...mine, websiteOrderid: "WEB1" }, existing, { by: "date" })).toBe(null));
  it("dashboard: another sale saved in the last 10 minutes", () => {
    const now = P("2026-12-01T10:05").getTime();
    expect(findPossibleDuplicate({ phone: "03001234567", productType: "Magic Mug", totalAmount: 2400 }, existing, { by: "created", now })?.id).toBe("s1");
    expect(findPossibleDuplicate({ phone: "03001234567", productType: "Magic Mug", totalAmount: 2400 }, existing, { by: "created", now: P("2026-12-01T11:00").getTime() })).toBe(null);
  });
  it("no phone: no check", () => expect(findPossibleDuplicate({ productType: "Magic Mug", totalAmount: 2400 }, existing, { by: "created", now: P("2026-12-01T10:05").getTime() })).toBe(null));
});
