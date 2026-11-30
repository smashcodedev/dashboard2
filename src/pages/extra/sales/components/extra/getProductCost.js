import { getCostingByDate } from "./getCostingByDate";

export const getProductCost = ({ date, productType }) => {
  const costing = getCostingByDate(date);
  if (!costing) return 0;

  return costing.products?.[productType] || 0;
};
