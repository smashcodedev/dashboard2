import { getCostingByDate } from "../../utils/getCostingByDate";

// config/commissionRates.js
export const COMMISSION_RATES = {
  "Simple Mug": 0.175,
  "Magic Mug": 0.175,
  "Window Mug": 0.175,

};

// fallback if a product isn't in the table yet — avoids NaN/undefined math
export const DEFAULT_COMMISSION_RATE = 0;

/** Messages to show BEFORE saving a sale when a number will silently be 0. */
export const getCostingWarnings = ({ platform, productType, date, costingConfig, isSelf = false }) => {
  const warnings = [];
  if (platform === "daraz" && COMMISSION_RATES[productType] === undefined) {
    warnings.push(`There is no Daraz commission rate for "${productType}". The commission will be Rs 0.`);
  }
  if (!isSelf) {
    const costing = getCostingByDate(date, costingConfig || []);
    if (!costing?.designCost) warnings.push("No Design cost was found in Inventory for this date. The design cost will be Rs 0.");
    if (productType && costing?.products?.[productType] === undefined) warnings.push(`No purchase price was found in Inventory for "${productType}". The product cost will be Rs 0.`);
  }
  return warnings;
};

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
  advance = 0, // money the customer paid up front; taken off what the courier must still pay
}) => {

  const mergedConfig = costingConfig || [];
  const costing = getCostingByDate(date, mergedConfig);
  const labourCost = 0; // crochet is retired
  const packingCost = 0;


  if (isSelf) {
    const productCost = costing?.products[productType] * quantity || 0;
    const designCost = userDesignCost || costing?.designCost * quantity || 0;
    const totalAmount = quantity * salesPrice;
    const addtionalCostProfit = additionalCost && additionalCostUsed ? additionalCost - additionalCostUsed : additionalCost || 0;
    const darazCommission = 0;
    const fullPayment = totalAmount - darazCommission - 0 - 0 - 0 - 0; // before the advance: profit uses this
    const paymentToReceive = fullPayment - (Number(advance) || 0);
    const netProfitPre =
      fullPayment - productCost - designCost  - labourCost - packingCost;
    const netProfit = netProfitPre + addtionalCostProfit


    return {
      totalAmount,
      productCost,
      designCost,
      darazCommission,
      paymentToReceive,
      netProfit,
      labourCost, packingCost,
    };
  }


  const productCost = costing?.products[productType] * quantity || 0;
  const designCost = costing?.designCost * quantity || 0;

  const addtionalCostProfit = additionalCost && additionalCostUsed ? additionalCost - additionalCostUsed : additionalCost || 0;

  // const darazCommissionRate = platform === "daraz" ? 0.175 : 0;
  // const darazCommissionRate =
  //   platform === "daraz"
  //     ? (COMMISSION_RATES[productType] ?? DEFAULT_COMMISSION_RATE)
  //     : 0;
  const darazCommissionRate =
    platform === "daraz"
      ? (() => {
        const rate = COMMISSION_RATES[productType];
        if (rate === undefined) {
          console.warn(`No commission rate configured for "${productType}"`);
        }
        return rate ?? DEFAULT_COMMISSION_RATE;
      })()
      : 0;
  const totalAmount = quantity * salesPrice;
  const darazCommission = totalAmount * darazCommissionRate;
  const fullPayment =
    totalAmount - darazCommission - handleFee - paymentFee - freeShipping - tax; // before the advance: profit uses this
  const paymentToReceive = fullPayment - (Number(advance) || 0);
  const netProfitPre = fullPayment - productCost - designCost - labourCost - packingCost;
  const statusHistory = [{ date: date, status: "order-confirm" }]


  const netProfit = netProfitPre + addtionalCostProfit
  return {
    totalAmount,
    productCost,
    designCost,
    darazCommission,
    paymentToReceive,
    netProfit,
    statusHistory,
    labourCost, packingCost
  };
};
