export const transformCostingData = (costingData) => {
  console.log(costingData)
  if (!costingData || !costingData.length) return [];

  const grouped = {};

  costingData.forEach((item) => {
    // Convert Firestore timestamp to JS Date string "YYYY-MM-DD"
    const date = new Date(item.effectiveFrom.seconds * 1000)
      .toISOString()
      .split("T")[0];

    if (!grouped[date]) {
      grouped[date] = { effectiveFrom: date, products: {} };
    }


    if (item.product === "Design cost") {
      grouped[date].designCost = Number(item.cost);
    } else if (item.product === "Daraz commission") {
      grouped[date].darazCommission = item.cost;
    } else {
      grouped[date].products[item.product] = Number(item.cost);
    }
  });

  // Return sorted array by effectiveFrom
  return Object.values(grouped).sort(
    (a, b) => new Date(a.effectiveFrom) - new Date(b.effectiveFrom)
  );
};
