// import DatePicker from "../../../../components/PkDatePicker";
// import { Controller } from "react-hook-form";
// import { Calendar } from "lucide-react";

// const baseInput =
//   "w-full px-3 py-2.5 bg-zinc-900 border border-zinc-700 rounded-md text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all";

// function FormInput({ field, register, control, computedValues }) {
//   const isRequired = field.required ? true : false;

//   // Computed fields
//   if (field.type === "computed") {
//     return (
//       <div className="relative">
//         <label className="text-[11px] font-bold uppercase tracking-widest text-zinc-900">
//           {field.label}
//         </label>
//         <div className="mt-1 px-3 py-2 bg-zinc-100 border border-blue-600 rounded-md text-blue-400 font-semibold text-sm">
//           {computedValues[field.name]?.toFixed(2) || 0}
//         </div>
//       </div>
//     );
//   }

//   // Date picker
//   if (field.type === "date") {
//     return (
//       <div>
//         <label className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
//           {field.label} {isRequired && <span className="text-red-500">*</span>}
//         </label>
//         <div className="relative mt-1">
//           <Calendar
//             size={16}
//             className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
//           />
//           <Controller
//             control={control}
//             name={field.name}
//             defaultValue={field.defaultValue || new Date()}
//             render={({ field: dateField }) => (
//               <DatePicker
//                 selected={dateField.value}
//                 onChange={dateField.onChange}
//                 dateFormat="dd/MM/yyyy"
//                 className={`pl-10 ${baseInput}`}
//                 wrapperClassName="w-full"
//               />
//             )}
//           />
//         </div>
//       </div>
//     );
//   }

//   // Select input
//   if (field.type === "select") {
//     return (
//       <div>
//         <label className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
//           {field.label} {isRequired && <span className="text-red-500">*</span>}
//         </label>
//         <select
//           {...register(field.name, { required: isRequired })}
//           defaultValue={field.defaultValue || ""}
//           disabled={field.disabled}
//           className={`mt-1 ${baseInput} ${
//             field.disabled ? "opacity-60 cursor-not-allowed bg-zinc-800" : ""
//           }`}
//         >
//           <option value="">Select</option>
//           {field.options.map((opt) => (
//             <option key={opt} value={opt}>
//               {opt}
//             </option>
//           ))}
//         </select>
//       </div>
//     );
//   }

//   // Default text/number
//   return (
//     <div>
//       <label className="text-[11px] font-bold uppercase tracking-widest text-zinc-400">
//         {field.label} {isRequired && <span className="text-red-500">*</span>}
//       </label>
//       <input
//         type={field.type}
//         {...register(field.name, { required: isRequired })}
//         defaultValue={field.defaultValue || ""}
//         className={`${baseInput} mt-1`}
//       />
//     </div>
//   );
// }

// export default FormInput;


import DatePicker from "react-datepicker";
import { Controller } from "react-hook-form";
import { Calendar } from "lucide-react";

/* ===== LIGHT THEME BASE INPUT ===== */
const baseInput =
  "w-full px-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900 outline-none placeholder-slate-400 " +
  "focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all";

function FormInput({ field, register, control, computedValues }) {
  const isRequired = field?.required ? true : false;

  /* ===== COMPUTED FIELD ===== */
  if (field?.type === "computed") {
    return (
      <div className="relative">
        <label className="text-[11px] font-bold uppercase tracking-widest text-slate-600">
          {field.label}
        </label>
        <div className="mt-1 px-3 py-2 bg-blue-50 border border-blue-300 rounded-md text-blue-700 font-semibold text-sm">
          {computedValues[field.name]?.toFixed(2) || 0}
        </div>
      </div>
    );
  }

  /* ===== DATE PICKER ===== */
  if (field?.type === "date") {
    return (
      <div>
        <label className="text-[11px] font-bold uppercase tracking-widest text-slate-600">
          {field.label} {isRequired && <span className="text-red-500">*</span>}
        </label>

        <div className="relative mt-1">
          <Calendar
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
          />

          <Controller
            control={control}
            name={field.name}
            defaultValue={field.defaultValue || new Date()}
            render={({ field: dateField }) => (
              <DatePicker
                selected={dateField.value}
                onChange={dateField.onChange}
                dateFormat="dd/MM/yyyy"
                className={`pl-10 ${baseInput}`}
                wrapperClassName="w-full"
              />
            )}
          />
        </div>
      </div>
    );
  }

  /* ===== SELECT ===== */
  if (field?.type === "select") {
    return (
      <div>
        <label className="text-[11px] font-bold uppercase tracking-widest text-slate-600">
          {field.label} {isRequired && <span className="text-red-500">*</span>}
        </label>

        <select
          {...register(field.name, { required: isRequired })}
          defaultValue={field.defaultValue || ""}
          disabled={field.disabled}
          className={`mt-1 ${baseInput} ${
            field.disabled
              ? "bg-slate-100 text-slate-400 cursor-not-allowed"
              : ""
          }`}
        >
          <option value="">Select</option>
          {field.options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>
    );
  }

  /* ===== TEXT / NUMBER ===== */
  return (
    <div>
      <label className="text-[11px] font-bold uppercase tracking-widest text-slate-600">
        {field?.label} {isRequired && <span className="text-red-500">*</span>}
      </label>

      <input
        type={field?.type}
        {...register(field?.name, { required: isRequired })}
        defaultValue={field?.defaultValue || ""}
        className={`${baseInput} mt-1`}
      />
    </div>
  );
}

export default FormInput;
