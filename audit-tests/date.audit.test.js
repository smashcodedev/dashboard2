// Audit tests: each asserts what the code SHOULD do; a failure = a bug in the app.
// Run: npm run test:pk | test:utc | test:ny   (from this folder)
import { describe, it, expect, vi, afterEach } from "vitest";
import { isInRange, getRelevantDate } from "../src/pages/Overview/utils/OverviewDateHelpers.js";
import { filteredSalesRaw } from "../src/pages/Overview/utils/OverviewFilteredData.js";

const ts = (iso) => ({ seconds: Math.floor(new Date(iso).getTime() / 1000), nanoseconds: 0 });
afterEach(() => vi.useRealTimers());

describe("isInRange - custom range", () => {
  it("includes the whole last day (23:30 local)", () => {
    expect(isInRange(new Date(2025, 10, 30, 23, 30), new Date(2025, 10, 1), new Date(2025, 10, 30))).toBe(true);
  });
  it("range Nov 1 -> Jan 31 contains Dec 31 and Jan 1, excludes Feb 1", () => {
    const s = new Date(2025, 10, 1), e = new Date(2026, 0, 31);
    expect(isInRange(new Date(2025, 11, 31, 12), s, e)).toBe(true);
    expect(isInRange(new Date(2026, 0, 1, 0, 30), s, e)).toBe(true);
    expect(isInRange(new Date(2026, 1, 1), s, e)).toBe(false);
  });
  it("Feb 29 (leap 2028) inside Feb range", () => {
    expect(isInRange(new Date(2028, 1, 29, 10), new Date(2028, 1, 1), new Date(2028, 1, 29))).toBe(true);
  });
  it("BUG: record with NO date should be excluded from a custom range", () => {
    expect(isInRange(null, new Date(2025, 10, 1), new Date(2025, 10, 30))).toBe(false);
  });
  it("BUG(TZ): new Date('2025-11-01') should be local Nov 1 (it is UTC midnight)", () => {
    expect(new Date("2025-11-01").getDate()).toBe(1);
  });
});

describe("isInRange - presets", () => {
  it("BUG: '30' days must not include future-dated records", () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 0, 15, 12));
    expect(isInRange(new Date(2026, 2, 1), null, null, "30")).toBe(false);
  });
  it("'30' days is rolling 30x24h: Dec 16 00:00 is 30.5 days before Jan 15 12:00 (calendar reading would include it)", () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 0, 15, 12));
    expect(isInRange(new Date(2025, 11, 16, 0), null, null, "30")).toBe(true);
  });
  it("'today' across New Year", () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 0, 1, 0, 30));
    expect(isInRange(new Date(2025, 11, 31, 23, 30), null, null, "today")).toBe(false);
    expect(isInRange(new Date(2026, 0, 1, 0, 10), null, null, "today")).toBe(true);
  });
});

describe("filteredSalesRaw - reversed range", () => {
  const sales = [{ id: 1, platform: "daraz", orderStatus: "Delivered", date: ts("2025-12-15T10:00:00Z"), deliveredAt: ts("2025-12-15T10:00:00Z") }];
  it("BUG: start > end must not silently return every row", () => {
    const start = new Date(2026, 0, 31), end = new Date(2025, 10, 1);
    const valid = new Date(start) <= new Date(end); // same check as useOverviewData.js
    expect(filteredSalesRaw(sales, start, end, "all", valid, "all").length).toBe(0);
  });
});

describe("getRelevantDate - which date each status uses", () => {
  it("Delivered uses deliveredAt, not order date", () => {
    const s = { orderStatus: "Delivered", date: ts("2025-11-01T00:00:00Z"), deliveredAt: ts("2026-01-03T00:00:00Z") };
    expect(getRelevantDate(s).toISOString()).toBe("2026-01-03T00:00:00.000Z");
  });
  it("Delivered with missing deliveredAt silently falls back to order date", () => {
    expect(getRelevantDate({ orderStatus: "Delivered", date: ts("2025-11-01T00:00:00Z") }).toISOString()).toBe("2025-11-01T00:00:00.000Z");
  });
});

describe("Damag/index.jsx myDamageSorted: new Date(b.date) - new Date(a.date)", () => {
  it("BUG: new Date(<Firestore Timestamp object>) is Invalid -> NaN comparator", () => {
    const mk = (iso) => ({ seconds: Math.floor(new Date(iso).getTime() / 1000), nanoseconds: 0, toDate() { return new Date(this.seconds * 1000); } });
    const a = { date: mk("2025-11-01T00:00:00Z") }, b = { date: mk("2026-01-02T00:00:00Z") };
    expect(Number.isNaN(new Date(b.date) - new Date(a.date))).toBe(false);
  });
});

describe("Month bucketing uses LOCAL getMonth (Damag monthKey)", () => {
  const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  it("2025-11-30T20:00Z (Dec 1 01:00 Pakistan) belongs to 2025-12 whatever the viewer's TZ", () => {
    expect(monthKey(new Date("2025-11-30T20:00:00Z"))).toBe("2025-12");
  });
  it("2025-12-31T19:30Z (Jan 1 00:30 Pakistan) belongs to 2026-01 whatever the viewer's TZ", () => {
    expect(monthKey(new Date("2025-12-31T19:30:00Z"))).toBe("2026-01");
  });
});
