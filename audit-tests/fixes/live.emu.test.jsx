// @vitest-environment jsdom
// Step 10 emulator test: a change made elsewhere shows up in the cache within seconds (live listener), and the listener closes on unmount.
import { describe, it, expect, beforeAll } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { connectFirestoreEmulator, Timestamp, collection, addDoc, doc, deleteDoc } from "firebase/firestore";
import { db } from "../../src/firebase/firebase.js";
import { useLiveSync } from "../../src/hooks/Live/useLiveSync.js";

const wipe = () => fetch(`http://127.0.0.1:${process.env.FS_PORT || 8080}/emulator/v1/projects/demo-audit/databases/(default)/documents`, { method: "DELETE" });
beforeAll(() => connectFirestoreEmulator(db, "127.0.0.1", Number(process.env.FS_PORT || 8080)));

describe("live sync", () => {
  it("a new purchase and a new sale appear in the query cache without reloading; a delete disappears; unmount stops it", async () => {
    await wipe();
    const qc = new QueryClient();
    const wrapper = ({ children }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
    const { unmount } = renderHook(() => useLiveSync(true), { wrapper });
    await waitFor(() => { if (!qc.getQueryData(["inventory"])) throw new Error("no first snapshot"); }, { timeout: 8000 });
    expect(qc.getQueryData(["inventory"])).toHaveLength(0);

    const p = await addDoc(collection(db, "inventory"), { itemName: "Magic Mug", unitsPurchased: 5, date: Timestamp.now() });
    await addDoc(collection(db, "sales"), { orderId: "L1", productType: "Magic Mug", quantity: 1, date: Timestamp.now() });
    await waitFor(() => { expect(qc.getQueryData(["inventory"])).toHaveLength(1); expect(qc.getQueryData(["sales"])).toHaveLength(1); }, { timeout: 8000 });
    expect(qc.getQueryData(["inventory"])[0]).toMatchObject({ itemName: "Magic Mug", id: p.id });

    await deleteDoc(doc(db, "inventory", p.id));
    await waitFor(() => expect(qc.getQueryData(["inventory"])).toHaveLength(0), { timeout: 8000 });

    unmount();
    await addDoc(collection(db, "sales"), { orderId: "L2", productType: "Magic Mug", quantity: 1, date: Timestamp.now() });
    await new Promise((r) => setTimeout(r, 1500));
    expect(qc.getQueryData(["sales"])).toHaveLength(1); // stopped listening: no new data after unmount
  });
});
