// Step 3 emulator test: the sales and purchase lists read EVERY record, including a number date and a missing date.
import { it, expect, beforeAll } from "vitest";
import { connectFirestoreEmulator, Timestamp, collection, addDoc } from "firebase/firestore";
import { db } from "../../src/firebase/firebase.js";
import { fetchSales } from "../../src/api/Sales/getSales.js";
import { fetchInventory } from "../../src/api/Inventory/getInventory.js";

beforeAll(async () => {
  connectFirestoreEmulator(db, "127.0.0.1", Number(process.env.FS_PORT || 8080));
  await fetch(`http://127.0.0.1:${process.env.FS_PORT || 8080}/emulator/v1/projects/demo-audit/databases/(default)/documents`, { method: "DELETE" });
});
const P = (s) => new Date(s + "+05:00");

it("sales: a number date sits in its true place and a sale with no date is not lost", async () => {
  const add = (orderId, date) => addDoc(collection(db, "sales"), { orderId, platform: "whatsapp", productType: "Simple Mug", quantity: 1, ...(date === undefined ? {} : { date }) });
  await add("T-2026-11-30", Timestamp.fromDate(P("2026-11-30T10:00:00")));
  await add("T-2026-01-05", Timestamp.fromDate(P("2026-01-05T10:00:00")));
  await add("N-2026-11-24", P("2026-11-24T10:00:00").getTime()); // plain number
  await add("NODATE");
  const ids = (await fetchSales()).map((s) => s.orderId);
  expect(ids).toEqual(["T-2026-11-30", "N-2026-11-24", "T-2026-01-05", "NODATE"]); // newest first, no date last
});

it("purchases: one without a date is still loaded", async () => {
  await addDoc(collection(db, "inventory"), { itemName: "Magic Mug", unitsPurchased: 5, unitCost: 100, totalCost: 500 });
  await addDoc(collection(db, "inventory"), { itemName: "Magic Mug", unitsPurchased: 5, unitCost: 100, totalCost: 500, date: Timestamp.fromDate(P("2026-01-05T10:00:00")) });
  expect((await fetchInventory()).length).toBe(2);
});
