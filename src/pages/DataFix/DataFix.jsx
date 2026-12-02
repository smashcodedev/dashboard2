import { useMemo, useState } from "react";
import { useSales } from "../../hooks/Sales/useSales";
import { findDataProblems, buildChanges, toCsv, money } from "./dataFix";
import { applyFixes } from "./applyFixes";
import { formatPkDateTime } from "../../utils/pkTime";

const download = (name, text, type = "application/json") => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click(); URL.revokeObjectURL(url);
};
const iso = (v) => (v?.toDate ? v.toDate().toISOString() : v);

/** TEMPORARY page (Step 12). Dry run first, backup, then type APPLY. Delete this folder and its route after use. */
export default function DataFix() {
  const { Sales = [], isLoading } = useSales();
  const [groups, setGroups] = useState({ numberDates: true, names: true });
  const [backedUp, setBackedUp] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const problems = useMemo(() => findDataProblems(Sales), [Sales]);
  const changes = useMemo(() => buildChanges(problems, groups), [problems, groups]);
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");

  const backup = () => {
    const data = Sales.map((s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, iso(v)])));
    download(`sales-backup-${stamp}.json`, JSON.stringify({ exportedAt: new Date().toISOString(), totalSales: data.length, data }, null, 1));
    setBackedUp(true);
  };

  const apply = async () => {
    setBusy(true); setMsg("");
    try {
      const { written, restore } = await applyFixes(changes);
      download(`restore-list-${stamp}.json`, JSON.stringify(restore, null, 1));
      setMsg(`Done. ${written} sale(s) changed. A restore list was downloaded: keep it. Reload the page to see the new dry run (it should be empty).`);
      setTyped("");
    } catch (e) { setMsg("Stopped: " + (e.message || e)); } finally { setBusy(false); }
  };

  const Table = ({ rows, cols = ["orderId", "product", "field", "before", "afterText", "reason"] }) => (
    <div className="overflow-x-auto border rounded-lg bg-white">
      <table className="w-full text-sm text-left"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Order id", "Product", "Field", "Before", "After", "Why"].map((h) => <th key={h} className="px-3 py-2">{h}</th>)}</tr></thead>
        <tbody className="divide-y">{rows.map((r, i) => (<tr key={r.id + i}>{cols.map((c) => <td key={c} className="px-3 py-1">{String(r[c] ?? r.after ?? "")}</td>)}</tr>))}
          {rows.length === 0 && <tr><td colSpan={6} className="px-3 py-3 text-slate-500">Nothing found.</td></tr>}</tbody></table>
    </div>
  );
  const { applicable: a, reports: r, totals: t } = problems;

  if (isLoading) return <div className="p-6">Loading sales...</div>;
  return (
    <div className="space-y-6 text-slate-800">
      <div><h1 className="text-2xl font-bold">Data fix (temporary)</h1>
        <p className="text-sm text-slate-600">{Sales.length} sales loaded. Nothing below has been changed. Review, press Download backup, then type APPLY.</p></div>

      <section className="space-y-2">
        <h2 className="font-bold">Can be fixed here</h2>
        <label className="flex items-center gap-2"><input type="checkbox" checked={groups.numberDates} onChange={(e) => setGroups((g) => ({ ...g, numberDates: e.target.checked }))} /> {t.numberDates[0]} sales with a number as the date ({money(t.numberDates[1])})</label>
        <Table rows={a.numberDates} />
        <label className="flex items-center gap-2"><input type="checkbox" checked={groups.names} onChange={(e) => setGroups((g) => ({ ...g, names: e.target.checked }))} /> {t.names[0]} sale(s) with a wrong product spelling</label>
        <Table rows={a.names} />
      </section>

      <section className="space-y-2"><h2 className="font-bold">Only a report (you correct these by hand in Sales)</h2>
        <h3 className="text-sm font-semibold">Delivered before it was ordered ({r.deliveredBeforeOrdered.length})</h3><Table rows={r.deliveredBeforeOrdered} />
        <h3 className="text-sm font-semibold">More than 90 days between order and delivery ({r.longGap.length})</h3><Table rows={r.longGap} />
        <h3 className="text-sm font-semibold">Old-formula profit ({r.oldFormula.length})</h3><Table rows={r.oldFormula} />
        <h3 className="text-sm font-semibold">Delivered date equals the order date ({r.sameAsOrder.length} sales, {money(t.sameAsOrder[1])}), left as they are</h3>
      </section>

      <section className="space-y-3 border rounded-xl bg-white p-4">
        <div className="flex flex-wrap gap-3">
          <button onClick={() => download(`dry-run-${stamp}.csv`, toCsv([...a.numberDates, ...a.names, ...r.deliveredBeforeOrdered, ...r.longGap, ...r.oldFormula]), "text/csv")} className="px-4 py-2 rounded-lg border font-semibold">Download dry-run list</button>
          <button onClick={backup} className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold">1. Download backup</button>
        </div>
        <p className="text-sm">{changes.length} sale(s) would change. {backedUp ? "Backup downloaded." : "Download the backup first."}</p>
        <div className="flex items-center gap-3">
          <input aria-label="Type APPLY" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type APPLY" className="border rounded-lg px-3 py-2" />
          <button onClick={apply} disabled={busy || !backedUp || typed !== "APPLY" || changes.length === 0} className="px-4 py-2 rounded-lg bg-red-600 text-white font-semibold disabled:opacity-40">2. Apply {changes.length} change(s)</button>
        </div>
        {msg && <p role="status" className="text-sm">{msg}</p>}
      </section>
    </div>
  );
}
