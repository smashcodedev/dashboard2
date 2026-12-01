import { toMillis } from "../../../utils/pkTime";

const digits = (v) => String(v ?? "").replace(/\D/g, "");
const norm = (s) => String(s ?? "").trim().toLowerCase();
const TEN_MINUTES = 10 * 60 * 1000;

/**
 * Looks for a sale that looks like the same order: same phone, same product, same total amount, entered within 10 minutes.
 * by: "created" (dashboard: the other sale was saved in the last 10 minutes) or
 *     "date" (website: the other sale's order date is within 10 minutes of this order's date).
 * Returns the matching sale or null. Used to ask "Possible duplicate, continue?" (never blocks).
 */
export function findPossibleDuplicate(sale, existingSales, { by = "created", now = Date.now(), windowMs = TEN_MINUTES } = {}) {
  const phone = digits(sale.phone);
  if (!phone) return null;
  const total = Number(sale.totalAmount) || (Number(sale.quantity) || 0) * (Number(sale.salesPrice) || 0);
  const mine = by === "date" ? toMillis(sale.date) : now;
  if (mine === null) return null;
  return (
    (existingSales || []).find((s) => {
      if (sale.websiteOrderid && s.websiteOrderid === sale.websiteOrderid) return false; // the same website order is handled separately
      if (digits(s.phone ?? s.Phone) !== phone || norm(s.productType) !== norm(sale.productType)) return false;
      if ((Number(s.totalAmount) || 0) !== total) return false;
      const other = toMillis(by === "date" ? s.date : s.createdAt);
      return other !== null && Math.abs(mine - other) <= windowMs;
    }) || null
  );
}
