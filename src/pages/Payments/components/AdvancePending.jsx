import { useMemo } from "react";
import { SmartTable } from "../../../components/Table/Table";
import { formatPkDate } from "../../../utils/pkTime";

const rs = (n) => `Rs. ${Math.round(Number(n) || 0).toLocaleString()}`;

/** Orders where the customer paid an advance and the rest (paymentToReceive) has not been received yet. */
export default function AdvancePending({ Sales = [] }) {
  const rows = useMemo(
    () =>
      Sales.filter((s) => Number(s.advance) > 0 && s.paymentStatus !== "Received").map((s) => ({
        ...s,
        balance: Number(s.paymentToReceive) || 0,
      })),
    [Sales]
  );
  const totalAdvance = rows.reduce((a, r) => a + (Number(r.advance) || 0), 0);
  const totalBalance = rows.reduce((a, r) => a + r.balance, 0);

  const columns = useMemo(
    () => [
      { label: "Date", key: "date", sort: true, render: (v) => formatPkDate(v) },
      { label: "Order ID", key: "orderId" },
      { label: "Customer", key: "customerName" },
      { label: "Order status", key: "orderStatus" },
      { label: "Order total", key: "totalAmount", render: (v) => rs(v) },
      { label: "Advance paid", key: "advance", render: (v) => <span className="font-bold text-amber-500">{rs(v)}</span> },
      { label: "Still to receive", key: "balance", render: (v) => <span className="font-bold text-green-500">{rs(v)}</span> },
    ],
    []
  );

  return (
    <div>
      <div className="flex flex-wrap gap-6 mb-4 text-sm">
        <span>Orders: <b>{rows.length}</b></span>
        <span>Advance held: <b>{rs(totalAdvance)}</b></span>
        <span>Still to receive: <b>{rs(totalBalance)}</b></span>
      </div>
      <SmartTable columns={columns} data={rows} />
    </div>
  );
}
