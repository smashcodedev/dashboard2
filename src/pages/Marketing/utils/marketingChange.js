import { pkMonth, formatPkDate, formatPkMonth, toMillis } from "../../../utils/pkTime";

const money = (n) => `Rs. ${Number(n || 0).toLocaleString()}`;

/** Total ad spend per Pakistan month ("2026-11" -> 5000) from a list of marketing entries. */
export function monthTotals(entries) {
  const totals = {};
  (entries || []).forEach((e) => {
    const m = pkMonth(e.date);
    if (m) totals[m] = (totals[m] || 0) + (Number(e.amount) || 0);
  });
  return totals;
}

/**
 * What an edit changes: the fields that differ (old -> new) and what happens to the monthly ad totals.
 * `entries` is the current full list (including the entry being edited).
 */
export function describeMarketingChange(oldEntry, next, entries) {
  const rows = [];
  const add = (label, from, to) => { if (from !== to) rows.push({ label, from, to }); };
  add("Date", formatPkDate(oldEntry.date), formatPkDate(next.date));
  add("Expense type", oldEntry.expenseType || "-", next.expenseType || "-");
  add("Ad ID", oldEntry.adId || "-", String(next.adId ?? "").trim() || "-");
  add("Amount", money(oldEntry.amount), money(next.amount));
  const range = (e) => (e?.startDate && e?.endDate ? `${formatPkDate(e.startDate)} → ${formatPkDate(e.endDate)}` : "No range");
  add("Order date range", range(oldEntry), range(next));

  const oldMonth = pkMonth(oldEntry.date), newMonth = pkMonth(next.date);
  const before = monthTotals(entries);
  const after = monthTotals((entries || []).map((e) => (e.id === oldEntry.id ? { ...e, date: next.date, amount: Number(next.amount) } : e)));
  const months = [...new Set([oldMonth, newMonth].filter(Boolean))].sort();
  const monthImpact = months
    .filter((m) => (before[m] || 0) !== (after[m] || 0))
    .map((m) => ({ month: m, label: formatPkMonth(`${m}-15`), from: before[m] || 0, to: after[m] || 0 }));

  return {
    changed: rows.length > 0,
    rows,
    monthImpact,
    movesMonth: !!oldMonth && !!newMonth && oldMonth !== newMonth,
    validDates: toMillis(next.date) !== null,
  };
}
