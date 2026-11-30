import { getProductCost } from "../utils/getProductCost";
import { getDesignCost } from "../utils/getDesignCost";
import { getDarazCommissionRate } from "../utils/getDarazCommissionRate";
import { calculatePaymentToReceive } from "../utils/calculatePaymentToReceive";

export const calculateSalesValues = (values) => {
  const quantity = Number(values.quantity || 0);
  const price = Number(values.salesPrice || 0);

  const totalAmount = quantity * price;

  const productCost =
    getProductCost({
      date: values.date,
      productType: values.productType,
    }) * quantity;

    console.log(productCost)
  const designCost = getDesignCost(values.date);

  const commissionRate =
    values.platform === "daraz"
      ? getDarazCommissionRate(values.date)
      : 0;

  const darazCommission = totalAmount * commissionRate;

  const paymentToReceive = calculatePaymentToReceive({
    ...values,
    totalAmount,
    darazCommission,
  });

  const netProfit =
    paymentToReceive -
    productCost -
    designCost -
    Number(values.additionalCost || 0);

  return {
    totalAmount,
    productCost,
    designCost,
    darazCommission,
    paymentToReceive,
    netProfit,
  };
};
