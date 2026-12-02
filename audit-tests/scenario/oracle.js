// INDEPENDENT oracle: computes what every number should be from the scenario ledger only.
// It never imports app code. Business assumptions are listed in data.js (ASSUMPTIONS).
import { CARD_PRODUCTS, DESIGN, MM, SM, WM, TH, SF, DF } from "./data.js";

const fmtPk = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" });
export const pkDay = (d) => fmtPk.format(d); // YYYY-MM-DD in Pakistan time
const norm = (s) => String(s || "").trim().toLowerCase();
const r2 = (n) => Math.round(n * 100) / 100;

export const newLedger = () => ({ buys: [], sales: [], marketing: [], payments: [], damag: [] });

const OUT = ["In-Progress", "Delivered", "Reattempt-In-Progress", "Reattempt-Delivered", "Return", "Reattempt Returned", "Declined", "broken"];
const REATT = ["Reattempt-In-Progress", "Reattempt-Delivered", "Reattempt Returned"];
const DELIVERED = ["Delivered", "Reattempt-Delivered"];
const RETURNS = ["Return", "Reattempt Returned", "Declined", "broken"];
const INPROG = ["In-Progress", "Reattempt-In-Progress"];
const UNDER = ["order-confirm", "design-done", "Pasting", "Packed", "Pasted", "Printed"];
const DAMAGE_STATUSES = ["Reattempt-In-Progress", "Reattempt-Delivered", "Reattempt Returned"];

// "Latest price" (decided 1 Dec 2026): a sale uses the NEWEST purchase made on or before it, by exact time. A sale saved with no time
// (exactly 12:00 AM Pakistan time) counts as the end of its day. Same moment: the purchase entered last wins. No earlier purchase: the earliest one.
const DAY_MS = 86400000, PK_MS = 5 * 3600 * 1000;
export function unitCost(ledger, product, saleAt) {
  const bs = ledger.buys.map((b, i) => ({ b, i })).filter(({ b }) => !b.deleted && norm(b.product) === norm(product) && !b.adjustment);
  if (!bs.length) return 0;
  const t = saleAt.getTime();
  const q = (t + PK_MS) % DAY_MS === 0 ? t + DAY_MS - 1 : t;
  const order = (x, y) => x.b.at - y.b.at || x.i - y.i;
  const eligible = bs.filter(({ b }) => b.at.getTime() <= q).sort(order);
  return (eligible.length ? eligible[eligible.length - 1] : [...bs].sort(order)[0]).b.cost;
}

// products the app has a Daraz commission rate for (unlisted products get 0% but the user is warned before saving)
const LISTED_RATES = { "magic mug": 0.175, "simple mug": 0.175, "window mug": 0.175 };

export function saleFigures(ledger, s) {
    const totalAmount = s.qty * s.price;
  const darazCommission = s.platform === "daraz" ? totalAmount * (norm(s.product) in LISTED_RATES ? LISTED_RATES[norm(s.product)] : 0) : 0; // A2
  const paymentToReceive = totalAmount - darazCommission - (s.handleFee || 0) - (s.paymentFee || 0) - (s.freeShipping || 0) - (s.tax || 0);
  const productCost = s.qty * unitCost(ledger, s.product, s.at);
  const designCost = s.qty * unitCost(ledger, DESIGN, s.at);
  return { totalAmount, darazCommission, paymentToReceive, productCost, designCost, netProfit: paymentToReceive - productCost - designCost };
}

export function stock(ledger) {
  const m = {};
  const row = (p) => (m[norm(p)] ??= { name: p, purchased: 0, sold: 0, returned: 0 });
  ledger.buys.filter((b) => !b.deleted && norm(b.product) !== norm(DESIGN)).forEach((b) => (row(b.product).purchased += b.units));
  ledger.sales.filter((s) => !s.deleted).forEach((s) => {
    const st = s.status, q = s.qty, re = REATT.includes(st);
    if (!OUT.includes(st)) return;
    const pr = row(s.product);
    pr.sold += q; // physically left
    if ((st === "Return" || st === "Reattempt Returned") && s.condition === "Fine") pr.returned += q; // A3
    if (st === "Declined") pr.returned += q; // A4
    if (re && s.damageCost > 0) pr.sold += q; // A5
    const th = row(TH); th.sold += re ? q * 2 : q; // A6
    if ((st === "Return" || st === "Reattempt Returned") && s.condition === "Fine") th.returned += q;
    const fl = row(q <= 2 ? SF : DF); fl.sold += re ? 2 : 1;
  });
  Object.values(m).forEach((r) => (r.available = r.purchased - r.sold + r.returned));
  return m;
}

const relevantDay = (s, byOrderDate) => {
  if (byOrderDate) return pkDay(s.at);
  if ((DELIVERED.includes(s.status) || RETURNS.includes(s.status) || INPROG.includes(s.status)) && s.statusAt) return pkDay(s.statusAt); // A7
  return pkDay(s.at);
};
const inWin = (day, from, to) => (!from || !to ? true : day >= from && day <= to);

export function overview(ledger, from, to) {
  const live = ledger.sales.filter((s) => !s.deleted);
  const win = live.filter((s) => inWin(relevantDay(s, false), from, to));
  const ordWin = live.filter((s) => inWin(relevantDay(s, true), from, to));
  const fig = (s) => saleFigures(ledger, s);
  const deliv = win.filter((s) => DELIVERED.includes(s.status));
  const sum = (a, f) => a.reduce((t, x) => t + f(x), 0);
  const netSales = sum(deliv, (s) => fig(s).totalAmount);
  const directCosts = sum(deliv, (s) => fig(s).productCost + fig(s).designCost);
  const indirectCosts = sum(deliv, (s) => fig(s).darazCommission + (s.handleFee || 0) + (s.freeShipping || 0) + (s.paymentFee || 0) + (s.tax || 0));
  const advertisement = sum(ledger.marketing.filter((m) => inWin(pkDay(m.at), from, to)), (m) => m.amount);
  const totalReceived = sum(ledger.payments.filter((p) => inWin(pkDay(p.at), from, to)), (p) => p.amount);
  const totalToReceive = sum(deliv, (s) => fig(s).paymentToReceive);
  const returnsLoss = sum(win.filter((s) => RETURNS.includes(s.status)), (s) => {
    const f = fig(s); const fine = s.condition === "Fine" && (s.status === "Return" || s.status === "Reattempt Returned");
    return f.productCost + f.designCost - (fine ? 60 : 0) + (s.freeShipping || 0) + (s.paymentFee || 0); // A8
  });
  const damagSales = sum(win.filter((s) => DAMAGE_STATUSES.includes(s.status) && s.damageCost > 0), (s) => s.damageCost);
  const damagCost = damagSales + sum(ledger.damag.filter((d) => inWin(pkDay(d.at), from, to)), (d) => d.damageCost);
  const grossProfit = netSales - directCosts;
  return {
    netSales: r2(netSales), netUnits: sum(deliv, (s) => s.qty), directCosts: r2(directCosts), indirectCosts: r2(indirectCosts), grossProfit: r2(grossProfit),
    advertisement: r2(advertisement), totalToReceive: r2(totalToReceive), totalReceived: r2(totalReceived), pendingAmount: r2(totalToReceive - totalReceived),
    totalSalesDates: r2(sum(ordWin, (s) => fig(s).totalAmount)), totalUnitsDates: sum(ordWin, (s) => s.qty),
    netProfit: r2(grossProfit - indirectCosts - advertisement - damagCost - returnsLoss),
    inProgressSales: r2(sum(win.filter((s) => INPROG.includes(s.status)), (s) => fig(s).totalAmount)),
    inReturnSales: r2(sum(win.filter((s) => RETURNS.includes(s.status)), (s) => fig(s).totalAmount)),
    underProgressSales: r2(sum(win.filter((s) => UNDER.includes(s.status)), (s) => fig(s).totalAmount)),
  };
}

export const grandTotalInvestment = (ledger) => ledger.buys.filter((b) => !b.deleted && !["design cost", "daraz commission"].includes(String(b.product).trim().toLowerCase())).reduce((t, b) => t + b.units * b.cost, 0); // rate rows are not purchases (S11)
export { CARD_PRODUCTS };
