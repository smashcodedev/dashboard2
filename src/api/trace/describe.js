// Turns records into the short text and before/after values stored in a trace line.
import { FieldValue } from "firebase/firestore";
import { toDate } from "../../utils/pkTime";

export const rs = (n) =>
  `Rs ${(Number(n) || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

const times = (n) => (n === undefined || n === null || n === "" ? "" : ` x${n}`);
const join = (...parts) => parts.filter(Boolean).join(", ");

const LABELS = {
  sales: (d, id) =>
    join(`Sale ${d.orderId || id}`, d.productType && `${d.productType}${times(d.quantity)}`, rs(d.totalAmount)),
  payments: (d) => {
    const n = d.orderIds?.length || 0;
    return join(`Payment ${rs(d.amount)}`, d.source, `${n} ${n === 1 ? "order" : "orders"}`);
  },
  marketing: (d, id) => join(`Ad ${d.adId || id}`, d.expenseType, rs(d.amount)),
  damag: (d) => join(`Damage ${d.productType || d.itemName || "record"}${times(d.quantity)}`, rs(d.damageCost)),
  inventory: (d) => join(`Stock ${d.itemName || "item"}${times(d.unitsPurchased)}`, rs(d.totalCost)),
  things: (d) => join(`Sub-inventory ${d.itemName || "item"}${times(d.unitsPurchased)}`, d.unitCost && `${rs(d.unitCost)} each`),
  assests: (d) => join(`Asset ${d.itemName || "item"}${times(d.unitsPurchased)}`, d.unitCost && `${rs(d.unitCost)} each`),
  costing: (d) => join(`Cost of ${d.product || "product"}`, rs(d.cost)),
  stockMovements: (d) => join(`Stock ${d.type || "change"} ${d.product || ""}`.trim(), `${d.qtyChange > 0 ? "+" : ""}${d.qtyChange}`, d.reason),
  ordersFromWebsite: (d, id) => join(`Website order ${d.count_id || d.orderId || id}`, d.customerName),
  users: (d, id) => `User ${d.email || id}`,
};

export const labelOf = (col, data, id) => (LABELS[col]?.(data || {}, id) || `${col} ${id}`).slice(0, 300);

/* ---------- Before / after values ---------- */

const HIDDEN = /password|passwd|secret|token|api_?key/i;
const NOISE = new Set(["lastTraceId", "id", "updatedAt", "lastUpdated", "createdAt", "statusHistory"]);
const MAX_TEXT = 200;

/** Server times become "now", because the real value isn't known before saving. */
export const resolved = (data) =>
  Object.fromEntries(Object.entries(data || {}).map(([k, v]) => [k, v instanceof FieldValue ? new Date() : v]));

const cut = (s) => (s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT)}…` : s);
const simple = (v) => {
  if (v === undefined || v === null || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "boolean") return v;
  if (typeof v === "string") return cut(v);
  if (v instanceof Date || typeof v?.toDate === "function") return toDate(v);
  return cut(JSON.stringify(v));
};
const same = (a, b) => (a instanceof Date && b instanceof Date ? a.getTime() === b.getTime() : a === b);

/** [{ field, before, after }] for the fields that really changed. */
export const changedFields = (before, after) =>
  [...new Set([...Object.keys(before || {}), ...Object.keys(after || {})])]
    .filter((f) => !NOISE.has(f) && !f.startsWith("__") && !HIDDEN.test(f))
    .map((field) => ({ field, before: simple(before?.[field]), after: simple(after?.[field]) }))
    .filter((c) => !same(c.before, c.after));

/** Lower-case words used by the search box. */
export const keywordsOf = (label, ...ids) => {
  const words = [label, ...ids]
    .filter(Boolean)
    .flatMap((t) => String(t).toLowerCase().split(/\s+/))
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""));
  const parts = words.flatMap((w) => w.split(/[^\p{L}\p{N}]+/u));
  return [...new Set([...words, ...parts])].filter(Boolean).slice(0, 40);
};
