import { toMillis, pkDay } from "../../../utils/pkTime";
import { getFilterRange } from "../../Overview/utils/OverviewDateHelpers";
import { MANUAL_TYPES, normalizeName } from "../../../utils/stockModel";

export const TYPE_LABELS = {
  opening: "Opening balance", purchase: "Purchase", sale: "Sale sent", return: "Return / refused", adjustment: "Adjustment", damage: "Damage", count: "Stock count",
  correction: "Correction", cancel: "Cancel", "write-off": "Write-off", "purchase-edit": "Purchase edited", "purchase-delete": "Purchase deleted",
  "sale-edit": "Sale edited", "sale-delete": "Sale deleted",
};

/** Apply the filters of the Stock History tab. All dates are Pakistan days. */
export function filterMovements(rows, { range = "all", product = "all", type = "all", person = "all", onlyNegative = false, onlyManual = false, search = "" } = {}, now = Date.now()) {
  const r = getFilterRange(range, now);
  const needle = normalizeName(search);
  return (rows || []).filter((m) => {
    if (r) { const d = pkDay(m.createdAt); if (!d || d < r.from || d > r.to) return false; }
    if (product !== "all" && normalizeName(m.product) !== normalizeName(product)) return false;
    if (type !== "all" && m.type !== type) return false;
    if (person !== "all" && (m.userEmail || m.userId) !== person) return false;
    if (onlyNegative && !(Number(m.after) < 0)) return false;
    if (onlyManual && !MANUAL_TYPES.includes(m.type)) return false;
    if (needle) {
      const hay = normalizeName([m.orderId, m.reason, m.product, m.refId, m.userEmail, TYPE_LABELS[m.type]].join(" "));
      if (!hay.includes(needle)) return false;
    }
    return true;
  });
}

// Newest first, with a stable order for lines saved in the same moment
export const sortNewestFirst = (rows) => [...rows].sort((a, b) => (toMillis(b.createdAt) ?? 0) - (toMillis(a.createdAt) ?? 0) || String(b.id).localeCompare(String(a.id)));
