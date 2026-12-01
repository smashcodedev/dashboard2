// Step 1 tests: Pakistan time helpers must give the same answers whatever the computer's time zone is.
// Run: npm run test:fixes:pk | test:fixes:utc | test:fixes:ny
import { describe, it, expect } from "vitest";
import {
  toMillis, pkDay, pkMonth, pkParts, startOfPkDay, endOfPkDay, pickerDayStart, pickerDayEnd, pkToLocalWall, localWallToPk,
  formatPkDate, formatPkDateTime, compareDates, addDaysStr,
} from "../../src/utils/pkTime.js";

const ts = (iso) => ({ seconds: Math.floor(new Date(iso).getTime() / 1000), nanoseconds: 0, toDate() { return new Date(this.seconds * 1000); }, toMillis() { return this.seconds * 1000; } });

describe("pkDay / pkMonth", () => {
  it("23:30 on Nov 30 and 00:30 on Dec 1 (Pakistan) land on the right day", () => {
    expect(pkDay(new Date("2025-11-30T23:30:00+05:00"))).toBe("2025-11-30");
    expect(pkDay(new Date("2025-12-01T00:30:00+05:00"))).toBe("2025-12-01");
    expect(pkMonth(new Date("2025-12-01T00:30:00+05:00"))).toBe("2025-12");
  });
  it("year end and new year", () => {
    expect(pkDay(new Date("2025-12-31T23:30:00+05:00"))).toBe("2025-12-31");
    expect(pkDay(new Date("2026-01-01T00:30:00+05:00"))).toBe("2026-01-01");
  });
  it("leap day 2028", () => { expect(pkDay(new Date("2028-02-29T12:00:00+05:00"))).toBe("2028-02-29"); expect(addDaysStr("2028-02-28", 1)).toBe("2028-02-29"); expect(addDaysStr("2028-02-29", 1)).toBe("2028-03-01"); });
  it("works for Firestore timestamps, numbers (ms), ISO text and plain day text", () => {
    const t = "2026-11-24T10:00:00+05:00";
    expect(pkDay(ts(t))).toBe("2026-11-24");
    expect(pkDay(new Date(t).getTime())).toBe("2026-11-24");
    expect(pkDay(new Date(t).toISOString())).toBe("2026-11-24");
    expect(pkDay("2026-11-24")).toBe("2026-11-24"); // a plain day means that day in Pakistan, not UTC
  });
  it("missing or unreadable dates give null", () => { expect(pkDay(null)).toBe(null); expect(pkDay(undefined)).toBe(null); expect(pkDay("nonsense")).toBe(null); expect(toMillis("")).toBe(null); });
});

describe("day boundaries", () => {
  it("a whole day: start 12:00 AM, end 11:59:59.999 PM Pakistan time", () => {
    expect(startOfPkDay(2025, 11, 30).toISOString()).toBe("2025-11-29T19:00:00.000Z");
    expect(endOfPkDay(2025, 11, 30).toISOString()).toBe("2025-11-30T18:59:59.999Z");
  });
  it("a date picker click on Nov 30 means Nov 30 in Pakistan, whatever this computer's zone is", () => {
    const clicked = new Date(2025, 10, 30); // local midnight of Nov 30 on THIS computer
    expect(pickerDayStart(clicked).toISOString()).toBe("2025-11-29T19:00:00.000Z");
    expect(pickerDayEnd(clicked).toISOString()).toBe("2025-11-30T18:59:59.999Z");
  });
  it("wall clock round trip keeps the Pakistan time of day", () => {
    const m = new Date("2025-12-01T00:30:00+05:00");
    const shown = pkToLocalWall(m); // what a picker shows on this computer
    expect([shown.getFullYear(), shown.getMonth() + 1, shown.getDate(), shown.getHours(), shown.getMinutes()]).toEqual([2025, 12, 1, 0, 30]);
    expect(localWallToPk(shown).getTime()).toBe(m.getTime());
  });
});

describe("display", () => {
  it("shows Pakistan dates with the year", () => {
    expect(formatPkDate(new Date("2025-12-31T23:30:00+05:00"))).toBe("31 Dec 2025");
    expect(formatPkDate(new Date("2026-01-01T00:30:00+05:00"))).toBe("1 Jan 2026");
    expect(formatPkDateTime(new Date("2026-12-01T16:24:00+05:00"))).toBe("1 Dec 2026, 4:24 PM");
    expect(formatPkDateTime(new Date("2026-12-01T00:05:00+05:00"))).toBe("1 Dec 2026, 12:05 AM");
    expect(formatPkDate(null)).toBe("-");
  });
});

describe("compareDates", () => {
  const list = [
    ["Feb 29 2028", "2028-02-29T10:00:00+05:00"], ["Dec 1", "2025-12-01T10:00:00+05:00"], ["Oct 31", "2025-10-31T10:00:00+05:00"],
    ["Jan 1 2026", "2026-01-01T10:00:00+05:00"], ["Nov 30", "2025-11-30T10:00:00+05:00"], ["Dec 31", "2025-12-31T10:00:00+05:00"], ["Nov 1", "2025-11-01T10:00:00+05:00"],
  ].map(([n, iso]) => ({ n, date: ts(iso) }));
  it("oldest first, newest first, with the year respected", () => {
    expect([...list].sort((a, b) => compareDates(a.date, b.date, "asc")).map((r) => r.n)).toEqual(["Oct 31", "Nov 1", "Nov 30", "Dec 1", "Dec 31", "Jan 1 2026", "Feb 29 2028"]);
    expect([...list].sort((a, b) => compareDates(a.date, b.date, "desc")).map((r) => r.n)).toEqual(["Feb 29 2028", "Jan 1 2026", "Dec 31", "Dec 1", "Nov 30", "Nov 1", "Oct 31"]);
  });
  it("a number date and a text date sit in their true place; a missing date is last in both directions", () => {
    const rows = [...list, { n: "NUMBER 24 Nov 2026", date: new Date("2026-11-24T10:00:00+05:00").getTime() }, { n: "TEXT 5 Jan 2020", date: "2020-01-05T10:00:00+05:00" }, { n: "NONE", date: undefined }];
    const asc = [...rows].sort((a, b) => compareDates(a.date, b.date, "asc")).map((r) => r.n), desc = [...rows].sort((a, b) => compareDates(a.date, b.date, "desc")).map((r) => r.n);
    expect(asc[0]).toBe("TEXT 5 Jan 2020"); expect(asc.at(-1)).toBe("NONE"); expect(asc.at(-2)).toBe("Feb 29 2028"); expect(asc.indexOf("NUMBER 24 Nov 2026")).toBe(asc.indexOf("Jan 1 2026") + 1);
    expect(desc[0]).toBe("Feb 29 2028"); expect(desc.at(-1)).toBe("NONE"); expect(desc.at(-2)).toBe("TEXT 5 Jan 2020");
  });
  it("January 2025 and January 2026 stay apart", () => {
    const a = new Date("2025-01-10T10:00:00+05:00"), b = new Date("2026-01-10T10:00:00+05:00");
    expect(compareDates(a, b, "asc")).toBeLessThan(0); expect(pkMonth(a)).not.toBe(pkMonth(b));
  });
});
