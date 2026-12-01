// @vitest-environment jsdom
// Step 3 tests: lists in true date order (oldest first by default); number dates and missing dates in the right place.
import { describe, it, expect } from "vitest";
import { render, fireEvent, cleanup } from "@testing-library/react";
import { Timestamp } from "firebase/firestore";
import { sortRows } from "../../src/components/Table/sortRows.js";
import { SmartTable } from "../../src/components/Table/Table.jsx";
import { formatPkDate } from "../../src/utils/pkTime.js";

const T = (iso) => Timestamp.fromDate(new Date(iso));
const base = [
  ["Nov 1 2025", "2025-11-01T10:00:00+05:00"], ["Oct 31 2025", "2025-10-31T10:00:00+05:00"], ["Dec 1 2025", "2025-12-01T10:00:00+05:00"],
  ["Nov 30 2025", "2025-11-30T10:00:00+05:00"], ["Jan 1 2026", "2026-01-01T10:00:00+05:00"], ["Dec 31 2025", "2025-12-31T10:00:00+05:00"],
  ["Feb 29 2028", "2028-02-29T10:00:00+05:00"], ["Jan 10 2025", "2025-01-10T10:00:00+05:00"],
].map(([id, iso]) => ({ id, date: T(iso) }));
const extras = [
  { id: "NUMBER 24 Nov 2026", date: new Date("2026-11-24T10:00:00+05:00").getTime() },
  { id: "TEXT 5 Jan 2020", date: "2020-01-05T10:00:00+05:00" },
  { id: "NO DATE", date: undefined },
];
const rows = [...base, ...extras];
const col = { label: "Date", key: "date", sort: true };

describe("sortRows", () => {
  it("oldest first: Oct 31, Nov 1, Nov 30, Dec 1, Dec 31, Jan 1 ... Feb 29; Jan 2025 is far from Jan 2026", () => {
    const ids = sortRows(rows, "date", "asc", col).map((r) => r.id);
    expect(ids).toEqual(["TEXT 5 Jan 2020", "Jan 10 2025", "Oct 31 2025", "Nov 1 2025", "Nov 30 2025", "Dec 1 2025", "Dec 31 2025", "Jan 1 2026", "NUMBER 24 Nov 2026", "Feb 29 2028", "NO DATE"]);
  });
  it("newest first is the mirror image, and the missing date is still last", () => {
    const ids = sortRows(rows, "date", "desc", col).map((r) => r.id);
    expect(ids).toEqual(["Feb 29 2028", "NUMBER 24 Nov 2026", "Jan 1 2026", "Dec 31 2025", "Dec 1 2025", "Nov 30 2025", "Nov 1 2025", "Oct 31 2025", "Jan 10 2025", "TEXT 5 Jan 2020", "NO DATE"]);
  });
  it("many records without a date keep a stable order, 20 shuffles in a row", () => {
    const noDates = Array.from({ length: 8 }, (_, i) => ({ id: "n" + i, date: undefined }));
    const first = sortRows([...rows, ...noDates], "date", "asc", col).map((r) => r.id).join();
    for (let k = 0; k < 20; k++) {
      const shuffled = [...rows, ...noDates].sort(() => Math.random() - 0.5);
      expect(sortRows(shuffled, "date", "asc", col).map((r) => r.id).join()).toBe(first);
    }
  });
  it("same date: the order falls back to createdAt, so it never changes", () => {
    const a = { id: "a", date: T("2026-01-01T00:00:00+05:00"), createdAt: T("2026-01-02T10:00:00+05:00") };
    const b = { id: "b", date: T("2026-01-01T00:00:00+05:00"), createdAt: T("2026-01-01T09:00:00+05:00") };
    expect(sortRows([a, b], "date", "asc", col).map((r) => r.id)).toEqual(["b", "a"]);
    expect(sortRows([b, a], "date", "asc", col).map((r) => r.id)).toEqual(["b", "a"]);
  });
  it("other columns: numbers as numbers, text in natural order, empty last", () => {
    const r = [{ id: 1, n: "10" }, { id: 2, n: 9 }, { id: 3, n: null }, { id: 4, n: "100" }];
    expect(sortRows(r, "n", "asc", { key: "n" }).map((x) => x.id)).toEqual([2, 1, 4, 3]);
    expect(sortRows(r, "n", "desc", { key: "n" }).map((x) => x.id)).toEqual([4, 1, 2, 3]);
  });
});

describe("SmartTable (used by Sales, Marketing, Payments, Inventory, Assets, Sub-inventory)", () => {
  const columns = [{ label: "Date", key: "date", sort: true, render: (v) => (v === undefined ? "No Date" : formatPkDate(v)) }, { label: "Order", key: "id" }];
  const order = (container) => [...container.querySelectorAll("tbody tr")].map((tr) => tr.querySelectorAll("td")[2].textContent);
  it("starts OLDEST first and the toggle flips it; no-date rows are last with a note", () => {
    const { container, getByText } = render(<SmartTable columns={columns} data={rows} enablePagination={false} />);
    expect(order(container)).toEqual(sortRows(rows, "date", "asc", col).map((r) => r.id));
    expect(getByText("Oldest first")).toBeTruthy();
    expect(container.textContent).toContain("1 record(s) have no date");
    fireEvent.click(getByText("Oldest first"));
    expect(order(container)).toEqual(sortRows(rows, "date", "desc", col).map((r) => r.id));
    expect(getByText("Newest first")).toBeTruthy();
    cleanup();
  });
  it("shows the year on every date (Jan 2025 and Jan 2026 are different)", () => {
    const { container } = render(<SmartTable columns={columns} data={rows} enablePagination={false} />);
    expect(container.textContent).toContain("10 Jan 2025");
    expect(container.textContent).toContain("1 Jan 2026");
    cleanup();
  });
});
