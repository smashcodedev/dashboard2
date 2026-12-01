// Step 2 tests: the approved date filters, in calendar days, Pakistan time, identical on every computer.
import { describe, it, expect } from "vitest";
import { getFilterRange, isInRange, isRangeValid, getRelevantDate } from "../../src/pages/Overview/utils/OverviewDateHelpers.js";
import { filteredSalesRaw, filteredMarketingRaw } from "../../src/pages/Overview/utils/OverviewFilteredData.js";

const P = (s) => new Date(s + "+05:00");
const NOW = P("2026-12-01T16:24:00").getTime(); // Tuesday 1 Dec 2026, 4:24 PM Pakistan time

describe("filter ranges (today = Tue 1 Dec 2026)", () => {
  it("Today / 7 / 30 / This month / Last month / This year / All", () => {
    expect(getFilterRange("today", NOW)).toEqual({ from: "2026-12-01", to: "2026-12-01" });
    expect(getFilterRange("7", NOW)).toEqual({ from: "2026-11-25", to: "2026-12-01" });
    expect(getFilterRange("30", NOW)).toEqual({ from: "2026-11-02", to: "2026-12-01" });
    expect(getFilterRange("thisMonth", NOW)).toEqual({ from: "2026-12-01", to: "2026-12-01" });
    expect(getFilterRange("lastMonth", NOW)).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(getFilterRange("thisYear", NOW)).toEqual({ from: "2026-01-01", to: "2026-12-01" });
    expect(getFilterRange("all", NOW)).toBe(null);
  });
  it("Last month across the year end: today 15 Jan 2027 -> 1 Dec 2026 to 31 Dec 2026", () => {
    const n = P("2027-01-15T10:00:00").getTime();
    expect(getFilterRange("lastMonth", n)).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(getFilterRange("thisYear", n)).toEqual({ from: "2027-01-01", to: "2027-01-15" });
    expect(getFilterRange("30", n)).toEqual({ from: "2026-12-17", to: "2027-01-15" });
  });
  it("Last month in a leap year: today 5 Mar 2028 -> 1 Feb to 29 Feb 2028", () => {
    expect(getFilterRange("lastMonth", P("2028-03-05T10:00:00").getTime())).toEqual({ from: "2028-02-01", to: "2028-02-29" });
  });
});

describe("isInRange with the presets", () => {
  it("Last 30 days is whole calendar days: 1 Nov (any time) is out, 2 Nov 12:01 AM is in", () => {
    expect(isInRange(P("2026-11-01T23:59:00"), null, null, "30", "all", NOW)).toBe(false);
    expect(isInRange(P("2026-11-02T00:01:00"), null, null, "30", "all", NOW)).toBe(true);
  });
  it("Today at 12:30 AM Pakistan time on 1 Jan counts as today, 11:30 PM the day before does not", () => {
    const n = P("2026-01-01T00:30:00").getTime();
    expect(isInRange(P("2026-01-01T00:10:00"), null, null, "today", "all", n)).toBe(true);
    expect(isInRange(P("2025-12-31T23:30:00"), null, null, "today", "all", n)).toBe(false);
  });
  it("future dates are not inside Last 30 days", () => { expect(isInRange(P("2026-12-20T10:00:00"), null, null, "30", "all", NOW)).toBe(false); });
  it("a record with NO date is inside All only", () => {
    expect(isInRange(undefined, null, null, "all", "all", NOW)).toBe(true);
    expect(isInRange(undefined, null, null, "lastMonth", "all", NOW)).toBe(false);
    expect(isInRange(undefined, new Date(2026, 10, 1), new Date(2026, 10, 30), "all", "all", NOW)).toBe(false);
  });
});

describe("custom range (picker days are local midnights; the DAY is what counts)", () => {
  const start = new Date(2025, 10, 1), end = new Date(2025, 10, 30); // 1 Nov - 30 Nov 2025 as clicked
  it("first and last day are fully included, in Pakistan time", () => {
    expect(isInRange(P("2025-11-01T00:00:00"), start, end)).toBe(true);
    expect(isInRange(P("2025-11-30T23:59:59"), start, end)).toBe(true);
    expect(isInRange(P("2025-10-31T23:59:59"), start, end)).toBe(false);
    expect(isInRange(P("2025-12-01T00:00:00"), start, end)).toBe(false);
  });
  it("crossing the year end and the leap day", () => {
    const s = new Date(2025, 10, 1), e = new Date(2026, 0, 31);
    expect(isInRange(P("2025-12-31T23:30:00"), s, e)).toBe(true);
    expect(isInRange(P("2026-01-01T00:30:00"), s, e)).toBe(true);
    expect(isInRange(P("2026-02-01T00:00:00"), s, e)).toBe(false);
    expect(isInRange(P("2028-02-29T12:00:00"), new Date(2028, 1, 1), new Date(2028, 1, 29))).toBe(true);
  });
});

describe("'to' before 'from'", () => {
  const sales = [{ id: 1, platform: "daraz", orderStatus: "Delivered", date: P("2025-12-15T10:00:00"), deliveredAt: P("2025-12-15T10:00:00") }];
  it("is invalid and shows NOTHING (not everything)", () => {
    const start = new Date(2026, 0, 31), end = new Date(2025, 10, 1);
    expect(isRangeValid(start, end)).toBe(false);
    expect(filteredSalesRaw(sales, start, end, "all", isRangeValid(start, end), "all")).toHaveLength(0);
    expect(filteredMarketingRaw([{ amount: 5, date: P("2025-12-15T10:00:00") }], start, end, "all", false)).toHaveLength(0);
  });
  it("same day for from and to is valid", () => { expect(isRangeValid(new Date(2025, 10, 30), new Date(2025, 10, 30))).toBe(true); });
});

describe("which date a sale is reported under", () => {
  it("delivered uses the delivered date; a number date is read as a real date", () => {
    const s = { orderStatus: "Delivered", date: new Date("2026-02-23T10:00:00+05:00").getTime(), deliveredAt: P("2026-03-01T10:00:00") };
    expect(getRelevantDate(s).toISOString()).toBe(P("2026-03-01T10:00:00").toISOString());
    expect(getRelevantDate({ ...s, orderStatus: "order-confirm", underAttempt: undefined }).toISOString()).toBe(new Date(s.date).toISOString());
  });
});
