import { describe, it, expect } from "vitest";
import { checkPaymentAgainstOrders } from "../../src/pages/Payments/utils/advanceCheck.js";

// Order of Rs 1,200 with Rs 500 advance: paymentToReceive is already 700.
const sales = [{ orderId: "O1", paymentToReceive: 700, advance: 500 }, { orderId: "O2", paymentToReceive: 300, advance: 0 }];

describe("payment vs order balance (advance double-count warning)", () => {
  it("exact courier amount is fine", () => {
    expect(checkPaymentAgainstOrders({ amount: 700, selectedOrderIds: ["O1"], sales }).tooMuch).toBe(false);
  });
  it("1,200 against an order with 500 advance warns", () => {
    const r = checkPaymentAgainstOrders({ amount: 1200, selectedOrderIds: ["O1"], sales });
    expect(r.tooMuch).toBe(true);
    expect(r.expected).toBe(700);
    expect(r.advance).toBe(500);
  });
  it("adds several orders, and no orders chosen never warns", () => {
    expect(checkPaymentAgainstOrders({ amount: 1000, selectedOrderIds: ["O1", "O2"], sales }).tooMuch).toBe(false);
    expect(checkPaymentAgainstOrders({ amount: 5000, selectedOrderIds: [], sales }).tooMuch).toBe(false);
  });
});
