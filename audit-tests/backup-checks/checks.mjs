// READ-ONLY checks on a LOCAL copy of the sales backup. Prints only safe fields (order id, product, date, amount).
// Usage: node checks.mjs <path-to-json>   (never connects to Firebase; never writes anything)
import fs from "node:fs";
const rows = JSON.parse(fs.readFileSync(process.argv[2], "utf8")).data;
const pkf = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" });
const hrf = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", hourCycle: "h23" });
const toD = (v) => (typeof v === "string" ? new Date(v) : typeof v === "number" ? new Date(v > 1e12 ? v : v * 1000) : null);
const pk = (v) => { const d = toD(v); return d && !isNaN(d) ? pkf.format(d) : null; };
const utcDay = (v) => { const d = toD(v); return d && !isNaN(d) ? d.toISOString().slice(0, 10) : null; };
const money = (n) => "Rs " + Math.round(n).toLocaleString("en-US");
const ex = (r, extra = "") => `${r.orderId || r.id} | ${r.productType} | ${r.platform} | ${r.orderStatus} | order ${pk(r.date) || String(r.date)} | total ${money(r.totalAmount)} ${extra}`;
const sum = (a, f) => a.reduce((t, r) => t + f(r), 0);
const tally = (a, f) => JSON.stringify(a.reduce((m, r) => { const k = f(r); m[k] = (m[k] || 0) + 1; return m; }, {}));
const DELIV = ["Delivered", "Reattempt-Delivered"], RET = ["Return", "Reattempt Returned", "Declined", "broken"];
const H = (t) => console.log("\n=== " + t);
const q = (r) => Number(r.quantity) || 0;

H("1 NUMBER DATES (date saved as a plain number)");
const nd = rows.filter((r) => typeof r.date === "number");
console.log("count", nd.length);
nd.slice(0, 5).forEach((r) => console.log("  raw", r.date, "-> as ms:", new Date(r.date).toISOString(), "| as seconds:", new Date(r.date * 1000).toISOString().slice(0, 10), "|", ex(r)));
console.log("statuses:", tally(nd, (r) => r.orderStatus), "total", money(sum(nd, (r) => r.totalAmount)));
console.log("createdAt as number:", rows.filter((r) => typeof r.createdAt === "number").map((r) => r.orderId + " " + r.createdAt).join(", "));
console.log("underAttempt as number:", rows.filter((r) => typeof r.underAttempt === "number").map((r) => r.orderId + " " + r.underAttempt).join(", "));

H("2 DUPLICATES");
const grp = (keyf, label) => {
  const m = new Map(); rows.forEach((r) => { const k = keyf(r); if (k) { if (!m.has(k)) m.set(k, []); m.get(k).push(r); } });
  const d = [...m.values()].filter((g) => g.length >= 2);
  console.log(label, ": groups", d.length, "| extra sales", sum(d, (g) => g.length - 1), "| extra amount", money(sum(d, (g) => sum(g.slice(1), (r) => r.totalAmount))));
  d.slice(0, 4).forEach((g) => console.log("   x" + g.length, ex(g[0])));
};
grp((r) => r.orderId && String(r.orderId).trim(), "same orderId");
grp((r) => r.trackingId && String(r.trackingId).trim(), "same trackingId");
grp((r) => { const ph = String(r.phone || r.Phone || "").replace(/\D/g, ""); return ph && [ph, r.productType, pk(r.date), r.totalAmount].join("|"); }, "same phone+product+day+amount");
grp((r) => [r.customerName, r.productType, pk(r.date), r.totalAmount, r.platform].join("|"), "same customer+product+day+amount");

H("3 COST OF 0");
const zeroProd = rows.filter((r) => !(Number(r.productCost) > 0));
console.log("productCost 0/missing:", zeroProd.length, "| sales amount", money(sum(zeroProd, (r) => r.totalAmount)));
console.log(" by status", tally(zeroProd, (r) => r.orderStatus), "| by platform", tally(zeroProd, (r) => r.platform));
zeroProd.slice(0, 5).forEach((r) => console.log("   ", ex(r)));
const zeroDes = rows.filter((r) => !(Number(r.designCost) > 0) && !String(r.productType).startsWith("Crochet"));
console.log("designCost 0/missing (non-crochet):", zeroDes.length, "| by status", tally(zeroDes, (r) => r.orderStatus));
const med = (a) => { a = a.slice().sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : 0; };
const unit = (r, f) => (Number(r[f]) || 0) / (q(r) || 1);
const ym = (r) => (pk(r.date) || "").slice(0, 7);
const est = (field, group) => {
  let tot = 0, n = 0, unk = 0; const byM = {};
  group.forEach((r) => {
    const pool = rows.filter((x) => x.productType === r.productType && Number(x[field]) > 0 && ym(x) === ym(r)).map((x) => unit(x, field));
    const pool2 = pool.length ? pool : rows.filter((x) => x.productType === r.productType && Number(x[field]) > 0).map((x) => unit(x, field));
    if (!pool2.length) { unk++; return; }
    const e = med(pool2) * q(r); tot += e; n++; byM[ym(r)] = (byM[ym(r)] || 0) + e;
  });
  return { tot, n, unk, byM };
};
const dz = (g) => g.filter((r) => DELIV.includes(r.orderStatus));
const eP = est("productCost", dz(zeroProd));
console.log("ESTIMATE profit overstated by missing PRODUCT cost, delivered sales:", money(eP.tot), "over", eP.n, "sales (cannot estimate:", eP.unk, ") by month", JSON.stringify(Object.fromEntries(Object.entries(eP.byM).map(([k, v]) => [k, Math.round(v)]))));
const eD = est("designCost", dz(zeroDes));
console.log("ESTIMATE overstated by missing DESIGN cost, delivered sales:", money(eD.tot), "over", eD.n, "sales (cannot estimate:", eD.unk, ")");
const delAll = rows.filter((r) => DELIV.includes(r.orderStatus));
console.log("scale: delivered sales", delAll.length, "| revenue", money(sum(delAll, (r) => r.totalAmount)), "| stored net profit", money(sum(delAll, (r) => Number(r.netProfit) || 0)));

H("4 TEXT DATES");
const isoRe = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
console.log("non-ISO text in date fields:", rows.reduce((n, r) => n + ["date", "deliveredAt", "returnedAt", "inProgressAt", "underAttempt", "createdAt"].filter((f) => typeof r[f] === "string" && !isoRe.test(r[f])).length, 0));

H("5 TIME OF DAY (Pakistan) AND A COMPUTER SET TO UTC");
const hours = {}; rows.forEach((r) => { const d = toD(r.date); if (d && !isNaN(d)) { const h = hrf.format(d); hours[h] = (hours[h] || 0) + 1; } });
console.log("order date hour (PKT), top", JSON.stringify(Object.entries(hours).sort((a, b) => b[1] - a[1]).slice(0, 8)));
const midnight = rows.filter((r) => { const d = toD(r.date); return d && !isNaN(d) && hrf.format(d) === "00" && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0; });
console.log("orders exactly at 00:00 PKT:", midnight.length);
const shiftOrder = rows.filter((r) => pk(r.date) && utcDay(r.date) !== pk(r.date));
console.log("order date on a DIFFERENT calendar day on a UTC computer:", shiftOrder.length, "of", rows.length);
const monthShift = rows.filter((r) => pk(r.date) && utcDay(r.date).slice(0, 7) !== pk(r.date).slice(0, 7));
console.log("...and in a different MONTH:", monthShift.length, "sales, amount", money(sum(monthShift, (r) => r.totalAmount)));
monthShift.slice(0, 3).forEach((r) => console.log("   ", ex(r), "| PKT", pk(r.date), "| UTC", utcDay(r.date)));
const dShift = delAll.filter((r) => r.deliveredAt && utcDay(r.deliveredAt).slice(0, 7) !== pk(r.deliveredAt).slice(0, 7));
console.log("DELIVERED sales whose delivered date is in a different month on a UTC computer:", dShift.length, "| revenue", money(sum(dShift, (r) => r.totalAmount)));
const monthRev = (f) => { const m = {}; delAll.forEach((r) => { const v = r.deliveredAt || r.date; const k = f(v); if (k) m[k] = (m[k] || 0) + r.totalAmount; }); return m; };
const rp = monthRev((v) => pk(v) && pk(v).slice(0, 7)), ru = monthRev((v) => utcDay(v) && utcDay(v).slice(0, 7));
console.log("delivered revenue by month, Pakistan computer vs UTC computer:");
[...new Set([...Object.keys(rp), ...Object.keys(ru)])].sort().forEach((k) => console.log("  ", k, money(rp[k] || 0), "vs", money(ru[k] || 0), (rp[k] || 0) !== (ru[k] || 0) ? " <-- differs" : ""));

H("6 DELIVERED DATE vs ORDER DATE");
const dnoDate = rows.filter((r) => DELIV.includes(r.orderStatus) && !r.deliveredAt);
console.log("Delivered but no deliveredAt:", dnoDate.length, "(falls back to order date)");
dnoDate.slice(0, 3).forEach((r) => console.log("   ", ex(r)));
const lagM = delAll.filter((r) => r.deliveredAt && pk(r.deliveredAt).slice(0, 7) !== (pk(r.date) || "").slice(0, 7));
console.log("Delivered in a LATER month than the order month:", lagM.length, "| revenue", money(sum(lagM, (r) => r.totalAmount)));
lagM.slice(0, 3).forEach((r) => console.log("   ", ex(r), "| delivered", pk(r.deliveredAt)));
const before = delAll.filter((r) => r.deliveredAt && toD(r.deliveredAt) < toD(r.date));
console.log("deliveredAt EARLIER than the order date:", before.length);
before.slice(0, 3).forEach((r) => console.log("   ", ex(r), "| delivered", pk(r.deliveredAt)));
console.log("return-type status but no returnedAt:", rows.filter((r) => RET.includes(r.orderStatus) && !r.returnedAt).length);
const both = rows.filter((r) => r.deliveredAt && r.returnedAt);
console.log("has BOTH deliveredAt and returnedAt:", both.length, "| statuses", tally(both, (r) => r.orderStatus));
const days = delAll.filter((r) => r.deliveredAt).map((r) => (toD(r.deliveredAt) - toD(r.date)) / 864e5).sort((a, b) => a - b);
console.log("days from order to delivered: median", med(days).toFixed(1), "| max", days.length ? days[days.length - 1].toFixed(1) : "n/a");
const perMin = {}; delAll.forEach((r) => { if (r.deliveredAt) { const m = String(r.deliveredAt).slice(0, 16); perMin[m] = (perMin[m] || 0) + 1; } });
console.log("many Delivered stamped in the same minute (5+):", JSON.stringify(Object.entries(perMin).filter(([, n]) => n >= 5).sort((a, b) => b[1] - a[1]).slice(0, 4)));
const perDay = {}; delAll.forEach((r) => { if (r.deliveredAt) { const k = pk(r.deliveredAt); perDay[k] = (perDay[k] || 0) + 1; } });
console.log("days with 15+ deliveries stamped:", JSON.stringify(Object.entries(perDay).filter(([, n]) => n >= 15).sort((a, b) => b[1] - a[1]).slice(0, 6)));

H("7 NAMES AND FIELDS");
console.log("product names", tally(rows, (r) => r.productType));
rows.filter((r) => r.productType === "WIndow Mug").forEach((r) => console.log("   odd name:", ex(r), "| productCost", r.productCost, "| commission", r.darazCommission));
console.log("platform values", tally(rows, (r) => r.platform), "| platformStatus", tally(rows, (r) => r.platformStatus));
console.log("phone vs Phone:", rows.filter((r) => r.phone).length, "vs", rows.filter((r) => r.Phone).length, "| both:", rows.filter((r) => r.phone && r.Phone).length, "| month field:", rows.filter((r) => r.month).length, "| type field:", rows.filter((r) => r.type).length);
console.log("quantity weird (0, negative, decimal):", rows.filter((r) => !(Number.isInteger(Number(r.quantity)) && Number(r.quantity) > 0)).length, "| salesPrice 0:", rows.filter((r) => !(Number(r.salesPrice) > 0)).length);
console.log("totalAmount != qty*price:", rows.filter((r) => Math.abs(Number(r.totalAmount) - q(r) * Number(r.salesPrice)) > 0.5).length);
const mism = rows.filter((r) => {
  const labour = Number(r.labourCost) || 0, pack = Number(r.packingCost) || 0, ptr = Number(r.paymentToReceive) || 0;
  const base = ptr - (Number(r.productCost) || 0) - (Number(r.designCost) || 0) - labour - pack;
  const addl = Number(r.additionalCost) && Number(r.additionalCostUsed) ? Number(r.additionalCost) - Number(r.additionalCostUsed) : Number(r.additionalCost) || 0;
  return Math.abs(Number(r.netProfit) - (base + addl)) > 1 && Math.abs(Number(r.netProfit) - base) > 1;
});
console.log("netProfit not equal to its own parts:", mism.length);
mism.slice(0, 3).forEach((r) => console.log("   ", ex(r), "| netProfit", r.netProfit, "paymentToReceive", r.paymentToReceive, "prodCost", r.productCost, "design", r.designCost));

H("8 DARAZ COMMISSION");
const dz2 = rows.filter((r) => r.platform === "daraz");
const rate = {};
dz2.forEach((r) => { const t = Number(r.totalAmount) || 0; const k = (t ? (Math.round((Number(r.darazCommission) / t) * 1000) / 10).toFixed(1) + "%" : "n/a") + (String(r.productType).startsWith("Crochet") ? " crochet" : " mug"); rate[k] = (rate[k] || 0) + 1; });
console.log("daraz sales", dz2.length, "| commission rate seen:", JSON.stringify(rate));
const zc = dz2.filter((r) => !(Number(r.darazCommission) > 0));
console.log("daraz sales with commission 0:", zc.length, "| amount", money(sum(zc, (r) => r.totalAmount)), "| foregone at 17.5%:", money(sum(zc, (r) => r.totalAmount) * 0.175));
zc.slice(0, 3).forEach((r) => console.log("   ", ex(r)));
console.log("non-daraz sales with a commission > 0:", rows.filter((r) => r.platform !== "daraz" && Number(r.darazCommission) > 0).length);

H("9 RETURNS");
const rr = rows.filter((r) => RET.includes(r.orderStatus));
console.log("return-type sales", rr.length, "| by platform", tally(rr, (r) => r.platform), "| by status", tally(rr, (r) => r.orderStatus));
console.log("on self platform:", rr.filter((r) => r.platform === "self").length, "(Overview skips these in the loss)");
console.log("condition values", tally(rr, (r) => r.productCondition), "| Fine but Declined/broken (no Rs 60, no Thermocol back):", rr.filter((r) => ["Declined", "broken"].includes(r.orderStatus) && r.productCondition === "Fine").length);
const fine = rr.filter((r) => ["Return", "Reattempt Returned"].includes(r.orderStatus) && r.productCondition === "Fine");
console.log("Fine returns (Rs 60 applies):", fine.length, "-> Rs", fine.length * 60);
console.log("freeShipping on returns: zero on", rr.filter((r) => !(Number(r.freeShipping) > 0)).length, "of", rr.length, "| total typed", money(sum(rr, (r) => Number(r.freeShipping) || 0)));
const lossAll = sum(rr.filter((r) => r.platform !== "self"), (r) => (Number(r.productCost) || 0) + (Number(r.designCost) || 0) + (Number(r.freeShipping) || 0) + (Number(r.paymentFee) || 0)) - fine.filter((r) => r.platform !== "self").length * 60;
console.log("return loss the Overview subtracts (all time):", money(lossAll));
console.log("return-type sales with product cost 0:", rr.filter((r) => !(Number(r.productCost) > 0)).length);
const dmg = rows.filter((r) => Number(r.damageCost) > 0);
console.log("damageCost>0:", dmg.length, "| statuses", tally(dmg, (r) => r.orderStatus), "(Overview counts only Reattempt statuses)");

H("10 EDITED / REPAIRED");
const rep = rows.filter((r) => r.repairedAt);
console.log("repairedAt present:", rep.length, "| by", tally(rep, (r) => r.repairedBy), "| repair dates", [...new Set(rep.map((r) => String(r.repairedAt).slice(0, 10)))].slice(0, 6).join(", "));
console.log("__breakdown (leftover debug data) stored on:", rows.filter((r) => r.__breakdown).length, "sales");

H("11 SOLD UNITS");
const OUT = ["In-Progress", "Delivered", "Reattempt-In-Progress", "Reattempt-Delivered", "Return", "Reattempt Returned", "Declined", "broken"];
const sold = {}; rows.filter((r) => OUT.includes(r.orderStatus)).forEach((r) => (sold[r.productType] = (sold[r.productType] || 0) + q(r)));
console.log("units sent per product (all time)", JSON.stringify(sold));
const prod = rows.filter((r) => ["order-confirm", "design-done", "Printed", "Pasted", "Packed", "Pasting"].includes(r.orderStatus));
console.log("orders in production now:", prod.length); prod.forEach((r) => console.log("   ", ex(r)));
const stuck = rows.filter((r) => r.orderStatus === "In-Progress" && toD(r.inProgressAt || r.date) < new Date("2026-10-01"));
console.log("In-Progress older than 2 months (maybe a forgotten Delivered click):", stuck.length);
stuck.slice(0, 4).forEach((r) => console.log("   ", ex(r), "| in progress since", pk(r.inProgressAt || r.date)));
