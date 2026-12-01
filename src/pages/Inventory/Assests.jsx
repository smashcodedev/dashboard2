import { formatPkDate } from "../../utils/pkTime";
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


import SubInventoryHeader from "./components/subInventoryHeader";
import { useNavigate } from "react-router-dom";
import { useAddAssests } from "../../hooks/Assests/useAddAssests";
import { useUpdateAssests } from "../../hooks/Assests/useUpdateAssests";
import { useDelAssests } from "../../hooks/Assests/useDelAssests";
import { useAssests } from "../../hooks/Assests/useAssests";

/* ================= CATEGORIES ================= */
const CATEGORIES = ["Test Item 1", "Test Item 2", "Test Item 3"];

const Assests = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [showToast, setShowToast] = useState(false);
  const navigate = useNavigate();

  /* ================= REACT QUERY HOOKS ================= */
  const { Assests, isLoading } = useAssests();
  const { addAssests, isLoading: adding } = useAddAssests();
  const { updateAssests, isLoading: updating } = useUpdateAssests();
  const { deleteAssests, isLoading: isDeleting } = useDelAssests();

  /* ================= DELETE HANDLER ================= */

  const handleDelete = (id) => {
    deleteAssests(id);
  };

  /* ================= SAVE HANDLER ================= */
  const handleSave = async (newData) => {
    try {
      if (editingEntry) {
        await updateAssests({ id: editingEntry.id, data: newData });
      } else {
        await addAssests(newData);
      }
      setIsModalOpen(false);
      setEditingEntry(null);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 2000);
    } catch (error) {
      console.error("Error saving item:", error);
    }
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
            Item Updated
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <SubInventoryHeader
        title="Assests"
        setIsModalOpen={() => {
          setEditingEntry(null);
          setIsModalOpen(true);
        }}
      />

      {/* Table / Loading */}
      {isLoading || isDeleting ? (
        <div className="h-80 flex flex-col items-center justify-center text-gray-700">
          <Loader2 className="animate-spin mb-2" />
          Loading Data...
        </div>
      ) : (
        <div className="overflow-x-auto mt-4 bg-white border border-gray-200 rounded-lg shadow-sm">
          <SmartTable
            columns={columns}
            data={Assests || []}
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
          //   categories={CATEGORIES}
          
          editData={editingEntry}
          isLoading={adding || updating}
          whiteTheme={true}
        />
      </BaseModal>
    </div>
  );
};

export default Assests;
