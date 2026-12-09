import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { useSales } from "../../hooks/Sales/useSales";
import { useStatusHistory } from "../../hooks/Sales/useStatusHistory";
import { formatPkDate, formatPkDateTime, parseDayString } from "../../utils/pkTime";
import { byDay, filterOrders, summarize } from "./utils/cohort";

const rs = (n) => `Rs ${Math.round(Number(n) || 0).toLocaleString()}`;
const pct = (n) => `${(Number(n) || 0).toFixed(1)}%`;
const uniq = (list, key) => [...new Set(list.map((s) => String(s[key] ?? "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
const dayLabel = (day) => { const p = parseDayString(day); return p ? formatPkDate(Date.UTC(p.y, p.m - 1, p.d, 12) - 5 * 3600 * 1000) : day; };

function Tile({ label, value, sub, tone = "text-slate-800" }) {
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
      <p className={`text-2xl font-extrabold ${tone}`}>{value}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

function CohortReport({ sales }) {
  const [f, setF] = useState({ from: "", to: "", product: "all", platform: "all", manager: "all" });
  const set = (patch) => setF((x) => ({ ...x, ...patch }));
  const orders = useMemo(() => filterOrders(sales, f), [sales, f]);
  const total = useMemo(() => summarize(orders), [orders]);
  const days = useMemo(() => byDay(orders), [orders]);
  const sel = "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800";

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-3 text-slate-700">
        <label className="text-xs font-semibold">From<br /><input type="date" className={sel} value={f.from} onChange={(e) => set({ from: e.target.value })} /></label>
        <label className="text-xs font-semibold">To<br /><input type="date" className={sel} value={f.to} onChange={(e) => set({ to: e.target.value })} /></label>
        <label className="text-xs font-semibold">Product<br />
          <select className={sel} value={f.product} onChange={(e) => set({ product: e.target.value })}><option value="all">All</option>{uniq(sales, "productType").map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="text-xs font-semibold">Platform<br />
          <select className={sel} value={f.platform} onChange={(e) => set({ platform: e.target.value })}><option value="all">All</option>{uniq(sales, "platform").map((x) => <option key={x}>{x}</option>)}</select></label>
        <label className="text-xs font-semibold">Manager<br />
          <select className={sel} value={f.manager} onChange={(e) => set({ manager: e.target.value })}><option value="all">All</option>{uniq(sales, "saleman").map((x) => <option key={x}>{x}</option>)}</select></label>
        {(f.from || f.to || f.product !== "all" || f.platform !== "all" || f.manager !== "all") && (
          <button className="text-xs text-blue-600 underline pb-2" onClick={() => setF({ from: "", to: "", product: "all", platform: "all", manager: "all" })}>Clear filters</button>
        )}
      </div>

      <p className="mb-3 text-xs text-slate-500">Orders are grouped by the day they were <b>placed</b>, and show how they stand <b>now</b> (latest status).</p>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Total orders" value={total.orders} sub={`${total.units} units`} />
        <Tile label="Order value" value={rs(total.value)} />
        <Tile label="Delivery success rate" value={pct(total.deliveryRate)} tone="text-green-600" />
        <Tile label="Return rate" value={pct(total.returnRate)} tone="text-red-600" />
        <Tile label="Delivered" value={total.delivered.orders} sub={`${total.delivered.units} units`} tone="text-green-600" />
        <Tile label="Returned" value={total.returned.orders} sub={`${total.returned.units} units`} tone="text-red-600" />
        <Tile label="In-Progress (with the courier)" value={total.inProgress.orders} sub={`${total.inProgress.units} units`} tone="text-amber-600" />
        <Tile label="Under Progress (being made)" value={total.underProgress.orders} sub={`${total.underProgress.units} units`} tone="text-blue-600" />
      </div>

      {days.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-center text-slate-500">No orders in this range.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="w-full text-sm text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>{["Order date", "Orders", "Units", "Order value", "Delivered", "Returned", "In-Progress", "Under Progress", "Delivery %", "Return %"].map((h) => <th key={h} className="px-3 py-2 text-left whitespace-nowrap">{h}</th>)}</tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.day} className="border-t border-slate-100">
                  <td className="px-3 py-2 whitespace-nowrap font-semibold">{dayLabel(d.day)}</td>
                  <td className="px-3 py-2">{d.orders}</td><td className="px-3 py-2">{d.units}</td><td className="px-3 py-2 whitespace-nowrap">{rs(d.value)}</td>
                  <td className="px-3 py-2 text-green-600">{d.delivered.orders}</td><td className="px-3 py-2 text-red-600">{d.returned.orders}</td>
                  <td className="px-3 py-2 text-amber-600">{d.inProgress.orders}</td><td className="px-3 py-2 text-blue-600">{d.underProgress.orders}</td>
                  <td className="px-3 py-2">{pct(d.deliveryRate)}</td><td className="px-3 py-2">{pct(d.returnRate)}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-slate-300 bg-slate-50 font-bold">
                <td className="px-3 py-2">Total</td><td className="px-3 py-2">{total.orders}</td><td className="px-3 py-2">{total.units}</td><td className="px-3 py-2 whitespace-nowrap">{rs(total.value)}</td>
                <td className="px-3 py-2">{total.delivered.orders}</td><td className="px-3 py-2">{total.returned.orders}</td><td className="px-3 py-2">{total.inProgress.orders}</td><td className="px-3 py-2">{total.underProgress.orders}</td>
                <td className="px-3 py-2">{pct(total.deliveryRate)}</td><td className="px-3 py-2">{pct(total.returnRate)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function StatusHistoryTab() {
  const { History, isLoading, error } = useStatusHistory();
  const [q, setQ] = useState("");
  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return History;
    return History.filter((r) => [r.orderId, r.trackingId, r.previousStatus, r.newStatus, r.updatedBy].some((v) => String(v ?? "").toLowerCase().includes(t)));
  }, [History, q]);

  if (isLoading) return <div className="flex h-40 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-blue-600" /></div>;
  return (
    <div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order id, tracking id, status or user" className="mb-3 w-full max-w-md rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800" />
      {error && <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">Could not load the status history: {error.message}</p>}
      {rows.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-center text-slate-500">{History.length === 0 ? "No status changes recorded yet. History starts from the day this was switched on." : "Nothing matches your search."}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="w-full text-sm text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>{["Date and time", "Order ID", "Tracking ID", "Previous status", "New status", "Changed by"].map((h) => <th key={h} className="px-3 py-2 text-left whitespace-nowrap">{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 whitespace-nowrap">{formatPkDateTime(r.changedAt)}</td><td className="px-3 py-2">{r.orderId}</td><td className="px-3 py-2">{r.trackingId}</td>
                  <td className="px-3 py-2">{r.previousStatus || "-"}</td><td className="px-3 py-2 font-semibold">{r.newStatus}</td><td className="px-3 py-2">{r.updatedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function Cohort() {
  const { Sales = [], isLoading } = useSales();
  const [tab, setTab] = useState("cohort");
  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-8">
      <div className="mb-4 flex gap-2">
        {[["cohort", "Cohort report"], ["history", "Status history"]].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`rounded-xl px-4 py-2 text-sm font-bold ${tab === key ? "bg-blue-500 text-white" : "bg-white text-slate-600"}`}>{label}</button>
        ))}
      </div>
      {tab === "cohort" ? (isLoading ? <div className="flex h-40 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-blue-600" /></div> : <CohortReport sales={Sales} />) : <StatusHistoryTab />}
    </div>
  );
}
