import { getCostingByDate } from "./getCostingByDate";

export const calculateSalesValues = ({
  quantity,
  salesPrice,
  productType,
  platform,
  date,
  handleFee,
  freeShipping,
  paymentFee,
  tax,
  additionalCost,
  userDesignCost,
  isSelf = false,
  additionalCostUsed,
  costingConfig, // NEW param
}) => {
  const costing = getCostingByDate(date, costingConfig);
  console.log(costing);

  if (isSelf) {
    const productCost = costing?.products[productType] * quantity || 0;
    const designCost = userDesignCost || costing?.designCost * quantity || 0;
    const totalAmount = quantity * salesPrice;
    const addtionalCostProfit = additionalCost && additionalCostUsed ? additionalCost - additionalCostUsed : additionalCost || 0;
    const darazCommission = 0;
    const paymentToReceive = totalAmount - darazCommission - 0 - 0 - 0 - 0;
    const netProfitPre =
      paymentToReceive - productCost - designCost;
    const netProfit = netProfitPre + addtionalCostProfit
    return {
      totalAmount,
      productCost,
      designCost,
      darazCommission,
      paymentToReceive,
      netProfit,
    };
  }


  const productCost = costing?.products[productType] * quantity || 0;
  const designCost = costing?.designCost * quantity || 0;
  const addtionalCostProfit = additionalCost && additionalCostUsed ? additionalCost - additionalCostUsed : additionalCost || 0;

  const darazCommissionRate = platform === "daraz" ? 0.175 : 0;
  const totalAmount = quantity * salesPrice;
  const darazCommission = totalAmount * darazCommissionRate;
  const paymentToReceive =
    totalAmount - darazCommission - handleFee - paymentFee - freeShipping - tax;
  const netProfitPre = paymentToReceive - productCost - designCost;
  const statusHistory = [{ date: date, status: "order-confirm" }]


  const netProfit = netProfitPre + addtionalCostProfit
  return {
    totalAmount,
    productCost,
    designCost,
    darazCommission,
    paymentToReceive,
    netProfit,
    statusHistory
  };
};
