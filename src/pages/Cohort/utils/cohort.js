import { deliveredStatuses, inProgressStatuses, returnStatuses } from "../../../utils/Constants";
import { pkDay } from "../../../utils/pkTime";

/** How an order ended up now. Any unknown status counts as underProgress, so every order is counted once. */
export function outcomeOf(status) {
  if (deliveredStatuses.includes(status)) return "delivered";
  if (returnStatuses.includes(status)) return "returned";
  if (inProgressStatuses.includes(status)) return "inProgress";
  return "underProgress";
}

/** The Pakistan-time day (YYYY-MM-DD) the order was created. Never a delivery or return date. */
export const orderDay = (sale) => pkDay(sale?.date ?? sale?.createdAt);

const same = (a, b) => String(a ?? "").trim().toLowerCase() === String(b ?? "").trim().toLowerCase();
const wanted = (v) => v !== undefined && v !== null && v !== "" && v !== "all";

/** Inclusive date range on the order day. An order with no date is left out when a range is set. */
export function filterOrders(sales = [], { from, to, product, platform, manager } = {}) {
  return sales.filter((s) => {
    if (from || to) {
      const day = orderDay(s);
      if (!day) return false;
      if (from && day < from) return false;
      if (to && day > to) return false;
    }
    if (wanted(product) && !same(s.productType, product)) return false;
    if (wanted(platform) && !same(s.platform, platform)) return false;
    if (wanted(manager) && !same(s.saleman, manager)) return false;
    return true;
  });
}

const orderValue = (s) => {
  const v = Number(s?.totalAmount);
  return Number.isFinite(v) && s?.totalAmount !== undefined && s?.totalAmount !== null && s?.totalAmount !== "" ? v : (Number(s?.quantity) || 0) * (Number(s?.salesPrice) || 0);
};

const empty = () => ({ orders: 0, units: 0 });

/** Counts for a group of orders. delivered + returned + inProgress + underProgress = orders (also for units). */
export function summarize(orders = []) {
  const out = { orders: orders.length, units: 0, value: 0, delivered: empty(), returned: empty(), inProgress: empty(), underProgress: empty() };
  for (const s of orders) {
    const q = Number(s?.quantity) || 0;
    out.units += q;
    out.value += orderValue(s);
    const bucket = out[outcomeOf(s?.orderStatus)];
    bucket.orders += 1;
    bucket.units += q;
  }
  out.deliveryRate = out.orders ? (out.delivered.orders / out.orders) * 100 : 0;
  out.returnRate = out.orders ? (out.returned.orders / out.orders) * 100 : 0;
  return out;
}

/** One summarized row per order day, newest first. Orders without a date are left out. */
export function byDay(orders = []) {
  const groups = new Map();
  for (const s of orders) {
    const day = orderDay(s);
    if (!day) continue;
    if (!groups.has(day)) groups.set(day, []);
    groups.get(day).push(s);
  }
  return [...groups.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([day, list]) => ({ day, ...summarize(list) }));
}
