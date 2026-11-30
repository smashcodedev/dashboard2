import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, Eye, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";

import { useCosting } from "../../../hooks/Costing/useCosting";
import { BaseModal } from "../../../components/Modal/BaseModal";
import { SmartTable } from "../../../components/Table/Table";

const CostingPage = () => {
  const { Costing: costingData, isLoading } = useCosting();
  const [entries, setEntries] = useState([]);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [showToast, setShowToast] = useState(false);

  // Sync fetched data
  useMemo(() => {
    if (costingData) setEntries(costingData);
  }, [costingData]);

  // Delete handler placeholder (implement your delete hook if needed)
  const handleDelete = (id) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
    // call deleteCosting(id) if you implement a hook
  };

  // Table columns
  const columns = [
    { label: "Product", key: "product" },
    { label: "Cost", key: "cost" },
    {
      label: "Effective From",
      key: "effectiveFrom",
      render: (val) =>
        val?.toDate
          ? new Date(val.toDate()).toLocaleDateString()
          : new Date(val).toLocaleDateString(),
    },
    {
      label: "Actions",
      key: "actions",
      align: "right",
      render: (_, row) => (
        <div className="flex gap-2 justify-end">
          <button
            onClick={() => {
              setSelectedEntry(row);
              setIsDetailOpen(true);
            }}
            className="p-2 text-blue-600 hover:text-blue-800 rounded-lg"
            title="View Details"
          >
            <Eye size={16} />
          </button>
        </div>
      ),
    },
  ];

console.log(costingData)

  return (
    <div className="max-w-6xl mx-auto p-8 min-h-screen">
      <div className="mb-4 flex justify-between items-center">
        <Link
          to="/addCosting"
          className="bg-green-500 px-4 py-2 rounded-xl text-white font-bold"
        >
          Add Costing
        </Link>
      </div>

      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed top-10 left-1/2 -translate-x-1/2 z-[200] bg-slate-900 text-white px-6 py-3 rounded-full text-xs font-bold shadow-2xl flex items-center gap-2"
          >
            <CheckCircle2 size={16} className="text-emerald-400" /> Deleted
          </motion.div>
        )}
      </AnimatePresence>

      {isLoading && entries.length === 0 ? (
        <div className="w-full h-80 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-green-600 animate-spin mb-3" />
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
            Loading Costing Data...
          </p>
        </div>
      ) : (
        <SmartTable columns={columns} data={entries} searchKey="product" />
      )}

      <BaseModal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        title="Costing Details"
      >
        {selectedEntry && (
          <div className="space-y-2">
            <p>
              <strong>Product:</strong> {selectedEntry.product}
            </p>
            <p>
              <strong>Cost:</strong> {selectedEntry.cost}
            </p>
            <p>
              <strong>Effective From:</strong>{" "}
              {selectedEntry.effectiveFrom?.toDate
                ? new Date(selectedEntry.effectiveFrom.toDate()).toLocaleDateString()
                : new Date(selectedEntry.effectiveFrom).toLocaleDateString()}
            </p>
          </div>
        )}
      </BaseModal>
    </div>
  );
};

export default CostingPage;
