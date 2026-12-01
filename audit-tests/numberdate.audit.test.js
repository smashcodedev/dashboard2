// Emulator test: where does a sale whose date is a plain NUMBER (epoch ms) appear in the newest-first sales list?
import { it, beforeAll } from "vitest";
import { connectFirestoreEmulator, Timestamp } from "firebase/firestore";
import { db } from "../src/firebase/firebase.js";
import { addSalesRecord } from "../src/api/Sales/addSales.js";
import { fetchSales } from "../src/api/Sales/getSales.js";

it("number date position", async () => {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  const base = { platform: "whatsapp", productType: "Simple Mug", quantity: 1, salesPrice: 500, orderStatus: "Delivered" };
  await addSalesRecord({ ...base, orderId: "T-2026-11-30", date: Timestamp.fromDate(new Date("2026-11-30T10:00:00+05:00")) });
  await addSalesRecord({ ...base, orderId: "T-2026-01-05", date: Timestamp.fromDate(new Date("2026-01-05T10:00:00+05:00")) });
  await addSalesRecord({ ...base, orderId: "N-2026-11-24", date: new Date("2026-11-24T10:00:00+05:00").getTime() }); // plain number
  const list = (await fetchSales()).map((s) => s.orderId);
  process.stdout.write("NEWEST-FIRST ORDER: " + list.join(" , ") + "\n");
});
