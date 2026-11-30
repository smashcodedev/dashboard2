import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  Pencil,
  Trash2,
  Calendar as CalIcon,
  Loader2,
} from "lucide-react";
import { Folder, Plus, PlusCircle } from "lucide-react";

import { useAddInventory } from "../../../hooks/Inventory/useAddInventory";
import { useInventory } from "../../../hooks/Inventory/useInventory";
import useUpdateInventory from "../../../hooks/Inventory/useUpdateInventory";
import useDelInventory from "../../../hooks/Inventory/useDelInventory";
import { useSales } from "../../../hooks/Sales/useSales";

import { BaseModal } from "../../../components/Modal/BaseModal";
import { SmartTable } from "../../../components/Table/Table";
import InventoryTableFooter from "./components/InventoryTableFooter";
import InventoryModal from "./components/InventoryModel";
import InventoryHeader from "./components/InventoryHeader";
import { DeleteConfirmModal } from "../../sales/components/DeleteConfirm";

/* ================= CONFIG ================= */

const normalizeName = (name = "") => name.trim().toLowerCase();

const CATEGORIES = [
  "Simple Mug",
  "Magic Mug",
  "Window Mug",
  "Thermocol Sheet",
  "Single Flyer",
  "Double Flyer",
  "Daraz commission",
  "Design cost",
];

const ITEM_STYLES = {
  "Simple Mug":
    "bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20",
  "Magic Mug":
    "bg-purple-50 text-purple-700 border-purple-100 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20",
  "Window Mug":
    "bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20",
  "Thermocol Sheet":
    "bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20",
  "Single Flyer":
    "bg-indigo-50 text-indigo-700 border-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/20",
  "Double Flyer":
    "bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20",
  default:
    "bg-slate-50 text-slate-700 border-slate-100 dark:bg-slate-500/10 dark:text-slate-400 dark:border-slate-500/20",
};

/* ================= COMPONENT ================= */

const Inventory = () => {
  const { Inventory: firebaseData = [], isLoading: isFetching } =
    useInventory();
  const { addInventory, isLoading: isAdding } = useAddInventory();
  const { updateInventory, isLoading: isUpdating } = useUpdateInventory();
  const { deleteItem, isLoading: isDeleting } = useDelInventory();
  const { Sales: salesData = [], isLoading: isFetchingSales } = useSales();
  const [selectedEntry, setSelectedEntry] = useState(null);

  const [entries, setEntries] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [showToast, setShowToast] = useState(false);
  const [openDel, setOpenDel] = useState(false);

  console.log(salesData.filter((el) => el.productCondition === "Fine").length);

  const LOW_STOCK_LIMIT = 10;

  console.log(salesData);
  /* ---------- SYNC FIREBASE → LOCAL ---------- */
  useEffect(() => {
    if (!isFetching) {
      setEntries(firebaseData);
    }
  }, [firebaseData, isFetching]);

  /* ---------- SINGLE SOURCE OF TRUTH ---------- */
  const isInitialLoading = isFetching || isFetchingSales;

  /* ---------- SAVE ---------- */
  const handleSave = (newData) => {
    if (editingEntry) {
      setEntries((prev) =>
        prev.map((e) =>
          e.id === editingEntry.id ? { ...newData, id: e.id } : e,
        ),
      );
      updateInventory({ ...newData, id: editingEntry.id });
    } else {
      const tempId = Date.now().toString();
      setEntries((prev) => [{ ...newData, id: tempId }, ...prev]);
      addInventory(newData);
    }

    setIsModalOpen(false);
    setEditingEntry(null);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  /* ---------- DELETE ---------- */
  const handleDelete = (id) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    setEntries((prev) => prev.filter((item) => item.id !== id));
    deleteItem(id);
  };

  /* ---------- TOTAL ---------- */
  const grandTotal = useMemo(
    () => entries.reduce((acc, curr) => acc + Number(curr.totalCost || 0), 0),
    [entries],
  );

  const stockSummary = useMemo(() => {
    if (isInitialLoading) return [];

    const map = {};

    const DISPATCH_STATUSES = [
      "In-Progress",
      "Return",
      "Delivered",
      "Reattempt-In-Progress",
      "Reattempt-Delivered",
      "Reattempt Returned",
      "Declined",
      "broken"
    ];

    console.log(salesData);
    console.log("---- PURCHASES ----");
    // ---------- PURCHASES ----------
    entries.forEach((item, index) => {
      const key = normalizeName(item.itemName);
      if (!key || key === "design cost") return;

      map[key] ??= {
        itemName: item.itemName,
        totalPurchased: 0,
        totalSold: 0,
        returnAdded: 0, // only thermocol will use this
      };

      map[key].totalPurchased += Number(item.unitsPurchased || 0);
      console.log(
        `[PURCHASE] #${index}`,
        key,
        "Units Purchased:",
        item.unitsPurchased,
        "Total Purchased:",
        map[key].totalPurchased,
      );
    });

    console.log("---- SALES ----");
    // ---------- SALES ----------
    salesData.forEach((sale, index) => {
      const qty = parseInt(sale.quantity, 10) || 0;

      if (!qty) {
        console.log(
          `[SKIP] Sale #${index} skipped due to invalid qty:`,
          sale.quantity,
        );
        return;
      }

      const status = sale.orderStatus || "";
      console.log(
        `[SALE] #${index}`,
        sale.productType,
        "Qty:",
        qty,
        "Status:",
        status,
      );

      // ===============================
      // THERMOCOL
      // ===============================
      const thermoKey = normalizeName("Thermocol Sheet");
      map[thermoKey] ??= {
        itemName: "Thermocol Sheet",
        totalPurchased: 0,
        totalSold: 0,
        returnAdded: 0,
        soldFromReturns: 0,
        soldFromPurchased: 0,
      };

      if (DISPATCH_STATUSES.includes(status)) {
        const thermoSold =
          status === "Reattempt-In-Progress" ||
          status === "Reattempt-Delivered" ||
          status === "Reattempt Returned" 
            ? qty * 2
            : qty * 1;
        map[thermoKey].totalSold += thermoSold;

        console.log(
          `[THERMOCOL] #${index}`,
          "Sold added:",
          thermoSold,
          "Total Sold so far:",
          map[thermoKey].totalSold,
        );
      }

      // if (status === "Return" && sale.productCondition === "Fine") {
      //   map[thermoKey].returnAdded += qty * 1;
      //   console.log(
      //     `[THERMOCOL RETURN] #${index}`,
      //     "Return added:",
      //     qty,
      //     "Total return:",
      //     map[thermoKey].returnAdded
      //   );
      // }

      //here the issue

      if (
        (status === "Return" || status === "Reattempt Returned") &&
        sale.productCondition === "Fine"
      ) {
        map[thermoKey].returnAdded += qty;
      }

      // ===============================
      // FLYERS
      // ===============================
      if (DISPATCH_STATUSES.includes(status)) {
        const flyerKey =
          qty <= 2
            ? normalizeName("Single Flyer")
            : normalizeName("Double Flyer");

        map[flyerKey] ??= {
          itemName: flyerKey,
          totalPurchased: 0,
          totalSold: 0,
        };

        const flyerSold =
          status === "Reattempt-In-Progress" ||
          status === "Reattempt-Delivered" ||
          status === "Reattempt Returned"
            ? 2
            : 1;

        map[flyerKey].totalSold += flyerSold;

        console.log(
          `[FLYER] #${index}`,
          flyerKey,
          "Qty:",
          qty,
          "Sold added:",
          flyerSold,
          "Total sold so far:",
          map[flyerKey].totalSold,
        );
      }

      // ===============================
      // MUGS / PRODUCTS
      // ===============================
      const productKey = normalizeName(sale.productType);
      map[productKey] ??= {
        itemName: sale.productType,
        totalPurchased: 0,
        totalSold: 0,
        returnAdded: 0,
      };

      if (DISPATCH_STATUSES.includes(status)) {
        map[productKey].totalSold += qty;
        console.log(
          `[PRODUCT] #${index}`,
          productKey,
          "Qty sold:",
          qty,
          "Total sold so far:",
          map[productKey].totalSold,
        );
      }

      if (status === "Return" && sale.productCondition === "Fine") {
        map[productKey].returnAdded += 0; // optional, can skip if you don't track mugs return
      }
    });

    // ---------- FINAL AVAILABLE CALCULATION ----------
    console.log("---- FINAL CALCULATION ----");
    return Object.values(map).map((item) => {
      const available =
        item.totalPurchased - item.totalSold + (item.returnAdded || 0);

      let status = "OK";
      if (available <= 1) status = "EMPTY";
      else if (available <= LOW_STOCK_LIMIT) status = "LOW STOCK";

      console.log(
        `[FINAL]`,
        item.itemName,
        "Purchased:",
        item.totalPurchased,
        "Sold:",
        item.totalSold,
        "ReturnAdded:",
        item.returnAdded,
        "Available:",
        available,
        "Status:",
        status,
      );

      return {
        ...item,
        availableUnits: available,
        status,
        returnAdded: item.returnAdded || 0,
      };
    });
  }, [entries, salesData, isInitialLoading]);

  /* ================= TABLE ================= */

  const columns = [
    {
      label: "Date",
      key: "date",
      sort: true,
      render: (val) => {
        if (!val)
          return <span className="text-slate-400 italic text-xs">No Date</span>;
        const dateObj = val.toDate ? val.toDate() : new Date(val);
        return (
          <span className="flex items-center gap-2 text-xs font-bold text-slate-500">
            <CalIcon size={12} className="opacity-50" />
            {dateObj.toLocaleDateString()}
          </span>
        );
      },
    },
    {
      label: "Item",
      key: "itemName",
      render: (val) => (
        <span
          className={`px-3 py-1 rounded-full text-[10px] font-black border whitespace-nowrap ${
            ITEM_STYLES[val] || ITEM_STYLES.default
          }`}
        >
          {val}
        </span>
      ),
    },
    { label: "Units", key: "unitsPurchased", align: "center" },
    { label: "Unit Cost", key: "unitCost", align: "center" },
    {
      label: "Total Net",
      key: "totalCost",
      align: "right",
      render: (val) => (
        <span className="font-black whitespace-nowrap">
          Rs. {Number(val).toLocaleString()}
        </span>
      ),
    },
    {
      label: "Actions",
      key: "id",
      align: "right",
      render: (_, row) => (
        <div className="flex justify-end gap-2">
          <button
            onClick={() => {
              setEditingEntry(row);
              setIsModalOpen(true);
            }}
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={() => {
              setSelectedEntry(row);
              setOpenDel(true);
            }}
            disabled={isDeleting}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  if (isInitialLoading) return <FullPageLoader />;
  /* ================= RENDER ================= */

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 min-h-screen">
      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-6 py-3 rounded-full text-xs font-bold flex gap-2 z-50"
          >
            <CheckCircle2 size={16} className="text-emerald-400" />
            Ledger Updated
          </motion.div>
        )}
      </AnimatePresence>

      <InventoryHeader setIsModalOpen={setIsModalOpen} />

      {isInitialLoading ? (
        <div className="h-40 flex items-center justify-center">
          <Loader2 className="animate-spin mr-2" />
          Loading inventory & stock…
        </div>
      ) : (
        <>
          <div className="mt-8 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {stockSummary.map((item) => (
              <div
                key={item.itemName}
                className="p-4 border rounded-lg bg-slate-300 text-slate-800"
              >
                <div className="flex justify-between font-bold">
                  <span className="truncate">{item.itemName}</span>
                  <span
                    className={
                      item.status === "EMPTY" || item.status === "LOW STOCK"
                        ? "text-rose-500"
                        : "text-emerald-500"
                    }
                  >
                    {item.status}
                  </span>
                </div>
                <p>Purchased: {item.totalPurchased}</p>
                <p>Sold: {item.totalSold}</p>
                {/* <p>Available: {item.availableUnits}</p> */}
                <p>Available: {item.availableUnits} </p>
                {/* {item.returnAdded ? (
                  <p className="text-green-600 font-semibold text-sm">
                    Returned Fine: {item.returnAdded} from Returns
                  </p>
                ) : null}

                {item.returnAdded ? (
                  <p className="text-indigo-400 font-semibold text-sm">
                    Sold Returned Fine: Sold from Returns
                  </p>
                ) : null} */}

                {item.returnAdded ? (
                  <p className="text-green-600 font-semibold text-sm">
                    Returned Fine Available: {item.returnAdded}
                  </p>
                ) : null}

                {/* {item.returnAdded ? (
                  <>
                    <p className="text-green-600 font-semibold text-sm">
                      <p>
                        Available: {item.availableUnits + item.returnAdded}{" "}
                      </p>
                    </p>
                  </>
                ) : null} */}

                {item.soldFromReturns ? (
                  <p className="text-green-600 font-semibold text-sm">
                    Sold from Returns: {item.soldFromReturns}
                  </p>
                ) : null}

                {item.soldFromPurchased ? (
                  <p>Available: {item.soldFromPurchased}</p>
                ) : null}
              </div>
            ))}
          </div>

          <div className="overflow-x-auto">
            <div className="flex justify-end">
              <button
                onClick={() => setIsModalOpen(true)}
                className="w-full md:w-auto bg-blue-600 text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25 active:scale-95"
              >
                <Plus size={16} /> Add New Entry
              </button>
            </div>
            <SmartTable
              columns={columns}
              data={entries}
              filterOptions={CATEGORIES}
              filterKey="itemName"
            />
          </div>

          <InventoryTableFooter grandTotal={grandTotal} entries={entries} />
        </>
      )}

      <BaseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingEntry ? "Modify Record" : "New Purchase Entry"}
      >
        <InventoryModal
          onSave={handleSave}
          categories={CATEGORIES}
          editData={editingEntry}
          isLoading={isAdding || isUpdating}
        />
      </BaseModal>

      <DeleteConfirmModal
        isOpen={openDel}
        onClose={() => setOpenDel(false)}
        onConfirm={() => {
          handleDelete(selectedEntry.id);
          setOpenDel(false);
        }}
        isDeleting={isDeleting}
        title="Delete Inventory"
        description="This Inventory record will be permanently deleted."
      />
    </div>
  );
};

export default Inventory;

const FullPageLoader = () => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-white">
    <Loader2 className="h-10 w-10 animate-spin text-slate-700" />
    <p className="text-xs font-bold tracking-widest text-slate-500 uppercase">
      Loading Inventory & Stock
    </p>
  </div>
);
