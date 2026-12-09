import { deliveredStatuses, inProgressStatuses, returnStatuses } from "../../../utils/Constants";
import { pkDay } from "../../../utils/pkTime";

/**
 * delivered / returned / inProgress (with the courier) / underProgress (still being made), from the order's LATEST status
 * (same status lists the Overview uses). A status we don't know counts as underProgress so every order is counted once.
 */
export const outcomeOf = (status) =>
  deliveredStatuses.includes(status) ? "delivered"
    : returnStatuses.includes(status) ? "returned"
    : inProgressStatuses.includes(status) ? "inProgress"
    : "underProgress";

/** The day the order was created (Pakistan day, "YYYY-MM-DD"): the order date, never a delivery or return date. */
export const orderDay = (sale) => pkDay(sale?.date ?? sale?.createdAt);

const lower = (v) => String(v ?? "").trim().toLowerCase();

/** Orders created inside the range (both ends included) that match the other filters. "all" or "" = no filter. */
export function filterOrders(sales, { from = "", to = "", product = "all", platform = "all", manager = "all" } = {}) {
  return (sales || []).filter((s) => {
    const day = orderDay(s);
    if ((from || to) && !day) return false; // an order with no date can't be placed in a date range
    if (from && day < from) return false;
    if (to && day > to) return false;
    if (product !== "all" && lower(s.productType) !== lower(product)) return false;
    if (platform !== "all" && lower(s.platform) !== lower(platform)) return false;
    if (manager !== "all" && lower(s.saleman) !== lower(manager)) return false;
    return true;
  });
}

const emptyTotals = () => ({
  orders: 0, units: 0, value: 0,
  delivered: { orders: 0, units: 0 },
  returned: { orders: 0, units: 0 },
  inProgress: { orders: 0, units: 0 },
  underProgress: { orders: 0, units: 0 },
});

const orderValue = (s) => Number(s.totalAmount) || (Number(s.quantity) || 0) * (Number(s.salesPrice) || 0);

/** Totals for a list of orders. Every order is counted exactly once, under its latest status. */
export function summarize(orders) {
  const t = emptyTotals();
  (orders || []).forEach((s) => {
    const units = Number(s.quantity) || 0;
    t.orders += 1;
    t.units += units;
    t.value += orderValue(s);
    const o = t[outcomeOf(s.orderStatus)];
    o.orders += 1;
    o.units += units;
  });
  t.deliveryRate = t.orders ? (t.delivered.orders / t.orders) * 100 : 0;
  t.returnRate = t.orders ? (t.returned.orders / t.orders) * 100 : 0;
  return t;
}

/** One row per order day (newest day first), each with its own totals. Orders with no date are left out. */
export function byDay(orders) {
  const days = {};
  (orders || []).forEach((s) => {
    const d = orderDay(s);
    if (!d) return;
    (days[d] = days[d] || []).push(s);
  });
  return Object.keys(days).sort().reverse().map((day) => ({ day, ...summarize(days[day]) }));
}
