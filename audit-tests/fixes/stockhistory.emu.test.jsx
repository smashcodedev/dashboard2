// @vitest-environment jsdom
// Step 8 emulator test: the real Stock History page. Seeds purchases, sales and lines, then uses filters, the manual form and opening balances.
import { describe, it, expect, beforeAll, beforeEach, vi } from "vitest";
import { render, fireEvent, waitFor, cleanup, within, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { connectFirestoreEmulator, Timestamp, collection, addDoc } from "firebase/firestore";
import { db } from "../../src/firebase/firebase.js";
import { fetchStockMovements } from "../../src/api/StockHistory/getStockMovements.js";

// the page reads the signed-in person from the auth context
vi.mock("../../src/context/AuthContext.jsx", () => ({ useAuth: () => ({ user: { success: true, user: { uid: "u1", email: "ali@test.com", role: "admin" } } }) }));
import StockHistory from "../../src/pages/StockHistory/StockHistory.jsx";

const P = (s) => Timestamp.fromDate(new Date(s + ":00+05:00"));
const wipe = () => fetch(`http://127.0.0.1:${process.env.FS_PORT || 8080}/emulator/v1/projects/demo-audit/databases/(default)/documents`, { method: "DELETE" });
beforeAll(() => { connectFirestoreEmulator(db, "127.0.0.1", Number(process.env.FS_PORT || 8080)); vi.spyOn(console, "log").mockImplementation(() => {}); });

async function seed({ lines = true } = {}) {
  await wipe();
  for (const [n, u] of [["Magic Mug", 20], ["Window Mug", 10], ["Thermocol Sheet", 30]]) await addDoc(collection(db, "inventory"), { itemName: n, unitsPurchased: u, unitCost: 100, totalCost: u * 100, date: P("2026-11-01T10:00"), createdAt: P("2026-11-01T10:00") });
  await addDoc(collection(db, "sales"), { orderId: "FP-1", productType: "Magic Mug", quantity: 2, orderStatus: "Delivered", date: P("2026-11-20T10:00"), platform: "whatsapp" });
  if (!lines) return;
  const line = (o) => addDoc(collection(db, "stockMovements"), { userId: "u1", userEmail: "ali@test.com", refType: "", refId: "", ...o });
  await line({ createdAt: P("2026-11-30T23:30"), type: "opening", product: "Magic Mug", qtyChange: 18, before: 0, after: 18, reason: "Opening balance", orderId: "" });
  await line({ createdAt: P("2026-12-01T00:30"), type: "damage", product: "Magic Mug", qtyChange: -2, before: 18, after: 16, reason: "Broken while packing", orderId: "" });
  await line({ createdAt: P("2026-12-01T10:00"), type: "sale", product: "Window Mug", qtyChange: -3, before: 2, after: -1, reason: "", orderId: "FP-77" });
}
async function open() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(<QueryClientProvider client={qc}><MemoryRouter><StockHistory /></MemoryRouter></QueryClientProvider>);
  await waitFor(() => { if (view.container.querySelectorAll('[data-testid="movements-table"] tbody tr').length < 1 || view.container.textContent.includes("No stock history")) throw new Error("not ready"); }, { timeout: 8000 }).catch(() => {});
  return view;
}
const rowsText = (c) => [...c.querySelectorAll('[data-testid="movements-table"] tbody tr')].map((tr) => tr.textContent);

describe("Stock History page", () => {
  beforeEach(cleanup);

  it("shows every line, newest first, with date, who, what, product, change, before, after, reason and order", async () => {
    await seed();
    const { container } = await open();
    await waitFor(() => { if (rowsText(container).length !== 3) throw new Error("rows: " + JSON.stringify(rowsText(container)).slice(0, 600)); }, { timeout: 8000 });
    const rows = rowsText(container);
    expect(rows[0]).toContain("Window Mug"); expect(rows[0]).toContain("-3"); expect(rows[0]).toContain("FP-77"); expect(rows[0]).toContain("1 Dec 2026, 10:00 AM");
    expect(rows[1]).toContain("Damage *"); expect(rows[1]).toContain("Broken while packing"); expect(rows[1]).toContain("1 Dec 2026, 12:30 AM"); // 00:30 Pakistan time is December
    expect(rows[2]).toContain("Opening balance"); expect(rows[2]).toContain("30 Nov 2026, 11:30 PM");
    expect(rows[0]).toContain("ali@test.com");
  });

  it("filters: only manual changes, only negative stock, product and search", async () => {
    await seed();
    const { container } = await open();
    await waitFor(() => { if (rowsText(container).length !== 3) throw new Error("rows: " + JSON.stringify(rowsText(container)).slice(0, 600)); }, { timeout: 8000 });
    fireEvent.click(screen.getByLabelText("Only manual changes"));
    expect(rowsText(container)).toHaveLength(1); expect(rowsText(container)[0]).toContain("Damage");
    fireEvent.click(screen.getByLabelText("Only manual changes"));
    fireEvent.click(screen.getByLabelText("Only negative stock"));
    expect(rowsText(container)).toHaveLength(1); expect(rowsText(container)[0]).toContain("Window Mug");
    fireEvent.click(screen.getByLabelText("Only negative stock"));
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "fp-77" } });
    expect(rowsText(container)).toHaveLength(1);
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Product filter"), { target: { value: "Magic Mug" } });
    expect(rowsText(container)).toHaveLength(2);
  });

  it("a manual change needs a reason; a good one is saved with the right before/after and my name", async () => {
    await seed();
    const view = await open();
    fireEvent.click(screen.getByText("Add manual change"));
    const dialog = await screen.findByText("Add a manual stock change");
    const form = dialog.closest("div.relative");
    await waitFor(() => within(form).getByRole("option", { name: "Magic Mug" }), { timeout: 8000 }); // wait for the stock to load
    fireEvent.change(within(form).getByLabelText("Product"), { target: { value: "Magic Mug" } });
    fireEvent.change(within(form).getByLabelText("Quantity change"), { target: { value: "-2" } });
    await waitFor(() => { if (!form.textContent.includes("Stock now 18, after this change 16")) throw new Error("stock not shown"); }, { timeout: 8000 }); // 20 bought - 2 sold
    fireEvent.click(within(form).getByText("Save")); // no reason yet
    await waitFor(() => { if (!form.textContent.includes("A reason is required")) throw new Error("no message"); });
    expect((await fetchStockMovements()).length).toBe(3);
    fireEvent.change(within(form).getByLabelText("Reason"), { target: { value: "Two mugs broke while packing" } });
    fireEvent.click(within(form).getByText("Save"));
    await waitFor(async () => { expect((await fetchStockMovements()).length).toBe(4); }, { timeout: 8000 });
    const saved = (await fetchStockMovements())[0];
    expect(saved).toMatchObject({ type: "adjustment", product: "Magic Mug", qtyChange: -2, before: 18, after: 16, reason: "Two mugs broke while packing", userId: "u1", userEmail: "ali@test.com" });
    view.unmount();
  });

  it("Set opening balances writes one line per product with the stock shown now, and only once", async () => {
    await seed({ lines: false });
    const view = await open();
    await waitFor(() => { if (screen.getByText("Set opening balances").closest("button").disabled) throw new Error("stock not loaded"); }, { timeout: 8000 });
    fireEvent.click(screen.getByText("Set opening balances"));
    await screen.findByText(/This starts the history/, {}, { timeout: 8000 });
    fireEvent.click(screen.getByText("Save opening balances"));
    await waitFor(async () => { expect((await fetchStockMovements()).length).toBe(4); }, { timeout: 8000 });
    const lines = await fetchStockMovements();
    const by = Object.fromEntries(lines.map((l) => [l.product, l]));
    expect(by["Magic Mug"]).toMatchObject({ type: "opening", before: 0, after: 18, qtyChange: 18 });
    expect(by["Window Mug"].after).toBe(10);
    expect(by["Thermocol Sheet"].after).toBe(28); // 30 bought, 2 sheets used by the sent order
    expect(by["Single Flyer"]).toMatchObject({ type: "opening", before: 0, after: -1, qtyChange: -1 }); // a flyer was used but never bought: shows as -1
    await waitFor(() => { if (!screen.getByText("Set opening balances").closest("button").disabled) throw new Error("still enabled"); });
    view.unmount();
  });
});
