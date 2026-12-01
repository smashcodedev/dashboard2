import React, { useState, useMemo, useEffect } from "react";
import DatePicker from "../../../components/PkDatePicker";
import { ChevronDown, Calendar, Tag, Hash, Coins } from "lucide-react";
import { FormField } from "./FormField";
import "react-datepicker/dist/react-datepicker.css";

const InventoryModal = ({ onSave, categories, editData, isLoading }) => {
  const [form, setForm] = useState({
    date: new Date(),
    itemName: categories[0],
    unitsPurchased: "",
    unitCost: "",
  });

  useEffect(() => {
    if (editData) {
      setForm({
        date: editData.date?.toDate
          ? editData.date.toDate()
          : new Date(editData.date),
        itemName: editData.itemName,
        unitsPurchased: editData.unitsPurchased,
        unitCost: editData.unitCost,
      });
    }
  }, [editData]);

  const inputBaseStyle =
    "w-full pl-10 pr-4 py-2.5 bg-gray-50 text-gray-900 border border-gray-300 rounded text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all";

  const total = useMemo(
    () => (Number(form.unitsPurchased) * Number(form.unitCost)).toFixed(2),
    [form.unitsPurchased, form.unitCost]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ ...form, totalCost: total });
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <FormField label="Date" icon={Calendar}>
        <DatePicker
          selected={form.date}
          onChange={(d) => setForm({ ...form, date: d })}
          wrapperClassName="w-full"
          className={inputBaseStyle}
          popperClassName="z-[300] "
        />
      </FormField>

      <FormField label="Item Selection" icon={Tag}>
        <div className="relative w-full">
          <select
            value={form.itemName}
            onChange={(e) => setForm({ ...form, itemName: e.target.value })}
            className={`${inputBaseStyle} appearance-none pr-10`}
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          />
        </div>
      </FormField>

      <div className="grid grid-cols-2 gap-4">
        <FormField label="Units" icon={Hash}>
          <input
            type="number"
            required
            className={inputBaseStyle}
            value={form.unitsPurchased}
            onChange={(e) =>
              setForm({ ...form, unitsPurchased: e.target.value })
            }
          />
        </FormField>

        <FormField label="Unit Cost" icon={Coins}>
          <input
            type="number"
            step="0.01"
            required
          className={inputBaseStyle}

            value={form.unitCost}
            onChange={(e) => setForm({ ...form, unitCost: e.target.value })}
          />
        </FormField>
      </div>

      <div className="p-4 bg-blue-50 border border-blue-100 rounded flex justify-between items-center">
        <span className="text-[10px] font-black uppercase text-blue-600 tracking-widest">
          Calculated Total
        </span>
        <span className="text-lg font-black text-blue-700">
          Rs. {Number(total).toLocaleString()}
        </span>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full py-3 bg-blue-600 text-white text-xs font-bold rounded uppercase tracking-widest hover:opacity-90 transition-all disabled:opacity-50"
      >
        {isLoading
          ? editData
            ? "Updating..."
            : "Saving..."
          : editData
          ? "Update Record"
          : "Save Record"}
      </button>
    </form>
  );
};

export default InventoryModal;
