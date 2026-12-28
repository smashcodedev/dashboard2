// Crochet is retired: forms no longer offer it, and money edits of an old crochet sale are refused (other edits still work).
import { describe, it, expect, beforeAll } from "vitest";
import { connectFirestoreEmulator, collection, addDoc, getDoc, doc } from "firebase/firestore";
import { db } from "../../src/firebase/firebase.js";
import { updateSalesRecord } from "../../src/api/Sales/updateSales.js";
import { updateSaleSimple } from "../../src/api/Sales/updateSaleRecord.js";
import salesFormConfig from "../../src/pages/sales/AddSales/config/salesFormConfig.js";
import websiteFields from "../../src/pages/sales/config/websiteFields.js";

beforeAll(() => connectFirestoreEmulator(db, "127.0.0.1", Number(process.env.FS_PORT || 8080)));
const allOptions = (cfg) => JSON.stringify(cfg);

describe("crochet retired", () => {
  it("the sales form and website window no longer offer crochet", () => {
    expect(allOptions(salesFormConfig)).not.toMatch(/crochet/i);
    expect(allOptions(websiteFields)).not.toMatch(/crochet/i);
  });
  it("a money edit of an old crochet sale is refused and nothing changes; a name edit still works", async () => {
    const id = (await addDoc(collection(db, "sales"), { productType: "Crochet gajras", quantity: 2, salesPrice: 500, totalAmount: 1000, customerName: "Old", platform: "whatsapp", orderStatus: "Delivered" })).id;
    await expect(updateSalesRecord({ saleId: id, salesPrice: 600, COSTING_CONFIG: [] })).rejects.toThrow("Crochet is retired");
    expect((await getDoc(doc(db, "sales", id))).data().salesPrice).toBe(500);
    await updateSaleSimple({ saleId: id, customerName: "Renamed" });
    expect((await getDoc(doc(db, "sales", id))).data().customerName).toBe("Renamed");
  });
});
