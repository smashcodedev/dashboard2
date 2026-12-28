import { tracedBulk } from "../trace/tracedWrite";
import { DuplicateSaleError, duplicateSaleId, prepareSale } from "./addSales";

/**
 * Save ALL lines of one website order together, all or nothing. Each line gets the fixed id web-<order id>-<line>,
 * so adding the same website order a second time (double click, retry) is refused and nothing is saved twice.
 */
export const addWebsiteSales = async (lines) => {
  if (!Array.isArray(lines) || lines.length === 0) throw new Error("There is nothing to add.");
  const ids = lines.map((l) => duplicateSaleId(l));
  if (ids.some((id) => !id)) throw new Error("A website order line needs its website order id and line number.");

  await tracedBulk({
    tab: "Website orders",
    subTab: "Add to Sales",
    action: "add",
    collection: "sales",
    mustBeNew: true,
    duplicate: () => new DuplicateSaleError("This website order was already added to sales."),
    items: lines.map((l, i) => ({ id: ids[i], data: prepareSale(l) })),
    label: (n) => `Website order ${lines[0].orderId || lines[0].websiteOrderid}: added ${n} ${n === 1 ? "sale" : "sales"}`,
  });
  return ids;
};
