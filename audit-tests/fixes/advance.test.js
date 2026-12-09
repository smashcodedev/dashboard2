// Advance money tests (pure): the advance lowers what is still to receive, never the profit.
import { describe, it, expect } from "vitest";
import { calculateSalesValues } from "../../src/pages/sales/AddSales/utils/calculateSalesValues.js";
import { calculateSalesValues as calculateEdited } from "../../src/pages/sales/utils/calculateFinancials.js";
import { transformCostingData } from "../../src/pages/sales/utils/transformCosting.js";
import { checkPaymentAgainstOrders } from "../../src/pages/Payments/utils/advanceCheck.js";

// costing: mug 400, design 100, both bought long before the sale
const P = (x) => new Date(x + ":00+05:00");
const buy = (id, price, product) => ({ id, product, cost: price, effectiveFrom: P("2025-01-01T09:00"), createdAt: P("2025-01-01T09:01") });
const cfg = transformCostingData([buy("m", 400, "Magic Mug"), buy("d", 100, "Design cost")]);
const sale = { quantity: 1, salesPrice: 1200, productType: "Magic Mug", platform: "whatsapp", date: new Date("2026-12-01T12:00:00+05:00"), handleFee: 0, freeShipping: 0, paymentFee: 0, tax: 0, additionalCost: 0, costingConfig: cfg, COSTING_CONFIG: cfg };

describe("advance on a new sale and an edited sale", () => {
  for (const [name, fn] of [["new sale", calculateSalesValues], ["edited sale", calculateEdited]]) {
    it(`${name}: order 1200, advance 500 -> to receive 700, total 1200, profit unchanged`, () => {
      const none = fn({ ...sale, advance: 0 });
      const adv = fn({ ...sale, advance: 500 });
      expect(none.paymentToReceive).toBe(1200);
      expect(adv.paymentToReceive).toBe(700);
      expect(adv.totalAmount).toBe(1200);
      expect(none.productCost).toBe(400); expect(none.designCost).toBe(100);
      expect(adv.netProfit).toBe(none.netProfit);
    });
  }
  it("a self sale: advance lowers what is to receive, profit unchanged", () => {
    const a = calculateSalesValues({ ...sale, platform: "self", isSelf: true, advance: 0 });
    const b = calculateSalesValues({ ...sale, platform: "self", isSelf: true, advance: 300 });
    expect(b.paymentToReceive).toBe(a.paymentToReceive - 300);
    expect(b.netProfit).toBe(a.netProfit);
  });
  it("no advance given = same as before", () => {
    expect(calculateSalesValues(sale).paymentToReceive).toBe(1200);
  });
});

describe("payment warning against the chosen orders", () => {
  const sales = [{ id: "s1", orderId: "ORD-1", paymentToReceive: 700, advance: 500 }, { id: "s2", orderId: "ORD-2", paymentToReceive: 300, advance: 0 }];
  it("1200 against the order that has only 700 left warns", () => {
    const c = checkPaymentAgainstOrders({ amount: 1200, selectedOrderIds: ["ORD-1"], sales });
    expect(c.tooMuch).toBe(true); expect(c.expected).toBe(700); expect(c.advance).toBe(500);
  });
  it("700 does not warn", () => {
    expect(checkPaymentAgainstOrders({ amount: 700, selectedOrderIds: ["ORD-1"], sales }).tooMuch).toBe(false);
  });
  it("two orders add up (1000), no orders selected never warns", () => {
    expect(checkPaymentAgainstOrders({ amount: 1000, selectedOrderIds: ["ORD-1", "ORD-2"], sales }).tooMuch).toBe(false);
    expect(checkPaymentAgainstOrders({ amount: 99999, selectedOrderIds: [], sales }).tooMuch).toBe(false);
  });
  it("orders are matched as text (a number order id still matches)", () => {
    expect(checkPaymentAgainstOrders({ amount: 5000, selectedOrderIds: [12], sales: [{ id: "x", orderId: "12", paymentToReceive: 100 }] }).tooMuch).toBe(true);
  });
});
