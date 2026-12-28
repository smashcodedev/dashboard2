// EVERY write path of the app, run as a signed-in admin against the real firestore.rules.
// Each action must save, leave exactly one trace line, and its "Effect" numbers must equal
// the app's totals worked out from the whole database before and after.
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, connectFirestoreEmulator, doc, getDocs, setDoc, Timestamp } from "firebase/firestore";

vi.mock("../../src/firebase/firebase.js", async (orig) => ({ ...(await orig()), auth: { currentUser: { uid: "boss", email: "boss@x.test" } } }));

import { db } from "../../src/firebase/firebase.js";
import { queryClient } from "../../src/queryClient.js";
import { addSalesRecord } from "../../src/api/Sales/addSales.js";
import { addWebsiteSales } from "../../src/api/Sales/addWebsiteSales.js";
import { deleteSale } from "../../src/api/Sales/deleteSales.js";
import { updateSaleSimple } from "../../src/api/Sales/updateSaleRecord.js";
import { fixSalesRecords, updateSalesRecord } from "../../src/api/Sales/updateSales.js";
import { addInventory } from "../../src/api/Inventory/addInventory.js";
import { updateInventory } from "../../src/api/Inventory/updateInventory.js";
import { deleteInventoryItem } from "../../src/api/Inventory/deleteInventory.js";
import { addStockMovements } from "../../src/api/StockHistory/addStockMovements.js";
import { buildMovementLine } from "../../src/api/StockHistory/buildMovementLine.js";
import { addMarketing } from "../../src/api/Marketing/addMarketing.js";
import { updateMarketing } from "../../src/api/Marketing/updateMarketing.js";
import { deleteMarketing } from "../../src/api/Marketing/deleteMarketing.js";
import { tagSalesWithAd } from "../../src/api/Marketing/tagSalesWithAd.js";
import { addPayment } from "../../src/api/Payments/addPayments.js";
import { updatePayment } from "../../src/api/Payments/updatePayments.js";
import { deletePayments } from "../../src/api/Payments/deletePayment.js";
import { addDamag } from "../../src/api/Damag/addDamag.js";
import { updateDamag } from "../../src/api/Damag/updateDamag.js";
import { deleteDamag } from "../../src/api/Damag/delDamag.js";
import { addThing } from "../../src/api/things/addThing.js";
import { updateThing } from "../../src/api/things/updateThing.js";
import { deleteThings } from "../../src/api/things/deleteThings.js";
import { addAssests } from "../../src/api/Assests/addAssests.js";
import { updateAssests } from "../../src/api/Assests/updateAssests.js";
import { deleteAssests } from "../../src/api/Assests/delAssests.js";
import { addCosting } from "../../src/api/Costing/addCosting.js";
import { updateWebsiteOrder } from "../../src/api/website/editWebsiteOrder.js";
import { applyFixes, restoreFixes } from "../../src/pages/DataFix/applyFixes.js";
import { tracedBulk } from "../../src/api/trace/tracedWrite.js";
import { makeSuperAdmin, setUserRole } from "../../src/api/Users/users.js";
import { logSignIn } from "../../src/api/trace/accountTrace.js";
import { filterOverviewData } from "../../src/pages/Overview/utils/OverviewFilteredData.js";
import { calculateOverviewSummary } from "../../src/pages/Overview/utils/overviewCalc.js";
import { computeStock } from "../../src/utils/stockModel.js";

let env;
const PORT = Number(process.env.FS_PORT || 8080);
const SECRET = "test-only-password-123";
const rules = fs.readFileSync(path.resolve(import.meta.dirname, "../../firestore.rules"), "utf8");
const LISTS = ["sales", "payments", "marketing", "damag", "inventory", "things"];
const seed = (fn) => env.withSecurityRulesDisabled((c) => fn(c.firestore()));
const readAll = async (name) => {
  let out;
  await seed(async (s) => { out = (await getDocs(collection(s, name))).docs.map((d) => ({ ...d.data(), id: d.id })); });
  return out;
};
const lists = async () => Object.fromEntries(await Promise.all(LISTS.map(async (n) => [n, await readAll(n)])));

const totals = (l) => {
  const data = filterOverviewData({ Sales: l.sales, Payments: l.payments, Marketing: l.marketing, Damag: l.damag });
  const { summary, totalToReceive, totalReceived } = calculateOverviewSummary(data, { showMarketing: true, showDamage: true });
  return { "Net Profit/Loss": summary.netProfit, "Total Sales": summary.totalSalesDates, "To Receive": totalToReceive, Received: totalReceived, "Advertisement Expense": summary.advertisement, "Damage Cost": summary.damagCost };
};

/** Runs one action, returns its trace lines, and checks every measured number. */
const traced = async (action, expected = 1) => {
  const before = await lists();
  LISTS.forEach((n) => queryClient.setQueryData([n], before[n]));
  const old = new Set((await readAll("trace")).map((l) => l.id));
  await action();
  const after = await lists();
  const added = (await readAll("trace")).filter((l) => !old.has(l.id));
  expect(added).toHaveLength(expected);
  if (expected === 1) {
    const [line] = added;
    expect(line.uid).toBe("boss");
    expect(line.effect.notMeasured).toEqual([]);
    const b = totals(before), a = totals(after);
    for (const [stat, value] of Object.entries(b)) {
      const item = line.effect.items.find((i) => i.tab === "Overview" && i.stat === stat);
      const diff = Math.round((a[stat] - value) * 100) / 100;
      expect(item?.change ?? 0, `${line.label}: ${stat}`).toBeCloseTo(diff, 2);
      if (item) expect(item.after, `${line.label}: ${stat} total`).toBeCloseTo(a[stat], 2);
    }
    const sb = computeStock(before.inventory, before.sales), sa = computeStock(after.inventory, after.sales);
    for (const item of line.effect.items.filter((i) => i.tab === "Inventory" && i.stat !== "Total stock cost")) {
      const key = item.stat.replace(/ stock$/, "").toLowerCase();
      expect(item.change, `${line.label}: ${item.stat}`).toBe((sa[key]?.available || 0) - (sb[key]?.available || 0));
    }
  }
  return added;
};

const sale = (over = {}) => ({
  orderId: "A-1", trackingId: "TRK1", productType: "Magic Mug", quantity: 2, salesPrice: 1200, totalAmount: 2400,
  productCost: 600, designCost: 120, paymentToReceive: 2300, netProfit: 1500, orderStatus: "order-confirm", platform: "Website",
  date: Timestamp.fromDate(new Date("2026-12-01T10:00:00Z")), ...over,
});

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: "demo-audit", firestore: { rules, host: "127.0.0.1", port: PORT } });
  connectFirestoreEmulator(db, "127.0.0.1", PORT, { mockUserToken: { sub: "boss", email: "boss@x.test" } });
});
afterAll(async () => { await env.cleanup(); });
beforeEach(async () => {
  queryClient.clear();
  await env.clearFirestore();
  await seed(async (s) => {
    for (const [uid, role] of [["boss", "admin"], ["boss2", "admin"], ["vic", "visitor"]]) await setDoc(doc(s, "users", uid), { uid, email: `${uid}@x.test`, role });
    await setDoc(doc(s, "secrets/superAdmin"), { password: SECRET });
    await setDoc(doc(s, "inventory/i1"), { itemName: "Magic Mug", unitsPurchased: 100, unitCost: 300, totalCost: 30000 });
  });
});

describe("every write path saves against the real rules", () => {
  it("sales: add, inline status change, money edit, delete, add the same again and delete again", async () => {
    let id;
    await traced(async () => { ({ id } = await addSalesRecord(sale())); });
    await expect(addSalesRecord(sale())).rejects.toThrow(/already exists/);
    await traced(() => updateSaleSimple({ saleId: id, orderStatus: "Delivered", deliveredAt: Timestamp.now() }));
    expect(await readAll("orderStatusHistory")).toHaveLength(1);
    await traced(() => updateSalesRecord({ saleId: id, salesPrice: 1500, COSTING_CONFIG: [], keepCost: true }));
    await traced(() => deleteSale({ saleId: id, reason: "test" }));
    await traced(async () => { ({ id } = await addSalesRecord(sale())); });
    const [line] = await traced(() => deleteSale({ saleId: id, reason: "test" }));
    expect(line.action).toBe("delete");
    expect(await readAll("sales")).toHaveLength(0);
  });

  it("website orders: add all lines once, edit the order", async () => {
    await seed((s) => setDoc(doc(s, "ordersFromWebsite/w1"), { products: [{ title: "Magic Mug" }] }));
    const lines = [1, 2].map((n) => sale({ orderId: "W-1", websiteOrderid: "w1", websiteLine: n }));
    const [line] = await traced(() => addWebsiteSales(lines));
    expect(line.count).toBe(2);
    await expect(addWebsiteSales(lines)).rejects.toThrow(/already added/);
    await traced(() => updateWebsiteOrder({ id: "w1", active: true }));
  });

  it("payments: add, edit and delete move the linked sales in the same save", async () => {
    await seed(async (s) => {
      for (const n of ["s1", "s2"]) await setDoc(doc(s, "sales", n), sale({ orderStatus: "Delivered", paymentStatus: "Pending" }));
    });
    let id;
    await traced(async () => { ({ id } = await addPayment({ amount: 2300, orderIds: ["s1"], source: "Bank" })); });
    const status = async () => (await readAll("sales")).map((x) => x.paymentStatus).sort().join(",");
    expect(await status()).toBe("Pending,Received");
    await traced(() => updatePayment({ paymentId: id, updatedData: { amount: 4600, orderIds: ["s2"] }, previousOrderIds: ["s1"] }));
    expect(await status()).toBe("Pending,Received");
    await traced(() => deletePayments(id));
    expect(await status()).toBe("Pending,Pending");
  });

  it("one payment linked to 200 orders", async () => {
    const ids = Array.from({ length: 200 }, (_, i) => `p${i}`);
    await seed(async (s) => { await Promise.all(ids.map((n) => setDoc(doc(s, "sales", n), sale({ orderStatus: "Delivered" })))); });
    let id;
    await traced(async () => { ({ id } = await addPayment({ amount: 1, orderIds: ids })); });
    await traced(() => deletePayments(id));
  });

  it("inventory and stock history", async () => {
    let id;
    await traced(async () => { ({ id } = await addInventory({ itemName: "Flyer", unitsPurchased: 10, unitCost: 5, totalCost: 50, date: "2026-12-01" })); });
    await traced(() => updateInventory({ id, itemName: "Flyer", unitsPurchased: 12, unitCost: 5, totalCost: 60, reason: "recount" }));
    await traced(() => deleteInventoryItem({ id, reason: "wrong" }));
    const user = { uid: "boss", email: "boss@x.test" };
    await traced(() => addStockMovements([buildMovementLine({ user, type: "damage", product: "Magic Mug", qtyChange: -1, before: 100, reason: "broken" })]));
    expect((await readAll("stockMovements")).length).toBe(4);
  });

  it("marketing: add, edit, tag sales, delete", async () => {
    await seed((s) => setDoc(doc(s, "sales/s1"), sale()));
    let id;
    await traced(async () => { ({ id } = await addMarketing({ expenseType: "Other", adId: "AD1", amount: 500, date: new Date("2026-12-01"), startDate: new Date("2026-12-01"), endDate: new Date("2026-12-02") })); });
    await traced(() => updateMarketing({ id, expenseType: "Other", adId: "AD1", amount: 700, date: new Date("2026-12-01") }));
    await traced(() => tagSalesWithAd({ ad: { adId: "AD1", amount: 700, expenseType: "Other", startDate: new Date("2026-11-01"), endDate: new Date("2026-12-30") } }));
    await traced(() => deleteMarketing(id));
  });

  it("damage, sub-inventory, assets and costing", async () => {
    for (const [add, update, remove] of [[addDamag, updateDamag, deleteDamag], [addThing, updateThing, deleteThings], [addAssests, updateAssests, deleteAssests]]) {
      let id;
      await traced(async () => { ({ id } = await add({ itemName: "Tape", productType: "Magic Mug", quantity: 1, damageCost: 50, unitsPurchased: 5, unitCost: 10 })); });
      await traced(() => update(id, { quantity: 2, damageCost: 80, unitsPurchased: 6 }));
      await traced(() => remove(id));
    }
    vi.stubGlobal("alert", () => {});
    await traced(() => addCosting({ effectiveFrom: "2026-12-01", productName: "Magic Mug", cost: 300 }));
  });

  it("bulk tools: repair fix all, data fix and undo, upload of more than 450 records", async () => {
    await seed(async (s) => { for (const n of ["s1", "s2"]) await setDoc(doc(s, "sales", n), sale()); });
    await traced(() => fixSalesRecords([{ saleId: "s1", salesPrice: 1300 }, { saleId: "s2", salesPrice: 1400 }], []));
    let restore;
    await traced(async () => { ({ restore } = await applyFixes([{ id: "s1", changes: { totalAmount: 9000 }, old: { totalAmount: 2400 } }])); });
    await traced(() => restoreFixes(restore));
    const items = Array.from({ length: 1000 }, (_, i) => ({ data: { amount: 1, source: `row ${i}` } }));
    const added = await traced(() => tracedBulk({ tab: "Upload", action: "add", collection: "marketing", items, label: (n) => `Upload: ${n}` }), 3);
    expect(added.map((l) => l.count).sort((a, b) => a - b)).toEqual([100, 450, 450]);
    expect(await readAll("marketing")).toHaveLength(1000);
  });

  it("roles: approve, demote, super admin with the password, sign-in; the password appears nowhere", async () => {
    await traced(() => setUserRole({ uid: "vic", role: "admin" }));
    await traced(() => setUserRole({ uid: "vic", role: "visitor" }));
    await expect(setUserRole({ uid: "boss", role: "visitor" })).rejects.toThrow(/own role/);
    await expect(makeSuperAdmin({ uid: "boss", password: "wrong-password" })).rejects.toThrow(/permission|PERMISSION/i);
    await makeSuperAdmin({ uid: "boss", password: SECRET });
    await logSignIn({ uid: "boss", email: "boss@x.test" });
    const saved = JSON.stringify([await readAll("trace"), await readAll("users"), await readAll("superProofs")]);
    expect(saved).not.toContain(SECRET);
    expect(saved).toContain("super-admin");
    expect((await readAll("trace")).some((l) => l.action === "sign-in")).toBe(true);
  });
});
