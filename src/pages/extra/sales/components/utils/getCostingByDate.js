// export const getCostingByDate = (orderDate, costingConfig = []) => {
//   console.log(orderDate)
//   console.log(costingConfig)
//   // ✅ ALWAYS return a valid object
//   const EMPTY_COSTING = { products: {} };

//   // --- Normalize & validate date ---
//   if (!orderDate) return EMPTY_COSTING;

//   const date =
//     orderDate?.toDate instanceof Function
//       ? orderDate.toDate()
//       : new Date(orderDate);

//   if (isNaN(date)) return EMPTY_COSTING;

//   // --- Ensure array safety (async / Firebase safe) ---
//   if (!Array.isArray(costingConfig) || costingConfig.length === 0) {
//     return EMPTY_COSTING;
//   }

//   // --- Sort oldest → newest ---
//   const sorted = costingConfig
//     .filter(c => c?.effectiveFrom)
//     .sort(
//       (a, b) =>
//         new Date(
//           a.effectiveFrom?.toDate?.() ?? a.effectiveFrom
//         ) -
//         new Date(
//           b.effectiveFrom?.toDate?.() ?? b.effectiveFrom
//         )
//     );

//   let finalConfig = { ...EMPTY_COSTING };

//   for (const config of sorted) {
//     const effectiveDate = new Date(
//       config.effectiveFrom?.toDate?.() ?? config.effectiveFrom
//     );

//     if (isNaN(effectiveDate)) continue;

//     if (date >= effectiveDate) {
//       finalConfig = {
//         ...finalConfig,
//         ...config,
//         products: {
//           ...finalConfig.products,
//           ...(config.products || {}),
//         },
//       };
//     } else {
//       break;
//     }
//   }

//   return finalConfig;
// };


// export const getCostingByDate = (orderDate, costingConfig = []) => {
//   console.log("doing something")
//   // ✅ Default structure
//   const EMPTY_COSTING = { products: {} };

//   // --- Validate orderDate ---
//   if (!orderDate) return EMPTY_COSTING;
//   const date =
//     orderDate?.toDate instanceof Function
//       ? orderDate.toDate()
//       : new Date(orderDate);
//   if (isNaN(date)) return EMPTY_COSTING;

//   // --- Validate costingConfig ---
//   if (!Array.isArray(costingConfig) || costingConfig.length === 0) {
//     return EMPTY_COSTING;
//   }

//   // --- Sort ascending by effectiveFrom ---
//   const sorted = costingConfig
//     .filter(c => c?.effectiveFrom)
//     .sort(
//       (a, b) =>
//         new Date(a.effectiveFrom?.toDate?.() ?? a.effectiveFrom) -
//         new Date(b.effectiveFrom?.toDate?.() ?? b.effectiveFrom)
//     );

//   let finalConfig = { ...EMPTY_COSTING };
//   let latestProducts = { ...EMPTY_COSTING.products }; // Track latest for each product

//   // --- Progressive merge with "carry forward missing products" ---
//   for (const config of sorted) {
//     const effectiveDate = new Date(
//       config.effectiveFrom?.toDate?.() ?? config.effectiveFrom
//     );
//     if (isNaN(effectiveDate)) continue;

//     if (date >= effectiveDate) {
//       // Merge top-level keys
//       finalConfig = {
//         ...finalConfig,
//         ...config,
//         products: { ...finalConfig.products } // temporarily keep existing products
//       };

//       // Merge products defined in this config
//       if (config.products) {
//         for (const [product, price] of Object.entries(config.products)) {
//           latestProducts[product] = price; // update latest price for this product
//         }
//       }
//     } else {
//       break; // configs are sorted, stop once past orderDate
//     }
//   }

//   // --- At the end, ensure all products have their latest values ---
//   finalConfig.products = { ...latestProducts };

//   return finalConfig;
// };


export const getCostingByDate = (orderDate, costingConfig = []) => {
  console.log("doign nothing")
  console.log(orderDate)
  console.log(costingConfig)
  const EMPTY_COSTING = { products: {} };

  if (!orderDate) return EMPTY_COSTING;
  const date =
    orderDate?.toDate instanceof Function
      ? orderDate.toDate()
      : new Date(orderDate);
  if (isNaN(date)) return EMPTY_COSTING;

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
