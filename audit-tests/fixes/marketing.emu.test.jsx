// @vitest-environment jsdom
// Step 4 emulator test: edit a marketing entry through the real Marketing page, then check the Overview totals before and after.
import { describe, it, expect, beforeAll, vi } from "vitest";
import { render, renderHook, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { connectFirestoreEmulator } from "firebase/firestore";
import { db } from "../../src/firebase/firebase.js";
import { addMarketing } from "../../src/api/Marketing/addMarketing.js";
import { updateMarketing } from "../../src/api/Marketing/updateMarketing.js";
import { deleteMarketing } from "../../src/api/Marketing/deleteMarketing.js";
import { fetchMarketing } from "../../src/api/Marketing/getMarketing.js";
import { fetchSales } from "../../src/api/Sales/getSales.js";
import { fetchPayments } from "../../src/api/Payments/getPayments.js";
import { fetchDamag } from "../../src/api/Damag/getDamag.js";
import useOverviewCalculations from "../../src/pages/Overview/hooks/useOverviewCalculations.js";
import Marketing from "../../src/pages/Marketing/Marketing.jsx";

const P = (s) => new Date(s + "+05:00");
const wipe = () => fetch(`http://127.0.0.1:${process.env.FS_PORT || 8080}/emulator/v1/projects/demo-audit/databases/(default)/documents`, { method: "DELETE" });
const ids = {};

async function overviewAd(from, to) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await Promise.all([
    qc.prefetchQuery({ queryKey: ["marketing"], queryFn: fetchMarketing }), qc.prefetchQuery({ queryKey: ["sales"], queryFn: () => fetchSales() }),
    qc.prefetchQuery({ queryKey: ["payments"], queryFn: fetchPayments }), qc.prefetchQuery({ queryKey: ["damag"], queryFn: () => fetchDamag() }),
  ]);
  const wrapper = ({ children }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  const { result, unmount } = renderHook(() => useOverviewCalculations(from, to, "all", "all", true, true), { wrapper });
  const v = result.current.summary.advertisement; unmount(); return v;
}
const NOV = [new Date(2026, 10, 1), new Date(2026, 10, 30)], DEC = [new Date(2026, 11, 1), new Date(2026, 11, 31)];

beforeAll(async () => {
  connectFirestoreEmulator(db, "127.0.0.1", Number(process.env.FS_PORT || 8080));
  vi.spyOn(console, "log").mockImplementation(() => {});
  await wipe();
  ids.a = (await addMarketing({ date: P("2026-11-30T23:30:00"), expenseType: "Meta Ad", adId: "AD-0", amount: 1000 })).id;
  ids.b = (await addMarketing({ date: P("2026-12-01T00:30:00"), expenseType: "Meta Ad", adId: "AD-1", amount: 2000 })).id;
  ids.c = (await addMarketing({ date: P("2026-12-20T10:00:00"), expenseType: "Daraz Ad", adId: "AD-2", amount: 500 })).id;
});

describe("Add and edit checks reach the database layer", () => {
  it("Add refuses an amount of 0 and an empty Ad ID", async () => {
    await expect(addMarketing({ date: P("2026-12-02T10:00:00"), expenseType: "Meta Ad", adId: "AD-9", amount: 0 })).rejects.toThrow("Amount must be more than 0");
    await expect(addMarketing({ date: P("2026-12-02T10:00:00"), expenseType: "Meta Ad", adId: "", amount: 10 })).rejects.toThrow("Ad ID");
  });
  it("Edit refuses a bad date, a negative amount and a missing id; nothing is saved", async () => {
    await expect(updateMarketing({ id: ids.b, date: "nonsense", expenseType: "Meta Ad", adId: "AD-1", amount: 2000 })).rejects.toThrow("valid date");
    await expect(updateMarketing({ id: ids.b, date: P("2026-12-01T00:30:00"), expenseType: "Meta Ad", adId: "AD-1", amount: -1 })).rejects.toThrow("Amount");
    await expect(updateMarketing({ date: P("2026-12-01T00:30:00"), expenseType: "Meta Ad", adId: "AD-1", amount: 5 })).rejects.toThrow("id");
    const b = (await fetchMarketing()).find((m) => m.id === ids.b);
    expect(b.amount).toBe(2000);
  });
});

describe("Totals before and after an edit (Overview ad spend)", () => {
  it("start: November 1,000 and December 2,500 (the 12:30 AM entry on 1 Dec is December)", async () => {
    expect(await overviewAd(...NOV)).toBe(1000);
    expect(await overviewAd(...DEC)).toBe(2500);
  });

  it("editing through the real Marketing page: Edit, change the amount, see Before/After, Confirm: totals update", async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { container, getAllByTitle, getByText, findByText } = render(<QueryClientProvider client={qc}><MemoryRouter><Marketing /></MemoryRouter></QueryClientProvider>);
    await findByText("Rs. 2,000");
    const row = [...container.querySelectorAll("tbody tr")].find((tr) => tr.textContent.includes("Rs. 2,000"));
    fireEvent.click(row.querySelector('button[title="Edit Marketing"]'));
    const amount = await waitFor(() => { const el = document.querySelector('input[name="amount"]'); if (!el) throw new Error("no form"); return el; });
    expect(amount.value).toBe("2000"); // the form is pre-filled
    fireEvent.change(amount, { target: { value: "2500" } });
    fireEvent.click(getByText("Save"));
    await findByText("Check the change");
    expect(document.body.textContent).toContain("Rs. 2,000");
    expect(document.body.textContent).toContain("Rs. 2,500");
    expect(document.body.textContent).toContain("Dec 2026: Rs. 2,500 becomes Rs. 3,000");
    fireEvent.click(getByText("Confirm and save"));
    await waitFor(async () => { expect((await fetchMarketing()).find((m) => m.id === ids.b).amount).toBe(2500); }, { timeout: 8000 });
    cleanup();
    expect(await overviewAd(...DEC)).toBe(3000);
    expect(await overviewAd(...NOV)).toBe(1000);
  });

  it("moving the entry to another month moves the money: Dec 1 -> Nov 30", async () => {
    await updateMarketing({ id: ids.b, date: P("2026-11-30T12:00:00"), expenseType: "Meta Ad", adId: "AD-1", amount: 2500 });
    expect(await overviewAd(...NOV)).toBe(3500);
    expect(await overviewAd(...DEC)).toBe(500);
  });

  it("delete still works and the totals follow", async () => {
    await deleteMarketing(ids.c);
    expect(await overviewAd(...DEC)).toBe(0);
    expect(await overviewAd(...NOV)).toBe(3500);
  });
});
