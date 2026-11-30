import { getCostingByDate } from "./getCostingByDate";

/**
 * Calculates all derived sales financials
 */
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
  COSTING_CONFIG, // configuration for costs
  additionalCostUsed
}) => {
  
  const jsDate =
    date?.toDate instanceof Function ? date.toDate() : new Date(date);

  const costing = getCostingByDate(jsDate, COSTING_CONFIG);
  // 🔒 Guaranteed safe
  const productCost = costing?.products[productType] * quantity || 0;
  const addtionalCostProfit = additionalCost && additionalCostUsed ? additionalCost - additionalCostUsed :  additionalCost || 0;

  // const designCost = costing?.designCost * quantity || 170 * quantity;
  const designCost = (costing?.designCost || 170) * quantity
  const darazCommissionRate = platform === "daraz" ? 0.175 : 0;
  const totalAmount = quantity * salesPrice;
  const darazCommission = totalAmount * darazCommissionRate;
  const paymentToReceive =
    totalAmount - darazCommission - handleFee - paymentFee - freeShipping - tax;
  // const netProfit =
  //   paymentToReceive - productCost - designCost - additionalCost;

  const netProfitPre = paymentToReceive - productCost - designCost;
 
  const netProfit = netProfitPre + addtionalCostProfit


  return {
    totalAmount,
    productCost,
    designCost,
    darazCommission,
    paymentToReceive,
    netProfit,
  };
};
