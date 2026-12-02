// import { getCostingByDate } from "./getCostingByDate";

// /**
//  * Calculates all derived sales financials
//  */
// export const calculateSalesValues = ({
//   quantity,
//   salesPrice,
//   productType,
//   platform,
//   date,
//   handleFee = 0,
//   freeShipping = 0,
//   paymentFee = 0,
//   tax = 0,
//   additionalCost = 0,
//   COSTING_CONFIG, // configuration for costs
//   additionalCostUsed,
//   adCost = 0
// }) => {
  
//   const jsDate =
//     date?.toDate instanceof Function ? date.toDate() : new Date(date);

//   const costing = getCostingByDate(jsDate, COSTING_CONFIG);
//   // 🔒 Guaranteed safe
//   const productCost = costing?.products[productType] * quantity || 0;
//   const addtionalCostProfit = additionalCost && additionalCostUsed ? additionalCost - additionalCostUsed :  additionalCost || 0;

//   // const designCost = costing?.designCost * quantity || 170 * quantity;
//   const designCost = (costing?.designCost || 0) * quantity
//   const darazCommissionRate = platform === "daraz" ? 0.175 : 0;
//   const totalAmount = quantity * salesPrice;
//   const darazCommission = totalAmount * darazCommissionRate;
//   const paymentToReceive =
//     totalAmount - darazCommission - handleFee - paymentFee - freeShipping - tax- adCost;
//   // const netProfit =
//   //   paymentToReceive - productCost - designCost - additionalCost;


//   const netProfitPre = paymentToReceive - productCost - designCost;
 
//   // const netProfit = netProfitPre + addtionalCostProfit /*previous */  
//   const netProfit = netProfitPre + addtionalCostProfit  


//   return {
//     totalAmount,
//     productCost,
//     designCost,
//     darazCommission,
//     paymentToReceive,
//     netProfit,
//   };
// };

import { getCostingByDate } from "./getCostingByDate";
import { CROCHET_STATIC_CONFIG } from "../AddSales/config/crochetStaticConfig";
import { COMMISSION_RATES, DEFAULT_COMMISSION_RATE } from "../AddSales/utils/calculateSalesValues";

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
  COSTING_CONFIG,
  additionalCostUsed,
  adCost = 0
}) => {
  const jsDate =
    date?.toDate instanceof Function ? date.toDate() : new Date(date);

  // crochet costs aren't in Inventory — merge in the static config just like AddSales does
  const mergedConfig = [...(COSTING_CONFIG || []), CROCHET_STATIC_CONFIG];
  const costing = getCostingByDate(jsDate, mergedConfig);

  const isCrochet = productType?.startsWith("Crochet");

  const productCost = costing?.products[productType] * quantity || 0;
  const addtionalCostProfit = additionalCost && additionalCostUsed ? additionalCost - additionalCostUsed : additionalCost || 0;

  // ASSUMPTION — flagging this, see note below
  const designCost = isCrochet ? 0 : (costing?.designCost || 170) * quantity; // the old Rs 170 fallback, as before

  const labourCost = isCrochet ? (costing?.labourCost?.[productType] || 0) * quantity : 0;
  const packingCost = isCrochet ? (costing?.packingCost?.[productType] || 0) * quantity : 0;

  const darazCommissionRate =
    platform === "daraz"
      ? (COMMISSION_RATES[productType] ?? DEFAULT_COMMISSION_RATE)
      : 0;

  const totalAmount = quantity * salesPrice;
  const darazCommission = totalAmount * darazCommissionRate;
  const paymentToReceive =
    totalAmount - darazCommission - handleFee - paymentFee - freeShipping - tax - adCost;

  const netProfitPre = paymentToReceive - productCost - designCost - labourCost - packingCost;
  const netProfit = netProfitPre + addtionalCostProfit;

  return {
    totalAmount,
    productCost,
    designCost,
    darazCommission,
    paymentToReceive,
    netProfit,
    labourCost,
    packingCost,
  };
};