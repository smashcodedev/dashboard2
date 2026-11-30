import { useState } from "react";
import { useForm } from "react-hook-form";
import { DynamicForm } from "../../../components/form/DynamicForm";
import costingFields from "./utils/CostingFormConfig";
import { useAddCosting } from "../../../hooks/Costing/useAddCosting";

export default function AddCosting() {
  const { register, handleSubmit, control, reset, watch } = useForm({
    defaultValues: {
      effectiveFrom: "",
      productName: "",
      cost: "",
    },
  });

  const { addCosting, isLoading } = useAddCosting();
  const [isSaving, setIsSaving] = useState(false);

  const onSubmit = (data) => {
    setIsSaving(true);

   
    console.log(data);

    addCosting(data);
    setIsSaving(false);
    reset();
  };

  if (isLoading) return <p>Loading...</p>;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 py-10 px-4">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="max-w-2xl mx-auto space-y-6 bg-zinc-900 p-6 rounded-lg"
      >
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-semibold">Add Costing</h1>
          <button
            type="submit"
            disabled={isSaving || isLoading}
            className={`bg-green-600 hover:bg-green-500 transition px-6 py-2 rounded-md text-sm font-semibold ${
              isSaving || isLoading ? "opacity-60 cursor-not-allowed" : ""
            }`}
          >
            {isSaving || isLoading ? "Saving..." : "Save"}
          </button>
        </div>

        <DynamicForm
          sections={costingFields}
          register={register}
          control={control}
          watch={watch}
        />
      </form>
    </div>
  );
}
