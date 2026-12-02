import { useMemo, useState } from "react";
import { Download, Loader2, Plus, Scale } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useInventory } from "../../hooks/Inventory/useInventory";
import { useSales } from "../../hooks/Sales/useSales";
import { useStockMovements } from "../../hooks/StockHistory/useStockMovements";
import { useAddStockMovements } from "../../hooks/StockHistory/useAddStockMovements";
import { BaseModal } from "../../components/Modal/BaseModal";
import { buildMovementLine } from "../../api/StockHistory/buildMovementLine";
import { computeStock, normalizeName, MANUAL_TYPES } from "../../utils/stockModel";
import { formatPkDateTime } from "../../utils/pkTime";
import { DATE_FILTERS } from "../Overview/utils/OverviewDateHelpers";
import { TYPE_LABELS, filterMovements, sortNewestFirst } from "./utils/filterMovements";
import { downloadCsv, movementsToCsv } from "./utils/exportCsv";
import ManualChangeModal from "./components/ManualChangeModal";

const PAGE = 50;

export default function StockHistory() {
  const { user: auth } = useAuth();
  const me = auth?.user ? { uid: auth.user.uid, email: auth.user.email } : null;
  const { Inventory = [] } = useInventory();
  const { Sales = [] } = useSales();
  const { Movements = [], isLoading } = useStockMovements();
  const { addMovements, isLoading: isSaving } = useAddStockMovements();

  const [filters, setFilters] = useState({ range: "all", product: "all", type: "all", person: "all", onlyNegative: false, onlyManual: false, search: "" });
  const [page, setPage] = useState(1);
  const [manualOpen, setManualOpen] = useState(false);
  const [openingOpen, setOpeningOpen] = useState(false);
  const [message, setMessage] = useState("");

  const stock = useMemo(() => computeStock(Inventory, Sales), [Inventory, Sales]);
  const products = useMemo(() => [...new Set([...Object.values(stock).map((s) => s.name), ...Movements.map((m) => m.product)])].sort((a, b) => a.localeCompare(b)), [stock, Movements]);
  const people = useMemo(() => [...new Set(Movements.map((m) => m.userEmail || m.userId).filter(Boolean))].sort(), [Movements]);

  const rows = useMemo(() => sortNewestFirst(filterMovements(Movements, filters)), [Movements, filters]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const shown = rows.slice((page - 1) * PAGE, page * PAGE);
  const set = (patch) => { setFilters((f) => ({ ...f, ...patch })); setPage(1); };

  // History total per product vs the stock box: they agree once the history has an opening balance
  const reconcile = useMemo(() => {
    const totals = {};
    Movements.forEach((m) => { const k = normalizeName(m.product); totals[k] = (totals[k] || 0) + Number(m.qtyChange || 0); });
    return products.map((name) => {
      const k = normalizeName(name);
      const box = stock[k]?.available ?? 0, hist = totals[k];
      return { name, box, hist, started: hist !== undefined, same: hist !== undefined && hist === box };
    });
  }, [products, stock, Movements]);
  const capped = Movements.length >= 1000;

  const openingCandidates = useMemo(() => {
    const done = new Set(Movements.filter((m) => m.type === "opening").map((m) => normalizeName(m.product)));
    return Object.entries(stock).filter(([k, s]) => s.available !== 0 && !done.has(k)).map(([, s]) => s);
  }, [stock, Movements]);

  const saveOpening = async () => {
    try {
      await addMovements(openingCandidates.map((s) => buildMovementLine({ user: me, type: "opening", product: s.name, qtyChange: s.available, before: 0, reason: "Opening balance (stock at the start of the history)" })));
      setOpeningOpen(false);
      setMessage(`Opening balance saved for ${openingCandidates.length} product(s).`);
    } catch (e) { setMessage(e.message || "Could not save."); }
  };

  return (
    <div className="space-y-5 text-slate-800">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold mr-auto">Stock History</h1>
        <button onClick={() => setManualOpen(true)} className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold flex items-center gap-2"><Plus size={16} /> Add manual change</button>
        <button onClick={() => setOpeningOpen(true)} disabled={openingCandidates.length === 0} className="px-4 py-2 rounded-lg bg-white border font-semibold flex items-center gap-2 disabled:opacity-50"><Scale size={16} /> Set opening balances</button>
        <button onClick={() => downloadCsv(movementsToCsv(rows))} disabled={rows.length === 0} className="px-4 py-2 rounded-lg bg-white border font-semibold flex items-center gap-2 disabled:opacity-50"><Download size={16} /> Export CSV</button>
      </div>
      {message && <div role="status" className="text-sm bg-green-50 border border-green-200 rounded-lg px-3 py-2">{message}</div>}

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-end">
        <input aria-label="Search" placeholder="Search order id, reason, product..." value={filters.search} onChange={(e) => set({ search: e.target.value })} className="border rounded-lg px-3 py-2 w-72" />
        <select aria-label="Period" value={filters.range} onChange={(e) => set({ range: e.target.value })} className="border rounded-lg px-3 py-2 bg-white">
          {DATE_FILTERS.map((f) => (<option key={f.key} value={f.key}>{f.label}</option>))}
        </select>
        <select aria-label="Product filter" value={filters.product} onChange={(e) => set({ product: e.target.value })} className="border rounded-lg px-3 py-2 bg-white">
          <option value="all">All products</option>
          {products.map((p) => (<option key={p} value={p}>{p}</option>))}
        </select>
        <select aria-label="Type filter" value={filters.type} onChange={(e) => set({ type: e.target.value })} className="border rounded-lg px-3 py-2 bg-white">
          <option value="all">All events</option>
          {Object.entries(TYPE_LABELS).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
        </select>
        <select aria-label="Person filter" value={filters.person} onChange={(e) => set({ person: e.target.value })} className="border rounded-lg px-3 py-2 bg-white">
          <option value="all">Everyone</option>
          {people.map((p) => (<option key={p} value={p}>{p}</option>))}
        </select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={filters.onlyNegative} onChange={(e) => set({ onlyNegative: e.target.checked })} /> Only negative stock</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={filters.onlyManual} onChange={(e) => set({ onlyManual: e.target.checked })} /> Only manual changes</label>
      </div>

      {/* Check: history total vs the stock boxes */}
      <details className="border rounded-xl bg-white">
        <summary className="px-4 py-3 cursor-pointer font-semibold">Check: does the history match the stock boxes?</summary>
        <div className="px-4 pb-4 overflow-x-auto">
          <table className="w-full text-sm text-left"><thead><tr className="text-xs uppercase text-slate-500"><th className="py-1">Product</th><th>Stock page</th><th>History total</th><th>Result</th></tr></thead>
            <tbody>
              {reconcile.map((r) => (
                <tr key={r.name} className="border-t">
                  <td className="py-1 font-semibold">{r.name}</td><td>{r.box}</td><td>{r.started ? r.hist : "-"}</td>
                  <td className={r.same ? "text-green-700" : "text-amber-700"}>{!r.started ? "No history yet" : r.same ? "Matches" : `Differs by ${r.box - r.hist}`}</td>
                </tr>
              ))}
            </tbody></table>
          {capped && <p className="text-xs text-amber-700 mt-2">Only the newest 1,000 lines are loaded, so totals may be incomplete.</p>}
        </div>
      </details>

      {/* Table */}
      <div className="border rounded-xl bg-white overflow-x-auto">
        <table data-testid="movements-table" className="w-full min-w-max text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>{["Date and time", "Who", "What happened", "Product", "Change", "Before", "After", "Reason", "Order / record"].map((h) => (<th key={h} className="px-4 py-3">{h}</th>))}</tr>
          </thead>
          <tbody className="divide-y">
            {isLoading && (<tr><td colSpan={9} className="px-4 py-8 text-center"><Loader2 className="inline w-5 h-5 animate-spin" /></td></tr>)}
            {!isLoading && shown.length === 0 && (<tr><td colSpan={9} className="px-4 py-8 text-center text-slate-500">No stock history yet. Press "Set opening balances" to start.</td></tr>)}
            {shown.map((m) => (
              <tr key={m.id} className={Number(m.after) < 0 ? "bg-red-50" : ""}>
                <td className="px-4 py-2 whitespace-nowrap">{formatPkDateTime(m.createdAt)}</td>
                <td className="px-4 py-2">{m.userEmail || m.userId}</td>
                <td className="px-4 py-2">{TYPE_LABELS[m.type] || m.type}{MANUAL_TYPES.includes(m.type) ? " *" : ""}</td>
                <td className="px-4 py-2 font-semibold">{m.product}</td>
                <td className={`px-4 py-2 font-bold ${m.qtyChange < 0 ? "text-red-600" : "text-green-700"}`}>{m.qtyChange > 0 ? `+${m.qtyChange}` : m.qtyChange}</td>
                <td className="px-4 py-2">{m.before}</td>
                <td className="px-4 py-2">{m.after}</td>
                <td className="px-4 py-2 max-w-xs">{m.reason}</td>
                <td className="px-4 py-2">{m.orderId || m.refId}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between text-sm">
        <span>{rows.length} line(s) · * manual change</span>
        <div className="flex items-center gap-2">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-3 py-1 border rounded-lg disabled:opacity-40">Previous</button>
          <span>Page {page} of {pages}</span>
          <button disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1 border rounded-lg disabled:opacity-40">Next</button>
        </div>
      </div>

      <ManualChangeModal isOpen={manualOpen} onClose={() => setManualOpen(false)} products={products} stock={stock} user={me} isSaving={isSaving}
        onSave={async (lines) => { await addMovements(lines); setMessage("Saved. The line is in the history and cannot be edited or deleted."); }} />

      <BaseModal isOpen={openingOpen} onClose={() => setOpeningOpen(false)} title="Set opening balances" size="short">
        <div className="space-y-3 text-sm text-slate-700">
          <p>This starts the history. It writes one line per product with the stock the Inventory page shows <b>right now</b>. Count your shelf first if you want the history to start from the real numbers.</p>
          <ul className="border rounded-lg divide-y">{openingCandidates.map((s) => (<li key={s.name} className="flex justify-between px-3 py-2"><span>{s.name}</span><b>{s.available}</b></li>))}</ul>
          <div className="flex justify-end gap-3 pt-1">
            <button onClick={() => setOpeningOpen(false)} className="px-4 py-2 rounded-lg bg-gray-200 font-medium">Cancel</button>
            <button onClick={saveOpening} disabled={isSaving} className="px-4 py-2 rounded-lg text-white font-semibold bg-green-600 hover:bg-green-500 disabled:opacity-60">Save opening balances</button>
          </div>
        </div>
      </BaseModal>
    </div>
  );
}
