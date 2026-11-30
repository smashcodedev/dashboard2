import { COSTING_CONFIG } from "./costingConfig";

export const getCostingByDate = (orderDate) => {
  if (!orderDate) return null;

  const date = new Date(orderDate);

  // Sort newest first
  const sorted = [...COSTING_CONFIG].sort(
    (a, b) => new Date(b.effectiveFrom) - new Date(a.effectiveFrom)
  );

  return sorted.find(
    (config) => date >= new Date(config.effectiveFrom)
  );
};
