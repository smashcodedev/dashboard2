// Runs against the Firestore EMULATOR only (project demo-audit). Uses the app's real api/* functions.
// Run: npm run test:emu   (needs JDK 21 on PATH, see AUDIT.md)
import { describe, it, expect, beforeAll } from "vitest";
import { connectFirestoreEmulator, collection, addDoc, getDocs, Timestamp } from "firebase/firestore";
import { db } from "../src/firebase/firebase.js";
import { addInventory } from "../src/api/Inventory/addInventory.js";
import { fetchInventory } from "../src/api/Inventory/getInventory.js";
import { addSalesRecord } from "../src/api/Sales/addSales.js";
import { fetchSales } from "../src/api/Sales/getSales.js";

beforeAll(() => { connectFirestoreEmulator(db, "127.0.0.1", 8080); });

const iso = (d) => d.toISOString();
const sale = (date, extra = {}) => ({ platform: "daraz", productType: "Magic Mug", quantity: 1, salesPrice: 100, orderStatus: "Delivered", date, ...extra });

describe("Firestore orderBy('date') behaviour used by fetchSales / fetchInventory", () => {
  it("year-end ordering with Timestamps: Oct31, Nov1, Nov30, Dec1, Dec31, Jan1, Feb29(2028) descending", async () => {
    const dates = ["2027-10-31", "2027-11-01", "2027-11-30", "2027-12-01", "2027-12-31", "2028-01-01", "2028-02-29"];
    for (const d of dates) await addSalesRecord(sale(Timestamp.fromDate(new Date(d + "T12:00:00Z")), { trackingId: "ts-" + d }));
    const got = (await fetchSales()).filter((s) => String(s.trackingId).startsWith("ts-")).map((s) => s.trackingId.slice(3));
    expect(got).toEqual([...dates].reverse());
  });

  it("BUG: sale stored WITHOUT date disappears from fetchSales", async () => {
    const { date, ...noDate } = sale(null, { trackingId: "nodate" });
    await addDoc(collection(db, "sales"), noDate); // field truly absent (e.g. imported / website doc)
    const all = await fetchSales();
    expect(all.some((s) => s.trackingId === "nodate")).toBe(true);
  });

  it("BUG: text dates (imported/legacy) sort AFTER every Timestamp, so 'Nov 1' strings float to the wrong place", async () => {
    await addSalesRecord(sale("2020-01-05", { trackingId: "str-old" }));
    const all = await fetchSales();
    const idx = (id) => all.findIndex((s) => s.trackingId === id);
    // Firestore orders strings AFTER timestamps, so in a newest-first list a 2020 text date lands at the TOP (index 0).
    // Correct behaviour: it should be at the END.
    expect(idx("str-old")).toBe(all.length - 1);
  });

  it("inventory date from a 'YYYY-MM-DD' string is stored as UTC midnight (Pakistan: 05:00 same day OK; US: previous day)", async () => {
    await addInventory({ itemName: "Magic Mug", unitsPurchased: 5, unitCost: 10, totalCost: 50, date: "2027-11-01" });
    const inv = await fetchInventory();
    const d = inv.find((i) => i.itemName === "Magic Mug").date.toDate();
    expect(d.getDate()).toBe(1); // local day must remain the 1st; fails when TZ is behind UTC
  });
});

// NOTE: website conversion is tested in scenario/ (real flow = WebsiteModal.jsx). prepareWebsiteOrderForSales.js is dead code (unused) and is no longer tested here.

describe("Inventory purchases", () => {
  it("BUG: purchase with non-numeric units is stored as NaN without validation", async () => {
    await addInventory({ itemName: "X", unitsPurchased: "abc", unitCost: 1, totalCost: 1, date: "2027-11-01" });
    const x = (await fetchInventory()).find((i) => i.itemName === "X");
    expect(Number.isNaN(x?.unitsPurchased)).toBe(false);
  });
  it("BUG: negative quantity is accepted on a sale", async () => {
    const r = await addSalesRecord(sale(Timestamp.now(), { trackingId: "neg", quantity: -5 }));
    expect(r.quantity).toBeGreaterThanOrEqual(0);
  });
});
