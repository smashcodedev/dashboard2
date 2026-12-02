// @vitest-environment jsdom
// END-TO-END SCENARIO on the Firestore emulator. App numbers come from the app's REAL code:
//  - writes: src/api/* (the same functions the forms/pages call)
//  - Inventory stock cards: the real <Inventory/> page rendered in jsdom
//  - Overview numbers: the real useOverviewCalculations hook (what <Overview/> feeds its tiles)
// Expected numbers come ONLY from oracle.js (independent, built from the ledger of what the staff typed).
import { describe, it, beforeAll, afterAll, vi } from "vitest";
import "../fixes/emuSetup.js";
import { DATE_FILTERS } from "../../src/pages/Overview/utils/OverviewDateHelpers.js";
import { useLiveSync } from "../../src/hooks/Live/useLiveSync.js";
const LiveWrap = () => { useLiveSync(true); return <Inventory />; }; // the dashboard layout starts the live listeners // the scenario runs as a signed-in person (stock changes write who did them)
import fs from "node:fs";
import { render, renderHook, cleanup, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { connectFirestoreEmulator, collection, addDoc, getDocs, Timestamp } from "firebase/firestore";
import { db } from "../../src/firebase/firebase.js";
import { fetchInventory } from "../../src/api/Inventory/getInventory.js";
import { addInventory } from "../../src/api/Inventory/addInventory.js";
import { deleteInventoryItem } from "../../src/api/Inventory/deleteInventory.js";
import { fetchSales } from "../../src/api/Sales/getSales.js";
import { addSalesRecord } from "../../src/api/Sales/addSales.js";
import { addWebsiteSales } from "../../src/api/Sales/addWebsiteSales.js";
import { buildWebsiteSales } from "../../src/pages/Website/utils/buildWebsiteSales.js";
import { findPossibleDuplicate } from "../../src/pages/sales/utils/possibleDuplicate.js";
import { updateSalesRecord } from "../../src/api/Sales/updateSales.js";
import { updateSaleSimple } from "../../src/api/Sales/updateSaleRecord.js";
import { deleteSale } from "../../src/api/Sales/deleteSales.js";
import { fetchPayments } from "../../src/api/Payments/getPayments.js";
import { addPayment } from "../../src/api/Payments/addPayments.js";
import { fetchMarketing } from "../../src/api/Marketing/getMarketing.js";
import { addMarketing } from "../../src/api/Marketing/addMarketing.js";
import { fetchDamag } from "../../src/api/Damag/getDamag.js";
import { addDamag } from "../../src/api/Damag/addDamag.js";
import { transformCostingData } from "../../src/pages/sales/AddSales/utils/transformCosting.js";
import { calculateSalesValues as calcAdd, getCostingWarnings } from "../../src/pages/sales/AddSales/utils/calculateSalesValues.js";
import useOverviewCalculations from "../../src/pages/Overview/hooks/useOverviewCalculations.js";
import Inventory from "../../src/pages/Inventory/Inventory.jsx";
import { computeStock } from "../../src/utils/stockModel.js";
import { EVENTS, WINDOWS, NOWS, CARD_PRODUCTS, LONG, DESIGN, ASSUMPTIONS } from "./data.js";
import { newLedger, saleFigures, stock, overview, pkDay, grandTotalInvestment } from "./oracle.js";

const LABEL = process.env.SCEN_LABEL || process.env.TZ || "local";
const R = []; // all recorded checks
const consoleErrors = [];
let curStep = "setup";
const near = (a, b) => (typeof a === "number" && typeof b === "number" ? Math.abs(a - b) < 0.011 : String(a) === String(b));
const rec = (area, name, expected, actual, assumption = "", note = "") =>
  R.push({ step: curStep, area, name, expected, actual, pass: near(expected, actual), assumption, note });

const ledger = newLedger();
const ids = {}; // scenario key -> firestore id(s)
const origErr = console.error;

async function wipe() {
  await fetch("http://127.0.0.1:8080/emulator/v1/projects/demo-audit/databases/(default)/documents", { method: "DELETE" });
}
async function costingConfig() {
  const inv = await fetchInventory();
  return transformCostingData(inv.map((i) => ({ id: i.id, product: i.itemName, cost: i.unitCost, effectiveFrom: i.date, createdAt: i.createdAt, commission: i.commission || 0 })));
}
async function freshQC() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  await Promise.all([
    qc.prefetchQuery({ queryKey: ["inventory"], queryFn: fetchInventory }), qc.prefetchQuery({ queryKey: ["sales"], queryFn: () => fetchSales() }),
    qc.prefetchQuery({ queryKey: ["payments"], queryFn: fetchPayments }), qc.prefetchQuery({ queryKey: ["marketing"], queryFn: fetchMarketing }),
    qc.prefetchQuery({ queryKey: ["damag"], queryFn: () => fetchDamag() }),
  ]);
  return qc;
}
const wrap = (qc) => ({ children }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;

async function readInventoryPage(expectedGrand, settleMs = 2500) {
  const qc = await freshQC();
  const { container } = render(<QueryClientProvider client={qc}><MemoryRouter><Inventory /></MemoryRouter></QueryClientProvider>);
  try { await waitFor(() => { if (!container.textContent.includes("Grand Total Investment")) throw new Error("wait"); }, { timeout: 8000 }); } catch { /* read what is there */ }
  await new Promise((r) => setTimeout(r, 300));
  const text = container.textContent;
  const cards = {};
  const NAMES = ['Double Flyer','Single Flyer','Thermocol Sheet','Window Mug','Magic Mug','Simple Mug'];
  const head = text.indexOf('Assests') + 7, tail = text.indexOf('Returns:');
  const area = text.slice(head, tail > head ? tail : undefined);
  const pos = NAMES.map((n) => [n, area.indexOf(n)]).filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1]);
  pos.forEach(([n, i], k) => {
    const seg = area.slice(i, k + 1 < pos.length ? pos[k + 1][1] : undefined);
    const g = (re) => { const m = seg.match(re); return m ? +m[1] : null; };
    cards[n] = { purchased: g(/Purchased: (-?[\d.]+)/), sold: (g(/Sold: (-?[\d.]+)/) ?? 0) + (g(/Damaged: (-?[\d.]+)/) ?? 0), available: (g(/On shelf \(blank\): (-?[\d.]+)/) ?? 0) + (g(/In production \(printed\): (-?[\d.]+)/) ?? 0), raw: seg.slice(0, 160) };
  });
  const rows = [...container.querySelectorAll("tr")].map((tr) => [...tr.querySelectorAll("td")].map((td) => td.textContent.trim())).filter((c) => c.length >= 5);
  const grand = (text.match(/Grand Total InvestmentRs\. ([\d,]+)/) || [])[1];
  cleanup();
  return { cards, rows, grand: grand ? +grand.replace(/,/g, "") : null, text };
}

function readOverview(qc, start, end, filter = "all", platform = "all") {
  const { result, unmount } = renderHook(() => useOverviewCalculations(start, end, filter, platform, true, true), { wrapper: wrap(qc) });
  const v = result.current; unmount();
  return {
    netSales: v.summary.netSales, netUnits: v.summary.netUnits, directCosts: v.summary.directCosts, indirectCosts: v.summary.indirectCosts,
    grossProfit: v.summary.grossProfit, advertisement: v.summary.advertisement, totalToReceive: v.totalToReceive, totalReceived: v.totalReceived,
    pendingAmount: v.pendingAmount, totalSalesDates: v.summary.totalSalesDates, totalUnitsDates: v.summary.totalUnitsDates, netProfit: v.summary.netProfit,
    inProgressSales: v.inProgressSummary.totalSales, inReturnSales: v.inReturnSummary.totalSales, underProgressSales: v.underProgressSummary.totalSales,
  };
}
const compareOverview = (area, expected, actual, assumption = "") => Object.keys(expected).forEach((k) => rec(area, k, expected[k], actual[k] ?? "(missing)", assumption));

const FEES = (e) => ({ handleFee: e.handleFee || 0, freeShipping: e.freeShipping || 0, paymentFee: e.paymentFee || 0, tax: e.tax || 0 });
async function createSaleLikeAddSales(e) {
  const cfg = await costingConfig();
  const f = FEES(e);
  const computed = calcAdd({ quantity: e.qty, salesPrice: e.price, productType: e.product, platform: e.platform, date: e.at, ...f, additionalCost: 0, costingConfig: cfg, userDesignCost: 0, isSelf: e.platform === "self", additionalCostUsed: 0 });
  const data = { orderId: e.id, platform: e.platform, productType: e.product, quantity: e.qty, salesPrice: e.price, date: e.at, orderStatus: "order-confirm", paymentStatus: "Pending", designCost: 0, ...f };
  return addSalesRecord({ ...data, ...computed, statusHistory: [{ data: e.at, status: "order-confirm" }], underAttempt: e.at });
}
const sdoc = async (id) => (await fetchSales()).find((s) => s.id === id);

async function applyEvent(e) {
  const L = ledger;
  switch (e.kind) {
    case "buy": {
      const adj = e.units < 0;
      L.buys.push({ key: e.id, product: e.product, units: e.units, cost: e.cost, at: e.at, adjustment: adj });
      const r = await addInventory({ itemName: e.product, unitsPurchased: e.units, unitCost: e.cost, totalCost: e.units * e.cost, date: e.at });
      ids[e.id] = r.id; break;
    }
    case "sale": {
      L.sales.push({ key: e.id, product: e.product, qty: e.qty, price: e.price, platform: e.platform, at: e.at, ...FEES(e), status: "order-confirm" });
      const warns = getCostingWarnings({ platform: e.platform, productType: e.product, date: e.at, costingConfig: await costingConfig(), isSelf: e.platform === "self" });
      rec("warning", `${e.id} message before saving`, ["S4", "S13"].includes(e.id) ? "warned" : "none", warns.length ? "warned" : "none", "A2", warns.join(" | "));
      const r = await createSaleLikeAddSales(e); ids[e.id] = r.id;
      const d = await sdoc(r.id); const x = saleFigures(L, L.sales.at(-1));
      ["totalAmount", "productCost", "designCost", "darazCommission", "paymentToReceive", "netProfit"].forEach((k) => rec("sale-doc", `${e.id}.${k}`, +x[k].toFixed(2), d?.[k], "A1/A2", e.note || ""));
      break;
    }
    case "dbl": {
      L.sales.push({ key: e.id, product: e.product, qty: e.qty, price: e.price, platform: e.platform, at: e.at, ...FEES(e), status: "order-confirm" });
      const rs = await Promise.allSettled([createSaleLikeAddSales(e), createSaleLikeAddSales(e)]);
      ids[e.id] = rs.filter((r) => r.status === "fulfilled").map((r) => r.value.id);
      const n = (await fetchSales()).filter((s) => s.orderId === e.id).length;
      rec("duplicate", `${e.id} double click creates 1 sale`, 1, n, "", "API layer has no idempotency");
      break;
    }
    case "status": {
      const s = L.sales.find((x) => x.key === e.of); s.status = e.status; s.statusAt = e.at; if (e.condition) s.condition = e.condition; if (e.damageCost) s.damageCost = e.damageCost;
      const dateField = { Delivered: "deliveredAt", "Reattempt-Delivered": "deliveredAt", "In-Progress": "inProgressAt", "Reattempt-In-Progress": "inProgressAt", Return: "returnedAt", "Reattempt Returned": "returnedAt", Declined: "returnedAt", broken: "returnedAt" }[e.status];
      await updateSaleSimple({ saleId: ids[e.of], orderStatus: e.status, [dateField]: e.at, ...(e.condition ? { productCondition: e.condition } : {}), ...(e.damageCost ? { damageCost: e.damageCost } : {}) });
      break;
    }
    case "edit": {
      const s = L.sales.find((x) => x.key === e.of); Object.assign(s, { qty: e.updates.quantity });
      await updateSalesRecord({ saleId: ids[e.of], COSTING_CONFIG: await costingConfig(), ...e.updates });
      const d = await sdoc(ids[e.of]); const x = saleFigures(L, s);
      ["totalAmount", "productCost", "designCost", "darazCommission", "paymentToReceive", "netProfit"].forEach((k) => rec("sale-doc", `${e.id} after edit .${k}`, +x[k].toFixed(2), d?.[k], "A1/A2"));
      break;
    }
    case "delSale": { L.sales.find((x) => x.key === e.of).deleted = true; await deleteSale(ids[e.of]); break; }
    case "delBuy": { L.buys.find((x) => x.key === e.of).deleted = true; await deleteInventoryItem(ids[e.of]); break; }
    case "web": case "webDup": {
      const src = e.kind === "webDup" ? EVENTS.find((x) => x.id === e.of) : e;
      const wref = await addDoc(collection(db, "ordersFromWebsite"), { username: "Test Customer", phone: "0300", city: "Lahore", email: "t@example.com", products: src.products, status: "order-confirm", paymentStatus: "pending", totalPrice: src.products.reduce((t, p) => t + p.price * p.quantity, 0), createdAt: Timestamp.fromDate(src.at) });
      if (e.kind === "web") src.products.forEach((p, i) => L.sales.push({ key: `${e.id}-${i + 1}`, product: p.title, qty: p.quantity, price: p.price, platform: "website", at: src.at, status: "order-confirm" })); // one line per product
      // === the real WebsiteModal flow: first line from the form, one sale per product, saved together ===
      const order = { ...src, id: wref.id, createdAt: Timestamp.fromDate(src.at) };
      const first1 = order.products[0];
      const already = (await fetchSales()).some((s) => s.websiteOrderid === order.id);
      rec("website", `${e.id} not yet added`, false, already);
      const cfg = await costingConfig();
      const computed = calcAdd({ quantity: first1.quantity, salesPrice: first1.price, productType: first1.title, platform: "website", date: order.createdAt.toDate(), handleFee: 0, freeShipping: 0, paymentFee: 0, tax: 0, additionalCost: 0, costingConfig: cfg, userDesignCost: 0, isSelf: false, additionalCostUsed: 0 });
      const first = { platform: "website", productType: first1.title, quantity: first1.quantity, salesPrice: first1.price, date: order.createdAt.toDate(), orderStatus: "order-confirm", paymentStatus: "Pending", customerName: "Test Customer", phone: "0300", city: "Lahore", email: "t@example.com", id: order.id, websiteOrderid: order.id, ...computed, statusHistory: [{ data: order.createdAt.toDate(), status: "order-confirm" }], underAttempt: order.createdAt.toDate() };
      const { lines, problems } = buildWebsiteSales({ first, order, costingConfig: cfg });
      rec("website", `${e.id} every product of the order can be added`, 0, problems.length);
      const dup = findPossibleDuplicate(lines[0], await fetchSales(), { by: "date" });
      if (e.kind === "webDup") { rec("duplicate", `${e.id} a second website order with the same content is flagged as a possible duplicate`, true, !!dup, "A9", "staff gets the 'Possible duplicate' question and presses Cancel"); break; }
      await addWebsiteSales(lines);
      ids[e.id] = lines.map((l, i) => `web-${order.id}-${i + 1}`);
      let refused = false; try { await addWebsiteSales(lines); } catch (err) { refused = err.name === "DuplicateSaleError"; }
      rec("duplicate", `${e.id} adding the same website order again is refused`, true, refused);
      break;
    }
    case "marketing": { L.marketing.push({ amount: e.amount, at: e.at }); await addMarketing({ amount: e.amount, date: e.at, expenseType: "Meta Ad", adId: "AD-" + e.id }); break; }
    case "payment": { L.payments.push({ amount: e.amount, at: e.at }); await addPayment({ amount: e.amount, date: e.at, orderIds: e.orderOf.map((k) => ids[k]), platform: "daraz" }); break; }
    case "damag": { L.damag.push({ damageCost: e.damageCost, at: e.at }); await addDamag({ damageCost: e.damageCost, date: e.at, product: "Magic Mug", quantity: 1, reason: "test" }); break; }
    default: throw new Error("unknown event " + e.kind);
  }
}

async function checkAfter(e, expectedGrand) {
  const inv = await readInventoryPage(expectedGrand);
  const exp = stock(ledger);
  CARD_PRODUCTS.forEach((p) => {
    const ex = exp[p.toLowerCase()] || { purchased: 0, sold: 0, available: 0 }, ac = inv.cards[p];
    ["purchased", "sold", "available"].forEach((k) => rec("stock-card", `${p}.${k}`, ex[k], ac ? ac[k] : "(no card)", "A3-A6", ac?.raw || ""));
  });
  rec("stock-card", "grand total investment", grandTotalInvestment(ledger), inv.grand ?? "(missing)");
  // the shared stock model (used by the Stock History) must equal the stock boxes on the Inventory page
  const model = computeStock(await fetchInventory(), await fetchSales());
  CARD_PRODUCTS.forEach((p) => rec("stock-model", `${p} model = stock box`, inv.cards[p]?.available ?? "(no card)", model[p.toLowerCase()]?.available ?? 0));
  const qc = await freshQC();
  compareOverview("overview-all", overview(ledger, null, null), readOverview(qc, null, null, "all"), "A1-A8");
}

describe(`scenario [${LABEL}]`, () => {
  beforeAll(() => {
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
    vi.spyOn(console, "log").mockImplementation(() => {}); vi.spyOn(console, "warn").mockImplementation(() => {});
    console.error = (...a) => { consoleErrors.push(`[${curStep.slice(0, 20)}] ` + a.map((x) => String(x?.message || x)).join(" ").slice(0, 200)); };
  });
  afterAll(() => { console.error = origErr; });

  it("runs the full scenario", async () => {
    await wipe();
    curStep = "tz"; rec("env", "process TZ offset minutes (Pakistan = -300)", -300, new Date().getTimezoneOffset(), "A10", `label=${LABEL}`);

    // ---- step-by-step ----
    for (const e of EVENTS) {
      curStep = `${e.id} ${e.kind}${e.note ? " - " + e.note : ""}`;
      const before = R.length;
      try { await applyEvent(e); } catch (err) { rec("write", `${e.id} write failed`, "ok", String(err.message).slice(0, 120)); }
      if (e.kind !== "marketing" || true) await checkAfter(e);
      process.stdout.write(`  ${e.id.padEnd(6)} ${R.slice(before).filter((r) => !r.pass).length} fail / ${R.length - before} checks\n`);
    }

    // ---- end-state structural checks ----
    curStep = "END stored vs displayed dates (inventory)";
    const raw = await getDocs(collection(db, "inventory"));
    const inv = await readInventoryPage();
    ledger.buys.filter((b) => !b.deleted).forEach((b) => {
      const d = raw.docs.map((x) => x.data()).find((x) => x.itemName === b.product && x.unitsPurchased === b.units && x.unitCost === b.cost && x.date?.toMillis && Math.abs(x.date.toMillis() - b.at.getTime()) < 1);
      rec("date-stored", `${b.key} stored as Timestamp at intended instant`, true, !!d);
      const utcDay = b.at.toISOString().slice(0, 10), pk = pkDay(b.at);
      rec("date-stored", `${b.key} UTC day == Pakistan day (${pk})`, pk, utcDay, "A10", "late-night entries differ in UTC");
      const row = inv.rows.find((c) => c[2] === b.product && +c[3] === b.units && +String(c[4]).replace(/[^\d.-]/g, "") === b.cost);
      const [y, m, dd] = pk.split("-").map(Number); const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
      if (row) rec("date-displayed", `${b.key} inventory table shows Pakistan date`, `${dd} ${MON[m - 1]} ${y}`, row[1], "A10", "toLocaleDateString of the viewer zone"); else rec("date-displayed", `${b.key} row visible on page 1 (table is paginated; skipped)`, "skip", "skip");
    });
    // ordering of the Inventory table: newest first by date
    const expOrder = [...ledger.buys.filter((b) => !b.deleted)].sort((a, b) => a.at - b.at).map((b) => `${b.product}|${b.units}`);
    const shown = inv.rows.map((c) => `${c[2]}|${c[3]}`); rec("sorting", "Inventory table page 1 starts with the OLDEST entries first (back-dated B6 in its true place)", expOrder.slice(0, shown.length).join(","), shown.join(","));
    const sales = await fetchSales();
    const expS = [...ledger.sales.filter((s) => !s.deleted)].sort((a, b) => b.at - a.at).map((s) => s.key);
    const actS = sales.map((s) => Object.entries(ids).find(([, v]) => [].concat(v).includes(s.id))?.[0] ?? "web:" + s.productType + "@" + pkDay(s.date.toDate()));
    rec("sorting", "fetchSales newest-first count of rows", expS.length, sales.length, "", "ledger has 1 sale per web order line / double-click; app differs");
    rec("sorting", "fetchSales strictly newest-first by order date", true, sales.every((s, i) => i === 0 || sales[i - 1].date.toMillis() >= s.date.toMillis()));
    rec("sorting", "Jan 2025 sale sorts last (not merged with Jan 2026)", true, actS[actS.length - 1] === "S17");

    // ---- windows (custom range, like the DatePicker) ----
    const qc = await freshQC();
    for (const [name, from, to] of WINDOWS) {
      curStep = `WINDOW ${name} (${from}..${to})`;
      const [fy, fm, fd] = from.split("-").map(Number), [ty, tm, td] = to.split("-").map(Number);
      const act = readOverview(qc, new Date(fy, fm - 1, fd), new Date(ty, tm - 1, td), "all");
      compareOverview("window", overview(ledger, from, to), act, "A7/A10");
    }
    // ---- presets ----
    const presets = [["today @Jan 20 2026 12:00 PKT", NOWS.jan20, "today", "2026-01-20", "2026-01-20"], ["today @Jan 1 2026 00:30 PKT", NOWS.jan1, "today", "2026-01-01", "2026-01-01"],
      ["30 days @Jan 20 2026", NOWS.jan20, "30", "2025-12-22", "2026-01-20"], ["90 days @Jan 20 2026", NOWS.jan20, "90", "2025-10-23", "2026-01-20"], ["all", NOWS.jan20, "all", null, null]];
    for (const [name, now, filter, from, to] of presets) {
      curStep = `PRESET ${name}`;
      vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(now);
      const act = readOverview(qc, null, null, filter); vi.useRealTimers();
      compareOverview("preset", overview(ledger, from, to), act, "A7/A10");
    }
    curStep = "PRESET unsupported";
    [["last 7 days", "Last 7 days"], ["this month", "This month"], ["last month", "Last month"], ["this year", "This year"]].forEach(([p, label]) => rec("preset", `${p} preset exists`, "available", DATE_FILTERS.some((x) => x.label === label) ? "available" : "NOT AVAILABLE"));

    // ---- structural / other ----
    curStep = "OTHER";
    rec("movement-log", "stock movement log / history explains stock", "exists", fs.existsSync("../src/api/StockHistory/addStockMovements.js") ? "exists" : "NO collection or code - cannot trace", "");
    rec("adjustment", "manual stock adjustment with reason", "exists", fs.existsSync("../src/pages/StockHistory/components/ManualChangeModal.jsx") ? "exists" : "NOT SUPPORTED");
    rec("variants", "product variants", "supported", "NOT SUPPORTED (no product catalog; free-text names)");
    rec("discount", "discount/coupon", "supported", "NOT SUPPORTED (only unit price, handleFee, freeShipping, paymentFee, tax)");
    rec("cancel-refund", "cancelled / refunded order status", "exists", "NOT SUPPORTED (no such status; S11 deleted instead)");
    rec("margin", "margin % shown anywhere", "shown", "NOT SHOWN (Overview shows profit only)");
    rec("security", "Firestore rules per role", "tested", fs.existsSync("../firestore.rules") && fs.existsSync("fixes/rules.rules.test.js") ? "tested" : "NOT TESTED - no rules file in repo");
    const exp = stock(ledger);
    rec("stock-card", "long-name product stock visible", "shown", inv.text.includes(LONG) ? "shown" : "NO CARD (page lists only 6 fixed products)");
    const sawNegative = CARD_PRODUCTS.filter((p) => (inv.cards[p]?.available ?? 0) < 0);
    rec("oversell", "no product shows negative stock / oversell blocked", "none negative", sawNegative.join(",") || "none negative", "", "S4/S16 were accepted without warning");

    // invalidateQueries(["sales"]) array-form behaviour (react-query v5)
    const qc2 = await freshQC(); await qc2.invalidateQueries({ queryKey: ["sales"] }); // the form the app uses now
    const invalidated = qc2.getQueryCache().getAll().filter((q) => q.state.isInvalidated).map((q) => q.queryKey[0]);
    rec("cache", "invalidateQueries(['sales']) invalidates only sales", "sales", invalidated.sort().join(","), "", "v5 array-as-filters form");

    // live update: a second staff member adds a purchase while the page is open
    curStep = "LIVE UPDATE";
    const qc3 = await freshQC();
    const { container } = render(<QueryClientProvider client={qc3}><MemoryRouter><LiveWrap /></MemoryRouter></QueryClientProvider>);
    await new Promise((r) => setTimeout(r, 1500));
    const before = (container.textContent.match(/Simple MugOK|Simple MugLOW STOCK|Simple MugEMPTY[^]*?Available: (-?\d+)/) || [])[0];
    await addInventory({ itemName: "Simple Mug", unitsPurchased: 100, unitCost: 80, totalCost: 8000, date: new Date() });
    await new Promise((r) => setTimeout(r, 2500));
    const after = (container.textContent.match(/Simple MugOK|Simple MugLOW STOCK|Simple MugEMPTY[^]*?Available: (-?\d+)/) || [])[0];
    rec("cache", "open Inventory page updates when another user adds stock (no reload)", "updated", before === after ? "NOT updated (one-shot fetch, no listener)" : "updated");
    cleanup();

    rec("console", "console.error calls during the whole run", 0, consoleErrors.length, "", [...new Set(consoleErrors)].slice(0, 5).join(" | "));

    fs.mkdirSync("scenario/out", { recursive: true });
    fs.writeFileSync(`scenario/out/${LABEL.replace(/\W+/g, "_")}.json`, JSON.stringify({ label: LABEL, offset: new Date().getTimezoneOffset(), results: R, assumptions: ASSUMPTIONS }, null, 1));
    const fail = R.filter((r) => !r.pass).length;
    process.stdout.write(`\nSCENARIO [${LABEL}] checks=${R.length} pass=${R.length - fail} fail=${fail}\n`);
    await wipe();
  });
});
