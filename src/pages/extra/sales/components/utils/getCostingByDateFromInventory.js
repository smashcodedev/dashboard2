// utils/getCostingByDateFromInventory.js

export const getCostingByDateFromInventory = (
  costingList,
  product,
  date
) => {
  if (!costingList?.length || !product || !date) return null;

  const saleTime =
    typeof date === "number"
      ? date
      : date.seconds
      ? date.seconds * 1000
      : new Date(date).getTime();

  const matched = costingList
    .filter(c => c.product === product)
    .filter(c => {
      const costTime = c.effectiveFrom.seconds * 1000;
      return costTime <= saleTime;
    })
    .sort(
      (a, b) =>
        b.effectiveFrom.seconds - a.effectiveFrom.seconds
    );

  return matched[0] || null;
};
