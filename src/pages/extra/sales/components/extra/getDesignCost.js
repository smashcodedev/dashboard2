import { getCostingByDate } from "./getCostingByDate";

export const getDesignCost = (date) => {
  const costing = getCostingByDate(date);
  return costing?.designCost || 0;
};
