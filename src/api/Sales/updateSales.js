import { doc, getDoc } from "firebase/firestore";
import { tracedBulk, tracedWrite } from "../trace/tracedWrite";
import { db } from "../../firebase/firebase";
import { buildSaleUpdate } from "./buildSaleUpdate";
import { saleChangeLines } from "../StockHistory/stockLines";

/** Reads the sale and works out what an edit would save, with its stock lines. */
const prepareEdit = async ({ saleId, COSTING_CONFIG, keepCost = false, ...updates }) => {
  if (!saleId) throw new Error("Sale ID is required");

  const snap = await getDoc(doc(db, "sales", saleId));
  if (!snap.exists()) throw new Error("Sale not found");

  if (String(snap.data().productType || "").startsWith("Crochet"))
    throw new Error("Crochet is retired: the cost of an old crochet sale can no longer be recalculated, so its money fields are locked. Other fields can still be edited.");

  const { normalizedUpdates, calculated } = buildSaleUpdate(snap.data(), updates, COSTING_CONFIG, { keepCost });
  const lines = await saleChangeLines(snap.data(), { ...snap.data(), ...normalizedUpdates }, { saleId, reason: "Sale edited (quantity, product or status)" });
  return {
    id: saleId,
    before: snap.data(),
    data: { ...normalizedUpdates, ...calculated },
    extra: lines.map((data) => ({ collection: "stockMovements", data })), // same save as the edit
  };
};

/** The Repair page's "fix all": every sale in one go, with one trace line per group. */
export const fixSalesRecords = async (list, COSTING_CONFIG) => {
  const items = [];
  // one at a time, so each sale's stock lines are worked out from the database as it is
  // eslint-disable-next-line no-await-in-loop
  for (const sale of list) items.push(await prepareEdit({ ...sale, COSTING_CONFIG }));
  await tracedBulk({
    tab: "Repair",
    subTab: "Fix sales",
    action: "edit",
    collection: "sales",
    items,
    label: (n) => `Repair: recalculated ${n} ${n === 1 ? "sale" : "sales"}`,
  });
};

/**
 * Save an edit of a sale that CHANGES its money (price, quantity, product, platform, date, fees ...) and
 * work out the cost and profit again. (Edits that do not change money go through updateSaleSimple, which never recalculates.)
 * keepCost: true saves the change but leaves the saved product cost and design cost exactly as they were.
 */
export const updateSalesRecord = async ({ trace = { tab: "Sales" }, ...args }) => {
  const { id, data, extra } = await prepareEdit(args);
  await tracedWrite({ ...trace, action: "edit", collection: "sales", id, data, extra: () => extra });
  return { id, ...data };
};
