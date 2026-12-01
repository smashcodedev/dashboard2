import { deliveredStatuses, inProgressStatuses, returnStatuses, underAttemptStatuses } from "../../../utils/Constants";
import {
  toDate, toMillis, pkDay, parseDayString, addDaysStr, pickerDayStart, pickerDayEnd, todayPk,
} from "../../../utils/pkTime";

/* All date logic for the Overview AND the Sales page lives here (one copy), in Pakistan time. */

// The filters offered on the Overview and Sales pages. (Custom = the date-range picker.)
export const DATE_FILTERS = [
  { key: "today", label: "Today" },
  { key: "7", label: "Last 7 days" },
  { key: "30", label: "Last 30 days" },
  { key: "thisMonth", label: "This month" },
  { key: "lastMonth", label: "Last month" },
  { key: "thisYear", label: "This year" },
  { key: "all", label: "All" },
];

/**
 * The first and last Pakistan day ("YYYY-MM-DD") a filter covers, or null for "all".
 * Example, today = Tue 1 Dec 2026: today 1 Dec-1 Dec | 7 = 25 Nov-1 Dec | 30 = 2 Nov-1 Dec |
 * thisMonth 1 Dec-1 Dec | lastMonth 1 Nov-30 Nov | thisYear 1 Jan 2026-1 Dec 2026.
 */
export function getFilterRange(filter, now = Date.now()) {
  const today = todayPk(now);
  const t = parseDayString(today);
  const pad = (n) => String(n).padStart(2, "0");
  switch (filter) {
    case "today": return { from: today, to: today };
    case "thisMonth": return { from: `${t.y}-${pad(t.m)}-01`, to: today };
    case "lastMonth": {
      const firstThis = `${t.y}-${pad(t.m)}-01`;
      const lastPrev = addDaysStr(firstThis, -1);
      const p = parseDayString(lastPrev);
      return { from: `${p.y}-${pad(p.m)}-01`, to: lastPrev };
    }
    case "thisYear": return { from: `${t.y}-01-01`, to: today };
    case "all": case undefined: case null: case "": return null;
    default: {
      const n = Number(filter); // "7", "30" (and the old "90")
      if (Number.isInteger(n) && n > 0) return { from: addDaysStr(today, -(n - 1)), to: today };
      return null;
    }
  }
}

/** A date picker range is valid when "from" is not after "to" (both are calendar days). */
export const isRangeValid = (startDate, endDate) =>
  !startDate || !endDate || pickerDayStart(startDate) <= pickerDayStart(endDate);

/** The date a sale is reported under. Delivered -> delivered date, returned -> returned date, and so on; falls back to the order date. */
export const getRelevantDate = (sale, ByDate = false) => {
  const status = sale.orderStatus;
  const order = () => toDate(sale.date) || toDate(sale.createdAt);

  if (ByDate) return order();
  if (deliveredStatuses.includes(status)) return toDate(sale.deliveredAt) || toDate(sale.date);
  if (returnStatuses.includes(status)) return toDate(sale.returnedAt) || toDate(sale.date);
  if (inProgressStatuses.includes(status)) return toDate(sale.inProgressAt) || toDate(sale.date);
  if (underAttemptStatuses.includes(status)) return toDate(sale.underAttempt) || toDate(sale.date);
  return order();
};

/**
 * Is this date inside the chosen filter? Works in Pakistan time on every computer.
 * - custom range: from the start of the first picked day to the end of the last picked day (both days included)
 * - otherwise one of DATE_FILTERS
 * - a record with NO date or an unreadable date is only inside "All"
 */
export const isInRange = (dateValue, startDate, endDate, dateFilter, platform, now = Date.now()) => {
  const custom = startDate && endDate;
  const range = custom ? null : getFilterRange(dateFilter, now);
  if (!custom && !range) return true; // "all"

  const t = toMillis(dateValue);
  if (t === null) return false;

  if (custom) return t >= pickerDayStart(startDate).getTime() && t <= pickerDayEnd(endDate).getTime();
  const day = pkDay(t);
  return day >= range.from && day <= range.to;
};

export const isPlatformMatch = (sale, platform) => {
  if (!platform || platform === "all" || platform === undefined) return true;
  return sale?.platform?.toLowerCase() === platform?.toLowerCase();
};
