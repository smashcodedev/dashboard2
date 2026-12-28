// Part B emulator test: every order status change adds one add-only history row in the same save as the sale.
import { describe, it, expect, beforeAll, beforeEach } from "vitest";
import { connectFirestoreEmulator, collection, addDoc, getDocs, getDoc, doc } from "firebase/firestore";
import { db } from "../../src/firebase/firebase.js";
import { updateSaleSimple } from "../../src/api/Sales/updateSaleRecord.js";
import { fetchStatusHistory } from "../../src/api/Sales/statusHistory.js";

const wipe = () => fetch(`http://127.0.0.1:${process.env.FS_PORT || 8080}/emulator/v1/projects/demo-audit/databases/(default)/documents`, { method: "DELETE" });
beforeAll(() => { connectFirestoreEmulator(db, "127.0.0.1", Number(process.env.FS_PORT || 8080)); });
let saleId;
beforeEach(async () => {
  await wipe();
  for (const [n, u] of [["Magic Mug", 20], ["Thermocol Sheet", 30], ["Single Flyer", 40]]) await addDoc(collection(db, "inventory"), { itemName: n, unitsPurchased: u, unitCost: 1, totalCost: u, date: new Date(2026, 0, 1) });
  saleId = (await addDoc(collection(db, "sales"), { orderId: "FP-1", trackingId: "T-9", productType: "Magic Mug", quantity: 2, orderStatus: "Packed", platform: "whatsapp" })).id;
});
const rows = async () => (await getDocs(collection(db, "orderStatusHistory"))).docs.map((d) => d.data());

describe("order status history", () => {
  it("a status change writes one row: order, tracking, previous, new, who, time", async () => {
    await updateSaleSimple({ saleId, orderStatus: "In-Progress" });
    const r = await rows();
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ saleId, orderId: "FP-1", trackingId: "T-9", previousStatus: "Packed", newStatus: "In-Progress", updatedBy: "ali@test.com" });
    expect(r[0].changedAt.toMillis()).toBeGreaterThan(0);
    expect((await getDoc(doc(db, "sales", saleId))).data().orderStatus).toBe("In-Progress");
  });
  it("saving the same status again, or a non-status edit, writes no row", async () => {
    await updateSaleSimple({ saleId, orderStatus: "Packed" });
    await updateSaleSimple({ saleId, customerName: "Ali" });
    expect(await rows()).toHaveLength(0);
  });
  it("two changes make two rows, newest first when fetched", async () => {
    await updateSaleSimple({ saleId, orderStatus: "In-Progress" });
    await new Promise((r) => setTimeout(r, 30));
    await updateSaleSimple({ saleId, orderStatus: "Delivered" });
    const h = await fetchStatusHistory();
    expect(h.map((x) => x.newStatus)).toEqual(["Delivered", "In-Progress"]);
  });
});
