// READ-ONLY follow-up checks on the LOCAL copy. Safe fields only. Usage: node checks2.mjs <path-to-json>
import fs from "node:fs";
const rows = JSON.parse(fs.readFileSync(process.argv[2], "utf8")).data;
const pkf = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" });
const toD = (v) => (typeof v === "string" ? new Date(v) : typeof v === "number" ? new Date(v > 1e12 ? v : v * 1000) : null);
const pk = (v) => { const d = toD(v); return d && !isNaN(d) ? pkf.format(d) : "none"; };
const money = (n) => "Rs " + Math.round(n).toLocaleString("en-US");
const sum = (a, f) => a.reduce((t, r) => t + f(r), 0);
const q = (r) => Number(r.quantity) || 0;
const DELIV = ["Delivered", "Reattempt-Delivered"];
const line = (r) => `${r.orderId} | ${r.productType} x${q(r)} | ${r.platform} | ${r.orderStatus} | order ${pk(r.date)} | total ${money(r.totalAmount)}`;
const H = (t) => console.log("\n=== " + t);

H("A DUPLICATE GROUPS IN DETAIL (self sales excluded for trackingId)");
const show = (label, keyf) => {
  const m = new Map(); rows.forEach((r) => { const k = keyf(r); if (k) { if (!m.has(k)) m.set(k, []); m.get(k).push(r); } });
  const d = [...m.values()].filter((g) => g.length >= 2);
  let ident = 0, identAmt = 0;
  d.forEach((g) => { const same = g.every((r) => r.productType === g[0].productType && q(r) === q(g[0]) && r.totalAmount === g[0].totalAmount && pk(r.date) === pk(g[0].date)); if (same) { ident++; identAmt += sum(g.slice(1), (r) => r.totalAmount); } });
  console.log(label, "groups", d.length, "| fully identical (same product, qty, amount, day):", ident, "| extra amount in identical groups", money(identAmt));
  d.forEach((g) => { console.log("  group x" + g.length); g.forEach((r) => console.log("     ", line(r))); });
};
show("orderId", (r) => r.orderId && String(r.orderId).trim());
show("trackingId (non-self)", (r) => r.platform !== "self" && !/^self/i.test(String(r.trackingId || "")) && r.trackingId && String(r.trackingId).trim());

H("B AD COST INSIDE paymentToReceive");
const adRows = rows.filter((r) => Number(r.adCost) > 0);
console.log("sales with adCost > 0:", adRows.length, "| total adCost", money(sum(adRows, (r) => Number(r.adCost))), "| on DELIVERED sales", money(sum(adRows.filter((r) => DELIV.includes(r.orderStatus)), (r) => Number(r.adCost))));
const dl = rows.filter((r) => DELIV.includes(r.orderStatus));
console.log("sum paymentToReceive on delivered (what the Overview calls money to receive):", money(sum(dl, (r) => Number(r.paymentToReceive) || 0)));
const noAd = sum(dl, (r) => (Number(r.paymentToReceive) || 0) + (Number(r.adCost) || 0));
console.log("same without the ad deduction:", money(noAd), "| difference", money(noAd - sum(dl, (r) => Number(r.paymentToReceive) || 0)));

H("C DAMAGE COST TYPED BUT NOT COUNTED");
const REATT = ["Reattempt-In-Progress", "Reattempt-Delivered", "Reattempt Returned"];
const dm = rows.filter((r) => Number(r.damageCost) > 0);
const counted = dm.filter((r) => REATT.includes(r.orderStatus)), ignored = dm.filter((r) => !REATT.includes(r.orderStatus));
console.log("damageCost>0:", dm.length, "| counted by Overview (Reattempt statuses):", counted.length, money(sum(counted, (r) => Number(r.damageCost))), "| NOT counted:", ignored.length, money(sum(ignored, (r) => Number(r.damageCost))));
ignored.slice(0, 5).forEach((r) => console.log("     ", line(r), "| damageCost", r.damageCost));

H("D THERMOCOL / FINE RETURNS");
const fineAny = rows.filter((r) => r.productCondition === "Fine");
const fineAdded = fineAny.filter((r) => ["Return", "Reattempt Returned"].includes(r.orderStatus));
const fineNot = fineAny.filter((r) => ["Declined", "broken"].includes(r.orderStatus));
console.log("Fine and Return/Reattempt Returned (Thermocol added back, Rs 60):", fineAdded.length, "sales,", sum(fineAdded, q), "units");
console.log("Fine and Declined/broken (NO Thermocol added back, NO Rs 60):", fineNot.length, "sales,", sum(fineNot, q), "units, would be Rs", fineNot.length * 60, "at Rs 60");
console.log("Fine but status is not a return type:", fineAny.length - fineAdded.length - fineNot.length);

H("E NUMBER-DATE SALES: how they look to the app");
const nd = rows.filter((r) => typeof r.date === "number");
const imported = nd.filter((r) => /^ORD-/.test(String(r.orderId)) || /^FP/.test(String(r.orderId)));
console.log("number dates:", nd.length, "| first/last as ms:", pk(Math.min(...nd.map((r) => r.date))), "->", pk(Math.max(...nd.map((r) => r.date))), "| platforms", JSON.stringify(nd.reduce((m, r) => (m[r.platform] = (m[r.platform] || 0) + 1, m), {})));
console.log("of these, delivered/returned dates are real timestamps:", nd.filter((r) => typeof r.deliveredAt === "string" || typeof r.returnedAt === "string").length);
console.log("order ids start:", [...new Set(nd.map((r) => String(r.orderId).slice(0, 6)))].join(", "));

H("F UNUSUAL DELIVERED DATES");
const early = dl.filter((r) => r.deliveredAt && toD(r.deliveredAt) < toD(r.date));
early.forEach((r) => console.log("  ", line(r), "| delivered", pk(r.deliveredAt)));
const dnoDate = dl.filter((r) => !r.deliveredAt);
console.log("Delivered without deliveredAt:", dnoDate.length, "| platforms", JSON.stringify(dnoDate.reduce((m, r) => (m[r.platform] = (m[r.platform] || 0) + 1, m), {})), "| revenue", money(sum(dnoDate, (r) => r.totalAmount)));
const mass = {}; dl.forEach((r) => { if (r.deliveredAt) { const k = pk(r.deliveredAt); mass[k] = (mass[k] || 0) + 1; } });
console.log("busiest delivered-stamp days:", JSON.stringify(Object.entries(mass).sort((a, b) => b[1] - a[1]).slice(0, 5)));
const midnightDel = dl.filter((r) => r.deliveredAt && String(r.deliveredAt).endsWith("T19:00:00.000Z"));
console.log("delivered date exactly 00:00 PKT (date picked, not a click):", midnightDel.length);

H("G REPAIR TOOL TRACES");
const repDates = rows.filter((r) => r.repairedAt).map((r) => { const v = r.repairedAt; return typeof v === "number" ? new Date(v * 1000).toISOString().slice(0, 10) : String(v).slice(0, 10); });
console.log("repairedAt dates:", JSON.stringify(repDates.reduce((m, d) => (m[d] = (m[d] || 0) + 1, m), {})));
console.log("repaired sales by status:", JSON.stringify(rows.filter((r) => r.repairedAt).reduce((m, r) => (m[r.orderStatus] = (m[r.orderStatus] || 0) + 1, m), {})));
const nm = rows.filter((r) => r.productType === "WIndow Mug");
nm.forEach((r) => console.log("  odd name:", line(r), "| unit cost", (Number(r.productCost) / q(r)).toFixed(0)));
const winU = rows.filter((r) => r.productType === "Window Mug" && Number(r.productCost) > 0).map((r) => Number(r.productCost) / q(r)).sort((a, b) => a - b);
console.log("normal Window Mug unit cost: median", winU[Math.floor(winU.length / 2)]);
