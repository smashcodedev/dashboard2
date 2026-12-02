// One-off helper: swaps window.confirm / window.prompt for the in-page dialogs. Run from the repo root: node audit-tests/run/apply-dialogs.cjs
const fs = require("fs");
process.chdir(require("path").join(__dirname, "../../src"));
const rw = (f, fn) => { let s = fs.readFileSync(f, "utf8"); const o = s; s = fn(s); if (s === o) console.log("NOCHANGE", f); fs.writeFileSync(f, s); };
const addImport = (s, depth) => s.replace(/(import [^\n]*\n)/, `$1import { confirmDialog, promptDialog } from "${depth}components/Modal/dialogs";\n`);
const OVER = 'if (over && !(await confirmDialog({ title: over.title, message: over.message, confirmText: "Continue anyway" }))) return;';

rw("pages/sales/AddSales/AddSales.jsx", (s) => addImport(s, "../../../")
  .replace('if (warnings.length && !window.confirm(warnings.join(" ") + " Save anyway?")) return;', 'if (warnings.length && !(await confirmDialog({ title: "Check before saving", message: warnings.join("\\n"), confirmText: "Save anyway" }))) return;')
  .replace(/!window\.confirm\("Possible duplicate: a sale with the same phone, product and amount was saved in the last 10 minutes\. Save this one too\?"\)/, '!(await confirmDialog({ title: "Possible duplicate", message: "A sale with the same phone, product and amount was saved in the last 10 minutes. Save this one too?", confirmText: "Save this one too" }))')
  .replace("if (over && !window.confirm(over)) return;", OVER));

rw("pages/Website/components/WebsiteModal.jsx", (s) => addImport(s, "../../../").replace("if (over && !window.confirm(over)) return;", OVER));

rw("pages/sales/sales.jsx", (s) => addImport(s, "../../")
  .replace("if (early && !window.confirm(early)) return;", 'if (early && !(await confirmDialog({ title: "Delivered before it was ordered", message: early, confirmText: "Save anyway" }))) return;')
  .replace("if (over && !window.confirm(over)) return;", OVER)
  .replace(/const handleDelete = \(id\) => \{(\r?\n\s*const target)/, "const handleDelete = async (id) => {$1")
  .replace(/reason = \(window\.prompt\("Deleting this sale[^\n]*\r?\n[^\n]*\r?\n/, 'reason = await promptDialog({ title: "Why are you deleting this sale?", message: "Deleting it changes your stock (a sent order goes back, a printed mug is written off). The reason is saved in Stock History.", placeholder: "For example: customer cancelled after printing", confirmText: "Delete sale" });\n      if (!reason) return;\n'));

rw("pages/Inventory/Inventory.jsx", (s) => addImport(s, "../../")
  .replace("const handleSave = (newData) => {", "const handleSave = async (newData) => {")
  .replace(/reason = \(window\.prompt\("This changes your stock[^\n]*\r?\n[^\n]*\r?\n/, 'reason = await promptDialog({ title: "Why are you changing this purchase?", message: "This changes your stock. The reason is saved in Stock History.", placeholder: "For example: counted wrong at entry", confirmText: "Save change" });\n        if (!reason) return;\n')
  .replace(/const handleDelete = \(id\) => \{\r?\n\s*if \(!window\.confirm\("Are you sure you want to delete this record\?"\)\) return;\r?\n[^\n]*\r?\n[^\n]*\r?\n/, 'const handleDelete = async (id) => {\n    const reason = await promptDialog({ title: "Delete this purchase?", message: "Its units will be taken out of your stock. Please say why; it is saved in Stock History.", placeholder: "For example: entered twice", confirmText: "Delete purchase" });\n    if (!reason) return;\n'));

rw("pages/sales/components/SalesDetailedModal.jsx", (s) => addImport(s, "../../../")
  .replace("if (msg && !window.confirm(msg)) return;", 'if (msg && !(await confirmDialog({ title: "Delivered before it was ordered", message: msg, confirmText: "Save anyway" }))) return;'));

rw("pages/Website/WebsiteOrder.jsx", (s) => addImport(s, "../../")
  .replace(/\(order\) => \{(\r?\n\s*if \(!order \|\| addingId\) return;)/, "async (order) => {$1")
  .replace(/!window\.confirm\(\s*"A sale with the same phone, product and amount was already added from another website order at almost the same time\. Add this one too\?"\s*\)/, '!(await confirmDialog({ title: "Possible duplicate", message: "A sale with the same phone, product and amount was already added from another website order at almost the same time. Add this one too?", confirmText: "Add this one too" }))'));

rw("pages/Uplaod/Upload.jsx", (s) => addImport(s, "../../")
  .replace(/!window\.confirm\((`Rows [^`]*`)\)/, '!(await confirmDialog({ title: "Delivered before it was ordered", message: $1, confirmText: "Upload anyway" }))'));

// oversell: a title and message in plain words, or null
rw("api/StockHistory/stockLines.js", (s) => s
  .replace('Returns a message, or "" when it is fine.', "Returns { title, message } for a popup, or null when it is fine.")
  .replace(/export async function oversellMessage[\s\S]*$/, [
    "export async function oversellMessage({ product, qty, kind = \"new\", stock }) {",
    "  const n = parseInt(qty, 10) || 0;",
    "  const key = normalizeName(product);",
    "  if (!key || !n) return null;",
    "  const st = stock || (await readStockNow());",
    "  const r = st[key] || { shelf: 0, promised: 0, free: 0, available: 0, inProduction: 0 };",
    "  if (kind === \"send\") {",
    "    return r.available - n < 0",
    "      ? { title: \"Not enough stock\", message: `You are sending ${n} ${product} but only ${Math.max(r.available, 0)} are in stock.` }",
    "      : null;",
    "  }",
    "  if (n <= r.free) return null;",
    "  return {",
    "    title: \"Not enough stock\",",
    "    message: `You are selling ${n} ${product}. You have ${r.shelf} in stock${r.promised ? `, and ${r.promised} of them are already reserved by other orders` : \"\"}, so only ${Math.max(r.free, 0)} can still be sold.`,",
    "  };",
    "}",
    "",
    "export { DISPATCH_STATUSES };",
    "",
  ].join("\n")));
