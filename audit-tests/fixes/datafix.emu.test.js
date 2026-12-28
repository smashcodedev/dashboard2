// Step 12 emulator test: apply writes exactly the approved changes in batches, restore puts the old values back, nothing else changes.
import { describe, it, expect, beforeAll } from "vitest";
import { connectFirestoreEmulator, Timestamp, collection, addDoc, getDocs, getDoc, doc } from "firebase/firestore";
import { db } from "../../src/firebase/firebase.js";
import { findDataProblems, buildChanges } from "../../src/pages/DataFix/dataFix.js";
import { applyFixes, restoreFixes } from "../../src/pages/DataFix/applyFixes.js";

const wipe = () => fetch(`http://127.0.0.1:${process.env.FS_PORT || 8080}/emulator/v1/projects/demo-audit/databases/(default)/documents`, { method: "DELETE" });
beforeAll(() => connectFirestoreEmulator(db, "127.0.0.1", Number(process.env.FS_PORT || 8080)));
const load = async () => (await getDocs(collection(db, "sales"))).docs.map((d) => ({ ...d.data(), id: d.id }));

describe("apply and restore", () => {
  it("fixes number dates and the name, leaves everything else, then restores exactly", async () => {
    await wipe();
    const ms = new Date("2026-11-24T14:44:00+05:00").getTime();
    const bad = await addDoc(collection(db, "sales"), { orderId: "FP1", productType: "Magic Mug", quantity: 1, totalAmount: 1300, date: ms, customerName: "Keep" });
    const name = await addDoc(collection(db, "sales"), { orderId: "ORD-280", productType: "WIndow Mug", quantity: 1, totalAmount: 1300, date: Timestamp.fromMillis(ms) });
    const ok = await addDoc(collection(db, "sales"), { orderId: "OK", productType: "Magic Mug", quantity: 1, totalAmount: 500, date: Timestamp.fromMillis(ms), deliveredAt: Timestamp.fromMillis(ms - 86400000), orderStatus: "Delivered" });

    const problems = findDataProblems(await load());
    expect(problems.applicable.numberDates).toHaveLength(1);
    expect(problems.reports.deliveredBeforeOrdered).toHaveLength(1); // reported, never changed
    const changes = buildChanges(problems);
    const { written, restore } = await applyFixes(changes, { batchSize: 1 }); // several batches
    expect(written).toBe(2);

    const a = (await getDoc(doc(db, "sales", bad.id))).data();
    expect(a.date.toMillis()).toBe(ms); expect(a.customerName).toBe("Keep");
    expect((await getDoc(doc(db, "sales", name.id))).data().productType).toBe("Window Mug");
    expect((await getDoc(doc(db, "sales", ok.id))).data().deliveredAt.toMillis()).toBe(ms - 86400000); // untouched
    const again = findDataProblems(await load());
    expect(buildChanges(again)).toEqual([]); // dry run is now empty

    expect(await restoreFixes(restore)).toBe(2);
    expect((await getDoc(doc(db, "sales", bad.id))).data().date).toBe(ms);
    expect((await getDoc(doc(db, "sales", name.id))).data().productType).toBe("WIndow Mug");
  });
});
