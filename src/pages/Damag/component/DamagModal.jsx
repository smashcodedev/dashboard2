import React, { useState, useEffect } from "react";
import DatePicker from "../../../components/PkDatePicker";
import { Calendar, User, Coins, Book } from "lucide-react";
import { FormField } from "./FormField";
import "react-datepicker/dist/react-datepicker.css";

const DamageModal = ({ onSave, editData, isLoading }) => {
  const [form, setForm] = useState({
    date: new Date(),
    customer: "",
    damageCost: "",
    description: ""
  });

  // useEffect(() => {
  //   if (editData) {
  //     setForm({
  //       date: editData.date?.toDate ? editData.date.toDate() : new Date(editData.date),
  //       customer: editData.customer,
  //       damageCost: editData.damageCost,
  //     });
  //   }
  // }, [editData]);

  useEffect(() => {
    if (editData) {
      setForm({
        customer: editData.customer || "",
        date: editData.date?.toDate
          ? editData.date.toDate()
          : new Date(editData.date.seconds * 1000),
        damageCost: editData.damageCost || "",
        description: editData.description || ""
      });
    }
  }, [editData]);

  const inputBaseStyle =
    "w-full pl-10 pr-4 py-2.5 bg-gray-50 text-gray-900 border border-gray-300 rounded text-sm outline-none focus:border-green-500 focus:ring-2 focus:ring-green-100 transition-all";

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      {/* Customer as text input */}
      <FormField label="Customer" icon={User}>
        <input
          type="text"
          required
          value={form.customer}
          onChange={(e) => setForm({ ...form, customer: e.target.value })}
          className={inputBaseStyle}
          placeholder="Enter customer name"
        />
      </FormField>

      {/* Date Picker */}
      <FormField label="Date" icon={Calendar}>
        <DatePicker
          selected={form.date}
          onChange={(d) => setForm({ ...form, date: d })}
          wrapperClassName="w-full"
          className={`${inputBaseStyle} w-full`}
          popperClassName="z-[300] react-datepicker-sm"
          popperPlacement="bottom-end"
          popperModifiers={[{ name: "offset", options: { offset: [0, 5] } }]}
        />
      </FormField>

      {/* Damage Cost */}
      <FormField label="Damage Cost" icon={Coins}>
        <input
          type="number"
          step="0.01"
          required
          className={inputBaseStyle}
          value={form.damageCost}
          onChange={(e) => setForm({ ...form, damageCost: e.target.value })}
          placeholder="Enter damage cost"
        />
      </FormField>


      <FormField label="Damage Description" icon={Book}>
        <input
          type="text"
          required
          className={inputBaseStyle}
          value={form.description || ""}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Enter damage description"
        />
      </FormField>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full py-3 bg-green-600 text-white text-xs font-bold rounded uppercase tracking-widest hover:opacity-90 transition-all disabled:opacity-50"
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

export default DamageModal;
