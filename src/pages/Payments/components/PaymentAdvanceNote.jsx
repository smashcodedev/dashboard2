const rs = (n) => `Rs ${Math.round(Number(n) || 0).toLocaleString()}`;

/** Reminder (always) and an amber warning (when the amount is more than the chosen orders still owe). */
export default function PaymentAdvanceNote({ check }) {
  return (
    <div className="space-y-2 text-xs">
      <p className="text-slate-500">
        Add only money from the courier, Daraz or another payout here. A customer&apos;s advance is saved on the order
        itself (Sales, open the order, Advance Received), never as a payment.
      </p>
      {check?.tooMuch && (
        <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 text-amber-800 p-3">
          This payment is {rs(check.entered)}, but the chosen order(s) have only {rs(check.expected)} still to receive
          {check.advance > 0 ? ` (the advance of ${rs(check.advance)} is already taken off)` : ""}. If part of this is the
          customer&apos;s advance, record it on the order, not here, or it will be counted twice.
        </div>
      )}
    </div>
  );
}
