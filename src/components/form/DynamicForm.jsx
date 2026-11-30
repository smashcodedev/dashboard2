import FormInput from "./FormInput";
export function DynamicForm({ sections, register, control, computedValues }) {
  return (
    <div className="space-y-8">
      {sections.map((group) => (
        <div
          key={group.section}
          className="bg-slate-100  border border-zinc-800 rounded-xl p-6"
        >
          <h3 className="text-xs font-black uppercase tracking-widest text-zinc-900 mb-5">
            {group.section}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {group.fields.map((field) => (
              <FormInput
                key={field.name}
                field={field}
                register={register}
                control={control}
                computedValues={computedValues}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
