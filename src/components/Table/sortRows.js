import { compareDates } from "../../utils/pkTime";

// Columns holding a date are sorted as real moments (never as text or as raw numbers).
export const DATE_KEYS = new Set(["date", "createdAt", "deliveredAt", "returnedAt", "inProgressAt", "underAttempt", "effectiveFrom", "updatedAt"]);
export const isDateColumn = (col) => !!col && (col.sortType === "date" || DATE_KEYS.has(col.key));

const isMissing = (v) => v === undefined || v === null || v === "";
const asNumber = (v) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v)) ? Number(v) : null);

/**
 * Sort rows by one column. Stable: equal rows keep their order, so the list never jumps around between refreshes.
 * - date columns: true date order (Timestamps, number dates and text dates all land in their real place);
 *   rows with no date always go last, in both directions; ties fall back to createdAt, then id.
 * - other columns: numbers as numbers, text with natural order; empty values last.
 */
export function sortRows(rows, key, dir, col) {
  const f = dir === "asc" ? 1 : -1;
  const dateMode = isDateColumn(col) || (!col && DATE_KEYS.has(key));
  return rows
    .map((row, i) => [row, i])
    .sort(([a, ia], [b, ib]) => {
      let c = 0;
      const va = a[key], vb = b[key];
      if (dateMode) {
        c = compareDates(va, vb, dir);
        if (c === 0 && key !== "createdAt") c = compareDates(a.createdAt, b.createdAt, dir);
        if (c === 0) c = String(a.id ?? "").localeCompare(String(b.id ?? ""));
      } else if (isMissing(va) || isMissing(vb)) {
        c = isMissing(va) && isMissing(vb) ? 0 : isMissing(va) ? 1 : -1; // empty last, whatever the direction
      } else {
        const na = asNumber(va), nb = asNumber(vb);
        c = na !== null && nb !== null ? (na - nb) * f : String(va).localeCompare(String(vb), undefined, { numeric: true, sensitivity: "base" }) * f;
      }
      return c || ia - ib;
    })
    .map(([row]) => row);
}
