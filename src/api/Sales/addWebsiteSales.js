import { doc, runTransaction } from "firebase/firestore";
import { db } from "../../firebase/firebase";
import { DuplicateSaleError, duplicateSaleId, prepareSale } from "./addSales";

/**
 * Save ALL lines of one website order together, all or nothing. Each line gets the fixed id web-<order id>-<line>,
 * so adding the same website order a second time (double click, retry) is refused and nothing is saved twice.
 */
export const addWebsiteSales = async (lines) => {
  if (!Array.isArray(lines) || lines.length === 0) throw new Error("There is nothing to add.");
  const ids = lines.map((l) => duplicateSaleId(l));
  if (ids.some((id) => !id)) throw new Error("A website order line needs its website order id and line number.");

  await runTransaction(db, async (tx) => {
    const refs = ids.map((id) => doc(db, "sales", id));
    const snaps = await Promise.all(refs.map((r) => tx.get(r)));
    if (snaps.some((s) => s.exists())) throw new DuplicateSaleError("This website order was already added to sales.");
    refs.forEach((ref, i) => tx.set(ref, prepareSale(lines[i])));
  });
  return ids;
};
