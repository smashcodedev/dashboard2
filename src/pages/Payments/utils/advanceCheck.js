/**
 * Warning check for a payment against the orders it is linked to.
 * The courier only owes the balance (paymentToReceive already has the customer's advance taken off).
 * Orders are matched by orderId (string compare). Saving is never blocked: this only says "too much".
 */
export function checkPaymentAgainstOrders({ amount, selectedOrderIds = [], sales = [] }) {
  const chosen = new Set((selectedOrderIds || []).map((id) => String(id).trim()));
  const orders = (sales || []).filter((s) => chosen.has(String(s.orderId).trim()));
  const expected = orders.reduce((n, s) => n + (Number(s.paymentToReceive) || 0), 0);
  const advance = orders.reduce((n, s) => n + (Number(s.advance) || 0), 0);
  const entered = Number(amount) || 0;
  return {
    orders: orders.length,
    expected,
    advance,
    entered,
    tooMuch: orders.length > 0 && entered > expected + 0.5,
  };
}
