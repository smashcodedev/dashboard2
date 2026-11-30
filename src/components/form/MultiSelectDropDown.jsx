import { useState } from "react";
import { ChevronDown } from "lucide-react";

export default function MultiSelectDropdown({
  value = [],
  onChange,
  options = [],
  labelKey = "label",
  valueKey = "value",
  placeholder = "Select",
}) {
  const [open, setOpen] = useState(false);

  const toggle = (val) => {
    if (value.includes(val)) {
      onChange(value.filter(v => v !== val));
    } else {
      onChange([...value, val]);
    }
  };

  return (
    <div className="relative">
      {/* Input trigger */}
      <div
        onClick={() => setOpen(o => !o)}
        className="cursor-pointer bg-zinc-900 border border-zinc-700 rounded-md px-3 py-2 text-sm flex justify-between items-center"
      >
        <span className="text-zinc-300">
          {value.length ? `${value.length} selected` : placeholder}
        </span>
        <ChevronDown size={16} />
      </div>

      {/* Dropdown */}
      {open && (
        <div className="absolute z-20 mt-2 w-full max-h-60 overflow-y-auto bg-zinc-900 border border-zinc-700 rounded-md p-2">
          {options.map(opt => (
            <label
              key={opt[valueKey]}
              className="flex items-center gap-2 text-sm cursor-pointer mb-1"
            >
              <input
                type="checkbox"
                checked={value.includes(opt[valueKey])}
                onChange={() => toggle(opt[valueKey])}
                className="accent-green-500"
              />
              <span>{opt[labelKey]}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
