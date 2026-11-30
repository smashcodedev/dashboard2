export const calculatePaymentToReceive = (values) => {
  const total = Number(values.totalAmount || 0);

  return (
    total
    - Number(values.darazCommission || 0)
    - Number(values.handleFee || 0)
    - Number(values.freeShipping || 0)
    - Number(values.paymentFee || 0)
    - Number(values.tax || 0)
  );
};
