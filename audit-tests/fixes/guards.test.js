// Step 13 tests (pure): the delivered-before-order warning and the importer's date reading.
import { describe, it, expect } from "vitest";
import { Timestamp } from "firebase/firestore";
import { deliveredBeforeOrderMessage } from "../../src/pages/sales/utils/dateGuards.js";
import { normalizeToTimestamp } from "../../src/pages/Uplaod/normalizeDate.js";

const P = (s) => new Date(s + ":00+05:00");
describe("delivered before ordered warning", () => {
  it("warns with both dates when delivery is earlier", () => {
    const m = deliveredBeforeOrderMessage(P("2026-11-10T10:00"), P("2026-11-05T10:00"));
    expect(m).toContain("5 Nov 2026"); expect(m).toContain("10 Nov 2026"); expect(m).toContain("Save anyway?");
  });
  it("no warning when same time, later, or a date is missing", () => {
    expect(deliveredBeforeOrderMessage(P("2026-11-10T10:00"), P("2026-11-10T10:00"))).toBe("");
    expect(deliveredBeforeOrderMessage(P("2026-11-10T10:00"), P("2026-11-12T10:00"))).toBe("");
    expect(deliveredBeforeOrderMessage(undefined, P("2026-11-12T10:00"))).toBe("");
    expect(deliveredBeforeOrderMessage(P("2026-11-10T10:00"), null)).toBe("");
  });
});
describe("importer dates", () => {
  it("a number (milliseconds or seconds) becomes a real date, never stays a number", () => {
    const ms = P("2026-11-24T14:44").getTime();
    expect(normalizeToTimestamp(ms).toMillis()).toBe(ms);
    expect(normalizeToTimestamp(ms / 1000).toMillis()).toBe(ms);
    expect(normalizeToTimestamp(5)).toBeNull(); // not a date
  });
  it("dd/mm/yyyy is day first and means 12:00 AM Pakistan time", () => {
    expect(normalizeToTimestamp("01/11/2025").toMillis()).toBe(P("2025-11-01T00:00").getTime());
    expect(normalizeToTimestamp("3-4-25").toMillis()).toBe(P("2025-04-03T00:00").getTime());
  });
  it("impossible dates and junk are refused, not saved", () => {
    expect(normalizeToTimestamp("31/13/2025")).toBeNull();
    expect(normalizeToTimestamp("hello")).toBeNull();
    expect(normalizeToTimestamp({})).toBeNull();
  });
  it("ISO strings and Timestamps are kept", () => {
    expect(normalizeToTimestamp("2026-11-01T10:00:00+05:00").toMillis()).toBe(P("2026-11-01T10:00").getTime());
    const t = Timestamp.now(); expect(normalizeToTimestamp(t)).toBe(t);
  });
});
