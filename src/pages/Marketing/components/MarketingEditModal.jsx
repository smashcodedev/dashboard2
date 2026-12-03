import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { BaseModal } from "../../../components/Modal/BaseModal";
import { DynamicForm } from "../../../components/form/DynamicForm";
import { marketingFields } from "../config/MarketingFormConfig";
import { validateMarketing } from "../../../api/Marketing/validateMarketing";
import { describeMarketingChange } from "../utils/marketingChange";
import { toDate } from "../../../utils/pkTime";

const money = (n) => `Rs. ${Number(n || 0).toLocaleString()}`;

/**
 * Edit one marketing (ad spend) entry. Same form as "Add Marketing Stats", filled in.
 * Step 1: the form with the same checks as Add. Step 2: a popup showing old and new values and the effect on the monthly totals.
 */
export default function MarketingEditModal({ entry, entries, isOpen, onClose, onSave, isSaving }) {
  const { register, handleSubmit, control, reset } = useForm();
  const [errors, setErrors] = useState([]);
  const [pending, setPending] = useState(null); // { data, change } while the user confirms

  useEffect(() => {
    if (entry) {
      reset({ date: toDate(entry.date) || new Date(), expenseType: entry.expenseType || "", adId: entry.adId || "", amount: entry.amount ?? 0, startDate: toDate(entry.startDate), endDate: toDate(entry.endDate) });
      setErrors([]);
      setPending(null);
    }
  }, [entry, reset]);

  if (!entry) return null;

  const onSubmit = (values) => {
    const data = { ...values, amount: values.amount };
    const problems = validateMarketing(data);
    setErrors(problems);
    if (problems.length) return;
    const change = describeMarketingChange(entry, data, entries);
    if (!change.changed) {
      setErrors(["Nothing was changed."]);
      return;
    }
    setPending({ data, change });
  };

  const confirm = () => onSave({ id: entry.id, previousAdId: entry.adId, ...pending.data, amount: Number(pending.data.amount) });

  return (
    <BaseModal isOpen={isOpen} onClose={onClose} title={pending ? "Check the change" : "Edit Marketing Expense"} size={pending ? "short" : "default"}>
      {!pending ? (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <DynamicForm sections={marketingFields} register={register} control={control} computedValues={{}} />
          {errors.length > 0 && (
            <div role="alert" className="text-sm text-red-600 font-medium">
              {errors.map((e) => (<div key={e}>{e}</div>))}
            </div>
          )}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-medium bg-gray-200">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-green-600 hover:bg-green-500">Save</button>
          </div>
        </form>
      ) : (
        <div className="space-y-4 text-sm text-slate-700">
          <table className="w-full text-left">
            <thead><tr className="text-xs uppercase text-slate-500"><th className="py-1">What</th><th>Before</th><th>After</th></tr></thead>
            <tbody>
              {pending.change.rows.map((r) => (
                <tr key={r.label} className="border-t"><td className="py-1 font-semibold">{r.label}</td><td>{r.from}</td><td className="font-bold">{r.to}</td></tr>
              ))}
            </tbody>
          </table>
          {pending.change.monthImpact.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <div className="font-semibold mb-1">{pending.change.movesMonth ? "This moves the spend to another month. Overview ad spend:" : "Overview ad spend for the month:"}</div>
              {pending.change.monthImpact.map((m) => (
                <div key={m.month}>{m.label}: {money(m.from)} becomes <b>{money(m.to)}</b></div>
              ))}
            </div>
          )}
          <p className="text-xs text-slate-500">
            {pending.data.startDate && pending.data.endDate
              ? "This entry has an order date range: sales placed in it (on matching platforms) get this Ad ID, sales now outside it lose it, and the ad cost is shared again across its sales."
              : "Sales that already took an ad cost from this entry keep the number they saved."}
          </p>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setPending(null)} disabled={isSaving} className="px-4 py-2 rounded-lg text-sm font-medium bg-gray-200">Back</button>
            <button type="button" onClick={confirm} disabled={isSaving} className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-green-600 hover:bg-green-500 flex items-center gap-2 disabled:opacity-60">
              {isSaving && <Loader2 className="w-4 h-4 animate-spin" />} Confirm and save
            </button>
          </div>
        </div>
      )}
    </BaseModal>
  );
}
