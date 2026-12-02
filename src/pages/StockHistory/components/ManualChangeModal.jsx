import { useState } from "react";
import { Loader2 } from "lucide-react";
import { BaseModal } from "../../../components/Modal/BaseModal";
import { buildMovementLine } from "../../../api/StockHistory/buildMovementLine";
import { normalizeName } from "../../../utils/stockModel";
import { TYPE_LABELS } from "../utils/filterMovements";

const MANUAL_CHOICES = ["adjustment", "damage", "write-off", "correction"];

/** Add one manual change to the Stock History. A reason is required. Lines can never be edited or deleted later. */
export default function ManualChangeModal({ isOpen, onClose, products, stock, user, onSave, isSaving }) {
  const [product, setProduct] = useState("");
  const [type, setType] = useState("adjustment");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const now = product ? stock[normalizeName(product)]?.available ?? 0 : null;
  const change = Number(qty);
  const after = now !== null && Number.isFinite(change) ? now + change : null;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const line = buildMovementLine({ user, type, product, qtyChange: change, before: now ?? 0, reason });
      await onSave([line]);
      setProduct(""); setQty(""); setReason(""); setType("adjustment");
      onClose();
    } catch (err) {
      setError(err.message || "Could not save.");
    }
  };

  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title="Add a manual stock change" size="short">
      <form onSubmit={submit} className="space-y-4 text-sm text-slate-700">
        <label className="block">
          <span className="text-xs font-bold uppercase text-slate-500">Product</span>
          <select aria-label="Product" value={product} onChange={(e) => setProduct(e.target.value)} className="mt-1 w-full border rounded-lg px-3 py-2 bg-white">
            <option value="">Select</option>
            {products.map((p) => (<option key={p} value={p}>{p}</option>))}
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-bold uppercase text-slate-500">What happened</span>
          <select aria-label="What happened" value={type} onChange={(e) => setType(e.target.value)} className="mt-1 w-full border rounded-lg px-3 py-2 bg-white">
            {MANUAL_CHOICES.map((t) => (<option key={t} value={t}>{TYPE_LABELS[t]}</option>))}
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-bold uppercase text-slate-500">Quantity change (minus = take out, plus = add)</span>
          <input aria-label="Quantity change" type="number" step="1" value={qty} onChange={(e) => setQty(e.target.value)} className="mt-1 w-full border rounded-lg px-3 py-2" placeholder="-2" />
        </label>
        {after !== null && Number.isFinite(change) && change !== 0 && (
          <p className="bg-slate-50 border rounded-lg px-3 py-2">Stock now <b>{now}</b>, after this change <b>{after}</b>.</p>
        )}
        <label className="block">
          <span className="text-xs font-bold uppercase text-slate-500">Reason (required)</span>
          <textarea aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={2} className="mt-1 w-full border rounded-lg px-3 py-2" placeholder="Two mugs broke while packing" />
        </label>
        {error && <div role="alert" className="text-red-600 font-medium">{error}</div>}
        <div className="flex justify-end gap-3 pt-1">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg bg-gray-200 font-medium">Cancel</button>
          <button type="submit" disabled={isSaving} className="px-4 py-2 rounded-lg text-white font-semibold bg-green-600 hover:bg-green-500 flex items-center gap-2 disabled:opacity-60">
            {isSaving && <Loader2 className="w-4 h-4 animate-spin" />} Save
          </button>
        </div>
      </form>
    </BaseModal>
  );
}
