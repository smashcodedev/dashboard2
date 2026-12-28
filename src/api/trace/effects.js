// "Effect": how one action changed the numbers.
//
// The app's own calculation functions are run twice, on the changed records
// before and after the action, and the difference is the effect. Every number
// here is a sum over records, so this gives the exact change without reading
// anything extra. The totals shown next to it need the full lists, so they are
// filled in only when this browser already has those lists loaded.
import { filterOverviewData } from "../../pages/Overview/utils/OverviewFilteredData";
import { calculateOverviewSummary, calculatePaymentCards, calculateStatusTotals } from "../../pages/Overview/utils/overviewCalc";
import { calculateInventoryUsage } from "../../pages/Inventory/utils/usage";
import { summarize } from "../../pages/Cohort/utils/cohort";
import { computeStock, normalizeName } from "../../utils/stockModel";

const overview = ({ sales, payments, marketing, damag }) => {
  // All dates, all platforms, Marketing and Damage switched on
  const data = filterOverviewData({ Sales: sales, Payments: payments, Marketing: marketing, Damag: damag });
  const { summary: s, totalToReceive, totalReceived } = calculateOverviewSummary(data, { showMarketing: true, showDamage: true });
  const t = calculateStatusTotals(data);
  const cards = calculatePaymentCards({ totalToReceive, totalReceived, inReturnSummary: t.inReturnSummary, summary: s });
  return [
    ["Total Sales", "Rs", s.totalSalesDates],
    ["Total Sales units", "units", s.totalUnitsDates],
    ["Under-Progress Sales", "Rs", t.underProgressSummary.totalSales],
    ["Under-Progress units", "units", t.underProgressSummary.totalUnits],
    ["In-Progress Sales", "Rs", t.inProgressSummary.totalSales],
    ["In-Progress units", "units", t.inProgressSummary.totalUnits],
    ["Total Returns", "Rs", t.inReturnSummary.totalSales],
    ["Total Returns units", "units", t.inReturnSummary.totalUnits],
    ["Net Sales (delivered)", "Rs", s.netSales],
    ["Net Sales units (delivered)", "units", s.netUnits],
    ["Direct Costs", "Rs", s.directCosts],
    ["Gross Profit", "Rs", s.grossProfit],
    ["Indirect Costs", "Rs", s.indirectCosts],
    ["Advertisement Expense", "Rs", s.advertisement],
    ["Damage Cost", "Rs", s.damagCost],
    ["Return costs", "Rs", s.returnsDaraz.amount + s.returnsWebsite.amount + s.returnWhatapp.amount],
    ["Net Profit/Loss", "Rs", s.netProfit],
    ["Advance Received (delivered orders)", "Rs", s.advanceDelivered],
    ["Advance Held (not delivered yet)", "Rs", s.advanceOpen],
    ["To Receive", "Rs", totalToReceive],
    ["Final Amount", "Rs", cards.final],
    ["Received", "Rs", totalReceived],
    ["Pending", "Rs", cards.pending],
  ];
};

const cohorts = ({ sales }) => {
  const s = summarize(sales);
  return [
    ["Total orders", "orders", s.orders],
    ["Under Progress orders", "orders", s.underProgress.orders],
    ["In-Progress orders", "orders", s.inProgress.orders],
    ["Delivered orders", "orders", s.delivered.orders],
    ["Returned orders", "orders", s.returned.orders],
  ];
};

const titled = (name) => name.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
const stock = ({ inventory, sales }) => [
  ...Object.entries(computeStock(inventory, sales))
    .filter(([key]) => key)
    .map(([key, r]) => [`${titled(normalizeName(r.name) || key)} stock`, "units", r.available]),
  ["Total stock cost", "Rs", inventory.reduce((sum, i) => sum + Number(i.totalCost || 0), 0)],
];

// Each group of numbers, and the lists it is calculated from
const GROUPS = [
  { tab: "Overview", needs: ["sales", "payments", "marketing", "damag"], run: overview },
  { tab: "Order Cohorts", needs: ["sales"], run: cohorts },
  { tab: "Inventory", needs: ["inventory", "sales"], run: stock },
];

const round = (n) => Math.round(n * 100) / 100;
const isNumber = (n) => typeof n === "number" && Number.isFinite(n);
const lists = (records, side) => {
  const out = { sales: [], payments: [], marketing: [], damag: [], inventory: [] };
  records.forEach((r) => {
    if (out[r.collection] && r[side]) out[r.collection].push({ ...r[side], id: r.id });
  });
  return out;
};

/**
 * records: [{ collection, id, before, after }] (before null = added, after null = deleted)
 * loaded: { sales, payments, ... } lists this browser already has, or undefined
 */
export const measureEffect = (records, loaded = {}, notes = []) => {
  const touched = new Set(records.map((r) => r.collection));
  const before = lists(records, "before");
  const after = lists(records, "after");
  const items = [];
  const notMeasured = [];

  // A loaded list with the changed records swapped for one side
  const withSide = (needs, side) =>
    Object.fromEntries(
      Object.keys(before).map((col) => {
        if (!needs.includes(col)) return [col, []];
        const ids = new Set(records.filter((r) => r.collection === col).map((r) => r.id));
        return [col, [...loaded[col].filter((x) => !ids.has(x.id)), ...side[col]]];
      })
    );

  GROUPS.filter((g) => g.needs.some((n) => touched.has(n))).forEach(({ tab, needs, run }) => {
    try {
      const value = (rows) => new Map(rows.map(([stat, unit, v]) => [stat, { unit, v }]));
      const b = value(run(before));
      const a = value(run(after));
      const changed = [...new Set([...b.keys(), ...a.keys()])]
        .map((stat) => ({ stat, unit: (b.get(stat) || a.get(stat)).unit, from: b.get(stat)?.v ?? 0, to: a.get(stat)?.v ?? 0 }))
        .filter((c) => {
          if (isNumber(c.from) && isNumber(c.to)) return round(c.to - c.from) !== 0;
          if (c.from !== c.to) notMeasured.push(`${tab}: ${c.stat}`);
          return false;
        });
      if (!changed.length) return;

      let totalsBefore = null;
      let totalsAfter = null;
      if (needs.every((n) => Array.isArray(loaded[n]))) {
        totalsBefore = value(run(withSide(needs, before)));
        totalsAfter = value(run(withSide(needs, after)));
      }
      const total = (map, stat) => (isNumber(map?.get(stat)?.v) ? round(map.get(stat).v) : null);
      changed.forEach((c) =>
        items.push({
          tab, stat: c.stat, unit: c.unit, change: round(c.to - c.from),
          before: total(totalsBefore, c.stat), after: total(totalsAfter, c.stat),
        })
      );
    } catch {
      notMeasured.push(tab); // e.g. a record with a value the calculation cannot read
    }
  });

  // Sub-inventory "Used" is based on how many orders exist
  const orders = after.sales.length - before.sales.length;
  if (orders) {
    if (Array.isArray(loaded.things)) {
      loaded.things.forEach((t) => {
        const perOrder = calculateInventoryUsage(t, after.sales).used - calculateInventoryUsage(t, before.sales).used;
        if (perOrder) {
          items.push({ tab: "Sub-inventory", stat: `${t.itemName} used`, unit: "units", change: round(perOrder), before: null, after: null });
        }
      });
    } else notMeasured.push("Sub-inventory: Used");
  }

  return { items: items.slice(0, 60), notes: notes.filter(Boolean), notMeasured };
};
