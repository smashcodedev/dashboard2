import { getCostingByDate } from "./getCostingByDate";

export const getDarazCommissionRate = (date) => {
  const costing = getCostingByDate(date);
  return costing?.darazCommissionRate || 0;
};
