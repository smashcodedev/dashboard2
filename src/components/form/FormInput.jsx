import DatePicker from "react-datepicker";
import { Controller } from "react-hook-form";
import { Calendar } from "lucide-react";
import MultiSelectDropdown from "./MultiSelectDropDown";

const baseInput =
  "w-full px-3 py-2.5 bg-white border border-gray-300 rounded-md text-sm text-gray-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all";

function FormInput({ field, register, control, computedValues }) {
  const isRequired = field.required ? true : false;

  // Computed fields
  if (field.type === "computed") {
    return (
      <div className="relative">
        <label className="text-[11px] font-bold uppercase tracking-widest text-gray-700">
          {field.label}
        </label>
        <div className="mt-1 px-3 py-2 bg-gray-100 border border-blue-600 rounded-md text-blue-600 font-semibold text-sm">
          {computedValues[field.name]?.toFixed(2) || 0}
        </div>
      </div>
    );
  }

  // Date picker
  if (field.type === "date") {
    return (
      <div>
        <label className="text-[11px] font-bold uppercase tracking-widest text-gray-700">
          {field.label} {isRequired && <span className="text-red-500">*</span>}
        </label>
        <div className="relative mt-1">
          <Calendar
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
          />
          <Controller
            control={control}
            name={field.name}
            defaultValue={field.defaultValue || new Date()}
            render={({ field: dateField }) => (
              <DatePicker
                selected={dateField.value || null}
                onChange={dateField.onChange}
                isClearable={!!field.clearable}
                placeholderText={field.placeholder}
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

  // Select input
  if (field.type === "select") {
    return (
      <div>
        <label className="text-[11px] font-bold uppercase tracking-widest text-gray-700">
          {field.label} {isRequired && <span className="text-red-500">*</span>}
        </label>
        <select
          {...register(field.name, { required: isRequired })}
          defaultValue={field.defaultValue || ""}
          className={`mt-1 ${baseInput}`}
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

  // Tags input
  if (field.type === "tags") {
    return (
      <Controller
        control={control}
        name={field.name}
        defaultValue={field.defaultValue || []}
        render={({ field: { value, onChange } }) => {
          const handleKeyDown = (e) => {
            if (e.key === "," || e.key === "Enter") {
              e.preventDefault();
              const val = e.target.value.trim();
              if (val && !value.includes(val)) {
                onChange([...value, val]);
              }
              e.target.value = "";
            }
          };

          const removeTag = (tag) => {
            onChange(value.filter((v) => v !== tag));
          };

          return (
            <div>
              <label className="text-[11px] font-bold uppercase tracking-widest text-gray-700">
                {field.label}
              </label>
              <div className="flex flex-wrap items-center gap-2 p-2 border border-gray-300 rounded-md mt-1 bg-white">
                {value.map((tag, idx) => (
                  <div
                    key={idx}
                    className="bg-blue-600 text-white px-2 py-1 rounded-full text-xs flex items-center gap-1"
                  >
                    {tag}
                    <span
                      className="cursor-pointer font-bold"
                      onClick={() => removeTag(tag)}
                    >
                      ×
                    </span>
                  </div>
                ))}
                <input
                  type="text"
                  placeholder="Type and press comma"
                  onKeyDown={handleKeyDown}
                  className="flex-1 bg-transparent outline-none text-gray-800 placeholder:text-gray-400 text-sm py-1"
                />
              </div>
            </div>
          );
        }}
      />
    );
  }

  // MultiSelectDropdown
  if (field.type === "multiSelectDropdown") {
    return (
      <Controller
        control={control}
        name={field.name}
        defaultValue={[]}
        render={({ field: { value, onChange } }) => (
          <div>
            <label className="text-[11px] font-bold uppercase tracking-widest text-gray-700">
              {field.label}
            </label>

            <MultiSelectDropdown
              value={value}
              onChange={onChange}
              options={field.options || []}
              placeholder={field.placeholder}
            />
          </div>
        )}
      />
    );
  }

  // Default text/number
  return (
    <div>
      <label className="text-[11px] font-bold uppercase tracking-widest text-gray-700">
        {field.label} {isRequired && <span className="text-red-500">*</span>}
      </label>
      <input
        type={field.type}
        {...register(field.name, { required: isRequired })}
        defaultValue={field.defaultValue || ""}
        className={`${baseInput} mt-1`}
      />
    </div>
  );
}

export default FormInput;
