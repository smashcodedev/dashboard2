// Emulator test: is a sale's cost saved at sale time, and does editing ANY field of an old sale re-price it?
// Run: npm run test:emu-recalc   (emulator, project demo-audit, no real data)
import { describe, it, expect, beforeAll } from "vitest";
import { connectFirestoreEmulator } from "firebase/firestore";
import { db } from "../src/firebase/firebase.js";
import { addInventory } from "../src/api/Inventory/addInventory.js";
import { updateInventory } from "../src/api/Inventory/updateInventory.js";
import { fetchInventory } from "../src/api/Inventory/getInventory.js";
import { addSalesRecord } from "../src/api/Sales/addSales.js";
import { updateSalesRecord } from "../src/api/Sales/updateSales.js";
import { updateSaleSimple } from "../src/api/Sales/updateSaleRecord.js";
import { fetchSales } from "../src/api/Sales/getSales.js";
import { transformCostingData } from "../src/pages/sales/utils/transformCosting.js";
import { calculateSalesValues } from "../src/pages/sales/AddSales/utils/calculateSalesValues.js";

const cfg = async () => transformCostingData((await fetchInventory()).map((i) => ({ product: i.itemName, cost: i.unitCost, effectiveFrom: i.date })));
const sale = async (id) => (await fetchSales()).find((s) => s.id === id);

describe("sale cost: saved once, re-priced on edit", () => {
  beforeAll(() => { connectFirestoreEmulator(db, "127.0.0.1", 8080); });
  it("walks through the purchase-price-correction story", async () => {
    const d1 = new Date("2026-11-01T10:00:00+05:00"), d2 = new Date("2026-11-10T12:00:00+05:00");
    const buy = await addInventory({ itemName: "Magic Mug", unitsPurchased: 100, unitCost: 200, totalCost: 20000, date: d1 });
    await addInventory({ itemName: "Design cost", unitsPurchased: 1, unitCost: 170, totalCost: 170, date: d1 });
    const c = calculateSalesValues({ quantity: 10, salesPrice: 600, productType: "Magic Mug", platform: "whatsapp", date: d2, handleFee: 0, freeShipping: 0, paymentFee: 0, tax: 0, additionalCost: 0, costingConfig: await cfg(), userDesignCost: 0, isSelf: false, additionalCostUsed: 0 });
    const s = await addSalesRecord({ platform: "whatsapp", productType: "Magic Mug", quantity: 10, salesPrice: 600, date: d2, orderStatus: "order-confirm", paymentStatus: "Pending", ...c });
    expect((await sale(s.id)).productCost).toBe(2000); // saved at sale time
    // purchase price corrected from 200 to 220
    await updateInventory({ id: buy.id, itemName: "Magic Mug", unitsPurchased: 100, unitCost: 220, totalCost: 22000, date: d1 });
    expect((await sale(s.id)).productCost).toBe(2000); // NOT recalculated just because inventory changed
    // a status click (simple update) does not recalculate either
    await updateSaleSimple({ saleId: s.id, orderStatus: "In-Progress", inProgressAt: new Date() });
    expect((await sale(s.id)).productCost).toBe(2000);
    // editing an unrelated field in the sale window (customer name) re-prices the whole sale from today's inventory
    await updateSalesRecord({ saleId: s.id, COSTING_CONFIG: await cfg(), customerName: "Changed name only" });
    const after = await sale(s.id);
    process.stdout.write(`AFTER NAME EDIT: productCost=${after.productCost} designCost=${after.designCost} netProfit=${after.netProfit}\n`);
    expect(after.productCost).toBe(2200); // this documents the loophole: expected 2000 if nothing about cost was edited
  });
});
