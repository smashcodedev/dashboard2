// READ-ONLY profile of a local sales backup file. Usage: node profile.mjs <path-to-json>
import fs from "node:fs";
const j = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const rows = j.data;
console.log("exportedAt", j.exportedAt, "totalSales", j.totalSales, "faulty", j.faultySalesCount, "rows", rows.length);
const fields = {};
rows.forEach((r) => Object.keys(r).forEach((k) => (fields[k] = (fields[k] || 0) + 1)));
console.log("FIELDS", Object.entries(fields).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}:${n}`).join(" "));
const cnt = (f) => { const m = {}; rows.forEach((r) => { const v = f(r); m[v] = (m[v] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
console.log("STATUS", JSON.stringify(cnt((r) => r.orderStatus)));
console.log("PLATFORM", JSON.stringify(cnt((r) => r.platform)));
console.log("PRODUCT", JSON.stringify(cnt((r) => r.productType)));
const kind = (v) => v === undefined ? "missing" : v === null ? "null" : typeof v === "string" ? (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v) ? "isoTimestamp" : "TEXT:" + (/^\d{4}-\d{2}-\d{2}$/.test(v) ? "yyyy-mm-dd" : /^\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}$/.test(v) ? "d/m/y" : "other")) : typeof v;
for (const f of ["date", "createdAt", "deliveredAt", "returnedAt", "inProgressAt", "underAttempt"]) console.log("DATEKIND", f, JSON.stringify(cnt((r) => kind(r[f]))));
const ds = rows.map((r) => r.date).filter((v) => typeof v === "string" && v.length > 9).sort();
console.log("DATE RANGE (order date)", ds[0], "->", ds.at(-1));
