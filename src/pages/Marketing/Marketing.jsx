import { formatPkDate } from "../../utils/pkTime";
import { useState, useMemo, useEffect } from "react";
import DatePicker from "react-datepicker";
import { endOfDay, getAdRange, startOfDay, toJsDate } from "./utils/adRange";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, CheckCircle2, Trash2, Pencil } from "lucide-react";
import { Link } from "react-router-dom";

import { useMarketing } from "../../hooks/Marketing/useMarketing";
import { useSales } from "../../hooks/Sales/useSales";
import { SmartTable } from "../../components/Table/Table";
import useDelMarketing from "../../hooks/Marketing/useDelMarketing";
import { useUpdateMarketing } from "../../hooks/Marketing/useUpdateMarketing";
import MarketingEditModal from "./components/MarketingEditModal";
import { tagSummary } from "./utils/tagSummary";
import { DeleteConfirmModal } from "../sales/components/DeleteConfirm";

const MARKETING_TYPES = ["Meta Ad", "Daraz Ad", "Other"];

export default function Marketing() {
  const [openDel, setOpenDel] = useState(false);
  const { Marketing: marketingData, isLoading } = useMarketing();
  const { Sales } = useSales();
  const [entries, setEntries] = useState([]);
  const [showToast, setShowToast] = useState(false);
  const { deleteMarketing, isLoading: isdeleting } = useDelMarketing();
  const [selectedEntry, setSelectedEntry] = useState(false);
  const [editEntry, setEditEntry] = useState(null);
  const [[filterStart, filterEnd], setFilterRange] = useState([null, null]);
  const [toastText, setToastText] = useState("Entry Updated");
  const { updateMarketing, isLoading: isUpdating } = useUpdateMarketing();

  // sync fetched data
  useEffect(() => {
    if (marketingData) setEntries(marketingData);
  }, [marketingData]);

  // Filter by order date: ads whose range overlaps the picked range.
  // Ads without a range are matched by their expense date.
  const filteredEntries = useMemo(() => {
    if (!filterStart || !filterEnd) return entries;
    const from = startOfDay(filterStart);
    const to = endOfDay(filterEnd);
    return entries.filter((ad) => {
      const range = getAdRange(ad);
      if (range) return range.start <= to && range.end >= from;
      const d = toJsDate(ad.date);
      return !!d && d >= from && d <= to;
    });
  }, [entries, filterStart, filterEnd]);

  const formatDate = (timestamp) => formatPkDate(timestamp);

  // How many sales carry each Ad ID
  const salesPerAd = useMemo(() => {
    const counts = {};
    (Sales || []).forEach((s) => {
      const id = String(s.ad_id || "").trim();
      if (id) counts[id] = (counts[id] || 0) + 1;
    });
    return counts;
  }, [Sales]);

  const handleUpdate = (data) => {
    updateMarketing(data, {
      onSuccess: ({ tagging }) => {
        if (tagging) alert(`Marketing expense updated.

${tagSummary(tagging, data.expenseType)}`);
        setEditEntry(null);
        setToastText("Entry Updated");
        setShowToast(true);
        setTimeout(() => setShowToast(false), 3000);
      },
      onError: (err) => alert(err?.message || "Could not save the change."),
    });
  };

  const handleDelete = (id) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    setToastText("Entry Deleted");
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
    deleteMarketing(id);
  };

  const columns = [
    {
      label: "Date",
      key: "date",
      sort: true,
      render: (val) => formatDate(val),
    },
    { label: "Expense Type", key: "expenseType" },
    { label: "Ad ID", key: "adId" },
    {
      label: "Order Date Range",
      key: "startDate",
      render: (_, row) =>
        row.startDate && row.endDate ? (
          <span className="text-xs font-semibold whitespace-nowrap">
            {formatPkDate(row.startDate)} → {formatPkDate(row.endDate)}
          </span>
        ) : (
          <span className="text-slate-400 italic text-xs">No range</span>
        ),
    },
    {
      label: "Sales",
      key: "salesCount",
      render: (_, row) => <span className="text-xs font-semibold">{salesPerAd[String(row.adId || "").trim()] || 0}</span>,
    },
    {
      label: "Amount",
      key: "amount",
      render: (val) => (
        <span className="font-bold">Rs. {Number(val).toLocaleString()}</span>
      ),
    },
    {
      label: "Actions",
      key: "actions",
      align: "right",
      render: (_, row) => (
        <div className="flex flex-wrap gap-2 justify-end">
          <button
            onClick={() => setEditEntry(row)}
            className="p-2 text-blue-600 hover:text-blue-800 rounded-lg"
            title="Edit Marketing"
          >
            <Pencil size={16} />
          </button>
          <button
            onClick={() => {
              setSelectedEntry(row);
              setOpenDel(true);
            }}
            className="p-2 text-red-600 hover:text-red-800 rounded-lg"
            title="Delete Marketing"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-6xl mx-auto p-8 min-h-screen text-white">
      {/* Header with Add button */}
      <div className="mb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <Link
          to="/addMarketing"
          className="bg-blue-400 px-4 py-2 rounded-xl text-white font-bold"
        >
          Add Marketing Stats
        </Link>

        <div className="flex items-center gap-3 text-slate-700">
          <DatePicker
            selectsRange
            startDate={filterStart}
            endDate={filterEnd}
            onChange={(update) => setFilterRange(update)}
            isClearable
            placeholderText="Filter by order date"
            className="border rounded px-3 py-1 bg-white text-black"
            dateFormat="dd/MM/yyyy"
          />
          {filterStart && filterEnd && (
            <span className="text-xs text-slate-500 whitespace-nowrap">
              {filteredEntries.length} of {entries.length} ads
            </span>
          )}
        </div>
      </div>

      {/* Toast (optional, could be removed since no actions) */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed top-10 left-1/2 -translate-x-1/2 z-[200] bg-slate-900 text-white px-6 py-3 rounded-full text-xs font-bold shadow-2xl flex items-center gap-2"
          >
            <CheckCircle2 size={16} className="text-emerald-400" /> {toastText}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loader */}
      {(isLoading || isdeleting) && entries.length === 0 ? (
        <div className="w-full h-80 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
            Loading Marketing Data...
          </p>
        </div>
      ) : (
        <SmartTable
          columns={columns}
          data={filteredEntries}
          filterOptions={MARKETING_TYPES}
          filterKey={"expenseType"}
        />
      )}

      <MarketingEditModal
        entry={editEntry}
        entries={entries}
        isOpen={!!editEntry}
        onClose={() => setEditEntry(null)}
        onSave={handleUpdate}
        isSaving={isUpdating}
      />

      <DeleteConfirmModal
        isOpen={openDel}
        onClose={() => setOpenDel(false)}
        onConfirm={() => {
          handleDelete(selectedEntry?.id);
          setOpenDel(false);
        }}
        isDeleting={isdeleting}
        title="Delete Marketing"
        description="This Market record will be permanently deleted."
      />
    </div>
  );
}
