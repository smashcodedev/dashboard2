// Step 7 emulator tests: the same sale can never be saved twice (double click, retry, website sending an order twice).
import { describe, it, expect, beforeAll, beforeEach } from "vitest";
import { connectFirestoreEmulator, collection, getDocs, doc, setDoc } from "firebase/firestore";
import { db } from "../../src/firebase/firebase.js";
import { addSalesRecord, DuplicateSaleError } from "../../src/api/Sales/addSales.js";
import { addWebsiteSales } from "../../src/api/Sales/addWebsiteSales.js";

const wipe = () => fetch(`http://127.0.0.1:${process.env.FS_PORT || 8080}/emulator/v1/projects/demo-audit/databases/(default)/documents`, { method: "DELETE" });
const count = async () => (await getDocs(collection(db, "sales"))).size;
const ids = async () => (await getDocs(collection(db, "sales"))).docs.map((d) => d.id).sort();
const sale = (o = {}) => Object.fromEntries(Object.entries({ orderId: "FP-1", platform: "daraz", productType: "Magic Mug", quantity: 1, salesPrice: 1200, date: new Date(), orderStatus: "order-confirm", ...o }).filter(([, v]) => v !== undefined));

beforeAll(() => connectFirestoreEmulator(db, "127.0.0.1", Number(process.env.FS_PORT || 8080)));
beforeEach(wipe);

describe("dashboard sales", () => {
  it("a double click (two saves at the same moment) makes ONE sale", async () => {
    const r = await Promise.allSettled([addSalesRecord(sale()), addSalesRecord(sale())]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    const bad = r.find((x) => x.status === "rejected");
    expect(bad.reason).toBeInstanceOf(DuplicateSaleError);
    expect(bad.reason.message).toContain("already exists");
    expect(await count()).toBe(1);
  });
  it("a retry later is refused too", async () => {
    await addSalesRecord(sale());
    await expect(addSalesRecord(sale())).rejects.toThrow("already exists");
    expect(await count()).toBe(1);
  });
  it("a different product, quantity or price on the same order id is a different sale and is allowed", async () => {
    await addSalesRecord(sale());
    await addSalesRecord(sale({ productType: "Window Mug" }));
    await addSalesRecord(sale({ quantity: 2 }));
    await addSalesRecord(sale({ salesPrice: 1100 }));
    expect(await count()).toBe(4);
  });
  it("a sale without an order id still saves with a normal id", async () => {
    await addSalesRecord(sale({ orderId: undefined }));
    await addSalesRecord(sale({ orderId: undefined }));
    expect(await count()).toBe(2);
  });
});

describe("website orders", () => {
  const lines = (id = "WEB1") => [
    sale({ orderId: undefined, platform: "website", websiteOrderid: id, websiteLine: 1, websiteLines: 2 }),
    sale({ orderId: undefined, platform: "website", websiteOrderid: id, websiteLine: 2, websiteLines: 2, productType: "Window Mug", salesPrice: 1500 }),
  ];
  it("both lines are saved together with the ids web-<order>-1 and web-<order>-2", async () => {
    await addWebsiteSales(lines());
    expect(await ids()).toEqual(["web-WEB1-1", "web-WEB1-2"]);
  });
  it("adding the same website order twice (double click or retry) saves nothing the second time", async () => {
    const r = await Promise.allSettled([addWebsiteSales(lines()), addWebsiteSales(lines())]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(r.find((x) => x.status === "rejected").reason).toBeInstanceOf(DuplicateSaleError);
    expect(await count()).toBe(2);
    await expect(addWebsiteSales(lines())).rejects.toThrow("already added");
    expect(await count()).toBe(2);
  });
  it("all or nothing: if line 2 already exists, line 1 is not saved either", async () => {
    await setDoc(doc(db, "sales", "web-WEB9-2"), { orderId: "old" });
    await expect(addWebsiteSales(lines("WEB9"))).rejects.toBeInstanceOf(DuplicateSaleError);
    expect(await ids()).toEqual(["web-WEB9-2"]);
  });
  it("two different website orders are both fine", async () => {
    await addWebsiteSales(lines("WEB1"));
    await addWebsiteSales(lines("WEB2"));
    expect(await count()).toBe(4);
  });
});
