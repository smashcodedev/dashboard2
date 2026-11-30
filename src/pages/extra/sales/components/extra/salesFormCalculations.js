export const calculateValues = (values) => {
  const quantity = Number(values.quantity || 0);
  const salesPrice = Number(values.salesPrice || 0);

  const totalAmount = quantity * salesPrice;

  const DARAZ_COMMISSION_RATE = 0.175;

  const darazCommission =
    values.platform === "daraz" ? totalAmount * DARAZ_COMMISSION_RATE : 0;

  const costs =
    darazCommission +
    Number(values.handlingFee || 0) +
    Number(values.freeShipping || 0) +
    Number(values.paymentFee || 0) +
    Number(values.tax || 0) +
    Number(values.additionalCost || 0) +
    Number(values.mugCost || 0) +
    Number(values.designCost || 0);

  const paymentToReceive = totalAmount - darazCommission;
  const netProfit = totalAmount - costs;

  return {
    totalAmount,
    darazCommission,
    paymentToReceive,
    netProfit,
  };
};
