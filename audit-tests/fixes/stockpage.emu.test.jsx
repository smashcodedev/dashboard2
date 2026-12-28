// @vitest-environment jsdom
// Step 9a emulator test: the real Inventory page shows shelf / in production / free, an unknown name, extra boxes and the grand total without rate rows.
import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";
import { render, waitFor, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { connectFirestoreEmulator, Timestamp, collection, addDoc } from "firebase/firestore";
import { db } from "../../src/firebase/firebase.js";
import Inventory from "../../src/pages/Inventory/Inventory.jsx";

const wipe = () => fetch(`http://127.0.0.1:${process.env.FS_PORT || 8080}/emulator/v1/projects/demo-audit/databases/(default)/documents`, { method: "DELETE" });
beforeAll(() => { connectFirestoreEmulator(db, "127.0.0.1", Number(process.env.FS_PORT || 8080)); vi.spyOn(console, "log").mockImplementation(() => {}); });
beforeEach(cleanup);

const buy = (itemName, u, cost = 100) => addDoc(collection(db, "inventory"), { itemName, unitsPurchased: u, unitCost: cost, totalCost: u * cost, date: Timestamp.now(), createdAt: Timestamp.now() });
const sell = (o) => addDoc(collection(db, "sales"), { productType: "Magic Mug", quantity: 1, platform: "whatsapp", date: Timestamp.now(), ...o });

async function page() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const v = render(<QueryClientProvider client={qc}><MemoryRouter><Inventory /></MemoryRouter></QueryClientProvider>);
  await waitFor(() => { if (!v.container.querySelector('[data-testid="stock-boxes"]')) throw new Error("not ready"); }, { timeout: 10000 });
  await new Promise((r) => setTimeout(r, 600));
  return v;
}
const box = (c, name) => c.querySelector(`[data-testid="box-${name}"]`)?.textContent || "";

describe("Inventory page stock boxes", () => {
  it("20 blank mugs, 5 printed and 5 confirmed orders: on shelf 15, in production 5, promised 5, free 10", async () => {
    await wipe(); await buy("Magic Mug", 20);
    for (let i = 0; i < 5; i++) await sell({ orderId: "P" + i, orderStatus: "Printed" });
    for (let i = 0; i < 5; i++) await sell({ orderId: "C" + i, orderStatus: "order-confirm" });
    const { container } = await page();
    await waitFor(() => { if (!box(container, "magic mug").includes("On shelf (blank): 15")) throw new Error(box(container, "magic mug")); }, { timeout: 8000 });
    const t = box(container, "magic mug");
    expect(t).toContain("Available: 20"); expect(t).toContain("In production (printed): 5"); expect(t).toContain("Promised (confirmed, not printed): 5"); expect(t).toContain("Free: 10");
  });

  it("selling more than is free shows oversold (red box, details)", async () => {
    await wipe(); await buy("Magic Mug", 10);
    await sell({ orderId: "BIG", orderStatus: "order-confirm", quantity: 12 });
    const { container } = await page();
    await waitFor(() => { if (!box(container, "magic mug").includes("(oversold)")) throw new Error(box(container, "magic mug")); }, { timeout: 8000 });
    expect(box(container, "magic mug")).toContain("Free: -2 (oversold)");
    expect(container.querySelector('[data-testid="box-magic mug"]').className).toContain("bg-rose-200");
    expect(box(container, "magic mug")).toContain("Available: 10"); // the main numbers keep the original look
  });

  it('a sale named "Magic Mugs" shows as an Unknown product name box, a new purchased product gets its own box', async () => {
    await wipe(); await buy("Magic Mug", 10); await buy("Crochet Bag", 7);
    await sell({ orderId: "X1", orderStatus: "Delivered", productType: "Magic Mugs", quantity: 2 });
    const { container } = await page();
    await waitFor(() => { if (!box(container, "magic mugs")) throw new Error("no unknown box"); }, { timeout: 8000 });
    expect(box(container, "magic mugs")).toContain("Unknown product name");
    expect(container.querySelector('[data-testid="box-magic mugs"]').className).toContain("bg-rose-200");
    expect(box(container, "crochet bag")).toContain("Purchased: 7");
    expect(box(container, "crochet bag")).not.toContain("Unknown product name");
  });

  it("Grand Total Investment leaves out Design cost and Daraz commission rows", async () => {
    await wipe(); await buy("Magic Mug", 10, 100); await buy("Design cost", 1, 170); await buy("Daraz commission", 1, 50);
    const { container } = await page();
    await waitFor(() => { if (!/Grand Total InvestmentRs\. 1,000/.test(container.textContent)) throw new Error((container.textContent.match(/Grand Total Investment[^A-Z]*/) || [""])[0]); }, { timeout: 8000 });
  });

  it("a Fine Declined parcel gives its Thermocol back on the page", async () => {
    await wipe(); await buy("Magic Mug", 10); await buy("Thermocol Sheet", 10);
    await sell({ orderId: "D1", orderStatus: "Declined", productCondition: "Fine", quantity: 2 });
    const { container } = await page();
    await waitFor(() => { if (!box(container, "thermocol sheet").includes("Returned Fine Available: 2")) throw new Error(box(container, "thermocol sheet")); }, { timeout: 8000 });
    expect(box(container, "thermocol sheet")).toContain("Available: 10");
  });
});
