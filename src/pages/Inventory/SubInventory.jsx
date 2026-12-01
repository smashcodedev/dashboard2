import { formatPkDate } from "../../utils/pkTime";
// import React, { useState } from "react";
// import { motion, AnimatePresence } from "framer-motion";
// import {
//   CheckCircle2,
//   Pencil,
//   Trash2,
//   Calendar as CalIcon,
//   Loader2,
//   ArrowLeft,
// } from "lucide-react";

// import { BaseModal } from "../../components/Modal/BaseModal";
// import { SmartTable } from "../../components/Table/Table";
// import InventoryModal from "./components/SubInventoryModal";

// import { useThings } from "../../hooks/things/useThings";
// import { useAddThing } from "../../hooks/things/useAddThings";
// import { useUpdateThing } from "../../hooks/things/useUpdateThings";
// import { useDelThings } from "../../hooks/things/useDelThings";
// import SubInventoryHeader from "./components/subInventoryHeader";
// import { useNavigate } from "react-router-dom";
// import { useSales } from "../../hooks/Sales/useSales";

// /* ================= CATEGORIES ================= */
// // const CATEGORIES = ["Test Item 1", "Test Item 2", "Test Item 3"];

// const SubInventory = () => {
//   const [isModalOpen, setIsModalOpen] = useState(false);
//   const [editingEntry, setEditingEntry] = useState(null);
//   const [showToast, setShowToast] = useState(false);
//   const navigate = useNavigate();

//   /* ================= REACT QUERY HOOKS ================= */
//   const { Inventory = [], isLoading } = useThings();
//   const { addThing, isLoading: adding } = useAddThing();
//   const { updateThing, isLoading: updating } = useUpdateThing();
//   const { deleteThings, isLoading: isDeleting } = useDelThings();
//   const { Sales = [], isLoading: isSaling } = useSales();

//   const CATEGORIES = [...new Set(Inventory?.map(el => el.itemName))];
//   // const CATEGORIES = Inventory?.map((el) => el.itemName)
//   const INVENTORYCAT = [...new Map(Inventory?.map(el => [el.itemName, { itemName: el.itemName }])).values()];
//   /* ================= DELETE HANDLER ================= */
//   console.log(INVENTORYCAT)
//   const handleDelete = (id) => {
//     deleteThings(id);
//   };

//   /* ================= SAVE HANDLER ================= */
//   const handleSave = async (data) => {
//     try {
//       // 🔁 Merge case (same item added again)
//       if (data.isMerged && data.id) {
//         await updateThing({ id: data.id, data });
//       }
//       // ✏️ Edit existing
//       else if (editingEntry) {
//         await updateThing({ id: editingEntry.id, data });
//       }
//       // ➕ New item
//       else {
//         await addThing(data);
//       }

//       setIsModalOpen(false);
//       setEditingEntry(null);
//       setShowToast(true);
//       setTimeout(() => setShowToast(false), 2000);
//     } catch (error) {
//       console.error("Error saving item:", error);
//     }
//   };

//   /* ================= INVENTORY CALC ================= */
//   const calculateInventoryUsage = (inventoryItem, sales) => {
//     const unitsPurchased = Number(inventoryItem.unitsPurchased || 0);
//     const perOrder = Number(inventoryItem.perOrder || 0);
//     const totalOrders = sales.length;

//     if (!unitsPurchased || !perOrder) {
//       return {
//         used: 0,
//         left: unitsPurchased,
//         maxOrders: 0,
//       };
//     }

//     const used = totalOrders * perOrder;
//     const left = Math.max(unitsPurchased - used, 0);
//     const maxOrders = Math.floor(unitsPurchased / perOrder);

//     return { used, left, maxOrders };
//   };

//   /* ================= TABLE COLUMNS ================= */
//   const columns = [
//     {
//       label: "Date",
//       key: "date",
//       render: (val) => {
//         if (!val)
//           return <span className="text-gray-400 italic text-xs">No Date</span>;
//         const dateObj = val.toDate ? val.toDate() : new Date(val);
//         return (
//           <span className="flex items-center gap-2 text-xs font-bold text-gray-700">
//             <CalIcon size={12} className="opacity-50" />
//             {formatPkDate(val)}
//           </span>
//         );
//       },
//     },
//     { label: "Item Name", key: "itemName", align: "left" },
//     { label: "Unit Cost", key: "unitCost", align: "center" },
//     { label: "Units", key: "unitsPurchased", align: "center" },
//     { label: "Used Per Order", key: "perOrder", align: "center" },
//     {
//       label: "Used",
//       align: "center",
//       render: (_, row) => {
//         const { used } = calculateInventoryUsage(row, Sales);
//         return <span className="text-red-600 font-semibold">{used}</span>;
//       },
//     },
//     {
//       label: "Left",
//       align: "center",
//       render: (_, row) => {
//         const { left } = calculateInventoryUsage(row, Sales);
//         return <span className="text-green-600 font-semibold">{left}</span>;
//       },
//     },
//     {
//       label: "Max Orders",
//       align: "center",
//       render: (_, row) => {
//         const { maxOrders } = calculateInventoryUsage(row, Sales);
//         return (
//           <span className="text-blue-600 font-bold text-xs">{maxOrders}</span>
//         );
//       },
//     },
//     {
//       label: "Actions",
//       key: "id",
//       align: "right",
//       render: (_, row) => (
//         <div className="flex gap-2 justify-end">
//           <button
//             onClick={() => {
//               setEditingEntry(row);
//               setIsModalOpen(true);
//             }}
//             className="text-gray-600 hover:text-blue-600 transition-colors"
//           >
//             <Pencil size={14} />
//           </button>
//           <button
//             onClick={() => handleDelete(row.id)}
//             className="text-gray-600 hover:text-red-600 transition-colors"
//           >
//             <Trash2 size={14} />
//           </button>
//         </div>
//       ),
//     },
//   ];

//   return (
//     <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 min-h-screen bg-white text-gray-800">
//       <button
//         onClick={() => navigate(-1)}
//         className="w-full mb-4 md:w-auto bg-blue-600 text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25 active:scale-95"
//       >
//         <ArrowLeft size={16} /> Back
//       </button>

//       {/* Toast */}
//       <AnimatePresence>
//         {showToast && (
//           <motion.div
//             initial={{ opacity: 0, y: -20 }}
//             animate={{ opacity: 1, y: 0 }}
//             exit={{ opacity: 0 }}
//             className="fixed top-6 left-1/2 -translate-x-1/2 bg-white border border-gray-300 text-gray-800 px-6 py-3 rounded-full text-xs font-bold flex gap-2 shadow-md z-50"
//           >
//             <CheckCircle2 size={16} className="text-green-500" />
//             Item Saved
//           </motion.div>
//         )}
//       </AnimatePresence>

//       <SubInventoryHeader
//         title="Sub Inventory"
//         setIsModalOpen={() => {
//           setEditingEntry(null);
//           setIsModalOpen(true);
//         }}
//       />

//       {isLoading || isDeleting || isSaling ? (
//         <div className="h-80 flex flex-col items-center justify-center text-gray-700">
//           <Loader2 className="animate-spin mb-2" />
//           Loading Data...
//         </div>
//       ) : (
//         <div className="overflow-x-auto mt-4 bg-white border border-gray-200 rounded-lg shadow-sm">
//           <SmartTable
//             columns={columns}
//             data={Inventory}
//             filterOptions={CATEGORIES}
//             filterKey={"itemName"}
//             className="bg-white text-gray-800"
//           />
//         </div>
//       )}

//       {/* Modal */}
//       <BaseModal
//         isOpen={isModalOpen}
//         onClose={() => setIsModalOpen(false)}
//         title={editingEntry ? "Edit Item" : "Add Item"}
//         className="bg-white text-gray-800"
//       >
//         <InventoryModal
//           onSave={handleSave}
//           editData={editingEntry}
//           isLoading={adding || updating}
//           whiteTheme={true}
//           inventoryList={INVENTORYCAT} // 👈 KEY PART
//         />
//       </BaseModal>
//     </div>
//   );
// };

// export default SubInventory;

























import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  Pencil,
  Trash2,
  Calendar as CalIcon,
  Loader2,
  ArrowLeft,
} from "lucide-react";

import { BaseModal } from "../../components/Modal/BaseModal";
import { SmartTable } from "../../components/Table/Table";
import InventoryModal from "./components/SubInventoryModal";

import { useThings } from "../../hooks/things/useThings";
import { useAddThing } from "../../hooks/things/useAddThings";
import { useUpdateThing } from "../../hooks/things/useUpdateThings";
import { useDelThings } from "../../hooks/things/useDelThings";
import SubInventoryHeader from "./components/subInventoryHeader";
import { useNavigate } from "react-router-dom";
import { useSales } from "../../hooks/Sales/useSales";

const SubInventory = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [showToast, setShowToast] = useState(false);
  const navigate = useNavigate();

  /* ================= REACT QUERY HOOKS ================= */
  const { Inventory = [], isLoading } = useThings();
  const { addThing, isLoading: adding } = useAddThing();
  const { updateThing, isLoading: updating } = useUpdateThing();
  const { deleteThings, isLoading: isDeleting } = useDelThings();
  const { Sales = [], isLoading: isSaling } = useSales();

  /* Unique category names for the table filter dropdown (names only, fine as-is) */
  const CATEGORIES = [...new Set(Inventory?.map((el) => el.itemName))];

  /*
   * FIX: previously this stripped every item down to { itemName } only,
   * losing `id`, `unitsPurchased`, etc. That caused:
   *   - NaN on add (merge math ran against `undefined` units)
   *   - broken editing (item.id was always undefined, so an item being
   *     edited could incorrectly "match itself" as an existing item)
   *
   * Now we keep the FULL item object, just de-duplicated by itemName.
   */
  const INVENTORYCAT = [
    ...new Map(Inventory?.map((el) => [el.itemName, el])).values(),
  ];

  /* ================= DELETE HANDLER ================= */
  const handleDelete = async (id) => {
    if (!id) {
      console.error("Cannot delete: item has no id.", id);
      return;
    }
    if (!window.confirm("Delete this item?")) return;

    try {
      await deleteThings(id);
    } catch (error) {
      console.error("Error deleting item:", error);
    }
  };

  /* ================= SAVE HANDLER ================= */
  const handleSave = async (data) => {
    try {
      // 🔁 Merge case (same item added again)
      if (data.isMerged && data.id) {
        await updateThing({ id: data.id, data });
      }
      // ✏️ Edit existing
      else if (editingEntry) {
        await updateThing({ id: editingEntry.id, data });
      }
      // ➕ New item
      else {
        await addThing(data);
      }

      setIsModalOpen(false);
      setEditingEntry(null);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 2000);
    } catch (error) {
      console.error("Error saving item:", error);
    }
  };

  /* ================= INVENTORY CALC ================= */
  const calculateInventoryUsage = (inventoryItem, sales) => {
    const unitsPurchased = Number(inventoryItem.unitsPurchased || 0);
    const perOrder = Number(inventoryItem.perOrder || 0);
    const totalOrders = sales.length;

    if (!unitsPurchased || !perOrder) {
      return {
        used: 0,
        left: unitsPurchased,
        maxOrders: 0,
      };
    }

    const used = totalOrders * perOrder;
    const left = Math.max(unitsPurchased - used, 0);
    const maxOrders = Math.floor(unitsPurchased / perOrder);

    return { used, left, maxOrders };
  };

  /* ================= TABLE COLUMNS ================= */
  const columns = [
    {
      label: "Date",
      key: "date",
      render: (val) => {
        if (!val)
          return <span className="text-gray-400 italic text-xs">No Date</span>;
        const dateObj = val.toDate ? val.toDate() : new Date(val);
        return (
          <span className="flex items-center gap-2 text-xs font-bold text-gray-700">
            <CalIcon size={12} className="opacity-50" />
            {formatPkDate(val)}
          </span>
        );
      },
    },
    { label: "Item Name", key: "itemName", align: "left" },
    { label: "Unit Cost", key: "unitCost", align: "center" },
    { label: "Units", key: "unitsPurchased", align: "center" },
    { label: "Used Per Order", key: "perOrder", align: "center" },
    {
      label: "Used",
      align: "center",
      render: (_, row) => {
        const { used } = calculateInventoryUsage(row, Sales);
        return <span className="text-red-600 font-semibold">{used}</span>;
      },
    },
    {
      label: "Left",
      align: "center",
      render: (_, row) => {
        const { left } = calculateInventoryUsage(row, Sales);
        return <span className="text-green-600 font-semibold">{left}</span>;
      },
    },
    {
      label: "Max Orders",
      align: "center",
      render: (_, row) => {
        const { maxOrders } = calculateInventoryUsage(row, Sales);
        return (
          <span className="text-blue-600 font-bold text-xs">{maxOrders}</span>
        );
      },
    },
    {
      label: "Actions",
      key: "id",
      align: "right",
      render: (_, row) => (
        <div className="flex gap-2 justify-end">
          <button
            onClick={() => {
              setEditingEntry(row);
              setIsModalOpen(true);
            }}
            className="text-gray-600 hover:text-blue-600 transition-colors"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={() => handleDelete(row.id)}
            className="text-gray-600 hover:text-red-600 transition-colors"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 min-h-screen bg-white text-gray-800">
      <button
        onClick={() => navigate(-1)}
        className="w-full mb-4 md:w-auto bg-blue-600 text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25 active:scale-95"
      >
        <ArrowLeft size={16} /> Back
      </button>

      {/* Toast */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 bg-white border border-gray-300 text-gray-800 px-6 py-3 rounded-full text-xs font-bold flex gap-2 shadow-md z-50"
          >
            <CheckCircle2 size={16} className="text-green-500" />
            Item Saved
          </motion.div>
        )}
      </AnimatePresence>

      <SubInventoryHeader
        title="Sub Inventory"
        setIsModalOpen={() => {
          setEditingEntry(null);
          setIsModalOpen(true);
        }}
      />

      {isLoading || isDeleting || isSaling ? (
        <div className="h-80 flex flex-col items-center justify-center text-gray-700">
          <Loader2 className="animate-spin mb-2" />
          Loading Data...
        </div>
      ) : (
        <div className="overflow-x-auto mt-4 bg-white border border-gray-200 rounded-lg shadow-sm">
          <SmartTable
            columns={columns}
            data={Inventory}
            filterOptions={CATEGORIES}
            filterKey={"itemName"}
            className="bg-white text-gray-800"
          />
        </div>
      )}

      {/* Modal */}
      <BaseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingEntry ? "Edit Item" : "Add Item"}
        className="bg-white text-gray-800"
      >
        <InventoryModal
          onSave={handleSave}
          editData={editingEntry}
          isLoading={adding || updating}
          whiteTheme={true}
          inventoryList={INVENTORYCAT}
        />
      </BaseModal>
    </div>
  );
};

export default SubInventory;