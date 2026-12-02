// Fills the LOCAL emulators with test data and one admin login. Run after the emulators are up: node run/seed.mjs
// Test login for the emulator only (not a real account):
export const LOGIN = { email: "admin@creativeghar.test", password: "Emulator-Test-2026!" };

const FS = "http://127.0.0.1:8080/v1/projects/demo-audit/databases/(default)/documents";
const AUTH = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake";
const H = { "Content-Type": "application/json", Authorization: "Bearer owner" }; // emulator admin override
const val = (v) => v instanceof Date ? { timestampValue: v.toISOString() } : typeof v === "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : typeof v === "boolean" ? { booleanValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : v && typeof v === "object" ? { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, val(x)])) } } : { stringValue: String(v) };
const put = (col, id, data) => fetch(`${FS}/${col}/${id}`, { method: "PATCH", headers: H, body: JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, val(v)])) }) }).then((r) => { if (!r.ok) throw new Error(col + " " + r.status); });

const day = (n, h = 12) => { const d = new Date(Date.now() - n * 86400000); d.setUTCHours(h - 5, 0, 0, 0); return d; }; // n days ago, h o'clock Pakistan time
const buys = [["Magic Mug", 40, 200], ["Window Mug", 30, 220], ["Simple Mug", 20, 180], ["Thermocol Sheet", 100, 20], ["Single Flyer", 100, 5], ["Double Flyer", 50, 8], ["Design cost", 1, 100]];
const sales = [
  ["Delivered", "Magic Mug", 2, 1500, 20, "whatsapp"], ["Delivered", "Window Mug", 1, 1300, 18, "website"], ["Delivered", "Simple Mug", 3, 900, 15, "daraz"],
  ["In-Progress", "Magic Mug", 1, 1400, 4, "whatsapp"], ["Packed", "Magic Mug", 1, 1400, 3, "whatsapp"], ["Printed", "Magic Mug", 2, 1450, 3, "website"],
  ["Printed", "Window Mug", 1, 1300, 2, "whatsapp"], ["design-done", "Magic Mug", 2, 1450, 2, "whatsapp"], ["order-confirm", "Magic Mug", 3, 1500, 1, "website"],
  ["order-confirm", "Simple Mug", 1, 900, 1, "whatsapp"], ["Return", "Magic Mug", 1, 1400, 9, "daraz", "Fine"], ["Declined", "Window Mug", 1, 1300, 8, "whatsapp", "Fine"],
  ["Delivered", "Magic Mugs", 2, 1400, 6, "whatsapp"],
];

const r = await fetch(AUTH, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...LOGIN, returnSecureToken: true }) });
const { localId } = await r.json();
await put("users", localId, { email: LOGIN.email, role: "admin", name: "Test Admin" });
let i = 0;
for (const [item, units, cost] of buys) await put("inventory", "p" + ++i, { itemName: item, unitsPurchased: units, unitCost: cost, totalCost: units * cost, date: day(40), createdAt: day(40) });
i = 0;
for (const [status, product, qty, price, ago, platform, cond] of sales) {
  const id = "s" + ++i, total = qty * price;
  await put("sales", id, { orderId: "TEST-" + (1000 + i), customerName: "Customer " + i, phone: "0300000" + (1000 + i), platform, productType: product, type: "Mug", quantity: qty, salesPrice: price, totalAmount: total, productCost: qty * 200, designCost: qty * 100, paymentToReceive: total, netProfit: total - qty * 300, orderStatus: status, ...(cond ? { productCondition: cond } : {}), date: day(ago), createdAt: day(ago), ...(status === "Delivered" ? { deliveredAt: day(ago - 3) } : {}) });
}
console.log(`Seeded: ${buys.length} purchases, ${sales.length} sales, 1 admin login.`);
