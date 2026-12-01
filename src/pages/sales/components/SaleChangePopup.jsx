const rs = (n) => `Rs. ${Math.round(Number(n) || 0).toLocaleString()}`;
const ROWS = [
  ["productCost", "Product cost"],
  ["designCost", "Design cost"],
  ["paymentToReceive", "Payment to receive"],
  ["netProfit", "Profit"],
];

/**
 * Shown when someone edits a field that changes money on an existing sale.
 * Shows the sale's saved numbers and what each choice would save: keep the old cost, or recalculate with today's prices.
 */
export default function SaleChangePopup({ fieldLabel, preview, onKeep, onRecalc, onCancel }) {
  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/30 p-4" role="dialog" aria-label="Check the change">
      <div className="bg-white rounded-2xl shadow-2xl max-w-xl w-full p-6 space-y-4 text-sm text-slate-700">
        <h3 className="text-xs font-black uppercase tracking-widest text-gray-700">Check the change</h3>
        <p>
          Changing <b>{fieldLabel}</b> changes the money of this sale. Choose how to save it.
          {!preview.canKeepCost && <span className="block text-xs text-slate-500 mt-1">The cost depends on this field, so it will be recalculated.</span>}
        </p>
        <table className="w-full text-left">
          <thead>
            <tr className="text-xs uppercase text-slate-500">
              <th className="py-1">&nbsp;</th><th>Saved now</th>
              {preview.canKeepCost && <th>Keep old cost</th>}
              <th>Recalculate</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([k, label]) => (
              <tr key={k} className="border-t">
                <td className="py-1 font-semibold">{label}</td>
                <td>{rs(preview.now[k])}</td>
                {preview.canKeepCost && <td className={preview.keep[k] !== preview.now[k] ? "font-bold" : ""}>{rs(preview.keep[k])}</td>}
                <td className={preview.recalc[k] !== preview.now[k] ? "font-bold" : ""}>{rs(preview.recalc[k])}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-slate-500">"Recalculate" uses today&apos;s purchase prices for the sale date. "Keep old cost" saves your change but leaves the product cost and design cost as saved.</p>
        <div className="flex flex-wrap justify-end gap-3 pt-1">
          <button type="button" onClick={onCancel} className="px-4 py-2 rounded-lg text-sm font-medium bg-gray-200">Cancel</button>
          {preview.canKeepCost && (
            <button type="button" onClick={onKeep} className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500">Keep old cost</button>
          )}
          <button type="button" onClick={onRecalc} className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-amber-600 hover:bg-amber-500">Recalculate</button>
        </div>
      </div>
    </div>
  );
}
