import { toMillis, pkParts, endOfPkDay } from "../../../utils/pkTime";

// A sale saved with no time (exactly 12:00 AM Pakistan time) counts as the END of that day, so a purchase made later that day applies.
const costingMoment = (d) => {
  const p = pkParts(d);
  return p && p.h === 0 && p.mi === 0 && p.s === 0 && p.ms === 0 ? endOfPkDay(p.y, p.m, p.d) : d;
};

export const getCostingByDate = (orderDate, costingConfig = []) => {
  const EMPTY_COSTING = { products: {} };

  if (!orderDate) return EMPTY_COSTING;
  const ms = toMillis(orderDate);
  if (ms === null) return EMPTY_COSTING;
  const date = costingMoment(new Date(ms));

  if (!Array.isArray(costingConfig) || costingConfig.length === 0) {
    return EMPTY_COSTING;
  }

  // Sort ascending by effectiveFrom
  const sorted = costingConfig
    .filter(c => c?.effectiveFrom)
    .sort(
      (a, b) =>
        new Date(a.effectiveFrom?.toDate?.() ?? a.effectiveFrom) -
        new Date(b.effectiveFrom?.toDate?.() ?? b.effectiveFrom)
    );

    

  let finalConfig = { ...EMPTY_COSTING };
  let latestProducts = { ...EMPTY_COSTING.products };
  let latestTopLevel = {}; // track top-level keys like designCost

  // --- Merge configs <= orderDate ---
  for (const config of sorted) {
    const effectiveDate = new Date(
      config.effectiveFrom?.toDate?.() ?? config.effectiveFrom
    );
    if (isNaN(effectiveDate)) continue;

    if (date >= effectiveDate) {
      // Merge top-level keys
      for (const key of Object.keys(config)) {
        if (key !== "products") {
          latestTopLevel[key] = config[key]; // carry forward last known top-level value
        }
      }

      // Merge products
      if (config.products) {
        for (const [product, price] of Object.entries(config.products)) {
          latestProducts[product] = price;
        }
      }
    } else {
      break;
    }
  }

  // --- Fill missing products and top-level keys from future configs if never existed ---
  for (const config of sorted) {
    const effectiveDate = new Date(
      config.effectiveFrom?.toDate?.() ?? config.effectiveFrom
    );
    if (isNaN(effectiveDate)) continue;

    if (date < effectiveDate) {
      // Products
      if (config.products) {
        for (const [product, price] of Object.entries(config.products)) {
          if (latestProducts[product] === undefined) {
            latestProducts[product] = price;
          }
        }
      }

      // Top-level keys
      for (const key of Object.keys(config)) {
        if (key !== "products" && latestTopLevel[key] === undefined) {
          latestTopLevel[key] = config[key];
        }
      }
    }
  }

  finalConfig = {
    ...finalConfig,
    ...latestTopLevel,
    products: { ...latestProducts },
  };

  return finalConfig;
};
