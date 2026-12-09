import { useMemo } from "react";
import { SmartTable } from "../../../components/Table/Table";
import { formatPkDate } from "../../../utils/pkTime";

const rs = (n) => `Rs ${Math.round(Number(n) || 0).toLocaleString()}`;

/** Orders where the customer paid an advance and the courier has not paid the balance yet. */
export default function AdvancePending({ sales = [] }) {
  const rows = useMemo(
    () => sales.filter((s) => Number(s.advance) > 0 && s.paymentStatus !== "Received"),
    [sales],
  );
  const advanceHeld = rows.reduce((n, s) => n + (Number(s.advance) || 0), 0);
  const stillToReceive = rows.reduce((n, s) => n + (Number(s.paymentToReceive) || 0), 0);

  const columns = [
    { label: "Date", key: "date", sort: true, render: (v) => formatPkDate(v) },
    { label: "Order ID", key: "orderId" },
    { label: "Customer", key: "customerName" },
    { label: "Order status", key: "orderStatus" },
    { label: "Order total", key: "totalAmount", render: (v) => rs(v) },
    { label: "Advance paid", key: "advance", render: (v) => rs(v) },
    { label: "Still to receive", key: "paymentToReceive", render: (v) => rs(v) },
  ];

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4 text-slate-700">
        <div className="rounded-xl bg-white p-4 shadow-sm"><p className="text-xs text-slate-500">Orders</p><p className="text-xl font-bold">{rows.length}</p></div>
        <div className="rounded-xl bg-white p-4 shadow-sm"><p className="text-xs text-slate-500">Advance held</p><p className="text-xl font-bold">{rs(advanceHeld)}</p></div>
        <div className="rounded-xl bg-white p-4 shadow-sm"><p className="text-xs text-slate-500">Still to receive</p><p className="text-xl font-bold">{rs(stillToReceive)}</p></div>
      </div>
      <SmartTable columns={columns} data={rows} />
    </div>
  );
}
