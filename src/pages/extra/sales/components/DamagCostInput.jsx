import { useEffect, useState } from "react";
import { useDebounce } from "../../../../utils/debounce";

export const DamageCostInput = ({ value, onChange, disabled }) => {
  const [localValue, setLocalValue] = useState(value || ""); // ensure it's a string
  const debouncedValue = useDebounce(localValue, 500);

  // Only sync parent value -> localValue when parent value changes externally
  useEffect(() => {
    if (value !== localValue) {
      setLocalValue(value || "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // Call parent handler when debounced value changes
  useEffect(() => {
    // only call onChange if debouncedValue is different from parent's value
    if (debouncedValue !== value) {
      onChange(debouncedValue);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedValue]);

  return (
    <input
      type="number"
      min={0}
      value={localValue}
      onChange={(e) => setLocalValue(e.target.value)}
      className="px-2 py-1 border rounded text-sm w-full bg-white text-slate-900"
      placeholder="Enter Damage Cost"
      disabled={disabled}
    />
  );
};
