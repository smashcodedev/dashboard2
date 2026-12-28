// Step 8c emulator test: every stock-changing save writes its Stock History lines in the SAME save.
import { describe, it, expect, beforeAll, beforeEach } from "vitest";
import { connectFirestoreEmulator, Timestamp, collection, addDoc, getDocs, getDoc, doc } from "firebase/firestore";
import { db } from "../../src/firebase/firebase.js";
import { updateSaleSimple } from "../../src/api/Sales/updateSaleRecord.js";
import { deleteSale } from "../../src/api/Sales/deleteSales.js";
import { addInventory } from "../../src/api/Inventory/addInventory.js";
import { updateInventory } from "../../src/api/Inventory/updateInventory.js";
import { deleteInventoryItem } from "../../src/api/Inventory/deleteInventory.js";

const wipe = () => fetch(`http://127.0.0.1:${process.env.FS_PORT || 8080}/emulator/v1/projects/demo-audit/databases/(default)/documents`, { method: "DELETE" });
beforeAll(() => {
  connectFirestoreEmulator(db, "127.0.0.1", Number(process.env.FS_PORT || 8080));
});
const lines = async () => (await getDocs(collection(db, "stockMovements"))).docs.map((d) => d.data()).sort((a, b) => a.product.localeCompare(b.product));
const by = (ls) => Object.fromEntries(ls.map((l) => [l.product, l]));
let saleId;
beforeEach(async () => {
  await wipe();
  for (const [n, u] of [["Magic Mug", 20], ["Thermocol Sheet", 30], ["Single Flyer", 40]]) await addDoc(collection(db, "inventory"), { itemName: n, unitsPurchased: u, unitCost: 1, totalCost: u, date: Timestamp.now() });
  saleId = (await addDoc(collection(db, "sales"), { orderId: "FP-1", productType: "Magic Mug", quantity: 2, orderStatus: "Packed", platform: "whatsapp" })).id;
});

describe("automatic Stock History lines", () => {
  it("Packed -> In-Progress writes mug, Thermocol and flyer lines with right before/after, and the status", async () => {
    await updateSaleSimple({ saleId, orderStatus: "In-Progress" });
    const l = by(await lines());
    expect(l["Magic Mug"]).toMatchObject({ type: "sale", qtyChange: -2, before: 20, after: 18, orderId: "FP-1", userId: "u1", refId: saleId });
    expect(l["Thermocol Sheet"]).toMatchObject({ qtyChange: -2, before: 30, after: 28 });
    expect(l["Single Flyer"]).toMatchObject({ qtyChange: -1, before: 40, after: 39 });
    expect((await getDoc(doc(db, "sales", saleId))).data().orderStatus).toBe("In-Progress");
  });
  it("a change that does not move stock writes no lines (Packed -> Pasted)", async () => {
    await updateSaleSimple({ saleId, orderStatus: "Pasted" });
    expect(await lines()).toHaveLength(0);
  });
  it("deleting a sent sale puts the stock back (sale-delete) and removes the sale", async () => {
    await updateSaleSimple({ saleId, orderStatus: "Delivered" });
    await deleteSale({ saleId, reason: "Customer fake order" });
    const del = (await lines()).filter((x) => x.type === "sale-delete");
    expect(del).toHaveLength(3);
    expect(by(del)["Magic Mug"]).toMatchObject({ qtyChange: 2, before: 18, after: 20, reason: "Customer fake order" });
    expect((await getDoc(doc(db, "sales", saleId))).exists()).toBe(false);
  });
  it("deleting a never-sent sale writes no lines", async () => {
    await updateSaleSimple({ saleId, orderStatus: "order-confirm" }); // only promised, not printed
    await deleteSale(saleId);
    expect(await lines()).toHaveLength(0);
  });
  it("purchase add writes a purchase line; edit needs a reason and writes the difference; delete takes it out", async () => {
    const added = await addInventory({ itemName: "Magic Mug", unitsPurchased: 10, unitCost: 5, totalCost: 50, date: new Date() });
    let l = await lines();
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ type: "purchase", qtyChange: 10, before: 20, after: 30, refId: added.id });
    await expect(updateInventory({ id: added.id, itemName: "Magic Mug", unitsPurchased: 7, unitCost: 5, totalCost: 35 })).rejects.toThrow("reason");
    expect((await getDoc(doc(db, "inventory", added.id))).data().unitsPurchased).toBe(10); // nothing half-saved
    await updateInventory({ id: added.id, itemName: "Magic Mug", unitsPurchased: 7, unitCost: 5, totalCost: 35, reason: "Counted wrong" });
    expect((await lines()).find((x) => x.type === "purchase-edit")).toMatchObject({ qtyChange: -3, before: 30, after: 27, reason: "Counted wrong" });
    await deleteInventoryItem({ id: added.id, reason: "Entered twice" });
    expect((await lines()).find((x) => x.type === "purchase-delete")).toMatchObject({ qtyChange: -7, before: 27, after: 20 });
    expect((await getDoc(doc(db, "inventory", added.id))).exists()).toBe(false);
  });
  it("an edit that changes nothing about stock (price only) writes no line and needs no reason", async () => {
    const added = await addInventory({ itemName: "Magic Mug", unitsPurchased: 10, unitCost: 5, totalCost: 50, date: new Date() });
    await updateInventory({ id: added.id, itemName: "Magic Mug", unitsPurchased: 10, unitCost: 6, totalCost: 60 });
    expect(await lines()).toHaveLength(1);
  });
});
