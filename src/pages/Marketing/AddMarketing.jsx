import { useForm } from "react-hook-form";
import { DynamicForm } from "../../components/form/DynamicForm";
import { marketingFields } from "./config/MarketingFormConfig";
import { useAddMarketing } from "../../hooks/Marketing/useAddMarketing";
import { ArrowLeft } from "lucide-react";
import { tagSummary } from "./utils/tagSummary";
import { useNavigate } from "react-router-dom";

export default function AddMarketing() {
  const navigate = useNavigate()
  const { register, handleSubmit, control, reset } = useForm({
    defaultValues: {
      date: "",
      expenseType: "",
      adId: "",
      amount: 0,
    },
  });

  const { addMarketing, isLoading } = useAddMarketing();

  const onSubmit = (data) => {
    addMarketing(data, {
      onSuccess: ({ tagging }) => {
        alert(tagging ? `Marketing expense added.

${tagSummary(tagging, data.expenseType)}` : "Marketing expense added successfully!");
        reset();
      },
      onError: (err) => {
        console.error(err);
        alert(err?.message || "Error adding marketing expense.");
      },
    });
  };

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
          <h1 className="text-2xl font-semibold">Add Marketing Expense</h1>
          <button
            type="submit"
            disabled={isLoading}
            className={`bg-green-600 hover:bg-green-500 transition px-6 py-2 rounded-md text-sm font-semibold ${
              isLoading ? "opacity-60 cursor-not-allowed" : "text-white"
            }`}
          >
            {isLoading ? "Saving..." : "Save"}
          </button>
        </div>

        {/* Dynamic Form */}
        <DynamicForm
          sections={marketingFields}
          register={register}
          control={control}
          computedValues={{}}
        />
      </form>
    </div>
  );
}
