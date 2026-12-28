// Step 9b emulator test: oversell warning text and the write-off of a deleted printed order.
import { describe, it, expect, beforeAll, beforeEach } from "vitest";
import { connectFirestoreEmulator, Timestamp, collection, addDoc, getDocs } from "firebase/firestore";
import { db } from "../../src/firebase/firebase.js";
import { oversellMessage } from "../../src/api/StockHistory/stockLines.js";
import { deleteSale } from "../../src/api/Sales/deleteSales.js";
import { updateSaleSimple } from "../../src/api/Sales/updateSaleRecord.js";

const wipe = () => fetch(`http://127.0.0.1:${process.env.FS_PORT || 8080}/emulator/v1/projects/demo-audit/databases/(default)/documents`, { method: "DELETE" });
beforeAll(() => connectFirestoreEmulator(db, "127.0.0.1", Number(process.env.FS_PORT || 8080)));
const buy = (n, u) => addDoc(collection(db, "inventory"), { itemName: n, unitsPurchased: u, unitCost: 1, totalCost: u, date: Timestamp.now() });
const sell = async (o) => (await addDoc(collection(db, "sales"), { productType: "Magic Mug", quantity: 1, platform: "whatsapp", ...o })).id;
const lines = async () => (await getDocs(collection(db, "stockMovements"))).docs.map((d) => d.data());
beforeEach(async () => { await wipe(); await buy("Magic Mug", 20); await buy("Thermocol Sheet", 50); await buy("Single Flyer", 50); });

describe("oversell warning", () => {
  it("20 mugs, 5 printed, 5 confirmed: selling 12 warns in plain words (no technical terms)", async () => {
    for (let i = 0; i < 5; i++) await sell({ orderStatus: "Printed" });
    for (let i = 0; i < 5; i++) await sell({ orderStatus: "order-confirm" });
    const m = await oversellMessage({ product: "Magic Mug", qty: 12, kind: "new" });
    expect(m.title).toBe("Not enough stock");
    expect(m.message).toBe("You are selling 12 Magic Mug. You have 15 in stock, and 5 of them are already reserved by other orders, so only 10 can still be sold.");
    expect(m.message).not.toMatch(/promised|free/i);
    expect(await oversellMessage({ product: "Magic Mug", qty: 10, kind: "new" })).toBeNull();
  });
  it("name matching ignores capitals and spaces", async () => {
    expect(await oversellMessage({ product: "  MAGIC   mug ", qty: 25, kind: "new" })).not.toBeNull();
  });
  it("sending an order warns only when the stock cannot cover it", async () => {
    expect(await oversellMessage({ product: "Magic Mug", qty: 20, kind: "send" })).toBeNull();
    expect((await oversellMessage({ product: "Magic Mug", qty: 21, kind: "send" })).message).toBe("You are sending 21 Magic Mug but only 20 are in stock.");
  });
  it("an unknown product warns (0 on the shelf)", async () => {
    expect((await oversellMessage({ product: "Mystery Mug", qty: 1, kind: "new" })).message).toContain("You have 0 in stock");
  });
});

describe("write-off of a deleted printed order", () => {
  it("deleting a Printed order of 3 writes a write-off line of -3 with the reason", async () => {
    const id = await sell({ orderId: "W1", orderStatus: "Printed", quantity: 3 });
    await deleteSale({ saleId: id, reason: "Customer cancelled after printing" });
    const l = await lines();
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ type: "write-off", product: "Magic Mug", qtyChange: -3, before: 20, after: 17, reason: "Customer cancelled after printing", orderId: "W1" });
  });
  it("deleting an order that was only confirmed writes nothing; a sent one puts stock back (no write-off)", async () => {
    const a = await sell({ orderStatus: "order-confirm" });
    await deleteSale(a);
    expect(await lines()).toHaveLength(0);
    const b = await sell({ orderStatus: "Packed" });
    await updateSaleSimple({ saleId: b, orderStatus: "In-Progress" });
    await deleteSale({ saleId: b, reason: "Fake order" });
    expect((await lines()).some((x) => x.type === "write-off")).toBe(false);
  });
});
