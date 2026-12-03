import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { DynamicForm } from "../../components/form/DynamicForm";
import { marketingFields } from "./config/MarketingFormConfig";
import { useAddMarketing } from "../../hooks/Marketing/useAddMarketing";
import { useUpdateMarketing } from "../../hooks/Marketing/useUpdateMarketing";
import { useMarketing } from "../../hooks/Marketing/useMarketing";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { toJsDate } from "./utils/adRange";

const EMPTY = {
  date: new Date(),
  expenseType: "",
  adId: "",
  amount: 0,
  startDate: null,
  endDate: null,
};

const PLATFORM_NOTE = {
  "Meta Ad": "a Meta Ad only tags Website & WhatsApp sales",
  "Daraz Ad": "a Daraz Ad only tags Daraz sales",
};

const tagSummary = ({ tagged, untagged, skipped, otherPlatform, onAd, adCost }, expenseType) => {
  const s = (n) => (n === 1 ? "" : "s");
  const lines = [`Tagged ${tagged} new sale${s(tagged)} with this Ad ID.`];
  if (untagged) lines.push(`Removed this Ad ID from ${untagged} sale${s(untagged)} now outside the range.`);
  if (skipped) lines.push(`Skipped ${skipped} sale${s(skipped)} that already had another ad.`);
  if (otherPlatform) {
    lines.push(
      `Not tagged: ${otherPlatform} sale${s(otherPlatform)} in this range on other platforms (${PLATFORM_NOTE[expenseType] || "platform rule"}).`,
    );
  }
  lines.push(`${onAd} sale${onAd === 1 ? "" : "s"} now on this ad · Ad cost per sale: Rs. ${adCost.toFixed(2)}`);
  return lines.join("\n");
};

export default function AddMarketing() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { Marketing, isLoading: isLoadingList } = useMarketing();
  const record = useMemo(
    () => (isEdit ? Marketing?.find((m) => m.id === id) : null),
    [Marketing, id, isEdit],
  );

  const { register, handleSubmit, control, reset } = useForm({ defaultValues: EMPTY });

  // Fill the form when editing
  useEffect(() => {
    if (!record) return;
    reset({
      date: toJsDate(record.date) || new Date(),
      expenseType: record.expenseType || "",
      adId: record.adId || "",
      amount: record.amount || 0,
      startDate: toJsDate(record.startDate),
      endDate: toJsDate(record.endDate),
    });
  }, [record, reset]);

  const { addMarketing, isLoading: isAdding } = useAddMarketing();
  const { updateMarketing, isLoading: isUpdating } = useUpdateMarketing();
  const isSaving = isAdding || isUpdating;

  const onSubmit = (data) => {
    const hasStart = Boolean(data.startDate);
    const hasEnd = Boolean(data.endDate);
    if (hasStart !== hasEnd) {
      alert("Pick both From and To order dates, or leave both empty.");
      return;
    }
    if (hasStart && toJsDate(data.startDate) > toJsDate(data.endDate)) {
      alert("The From date must be on or before the To date.");
      return;
    }

    const handlers = {
      onSuccess: ({ tagging }) => {
        alert(`${isEdit ? "Marketing expense updated." : "Marketing expense added."}\n\n${tagSummary(tagging, data.expenseType)}`);
        if (isEdit) navigate("/marketing");
        else reset(EMPTY);
      },
      onError: (err) => {
        console.error(err);
        alert("Error saving marketing expense. Check console.");
      },
    };

    if (isEdit) {
      updateMarketing({ id, previousAdId: record?.adId, ...data }, handlers);
    } else {
      addMarketing(data, handlers);
    }
  };

  if (isEdit && !record) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-slate-500 gap-3">
        {isLoadingList ? (
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        ) : (
          <>
            <p>Marketing record not found.</p>
            <button onClick={() => navigate("/marketing")} className="text-blue-600 underline">
              Back to Marketing
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-10 px-4 sm:px-6 md:px-10 lg:px-20">
      <button
        onClick={() => navigate(-1)}
        className="w-full mb-4 md:w-auto bg-blue-600 text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25 active:scale-95"
      >
        <ArrowLeft size={16} /> Back
      </button>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="max-w-4xl mx-auto bg-white shadow-md rounded-lg p-6 sm:p-8 md:p-10 space-y-6"
      >
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <h1 className="text-2xl font-semibold">
            {isEdit ? "Edit Marketing Expense" : "Add Marketing Expense"}
          </h1>
          <button
            type="submit"
            disabled={isSaving}
            className={`bg-green-600 hover:bg-green-500 transition px-6 py-2 rounded-md text-sm font-semibold ${
              isSaving ? "opacity-60 cursor-not-allowed" : "text-white"
            }`}
          >
            {isSaving ? "Saving..." : isEdit ? "Save Changes" : "Save"}
          </button>
        </div>

        {/* Dynamic Form */}
        <DynamicForm
          sections={marketingFields}
          register={register}
          control={control}
          computedValues={{}}
        />

        <p className="text-xs text-slate-500 leading-relaxed">
          When an order date range is set, saving tags every sale <b>placed</b> in that range
          with this Ad ID — Daraz Ad: Daraz sales · Meta Ad: Website &amp; WhatsApp sales ·
          Other: all platforms. Sales that already have an ad are never overwritten.
        </p>
      </form>
    </div>
  );
}
