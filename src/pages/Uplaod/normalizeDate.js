import { Timestamp } from "firebase/firestore";

/**
 * Turns an imported value into a Firestore Timestamp (or returns null when it is not a date).
 * Numbers are never kept as numbers: more than 1e11 is milliseconds, otherwise seconds (Excel serials are not guessed).
 * dd/mm/yyyy is read as day first. Dates are the Pakistan calendar day at 12:00 AM (UTC+5).
 */
export function normalizeToTimestamp(value) {
  if (value instanceof Timestamp) return value;
  if (value instanceof Date && !isNaN(value.getTime())) return Timestamp.fromDate(value);
  if (typeof value === "number" && Number.isFinite(value)) {
    const ms = value > 1e11 ? value : value * 1000;
    return value > 1e9 ? Timestamp.fromMillis(ms) : null;
  }
  if (typeof value === "string") {
    const v = value.trim();
    const dmy = v.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2}|\d{4})$/);
    if (dmy) {
      let [, day, month, year] = dmy.map(Number);
      if (year < 100) year += year < 50 ? 2000 : 1900;
      if (month < 1 || month > 12 || day < 1 || day > 31) return null;
      const d = new Date(Date.UTC(year, month - 1, day) - 5 * 3600000); // 12:00 AM Pakistan time
      return isNaN(d.getTime()) ? null : Timestamp.fromDate(d);
    }
    if (!isNaN(Date.parse(v))) return Timestamp.fromDate(new Date(v));
  }
  return null;
}
