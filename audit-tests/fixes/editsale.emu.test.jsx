// @vitest-environment jsdom
// Step 5 emulator tests: editing an old sale. Non-money edits never touch cost; money edits show a popup and obey Keep old cost / Recalculate.
import { describe, it, expect, beforeAll, vi } from "vitest";
import { render, fireEvent, waitFor, cleanup, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { connectFirestoreEmulator, doc, getDoc, Timestamp } from "firebase/firestore";
import { db } from "../../src/firebase/firebase.js";
import { addInventory } from "../../src/api/Inventory/addInventory.js";
import { updateInventory } from "../../src/api/Inventory/updateInventory.js";
import { fetchInventory } from "../../src/api/Inventory/getInventory.js";
import { addSalesRecord } from "../../src/api/Sales/addSales.js";
import { updateSalesRecord } from "../../src/api/Sales/updateSales.js";
import { updateSaleSimple } from "../../src/api/Sales/updateSaleRecord.js";
import { previewSaleChange } from "../../src/api/Sales/buildSaleUpdate.js";
import { transformCostingData } from "../../src/pages/sales/utils/transformCosting.js";
import { calculateSalesValues } from "../../src/pages/sales/AddSales/utils/calculateSalesValues.js";
import SalesDetailModal from "../../src/pages/sales/components/SalesDetailedModal.jsx";

const P = (s) => new Date(s + "+05:00");
const wipe = () => fetch(`http://127.0.0.1:${process.env.FS_PORT || 8080}/emulator/v1/projects/demo-audit/databases/(default)/documents`, { method: "DELETE" });
const cfg = async () => transformCostingData((await fetchInventory()).map((i) => ({ product: i.itemName, cost: i.unitCost, effectiveFrom: i.date })));
const read = async (id) => (await getDoc(doc(db, "sales", id))).data();

/** The story from the plan: 100 mugs bought at Rs 200 on 1 Nov, 10 sold on 10 Nov (cost saved Rs 2,000), then the purchase price is corrected to Rs 220. */
async function setup() {
  await wipe();
  const buy = await addInventory({ itemName: "Magic Mug", unitsPurchased: 100, unitCost: 200, totalCost: 20000, date: P("2026-11-01T10:00:00") });
  await addInventory({ itemName: "Design cost", unitsPurchased: 1, unitCost: 170, totalCost: 170, date: P("2026-11-01T10:00:00") });
  const date = P("2026-11-10T12:00:00");
  const c = calculateSalesValues({ quantity: 10, salesPrice: 1000, productType: "Magic Mug", platform: "whatsapp", date, handleFee: 0, freeShipping: 0, paymentFee: 0, tax: 0, additionalCost: 0, costingConfig: await cfg(), userDesignCost: 0, isSelf: false, additionalCostUsed: 0 });
  const sale = await addSalesRecord({ platform: "whatsapp", productType: "Magic Mug", quantity: 10, salesPrice: 1000, date, orderStatus: "order-confirm", paymentStatus: "Pending", customerName: "Ali", phone: "03001234567", trackingId: "00123", orderId: "X1", ...c });
  await updateInventory({ id: buy.id, itemName: "Magic Mug", unitsPurchased: 100, unitCost: 220, totalCost: 22000, date: P("2026-11-01T10:00:00") });
  return sale.id;
}

beforeAll(() => { connectFirestoreEmulator(db, "127.0.0.1", Number(process.env.FS_PORT || 8080)); vi.spyOn(console, "log").mockImplementation(() => {}); });

describe("data layer", () => {
  it("a non-money edit (name, phone, tracking id) leaves the cost exactly as saved, and keeps leading zeros", async () => {
    const id = await setup();
    expect((await read(id)).productCost).toBe(2000);
    await updateSaleSimple({ saleId: id, customerName: "Changed name only", phone: "03009998888", trackingId: "00456" });
    const s = await read(id);
    expect(s.productCost).toBe(2000); expect(s.netProfit).toBe(10000 - 2000 - 1700);
    expect(s.phone).toBe("03009998888"); expect(s.trackingId).toBe("00456");
  });

  it("preview: price 1,000 -> 1,100. Saved now / Keep old cost / Recalculate", async () => {
    const id = await setup();
    const preview = previewSaleChange(await read(id), { salesPrice: 1100 }, await cfg());
    expect(preview.canKeepCost).toBe(true);
    expect(preview.now).toMatchObject({ productCost: 2000, designCost: 1700, netProfit: 6300 });
    expect(preview.keep).toMatchObject({ productCost: 2000, designCost: 1700, netProfit: 7300 }); // +1,000 of price, cost unchanged
    expect(preview.recalc).toMatchObject({ productCost: 2200, designCost: 1700, netProfit: 7100 }); // +1,000 of price, cost 2,200 at today's price
  });

  it("Keep old cost saves the new price and leaves cost alone; Recalculate re-prices", async () => {
    const id = await setup();
    await updateSalesRecord({ saleId: id, COSTING_CONFIG: await cfg(), salesPrice: 1100, keepCost: true });
    let s = await read(id);
    expect(s.salesPrice).toBe(1100); expect(s.totalAmount).toBe(11000); expect(s.productCost).toBe(2000); expect(s.netProfit).toBe(7300);
    await updateSalesRecord({ saleId: id, COSTING_CONFIG: await cfg(), salesPrice: 1100 });
    s = await read(id);
    expect(s.productCost).toBe(2200); expect(s.netProfit).toBe(7100);
  });

  it("quantity and product edits cannot keep the old cost", async () => {
    const id = await setup();
    expect(previewSaleChange(await read(id), { quantity: 12 }, await cfg()).canKeepCost).toBe(false);
    expect(previewSaleChange(await read(id), { productType: "Simple Mug" }, await cfg()).canKeepCost).toBe(false);
  });

  it("editing the order date saves a real date (it used to be saved as a plain number)", async () => {
    const id = await setup();
    await updateSalesRecord({ saleId: id, COSTING_CONFIG: await cfg(), date: P("2026-11-12T00:00:00") });
    const s = await read(id);
    expect(s.date).toBeInstanceOf(Timestamp);
    expect(s.date.toMillis()).toBe(P("2026-11-12T00:00:00").getTime());
  });

  it("the money path no longer turns text into numbers (order id and tracking id keep their zeros)", async () => {
    const id = await setup();
    await updateSalesRecord({ saleId: id, COSTING_CONFIG: await cfg(), salesPrice: 1000, trackingId: "00789", orderId: "00012" });
    const s = await read(id);
    expect(s.trackingId).toBe("00789"); expect(s.orderId).toBe("00012");
  });
});

describe("the real sale detail window", () => {
  async function open(id) {
    const sale = { id, ...(await read(id)) };
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const view = render(<QueryClientProvider client={qc}><SalesDetailModal sale={sale} onClose={() => {}} /></QueryClientProvider>);
    await waitFor(() => { if (!view.container.textContent.includes("Customer Name")) throw new Error("not ready"); });
    await new Promise((r) => setTimeout(r, 600)); // let inventory load for the costing table
    return view;
  }
  const editField = async ({ container }, label, value) => {
    const cell = [...container.querySelectorAll("div.group")].find((d) => d.querySelector("p")?.textContent.trim().toLowerCase() === label.toLowerCase());
    fireEvent.click(cell.querySelector("button"));                       // the pencil
    const input = await waitFor(() => { const i = cell.querySelector("input"); if (!i) throw new Error("no input"); return i; });
    fireEvent.change(input, { target: { value } });
    fireEvent.click(cell.querySelectorAll("button")[0]);                  // the tick
  };

  it("changing the customer name saves straight away: no popup, cost untouched", async () => {
    const id = await setup();
    const view = await open(id);
    await editField(view, "Customer Name", "Bilal");
    await waitFor(async () => { expect((await read(id)).customerName).toBe("Bilal"); }, { timeout: 8000 });
    expect(document.body.textContent).not.toContain("Check the change");
    expect((await read(id)).productCost).toBe(2000);
    cleanup();
  });

  it("changing the Sales Man (a drop-down) saves straight away and does not touch cost or profit", async () => {
    const id = await setup();
    const view = await open(id);
    const cell = [...view.container.querySelectorAll("div.group")].find((d) => d.querySelector("p")?.textContent.trim().toLowerCase() === "sales man");
    fireEvent.click(cell.querySelector("button"));
    const select = await waitFor(() => { const s = cell.querySelector("select"); if (!s) throw new Error("no select"); return s; });
    fireEvent.change(select, { target: { name: "saleman", value: "Usama" } });
    fireEvent.click(cell.querySelectorAll("button")[0]);
    await waitFor(async () => { expect((await read(id)).saleman).toBe("Usama"); }, { timeout: 8000 });
    expect(document.body.textContent).not.toContain("Check the change");
    expect((await read(id)).productCost).toBe(2000);
    cleanup();
  });

  it("changing the price shows the popup with Saved now / Keep old cost / Recalculate; Keep old cost saves it with the old cost", async () => {
    const id = await setup();
    const view = await open(id);
    await editField(view, "Sales Price", "1100");
    await waitFor(() => { if (!document.body.textContent.includes("Check the change")) throw new Error("no popup"); }, { timeout: 8000 });
    const text = document.body.textContent;
    expect(text).toContain("Rs. 2,000"); // saved now
    expect(text).toContain("Rs. 2,200"); // recalculate
    expect(text).toContain("Rs. 7,300"); // profit if the old cost is kept
    expect((await read(id)).salesPrice).toBe(1000); // nothing saved yet
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Keep old cost" }));
    await waitFor(async () => { expect((await read(id)).salesPrice).toBe(1100); }, { timeout: 8000 });
    const s = await read(id);
    expect(s.productCost).toBe(2000); expect(s.netProfit).toBe(7300);
    cleanup();
  });

  it("Cancel in the popup saves nothing", async () => {
    const id = await setup();
    const view = await open(id);
    await editField(view, "Sales Price", "1500");
    await waitFor(() => { if (!document.body.textContent.includes("Check the change")) throw new Error("no popup"); }, { timeout: 8000 });
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }));
    await new Promise((r) => setTimeout(r, 500));
    expect((await read(id)).salesPrice).toBe(1000);
    cleanup();
  });
});
