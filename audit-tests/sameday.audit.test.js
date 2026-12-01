// Emulator test (no real data): which price does a sale get when the same product is bought twice on 1 Dec 2026?
// Uses the app's real code: addInventory -> fetchInventory (newest first) -> transformCostingData -> calculateSalesValues (what Add Sales does).
import { it, beforeAll } from "vitest";
import { connectFirestoreEmulator } from "firebase/firestore";
import { db } from "../src/firebase/firebase.js";
import { addInventory } from "../src/api/Inventory/addInventory.js";
import { fetchInventory } from "../src/api/Inventory/getInventory.js";
import { transformCostingData } from "../src/pages/sales/AddSales/utils/transformCosting.js";
import { calculateSalesValues } from "../src/pages/sales/AddSales/utils/calculateSalesValues.js";

const P = (s) => new Date(s + ":00+05:00"); // Pakistan time
const wipe = () => fetch("http://127.0.0.1:8080/emulator/v1/projects/demo-audit/databases/(default)/documents", { method: "DELETE" });
const out = (s) => process.stdout.write(s + "\n");

async function unitCostFor(purchases, saleAt) {
  await wipe();
  for (const p of purchases) await addInventory({ itemName: "Magic Mug", unitsPurchased: 100, unitCost: p.price, totalCost: 100 * p.price, date: p.at });
  const inv = await fetchInventory();
  const cfg = transformCostingData(inv.map((i) => ({ product: i.itemName, cost: i.unitCost, effectiveFrom: i.date })));
  const r = calculateSalesValues({ quantity: 1, salesPrice: 1000, productType: "Magic Mug", platform: "whatsapp", date: saleAt, handleFee: 0, freeShipping: 0, paymentFee: 0, tax: 0, additionalCost: 0, costingConfig: cfg, userDesignCost: 0, isSelf: false, additionalCostUsed: 0 });
  return { cost: r.productCost, rowsInOrder: inv.map((i) => i.unitCost).join(",") };
}

it("which price wins", async () => {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  const SALE = P("2026-12-02T12:00");

  // 1) date only: both purchases saved at the same moment (date picker with no time = 00:00 Pakistan time)
  for (const [label, order] of [["200 entered first, then 250", [200, 250]], ["250 entered first, then 200", [250, 200]]]) {
    const wins = { 200: 0, 250: 0 };
    for (let i = 0; i < 25; i++) { const r = await unitCostFor(order.map((price) => ({ price, at: P("2026-12-01T00:00") })), SALE); wins[r.cost] = (wins[r.cost] || 0) + 1; }
    out(`DATE-ONLY (same moment)  ${label}: sale uses 200 in ${wins[200]} of 25 runs, 250 in ${wins[250]} of 25 runs`);
  }

  // 2) different times on the same Pakistan day
  const timed = [
    ["morning 9AM=200, evening 6PM=250, morning entered first", [{ price: 200, at: P("2026-12-01T09:00") }, { price: 250, at: P("2026-12-01T18:00") }]],
    ["morning 9AM=200, evening 6PM=250, evening entered first", [{ price: 250, at: P("2026-12-01T18:00") }, { price: 200, at: P("2026-12-01T09:00") }]],
    ["morning 9AM=250, evening 6PM=200, morning entered first (prices swapped)", [{ price: 250, at: P("2026-12-01T09:00") }, { price: 200, at: P("2026-12-01T18:00") }]],
    ["morning 9AM=250, evening 6PM=200, evening entered first (prices swapped)", [{ price: 200, at: P("2026-12-01T18:00") }, { price: 250, at: P("2026-12-01T09:00") }]],
  ];
  for (const [label, ps] of timed) {
    const a = await unitCostFor(ps, P("2026-12-01T07:00")), b = await unitCostFor(ps, P("2026-12-01T12:00")), c = await unitCostFor(ps, P("2026-12-01T22:00")), d = await unitCostFor(ps, SALE);
    out(`TIMED  ${label}: sale 1 Dec 7AM -> ${a.cost} | 1 Dec 12 noon -> ${b.cost} | 1 Dec 10PM -> ${c.cost} | 2 Dec -> ${d.cost}   (rows read newest-first: ${d.rowsInOrder})`);
  }

  // 3) around midnight: Pakistan days differ, but the app counts by UTC day
  const night = [
    ["11PM 30 Nov=200 and 1AM 1 Dec=250 (same UTC day), 200 entered first", [{ price: 200, at: P("2026-11-30T23:00") }, { price: 250, at: P("2026-12-01T01:00") }]],
    ["11PM 30 Nov=200 and 1AM 1 Dec=250 (same UTC day), 250 entered first", [{ price: 250, at: P("2026-12-01T01:00") }, { price: 200, at: P("2026-11-30T23:00") }]],
    ["10PM 30 Nov=200 and 6AM 1 Dec=250 (different UTC days), 200 entered first", [{ price: 200, at: P("2026-11-30T22:00") }, { price: 250, at: P("2026-12-01T06:00") }]],
    ["10PM 30 Nov=200 and 6AM 1 Dec=250 (different UTC days), 250 entered first", [{ price: 250, at: P("2026-12-01T06:00") }, { price: 200, at: P("2026-11-30T22:00") }]],
  ];
  for (const [label, ps] of night) { const d = await unitCostFor(ps, SALE); out(`NIGHT  ${label}: sale 2 Dec -> ${d.cost}`); }
  await wipe();
});
