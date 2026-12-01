// Pakistan time helpers. Every date in the app is read, compared, grouped and shown in Pakistan time
// (UTC+5, no daylight saving), whatever time zone the computer is set to.

export const PK_OFFSET_MS = 5 * 60 * 60 * 1000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n) => String(n).padStart(2, "0");

/** Any saved date (Firestore Timestamp, Date, number, ISO text, "YYYY-MM-DD") -> milliseconds, or null if missing/unreadable. */
export function toMillis(v) {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? (Math.abs(v) < 1e11 ? v * 1000 : v) : null; // seconds or milliseconds
  if (v instanceof Date) { const t = v.getTime(); return Number.isNaN(t) ? null : t; }
  if (typeof v.toMillis === "function") return v.toMillis();
  if (typeof v.toDate === "function") { const t = v.toDate().getTime(); return Number.isNaN(t) ? null : t; }
  if (typeof v.seconds === "number") return v.seconds * 1000 + Math.floor((v.nanoseconds || 0) / 1e6);
  if (typeof v === "string") {
    const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/); // a plain day means that day in Pakistan, not in UTC
    if (m) return startOfPkDay(+m[1], +m[2], +m[3]).getTime();
    const t = Date.parse(v);
    return Number.isNaN(t) ? null : t;
  }
  return null;
}
export const toDate = (v) => { const t = toMillis(v); return t === null ? null : new Date(t); };

/** Year, month (1-12), day, hour, minute, second in Pakistan time. */
export function pkParts(v) {
  const t = toMillis(v);
  if (t === null) return null;
  const d = new Date(t + PK_OFFSET_MS);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds(), ms: d.getUTCMilliseconds(), dow: d.getUTCDay() };
}
/** "YYYY-MM-DD" in Pakistan time, or null. */
export function pkDay(v) { const p = pkParts(v); return p ? `${p.y}-${pad(p.m)}-${pad(p.d)}` : null; }
/** "YYYY-MM" in Pakistan time, or null. */
export function pkMonth(v) { const p = pkParts(v); return p ? `${p.y}-${pad(p.m)}` : null; }

/** Moment when a Pakistan day starts (12:00 AM) / ends (11:59:59.999 PM). Month is 1-12. */
export const startOfPkDay = (y, m, d) => new Date(Date.UTC(y, m - 1, d) - PK_OFFSET_MS);
export const endOfPkDay = (y, m, d) => new Date(Date.UTC(y, m - 1, d + 1) - PK_OFFSET_MS - 1);
export const parseDayString = (s) => { const m = String(s).match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; };
export const startOfPkDayStr = (s) => { const p = parseDayString(s); return p ? startOfPkDay(p.y, p.m, p.d) : null; };
export const endOfPkDayStr = (s) => { const p = parseDayString(s); return p ? endOfPkDay(p.y, p.m, p.d) : null; };
/** Day string plus n days ("2026-12-01", -6 -> "2026-11-25"). */
export function addDaysStr(s, n) { const p = parseDayString(s); const t = new Date(Date.UTC(p.y, p.m - 1, p.d + n)); return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`; }
export const todayPk = (now = Date.now()) => pkDay(now);

/** A date picker hands over a Date at the computer's local midnight. The calendar DAY the user clicked is what matters,
 *  so turn it into the start / end of that same day in Pakistan time. */
export const pickerDayStart = (d) => (d ? startOfPkDay(d.getFullYear(), d.getMonth() + 1, d.getDate()) : null);
export const pickerDayEnd = (d) => (d ? endOfPkDay(d.getFullYear(), d.getMonth() + 1, d.getDate()) : null);

/** For single-date pickers. They show and edit the computer's wall clock, so we convert in both directions:
 *  saved moment -> local Date showing the Pakistan wall clock; picked local wall clock -> the Pakistan moment. */
export function pkToLocalWall(v) {
  const p = pkParts(v);
  return p ? new Date(p.y, p.m - 1, p.d, p.h, p.mi, p.s, p.ms) : null;
}
export function localWallToPk(d) {
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return d;
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()) - PK_OFFSET_MS);
}

/** "1 Dec 2026" */
export function formatPkDate(v, fallback = "-") {
  const p = pkParts(v);
  return p ? `${p.d} ${MONTHS[p.m - 1]} ${p.y}` : fallback;
}
/** "1 Dec 2026, 4:24 PM" */
export function formatPkDateTime(v, fallback = "-") {
  const p = pkParts(v);
  if (!p) return fallback;
  const h12 = p.h % 12 === 0 ? 12 : p.h % 12;
  return `${p.d} ${MONTHS[p.m - 1]} ${p.y}, ${h12}:${pad(p.mi)} ${p.h < 12 ? "AM" : "PM"}`;
}
/** "4:24 PM" */
export function formatPkTime(v, fallback = "-") {
  const p = pkParts(v);
  if (!p) return fallback;
  const h12 = p.h % 12 === 0 ? 12 : p.h % 12;
  return `${h12}:${pad(p.mi)} ${p.h < 12 ? "AM" : "PM"}`;
}
/** "Nov 2025" */
export function formatPkMonth(v, fallback = "-") {
  const p = pkParts(v);
  return p ? `${MONTHS[p.m - 1]} ${p.y}` : fallback;
}

/** Compare two saved dates of any kind. Missing dates always go last, in both directions.
 *  dir is "asc" (oldest first) or "desc" (newest first). */
export function compareDates(a, b, dir = "asc") {
  const ta = toMillis(a), tb = toMillis(b);
  if (ta === null && tb === null) return 0;
  if (ta === null) return 1;
  if (tb === null) return -1;
  return dir === "asc" ? ta - tb : tb - ta;
}
