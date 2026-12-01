import { toMillis } from "../../../utils/pkTime";

/**
 * Turns your Inventory purchases into the cost table used when a sale is saved.
 * ONE entry per purchase, with its exact time, sorted oldest to newest. The sale then uses the NEWEST purchase
 * made on or before it ("Latest price"). Two purchases at the same moment: the one saved last wins, so the
 * answer is never random. (Before, purchases were merged per UTC day and the OLDEST of the day won.)
 *
 * Each input item: { id, product, cost, effectiveFrom (the purchase date), createdAt }.
 */
export const transformCostingData = (costingData) => {
  if (!costingData || !costingData.length) return [];

  const rows = costingData
    .map((item, index) => ({ item, index, t: toMillis(item?.effectiveFrom), c: toMillis(item?.createdAt) }))
    .filter((r) => r.t !== null && r.item?.product); // a purchase without a date or name cannot give a price

  rows.sort(
    (a, b) =>
      a.t - b.t ||
      (a.c ?? 0) - (b.c ?? 0) ||
      String(a.item.id ?? "").localeCompare(String(b.item.id ?? "")) ||
      a.index - b.index
  );

  return rows.map(({ item, t }) => {
    const effectiveFrom = new Date(t);
    if (item.product === "Design cost") return { effectiveFrom, products: {}, designCost: Number(item.cost) };
    if (item.product === "Daraz commission") return { effectiveFrom, products: {}, darazCommission: item.cost };
    return { effectiveFrom, products: { [item.product]: Number(item.cost) } };
  });
};
