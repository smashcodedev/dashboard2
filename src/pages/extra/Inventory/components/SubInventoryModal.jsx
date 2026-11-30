// import React, { useState, useEffect, useMemo } from "react";
// import DatePicker from "react-datepicker";
// import { Calendar, Hash, Coins, Clapperboard } from "lucide-react";
// import { FormField } from "./FormField";
// import "react-datepicker/dist/react-datepicker.css";

// const InventoryModal = ({ onSave, editData, isLoading, whiteTheme }) => {
//   const [form, setForm] = useState({
//     date: new Date(),
//     itemName: "",
//     unitsPurchased: "",
//     unitCost: "",
//     perOrder: "",
//   });

//   useEffect(() => {
//     if (editData) {
//       setForm({
//         date: editData.date?.toDate
//           ? editData.date.toDate()
//           : new Date(editData.date),
//         itemName: editData.itemName,
//         unitsPurchased: editData.unitsPurchased,
//         unitCost: editData.unitCost,
//         perOrder: editData.perOrder,
//       });
//     }
//   }, [editData]);

//   const inputBaseStyle = whiteTheme
//     ? "w-full pl-3 pr-3 py-2.5 pl-8 bg-white border border-gray-300 rounded text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-200 transition-all text-gray-800"
//     : "w-full pl-3 pr-3 py-2.5 bg-gray-900 border border-gray-700 rounded text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-white";

//   const total = useMemo(
//     () => (Number(form.unitsPurchased) * Number(form.unitCost)).toFixed(2),
//     [form.unitsPurchased, form.unitCost],
//   );

//   const handleSubmit = (e) => {
//     e.preventDefault();
//     onSave({ ...form, totalCost: total });
//   };

//   return (
//     <form className="space-y-5" onSubmit={handleSubmit}>
//       <FormField label="Date" icon={Calendar}>
//         <DatePicker
//           selected={form.date}
//           onChange={(d) => setForm({ ...form, date: d })}
//           wrapperClassName="w-full"
//           className={inputBaseStyle}
//           popperClassName="z-[300]"
//         />
//       </FormField>

//       <FormField label="Item Name">
//         <input
//           type="text"
//           required
//           className={inputBaseStyle}
//           value={form.itemName}
//           onChange={(e) => setForm({ ...form, itemName: e.target.value })}
//         />
//       </FormField>

//       <div className="grid grid-cols-2 gap-4">
//         <FormField label="Units" icon={Hash}>
//           <input
//             type="number"
//             required
//             className={inputBaseStyle}
//             value={form.unitsPurchased}
//             onChange={(e) =>
//               setForm({ ...form, unitsPurchased: e.target.value })
//             }
//           />
//         </FormField>

//         <FormField label="Unit Cost" icon={Coins}>
//           <input
//             type="number"
//             step="0.01"
//             required
//             className={inputBaseStyle}
//             value={form.unitCost}
//             onChange={(e) => setForm({ ...form, unitCost: e.target.value })}
//           />
//         </FormField>
//       </div>

//       <div className="grid grid-cols-2 gap-4">
//         <FormField label="Per Order" icon={Clapperboard}>
//           <input
//             type="number"
//             step="0.01"
//             required
//             className={inputBaseStyle}
//             value={form.perOrder}
//             onChange={(e) => setForm({ ...form, perOrder: e.target.value })}
//           />
//         </FormField>
//       </div>

//       <div className="p-4 bg-white border border-gray-200 rounded flex justify-between items-center shadow-sm">
//         <span className="text-[10px] font-black uppercase text-gray-700 tracking-widest">
//           Calculated Total
//         </span>
//         <span className="text-lg font-black text-gray-800">
//           Rs. {Number(total).toLocaleString()}
//         </span>
//       </div>

//       <button
//         type="submit"
//         disabled={isLoading}
//         className="w-full py-3 bg-blue-600 text-white text-xs font-bold rounded uppercase tracking-widest hover:opacity-90 transition-all disabled:opacity-50"
//       >
//         {isLoading
//           ? editData
//             ? "Updating..."
//             : "Saving..."
//           : editData
//             ? "Update Item"
//             : "Save Item"}
//       </button>
//     </form>
//   );
// };

// export default InventoryModal;




import React, { useState, useEffect, useMemo } from "react";
import DatePicker from "react-datepicker";
import { Calendar, Hash, Coins, Clapperboard } from "lucide-react";
import { FormField } from "./FormField";
import "react-datepicker/dist/react-datepicker.css";

const InventoryModal = ({
  onSave,
  editData,
  isLoading,
  whiteTheme,
  inventoryList = [], // 👈 existing inventory items
}) => {
  const [form, setForm] = useState({
    date: new Date(),
    itemName: "",
    unitsPurchased: "",
    unitCost: "",
    perOrder: "",
  });
  const [isNewItem, setIsNewItem] = useState();
  const [newValue, setNewValue] = useState()

  useEffect(() => {
    if (form.itemName === "new") {
      setIsNewItem(true)
    }
  }, [form, form.item])

  useEffect(() => {
    if (editData) {
      setForm({
        date: editData.date?.toDate
          ? editData.date.toDate()
          : new Date(editData.date),
        itemName: editData.itemName,
        unitsPurchased: editData.unitsPurchased,
        unitCost: editData.unitCost,
        perOrder: editData.perOrder,
      });
    }
  }, [editData]);

  const inputBaseStyle = whiteTheme
    ? "w-full pl-3 pr-3 py-2.5 pl-8 bg-white border border-gray-300 rounded text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-200 transition-all text-gray-800"
    : "w-full pl-3 pr-3 py-2.5 bg-gray-900 border border-gray-700 rounded text-sm outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all text-white";

  const total = useMemo(
    () => (Number(form.unitsPurchased) * Number(form.unitCost)).toFixed(2),
    [form.unitsPurchased, form.unitCost],
  );

  const handleSubmit = (e) => {
    e.preventDefault();

    const existingItem = inventoryList.find(
      (item) =>
        item.itemName === form.itemName &&
        (!editData || item.id !== editData.id)
    );

    // 🔁 If same item already exists → UPDATE quantity
    if (existingItem) {
      onSave({
        ...existingItem,
        unitsPurchased:
          Number(existingItem.unitsPurchased) +
          Number(form.unitsPurchased),
        unitCost: form.unitCost,
        perOrder: form.perOrder,
        totalCost:
          (Number(existingItem.unitsPurchased) +
            Number(form.unitsPurchased)) *
          Number(form.unitCost),
        date: form.date,
        isMerged: true, // optional flag
      });
      return;
    }

    // ➕ New item
    onSave({
      ...form,
      totalCost: total,
    });
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      {/* Date */}
      <FormField label="Date" icon={Calendar}>
        <DatePicker
          selected={form.date}
          onChange={(d) => setForm({ ...form, date: d })}
          wrapperClassName="w-full"
          className={inputBaseStyle}
          popperClassName="z-[300]"
        />
      </FormField>

      {/* Item dropdown */}
      {!isNewItem ? (
        <FormField label="Item Name">
          <select
            required
            className={inputBaseStyle}
            value={form.itemName}
            onChange={(e) => {
              const value = e.target.value;

              if (value === "new") {
                setIsNewItem(true);
                setForm({ ...form, itemName: "" });
              } else {
                setForm({ ...form, itemName: value });
              }
            }}
          >
            <option value="">Select item</option>

            {inventoryList.map((item) => (
              <option key={item.id} value={item.itemName}>
                {item.itemName}
              </option>
            ))}

            <option value="new">+ Add New Item</option>
          </select>
        </FormField>
      ) : (
        <div className="space-y-2">
          <FormField label="New Item Name">
            <input
              type="text"
              required
              placeholder="Enter new item name"
              className={inputBaseStyle}
              value={form.itemName}
              onChange={(e) =>
                setForm({ ...form, itemName: e.target.value })
              }
            />
          </FormField>

          <button
            type="button"
            onClick={() => setIsNewItem(false)}
            className="text-xs text-blue-600 hover:underline font-medium transition-all"
          >
            ← Or choose from the dropdown
          </button>
        </div>
      )}

      {/* Units & Cost */}
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Units" icon={Hash}>
          <input
            type="number"
            required
            min="1"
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
            onChange={(e) =>
              setForm({ ...form, unitCost: e.target.value })
            }
          />
        </FormField>
      </div>

      {/* Per Order */}
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Per Order" icon={Clapperboard}>
          <input
            type="number"
            step="0.01"
            required
            className={inputBaseStyle}
            value={form.perOrder}
            onChange={(e) =>
              setForm({ ...form, perOrder: e.target.value })
            }
          />
        </FormField>
      </div>

      {/* Total */}
      <div className="p-4 bg-white border border-gray-200 rounded flex justify-between items-center shadow-sm">
        <span className="text-[10px] font-black uppercase text-gray-700 tracking-widest">
          Calculated Total
        </span>
        <span className="text-lg font-black text-gray-800">
          Rs. {Number(total).toLocaleString()}
        </span>
      </div>

      {/* Submit */}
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
            ? "Update Item"
            : "Save Item"}
      </button>
    </form>
  );
};

export default InventoryModal;
