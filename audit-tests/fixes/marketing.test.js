// Step 4 tests (pure): the checks for adding/editing an ad-spend entry, and the "what changes" summary shown in the popup.
import { describe, it, expect } from "vitest";
import { validateMarketing } from "../../src/api/Marketing/validateMarketing.js";
import { describeMarketingChange, monthTotals } from "../../src/pages/Marketing/utils/marketingChange.js";

const P = (s) => new Date(s + "+05:00");
const good = { date: P("2026-12-01T00:30:00"), expenseType: "Meta Ad", adId: "AD-1", amount: 2000 };

describe("validateMarketing", () => {
  it("accepts a good entry", () => expect(validateMarketing(good)).toEqual([]));
  it("amount must be above 0 (0, negative, empty, text are refused)", () => {
    for (const amount of [0, -5, "", "abc", null, undefined]) expect(validateMarketing({ ...good, amount }).join()).toContain("Amount must be more than 0");
    expect(validateMarketing({ ...good, amount: "2500" })).toEqual([]);
  });
  it("a valid date is required when editing; the Add form may leave it empty (server time is used)", () => {
    expect(validateMarketing({ ...good, date: "" }).join()).toContain("valid date");
    expect(validateMarketing({ ...good, date: "nonsense" }).join()).toContain("valid date");
    expect(validateMarketing({ ...good, date: "" }, { requireDate: false })).toEqual([]);
    expect(validateMarketing({ ...good, date: "nonsense" }, { requireDate: false }).join()).toContain("valid date");
  });
  it("expense type and Ad ID are required", () => {
    expect(validateMarketing({ ...good, expenseType: "" }).join()).toContain("expense type");
    expect(validateMarketing({ ...good, adId: "  " }).join()).toContain("Ad ID");
  });
});

describe("describeMarketingChange", () => {
  const entries = [
    { id: "a", date: P("2026-11-30T23:30:00"), amount: 1000, expenseType: "Meta Ad", adId: "AD-0" },
    { id: "b", date: P("2026-12-01T00:30:00"), amount: 2000, expenseType: "Meta Ad", adId: "AD-1" },
    { id: "c", date: P("2026-12-20T10:00:00"), amount: 500, expenseType: "Daraz Ad", adId: "AD-2" },
  ];
  it("monthly totals use Pakistan months (00:30 on 1 Dec is December)", () => {
    expect(monthTotals(entries)).toEqual({ "2026-11": 1000, "2026-12": 2500 });
  });
  it("amount change: shows before and after, and the month total", () => {
    const c = describeMarketingChange(entries[1], { ...entries[1], amount: 2500 }, entries);
    expect(c.changed).toBe(true); expect(c.movesMonth).toBe(false);
    expect(c.rows).toEqual([{ label: "Amount", from: "Rs. 2,000", to: "Rs. 2,500" }]);
    expect(c.monthImpact).toEqual([{ month: "2026-12", label: "Dec 2026", from: 2500, to: 3000 }]);
  });
  it("moving an entry to another month shows both months (Dec 1 -> Nov 30)", () => {
    const c = describeMarketingChange(entries[1], { ...entries[1], date: P("2026-11-30T12:00:00") }, entries);
    expect(c.movesMonth).toBe(true);
    expect(c.monthImpact).toEqual([{ month: "2026-11", label: "Nov 2026", from: 1000, to: 3000 }, { month: "2026-12", label: "Dec 2026", from: 2500, to: 500 }]);
  });
  it("nothing changed -> changed is false", () => {
    expect(describeMarketingChange(entries[1], { ...entries[1] }, entries).changed).toBe(false);
  });
});
