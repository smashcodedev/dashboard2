// Step 9a tests: shelf / in production / free, return rules (Decision 2), unknown names, rate rows are not stock.
import { describe, it, expect } from "vitest";
import { computeStock, saleEffect, normalizeName } from "../../src/utils/stockModel.js";

const buy = (itemName, unitsPurchased) => ({ itemName, unitsPurchased });
const sale = (o) => ({ productType: "Magic Mug", quantity: 1, orderStatus: "Delivered", ...o });
const mug = (sales, n = 20) => computeStock([buy("Magic Mug", n)], sales)["magic mug"];

describe("on shelf / in production / free", () => {
  it("20 blank mugs, 5 printed orders and 5 confirmed ones: shelf 15, in production 5, free 10", () => {
    const sales = [...Array(5)].map(() => sale({ orderStatus: "Printed" })).concat([...Array(5)].map(() => sale({ orderStatus: "order-confirm" })));
    expect(mug(sales)).toMatchObject({ shelf: 15, inProduction: 5, promised: 5, free: 10, available: 20 });
  });
  it("Printed, Pasted and Packed all count as in production; In-Progress is sent", () => {
    const m = mug(["Printed", "Pasted", "Packed", "In-Progress"].map((orderStatus) => sale({ orderStatus })));
    expect(m).toMatchObject({ inProduction: 3, sold: 1, available: 19, shelf: 16 });
  });
  it("selling more than is free makes free negative (oversold)", () => {
    expect(mug([sale({ orderStatus: "order-confirm", quantity: 12 })], 10).free).toBe(-2);
  });
  it("a mug sent after printing is counted once (production turns into sent)", () => {
    expect(mug([sale({ orderStatus: "Printed" })]).shelf).toBe(19);
    expect(mug([sale({ orderStatus: "In-Progress" })]).shelf).toBe(19);
  });
  it("only the product itself is in production, not Thermocol or flyers", () => {
    const s = computeStock([buy("Magic Mug", 5), buy("Thermocol Sheet", 5)], [sale({ orderStatus: "Printed" })]);
    expect(s["thermocol sheet"].inProduction).toBe(0);
    expect(s["thermocol sheet"].available).toBe(5);
  });
});

describe("return rules (Decision 2)", () => {
  for (const orderStatus of ["Return", "Reattempt Returned", "Declined", "broken"]) {
    it(`Fine ${orderStatus}: Thermocol comes back; mug and flyer do not`, () => {
      const e = saleEffect(sale({ orderStatus, productCondition: "Fine", quantity: 2 }));
      const reattempt = orderStatus === "Reattempt Returned";
      expect(e["thermocol sheet"].change).toBe(reattempt ? -2 : 0); // sent (-2 or -4), back +2
      expect(e["magic mug"].change).toBe(-2);
    });
    it(`not-Fine ${orderStatus}: Thermocol does not come back`, () => {
      expect(saleEffect(sale({ orderStatus, productCondition: "Damaged" }))["thermocol sheet"].change).toBe(orderStatus === "Reattempt Returned" ? -2 : -1);
    });
  }
});

describe("names and rate rows", () => {
  it("names ignore capitals and extra spaces", () => {
    expect(normalizeName("  WIndow   Mug ")).toBe("window mug");
    const s = computeStock([buy("Window Mug", 10)], [sale({ productType: "WIndow Mug", orderStatus: "Delivered" })]);
    expect(Object.keys(s).filter((k) => k.includes("mug"))).toEqual(["window mug"]);
    expect(s["window mug"].available).toBe(9);
  });
  it("an unknown name still gets a row (never hidden), with no purchases", () => {
    const s = computeStock([buy("Magic Mug", 10)], [sale({ productType: "Magic Mugs", orderStatus: "Delivered", quantity: 2 })]);
    expect(s["magic mugs"]).toMatchObject({ purchased: 0, sold: 2, available: -2 });
  });
  it("Design cost and Daraz commission rows are not stock", () => {
    expect(computeStock([buy("Design cost", 1), buy("Daraz commission", 1), buy("Magic Mug", 3)], [])).toEqual({ "magic mug": expect.objectContaining({ purchased: 3 }) });
  });
});
