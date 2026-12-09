/**
 * Compares a payment's amount with what the chosen orders still have to receive.
 * paymentToReceive on a sale is ALREADY lowered by the customer's advance, so a payment bigger than the total
 * means part of it is probably the advance, which belongs on the sale (Advance Received), not in Payments.
 */
export function checkPaymentAgainstOrders({ amount, selectedOrderIds, sales }) {
  const ids = new Set((selectedOrderIds || []).map(String));
  const orders = (sales || []).filter((s) => ids.has(String(s.orderId)));
  const expected = orders.reduce((sum, s) => sum + (Number(s.paymentToReceive) || 0), 0);
  const advance = orders.reduce((sum, s) => sum + (Number(s.advance) || 0), 0);
  const entered = Number(amount) || 0;
  return {
    orders: orders.length,
    expected,
    advance,
    entered,
    tooMuch: orders.length > 0 && entered > expected + 0.5,
  };
}
