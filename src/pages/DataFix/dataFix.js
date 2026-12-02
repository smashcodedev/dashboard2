// TEMPORARY data-fix logic (Step 12). Nothing here writes; it only works out what WOULD change.
// Two groups can be applied: (N1) number dates -> real dates, (S2) "WIndow Mug" -> "Window Mug".
// Everything else is a REPORT for you to look at (nothing is guessed or changed).
import { toMillis, formatPkDateTime } from "../../utils/pkTime";

const KNOWN = ["Simple Mug", "Magic Mug", "Window Mug"];
const norm = (s) => String(s ?? "").trim().replace(/\s+/g, " ").toLowerCase();
const DELIVERED = ["Delivered", "Reattempt-Delivered"];
const DAY = 86400000;

export const money = (n) => "Rs " + Math.round(Number(n) || 0).toLocaleString("en-US");

export function findDataProblems(sales = [], { n4Ids = ["ORD-196"] } = {}) {
  const numberDates = [], names = [], deliveredBeforeOrdered = [], longGap = [], sameAsOrder = [], oldFormula = [];

  sales.forEach((s) => {
    const label = s.orderId || s.trackingId || s.id;
    const base = { id: s.id, orderId: label, product: s.productType, total: Number(s.totalAmount) || 0 };

    // N1: the date was saved as a plain number (milliseconds)
    if (typeof s.date === "number" && Number.isFinite(s.date)) {
      numberDates.push({ ...base, field: "date", before: s.date, after: new Date(s.date), afterText: formatPkDateTime(new Date(s.date)), reason: "Date saved as a number" });
    }
    // S2: a known product written with odd capitals or spaces
    const canon = KNOWN.find((k) => norm(k) === norm(s.productType));
    if (canon && canon !== s.productType) {
      names.push({ ...base, field: "productType", before: s.productType, after: canon, afterText: canon, reason: "Same product, written differently" });
    }

    const order = toMillis(s.date), del = toMillis(s.deliveredAt);
    if (DELIVERED.includes(s.orderStatus) && order !== null && del !== null) {
      if (del < order) deliveredBeforeOrdered.push({ ...base, field: "deliveredAt", before: formatPkDateTime(s.deliveredAt), after: "(you correct it)", reason: `Delivered ${Math.round((order - del) / DAY)} day(s) before it was ordered (${formatPkDateTime(s.date)})` });
      else if (del - order > 90 * DAY) longGap.push({ ...base, field: "deliveredAt", before: formatPkDateTime(s.deliveredAt), after: "(check)", reason: `${Math.round((del - order) / DAY)} days between order and delivery` });
      if (del === order) sameAsOrder.push({ ...base, field: "deliveredAt", before: formatPkDateTime(s.deliveredAt), after: "(left as it is)", reason: "Delivered date equals the order date" });
    }
    if (n4Ids.includes(s.orderId)) oldFormula.push({ ...base, field: "netProfit", before: s.netProfit, after: "(recalculate in the Sales edit popup)", reason: "Profit saved with an old formula" });
  });

  const sum = (rows) => rows.reduce((t, r) => t + r.total, 0);
  return {
    applicable: { numberDates, names },
    reports: { deliveredBeforeOrdered, longGap, sameAsOrder, oldFormula },
    totals: { numberDates: [numberDates.length, sum(numberDates)], names: [names.length, sum(names)], sameAsOrder: [sameAsOrder.length, sum(sameAsOrder)] },
  };
}

/** Only the two applicable groups, as [{ id, changes: { field: newValue }, old: { field: oldValue } }]. */
export function buildChanges(problems, groups = { numberDates: true, names: true }) {
  const by = {};
  Object.entries(problems.applicable).forEach(([g, rows]) => {
    if (!groups[g]) return;
    rows.forEach((r) => {
      by[r.id] ??= { id: r.id, orderId: r.orderId, changes: {}, old: {} };
      by[r.id].changes[r.field] = r.after;
      by[r.id].old[r.field] = r.before;
    });
  });
  return Object.values(by);
}

export const toCsv = (rows) => {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return "﻿" + ["Order id,Field,Before,After,Reason", ...rows.map((r) => [r.orderId, r.field, r.before, r.afterText ?? r.after, r.reason].map(q).join(","))].join("\r\n");
};
