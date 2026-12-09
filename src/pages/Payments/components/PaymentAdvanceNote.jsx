const rs = (n) => `Rs ${Math.round(n || 0).toLocaleString()}`;

/** Always-on reminder that advances are not entered here, plus a warning when the amount is more than the chosen orders still have to receive. */
export default function PaymentAdvanceNote({ check }) {
  return (
    <div className="space-y-2 text-sm">
      <p className="text-gray-500">
        Add only money from the courier, Daraz or another payout here. A customer's <b>advance</b> is saved on the order itself
        (Sales, open the order, <b>Advance Received</b>), never as a payment.
      </p>
      {check?.tooMuch && (
        <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 text-amber-900 px-3 py-2">
          This payment is <b>{rs(check.entered)}</b>, but the chosen {check.orders === 1 ? "order has" : "orders have"} only <b>{rs(check.expected)}</b> still to receive
          {check.advance > 0 ? ` (the customer's advance of ${rs(check.advance)} is already taken off)` : ""}.
          If part of the amount is a customer advance, record it on the order, not here, or it will be counted twice.
        </div>
      )}
    </div>
  );
}
