export const calculateSalesValues = ({
  quantity,
  salesPrice,
  productType,
  platform,
  date,
  handleFee = 0,
  freeShipping = 0,
  paymentFee = 0,
  tax = 0,
  additionalCost = 0,
  designCost = 0,
  costingConfig,
}) => {
  if (!costingConfig?.length) {
    return null;
  }

  // 1️⃣ Sort costingConfig by effectiveFrom ascending
  const sortedCosting = [...costingConfig].sort(
    (a, b) => new Date(a.effectiveFrom) - new Date(b.effectiveFrom),
  );

  // 2️⃣ Get the current date entry (latest <= selected date)
  const currentCosting = [...sortedCosting]
    .reverse()
    .find((c) => new Date(c.effectiveFrom) <= new Date(date));

  if (!currentCosting) {
    return null;
  }

  // 3️⃣ Product cost: look in current first, if missing, fallback to previous entries
  let productUnitCost = currentCosting.products?.[productType];
  if (productUnitCost == null) {
    // fallback: search previous entries in reverse order
    for (let i = sortedCosting.length - 1; i >= 0; i--) {
      const costing = sortedCosting[i];
      if (new Date(costing.effectiveFrom) > new Date(date)) continue; // skip future
      if (costing.products?.[productType] != null) {
        productUnitCost = costing.products[productType];

        break;
      }
    }
    if (productUnitCost == null) productUnitCost = 0; // still not found
  }

  const productCost = productUnitCost * quantity;

  // 4️⃣ Design cost: always from current entry unless overridden
  const finalDesignCost = designCost || currentCosting.designCost * quantity;

  const totalAmount = quantity * salesPrice;
  const darazCommissionRate = platform === "daraz" ? 0.175 : 0;
  const darazCommission = totalAmount * darazCommissionRate;

  const paymentToReceive =
    totalAmount - darazCommission - handleFee - paymentFee - freeShipping - tax;

  const netProfit =
    paymentToReceive - productCost - finalDesignCost - additionalCost;

  const result = {
    totalAmount,
    productCost,
    designCost: finalDesignCost,
    darazCommission,
    paymentToReceive,
    netProfit,
  };



  return result;
};
