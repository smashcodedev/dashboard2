/* ------------------------------------------------------------------
   Helpers for a marketing ad's order-date range.
   An ad tags sales whose ORDER DATE (sale.date, else sale.createdAt)
   falls inside [startDate, endDate]. Status dates are never used.
------------------------------------------------------------------- */

/** Firestore Timestamp | {seconds} | Date | string → Date (or null) */
export const toJsDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) return isNaN(value) ? null : value;
  if (typeof value?.toDate === "function") return value.toDate();
  if (typeof value?.seconds === "number") return new Date(value.seconds * 1000);
  const d = new Date(value);
  return isNaN(d) ? null : d;
};

export const startOfDay = (value) => {
  const d = toJsDate(value);
  if (!d) return null;
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  return out;
};

export const endOfDay = (value) => {
  const d = toJsDate(value);
  if (!d) return null;
  const out = new Date(d);
  out.setHours(23, 59, 59, 999);
  return out;
};

/** The ad's range as [start 00:00, end 23:59:59], or null if it has none */
export const getAdRange = (ad) => {
  const start = startOfDay(ad?.startDate);
  const end = endOfDay(ad?.endDate);
  if (!start || !end || start > end) return null;
  return { start, end };
};

/** Which sale platforms an expense type is allowed to tag (null = all) */
export const PLATFORMS_BY_EXPENSE_TYPE = {
  "Daraz Ad": ["daraz"],
  "Meta Ad": ["website", "whatsapp"],
  Other: null,
};

export const platformMatchesExpenseType = (sale, expenseType) => {
  const allowed = PLATFORMS_BY_EXPENSE_TYPE[expenseType] ?? null;
  if (!allowed) return true;
  return allowed.includes(String(sale?.platform || "").toLowerCase());
};

/** The order date of a sale (never a status date) */
export const getSaleOrderDate = (sale) =>
  toJsDate(sale?.date) || toJsDate(sale?.createdAt);

export const isSaleInAdRange = (sale, range) => {
  if (!range) return false;
  const d = getSaleOrderDate(sale);
  return !!d && d >= range.start && d <= range.end;
};

export const formatShortDate = (value) => {
  const d = toJsDate(value);
  return d
    ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "";
};
