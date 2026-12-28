import { newId } from "../trace/store";
import { tracedBulk } from "../trace/tracedWrite";

/** Save several Stock History lines together (all or nothing). `lines` come from buildMovementLine. */
export const addStockMovements = async (lines) => {
  if (!Array.isArray(lines) || lines.length === 0) return [];
  const items = lines.map((data) => ({ id: newId("stockMovements"), data }));
  await tracedBulk({
    tab: "Inventory",
    subTab: "Stock History",
    action: "add",
    collection: "stockMovements",
    mustBeNew: true, // the ids are already chosen, so the caller can have them back
    items,
    label: (n) => `Stock History: ${n} manual ${n === 1 ? "change" : "changes"}, ${[...new Set(lines.map((l) => l.product))].join(", ")}`,
  });
  return items.map((x) => x.id);
};
