import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { useSales } from "../../hooks/Sales/useSales";
import { useStatusHistory } from "../../hooks/Sales/useStatusHistory";
import { addDaysStr, formatPkDate, formatPkDateTime, todayPk } from "../../utils/pkTime";
import { byDay, filterOrders, summarize } from "./utils/cohort";

const money = (n) => `Rs. ${Math.round(n || 0).toLocaleString()}`;
const pct = (n) => `${(n || 0).toFixed(1)}%`;
const uniq = (list) => [...new Set(list.map((v) => String(v ?? "").trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));

const inputCls = "border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900";

function Select({ label, value, onChange, options }) {
  return (
    <label className="text-xs font-semibold text-slate-500 flex flex-col gap-1">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
        <option value="all">All</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  );
}

function Stat({ label, value, sub }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</div>
      <div className="text-xl font-bold text-slate-900 mt-1">{value}</div>
      {sub && <div className="text-xs text-slate-500 mt-0.5">{sub}</div>}
    </div>
  );
}

function CohortReport() {
  const { Sales = [], isLoading } = useSales();
  const [filters, setFilters] = useState(() => ({ from: addDaysStr(todayPk(), -29), to: todayPk(), product: "all", platform: "all", manager: "all" }));
  const set = (patch) => setFilters((f) => ({ ...f, ...patch }));

  const products = useMemo(() => uniq(Sales.map((s) => s.productType)), [Sales]);
  const platforms = useMemo(() => uniq(Sales.map((s) => s.platform)), [Sales]);
  const managers = useMemo(() => uniq(Sales.map((s) => s.saleman)), [Sales]);

  const orders = useMemo(() => filterOrders(Sales, filters), [Sales, filters]);
  const total = useMemo(() => summarize(orders), [orders]);
  const rows = useMemo(() => byDay(orders), [orders]);
  const badRange = filters.from && filters.to && filters.from > filters.to;

  if (isLoading) return <div className="h-64 flex items-center justify-center"><Loader2 className="w-8 h-8 text-blue-600 animate-spin" /></div>;

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-500">
        Orders are grouped by the day they were <b>created</b>. Each order is counted once, under its <b>latest</b> status, even if it was delivered or returned after the dates you pick.
      </p>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap gap-3 items-end">
        <label className="text-xs font-semibold text-slate-500 flex flex-col gap-1">
          Created from
          <input type="date" value={filters.from} onChange={(e) => set({ from: e.target.value })} className={inputCls} />
        </label>
        <label className="text-xs font-semibold text-slate-500 flex flex-col gap-1">
          Created to
          <input type="date" value={filters.to} onChange={(e) => set({ to: e.target.value })} className={inputCls} />
        </label>
        <Select label="Product type" value={filters.product} onChange={(v) => set({ product: v })} options={products} />
        <Select label="Platform" value={filters.platform} onChange={(v) => set({ platform: v })} options={platforms} />
        <Select label="Order manager" value={filters.manager} onChange={(v) => set({ manager: v })} options={managers} />
      </div>

      {badRange ? (
        <div role="alert" className="text-sm text-red-600 font-medium">The "to" date is before the "from" date.</div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Stat label="Total orders" value={total.orders} sub={`${total.units} units`} />
            <Stat label="Order value" value={money(total.value)} />
            <Stat label="Delivery success rate" value={pct(total.deliveryRate)} sub="delivered ÷ total orders" />
            <Stat label="Return rate" value={pct(total.returnRate)} sub="returned ÷ total orders" />
            <Stat label="Delivered" value={total.delivered.orders} sub={`${total.delivered.units} units`} />
            <Stat label="Returned" value={total.returned.orders} sub={`${total.returned.units} units`} />
            <Stat label="In-Progress" value={total.inProgress.orders} sub={`${total.inProgress.units} units, with the courier`} />
            <Stat label="Under Progress" value={total.underProgress.orders} sub={`${total.underProgress.units} units, being made`} />
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-800">
              <thead className="text-xs uppercase text-slate-500 bg-slate-50">
                <tr>
                  {["Order date", "Orders", "Units", "Order value", "Delivered", "Returned", "In-Progress", "Under Progress", "Delivery %", "Return %"].map((h) => <th key={h} className="px-3 py-2 whitespace-nowrap">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && <tr><td colSpan={10} className="px-3 py-6 text-center text-slate-400">No orders were created in this range.</td></tr>}
                {rows.map((r) => (
                  <tr key={r.day} className="border-t border-slate-100">
                    <td className="px-3 py-2 font-semibold whitespace-nowrap">{formatPkDate(r.day)}</td>
                    <td className="px-3 py-2">{r.orders}</td>
                    <td className="px-3 py-2">{r.units}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{money(r.value)}</td>
                    <td className="px-3 py-2">{r.delivered.orders} <span className="text-slate-400">({r.delivered.units}u)</span></td>
                    <td className="px-3 py-2">{r.returned.orders} <span className="text-slate-400">({r.returned.units}u)</span></td>
                    <td className="px-3 py-2">{r.inProgress.orders} <span className="text-slate-400">({r.inProgress.units}u)</span></td>
                    <td className="px-3 py-2">{r.underProgress.orders} <span className="text-slate-400">({r.underProgress.units}u)</span></td>
                    <td className="px-3 py-2">{pct(r.deliveryRate)}</td>
                    <td className="px-3 py-2">{pct(r.returnRate)}</td>
                  </tr>
                ))}
              </tbody>
              {rows.length > 0 && (
                <tfoot className="bg-slate-50 font-bold border-t-2 border-slate-200">
                  <tr>
                    <td className="px-3 py-2">Total</td>
                    <td className="px-3 py-2">{total.orders}</td>
                    <td className="px-3 py-2">{total.units}</td>
                    <td className="px-3 py-2 whitespace-nowrap">{money(total.value)}</td>
                    <td className="px-3 py-2">{total.delivered.orders} <span className="font-normal text-slate-400">({total.delivered.units}u)</span></td>
                    <td className="px-3 py-2">{total.returned.orders} <span className="font-normal text-slate-400">({total.returned.units}u)</span></td>
                    <td className="px-3 py-2">{total.inProgress.orders} <span className="font-normal text-slate-400">({total.inProgress.units}u)</span></td>
                    <td className="px-3 py-2">{total.underProgress.orders} <span className="font-normal text-slate-400">({total.underProgress.units}u)</span></td>
                    <td className="px-3 py-2">{pct(total.deliveryRate)}</td>
                    <td className="px-3 py-2">{pct(total.returnRate)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function StatusHistoryList() {
  const { History = [], isLoading } = useStatusHistory();
  const [search, setSearch] = useState("");
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? History.filter((h) => [h.orderId, h.trackingId, h.saleId].some((v) => String(v ?? "").toLowerCase().includes(q))) : History;
  }, [History, search]);

  if (isLoading) return <div className="h-64 flex items-center justify-center"><Loader2 className="w-8 h-8 text-blue-600 animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">
        One row for every status change made from now on. Rows are never changed or deleted. Orders that changed status before this was added have no rows here; their latest status is still used in the report.
      </p>
      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by order ID or tracking ID" className={`${inputCls} w-full md:w-80`} />
      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-sm text-left text-slate-800">
          <thead className="text-xs uppercase text-slate-500 bg-slate-50">
            <tr>{["Date and time", "Order ID", "Tracking ID", "From", "To", "Updated by"].map((h) => <th key={h} className="px-3 py-2 whitespace-nowrap">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-400">No status changes recorded yet.</td></tr>}
            {rows.map((h) => (
              <tr key={h.id} className="border-t border-slate-100">
                <td className="px-3 py-2 whitespace-nowrap">{formatPkDateTime(h.changedAt)}</td>
                <td className="px-3 py-2">{h.orderId || "-"}</td>
                <td className="px-3 py-2">{h.trackingId || "-"}</td>
                <td className="px-3 py-2">{h.previousStatus || "-"}</td>
                <td className="px-3 py-2 font-semibold">{h.newStatus}</td>
                <td className="px-3 py-2">{h.updatedBy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {History.length >= 1000 && <p className="text-xs text-slate-400">Showing the newest 1,000 changes.</p>}
    </div>
  );
}

export default function Cohort() {
  const [tab, setTab] = useState("cohort");
  const tabCls = (t) => `px-4 py-2 rounded-lg text-sm font-semibold ${tab === t ? "bg-blue-600 text-white" : "bg-white border border-slate-200 text-slate-600"}`;
  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-8 min-h-screen">
      <h1 className="text-2xl font-semibold text-slate-900 mb-4">Order Cohorts</h1>
      <div className="flex gap-2 mb-5">
        <button className={tabCls("cohort")} onClick={() => setTab("cohort")}>Cohort report</button>
        <button className={tabCls("history")} onClick={() => setTab("history")}>Status history</button>
      </div>
      {tab === "cohort" ? <CohortReport /> : <StatusHistoryList />}
    </div>
  );
}
