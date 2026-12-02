import { formatPkDate } from "../../utils/pkTime";
import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  Pencil,
  Trash2,
  Calendar as CalIcon,
  Loader2,
  Share2,
  ArrowDown,
  ArrowDownFromLineIcon,
} from "lucide-react";
import { Plus } from "lucide-react";

import { useAddInventory } from "../../hooks/Inventory/useAddInventory";
import { useInventory } from "../../hooks/Inventory/useInventory";
import useUpdateInventory from "../../hooks/Inventory/useUpdateInventory";
import useDelInventory from "../../hooks/Inventory/useDelInventory";
import { useSales } from "../../hooks/Sales/useSales";

import { BaseModal } from "../../components/Modal/BaseModal";
import { SmartTable } from "../../components/Table/Table";
import InventoryTableFooter from "./components/InventoryTableFooter";
import InventoryModal from "./components/InventoryModel";
import InventoryHeader from "./components/InventoryHeader";
import { DeleteConfirmModal } from "../sales/components/DeleteConfirm";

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
  "Crochet Item (Gajra)",
  "Crochet Item (Bag)"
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
  const [drop, setDrop] = useState(false)
  const [dropOfCreative, setDropOfCreative] = useState(false)
  const [dropOfDeclined, setDropOfDeclined] = useState(false)
  const [dropOfPostEx, setDropOfPostEx] = useState(false)
  const [dropOfInsta, setDropOfInsta] = useState(false)
  const [dropOfTransit, setDropOfTransit] = useState(false)
  const [dropU, setDropU] = useState(false)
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

  const placeLabelMap = {
    Ahmed: "Creative Ghar Ware House",
  }

  const ALLPLACES = [
    "Creative Ghar Ware House",
    "PostEx Warehouse",
    "Insta Warehouse",
    "Transit",
    "Not Found"
  ]

  const ITEM_ORDER = [
    "Double Flyer",
    "Single Flyer",
    "Thermocol Sheet",
    "Window Mug",
    "Magic Mug",
    "Simple Mug",
  ];

  const filteredSales = salesData.filter(
    (sale) =>
      sale.orderStatus === "Return" ||
      sale.orderStatus === "Reattempt Returned"
      || sale.orderStatus === "Declined"
      || sale.orderStatus === "broken"
  );


  const grouped = filteredSales.reduce((acc, sale) => {
    const rawKey = sale.productPlaceStatus || "Not Found";

    const key = placeLabelMap[rawKey] || rawKey;
    if (!acc[key]) {
      acc[key] = {
        totalOrders: 0,
        totalUnits: 0,
        isBroken: 0,
        isDeclined: 0,
        isBrokenIds: [],
        isDeclinedIds: [],
        postExIds: [],
        instaExIds: [],
        transitIds: [],
        id: []
      };
    }


    if (key === "PostEx Warehouse") {
      acc[key].postExIds.push(sale.orderId)
    }

    if (key === "Insta Warehouse") {
      acc[key].instaExIds.push(sale.orderId)
    }

    if (key === "Transit") {
      acc[key].transitIds.push(sale.orderId)
    }



    acc[key].totalOrders += 1;
    acc[key].totalUnits += Number(sale.quantity || 0);
    acc[key].isBroken += sale.orderStatus === "broken" ? 1 : 0;
    acc[key].isDeclined += sale.orderStatus === "Declined" ? 1 : 0;
    acc[key].id.push(sale.orderId)



    if (sale.orderStatus === "broken") {
      acc[key].isBrokenIds.push(sale.orderId)
    }
    if (sale.orderStatus === "Declined") {
      acc[key].isDeclinedIds.push(sale.orderId)
    }


    return acc;
  }, {});

  const groupedArray = Object.entries(grouped).map(([status, sales]) => ({
    status,
    sales,
  }));

  console.log(grouped);

  const myGroupedArray = ALLPLACES.map((place) => {
    return {
      id: grouped[place]?.id || [],
      status: place,
      sales: grouped[place] === undefined ? { totalOrders: 0, totalUnits: 0 } : grouped[place],
    }
  })

  console.log(myGroupedArray)

  const LOW_STOCK_LIMIT = 10;


  useEffect(() => {
    if (!isFetching) {
      setEntries(firebaseData);
    }
  }, [firebaseData, isFetching]);


  const isInitialLoading = isFetching || isFetchingSales;


  const handleSave = (newData) => {
    if (editingEntry) {
      let reason = "";
      const stockChanged = String(editingEntry.itemName || "").trim().toLowerCase() !== String(newData.itemName || "").trim().toLowerCase() || Number(editingEntry.unitsPurchased) !== Number(newData.unitsPurchased);
      if (stockChanged) {
        reason = (window.prompt("This changes your stock. Why are you changing this purchase? (required, it goes in Stock History)") || "").trim();
        if (reason.length < 3) { alert("A reason is required to change the product or the units."); return; }
      }
      setEntries((prev) =>
        prev.map((e) =>
          e.id === editingEntry.id ? { ...newData, id: e.id } : e,
        ),
      );
      updateInventory({ ...newData, id: editingEntry.id, reason });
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


  const handleDelete = (id) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    const reason = (window.prompt("Deleting a purchase takes its units out of stock. Why? (required, it goes in Stock History)") || "").trim();
    if (reason.length < 3) { alert("A reason is required to delete a purchase."); return; }
    setEntries((prev) => prev.filter((item) => item.id !== id));
    deleteItem({ id, reason });
  };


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

    // ---------- PURCHASES ----------
    entries.forEach((item, index) => {
      const key = normalizeName(item.itemName);
      if (!key || key === "design cost") return;

      map[key] ??= {
        itemName: item.itemName,
        totalPurchased: 0,
        totalSold: 0,
        returnAdded: 0, // only thermocol will use this
        damagedUnits: 0,
      };

      map[key].totalPurchased += Number(item.unitsPurchased || 0);
      // console.log(
      //   `[PURCHASE] #${index}`,
      //   key,
      //   "Units Purchased:",
      //   item.unitsPurchased,
      //   "Total Purchased:",
      //   map[key].totalPurchased,
      // );
    });

    // console.log("---- SALES ----");
    // ---------- SALES ----------

    // salesData.forEach((sale, index) => {
    //   const qty = parseInt(sale.quantity, 10) || 0;

    //   if (!qty) {
    //     console.log(
    //       `[SKIP] Sale #${index} skipped due to invalid qty:`,
    //       sale.quantity,
    //     );
    //     return;
    //   }

    //   const status = sale.orderStatus || "";

    //   // ===============================
    //   // THERMOCOL
    //   // ===============================
    //   const thermoKey = normalizeName("Thermocol Sheet");
    //   map[thermoKey] ??= {
    //     itemName: "Thermocol Sheet",
    //     totalPurchased: 0,
    //     totalSold: 0,
    //     returnAdded: 0,
    //     soldFromReturns: 0,
    //     soldFromPurchased: 0,
    //   };

    //   if (DISPATCH_STATUSES.includes(status)) {
    //     const thermoSold =
    //       status === "Reattempt-In-Progress" ||
    //         status === "Reattempt-Delivered" ||
    //         status === "Reattempt Returned"
    //         ? qty * 2
    //         : qty * 1;
    //     map[thermoKey].totalSold += thermoSold;
    //   }



    //   if (
    //     (status === "Return" || status === "Reattempt Returned") &&
    //     sale.productCondition === "Fine"
    //   ) {
    //     map[thermoKey].returnAdded += qty;
    //   }

    //   // ===============================
    //   // FLYERS
    //   // ===============================
    //   if (DISPATCH_STATUSES.includes(status)) {
    //     const flyerKey =
    //       qty <= 2
    //         ? normalizeName("Single Flyer")
    //         : normalizeName("Double Flyer");

    //     map[flyerKey] ??= {
    //       itemName: flyerKey,
    //       totalPurchased: 0,
    //       totalSold: 0,
    //     };

    //     const flyerSold =
    //       status === "Reattempt-In-Progress" ||
    //         status === "Reattempt-Delivered" ||
    //         status === "Reattempt Returned"
    //         ? 2
    //         : 1;

    //     map[flyerKey].totalSold += flyerSold;

    //     // console.log(
    //     //   `[FLYER] #${index}`,
    //     //   flyerKey,
    //     //   "Qty:",
    //     //   qty,
    //     //   "Sold added:",
    //     //   flyerSold,
    //     //   "Total sold so far:",
    //     //   map[flyerKey].totalSold,
    //     // );
    //   }

    //   // ===============================
    //   // MUGS / PRODUCTS
    //   // ===============================
    //   const productKey = normalizeName(sale.productType);
    //   map[productKey] ??= {
    //     itemName: sale.productType,
    //     totalPurchased: 0,
    //     totalSold: 0,
    //     returnAdded: 0,
    //   };

    //   if (DISPATCH_STATUSES.includes(status)) {
    //     map[productKey].totalSold += qty;
    //     console.log(
    //       `[PRODUCT] #${index}`,
    //       productKey,
    //       "Qty sold:",
    //       qty,
    //       "Total sold so far:",
    //       map[productKey].totalSold,
    //     );
    //   }

    //   if (status === "Return" && sale.productCondition === "Fine") {
    //     map[productKey].returnAdded += 0; // optional, can skip if you don't track mugs return
    //   }
    // });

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

      const isReattempt =
        status === "Reattempt-In-Progress" ||
        status === "Reattempt-Delivered" ||
        status === "Reattempt Returned";

      const isDamaged =
        sale.damageCost !== null &&
        sale.damageCost !== undefined &&
        Number(sale.damageCost) > 0;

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
        const thermoSold = isReattempt ? qty * 2 : qty * 1;
        map[thermoKey].totalSold += thermoSold;
      }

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

        const flyerSold = isReattempt ? 2 : 1;
        map[flyerKey].totalSold += flyerSold;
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
        damagedUnits: 0,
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

      // ===============================
      // DAMAGED REATTEMPT EXTRA DEDUCTION
      // ===============================
      if (isReattempt && isDamaged) {
        console.log("DAMAGE HIT:", sale.productType, "damageCost:", sale.damageCost, "qty:", qty, "isReattempt:", isReattempt, "isDamaged:", isDamaged);

        if (normalizeName(sale.productType) === "magic mug") {
          console.log("MAGIC MUG SALE:", sale.orderStatus, "damageCost:", sale.damageCost, "isReattempt:", isReattempt, "isDamaged:", isDamaged);
        }
        map[productKey].totalSold += qty;
        map[productKey].damagedUnits += qty;
        console.log(
          `[DAMAGE] #${index}`,
          productKey,
          "Extra deduction for damage, Qty:",
          qty,
          "Total sold so far:",
          map[productKey].totalSold,
        );
      }

      if (status === "Return" && sale.productCondition === "Fine") {
        map[productKey].returnAdded += 0;
      }
    });


    console.log("magic MUG RAW:", map["magic mug"]);

    // ---------- FINAL AVAILABLE CALCULATION ----------
    // console.log("---- FINAL CALCULATION ----");
    return Object.values(map).map((item) => {
      const available =
        item.totalPurchased - item.totalSold + (item.returnAdded || 0);

      let status = "OK";
      if (available <= 1) status = "EMPTY";
      else if (available <= LOW_STOCK_LIMIT) status = "LOW STOCK";

      // console.log(
      //   `[FINAL]`,
      //   item.itemName,
      //   "Purchased:",
      //   item.totalPurchased,
      //   "Sold:",
      //   item.totalSold,
      //   "ReturnAdded:",
      //   item.returnAdded,
      //   "Available:",
      //   available,
      //   "Status:",
      //   status,
      // );

      console.log("MAP KEYS:", Object.keys(map));

      return {
        ...item,
        availableUnits: available,
        status,
        returnAdded: item.returnAdded || 0,
        damagedUnits: item.damagedUnits || 0,
      };
    });
  }, [entries, salesData, isInitialLoading]);


  useEffect(() => {
  if (isInitialLoading) return;

  const DISPATCH = [
    "In-Progress", "Return", "Delivered", "Reattempt-In-Progress",
    "Reattempt-Delivered", "Reattempt Returned", "Declined", "broken",
  ];
  const REATTEMPT = [
    "Reattempt-In-Progress", "Reattempt-Delivered", "Reattempt Returned",
  ];

  const audit = {};

  salesData.forEach((sale) => {
    const key = normalizeName(sale.productType);
    const qty = parseInt(sale.quantity, 10) || 0;
    const status = sale.orderStatus || "";

    audit[key] ??= {
      product: sale.productType,
      totalOrders: 0,
      qtyCountedAsSold: 0,      // dispatch statuses only
      damagedUnits: 0,          // extra deduction (reattempt + damageCost > 0)
      byStatus: {},             // qty per status
      ignoredQty: 0,            // statuses not in DISPATCH
      ignoredStatuses: {},
      invalidQtyOrders: [],
      damagedOrders: [],
    };
    const a = audit[key];
    a.totalOrders += 1;

    if (!qty) {
      a.invalidQtyOrders.push(sale.orderId);
      return;
    }

    if (DISPATCH.includes(status)) {
      a.qtyCountedAsSold += qty;
      a.byStatus[status] = (a.byStatus[status] || 0) + qty;
    } else {
      a.ignoredQty += qty;
      a.ignoredStatuses[status || "(empty)"] =
        (a.ignoredStatuses[status || "(empty)"] || 0) + qty;
    }

    const isDamaged = Number(sale.damageCost) > 0;
    if (REATTEMPT.includes(status) && isDamaged) {
      a.damagedUnits += qty;
      a.damagedOrders.push({
        orderId: sale.orderId,
        status,
        qty,
        damageCost: sale.damageCost,
      });
    }
  });

  // Final shape + cross-check against your real stockSummary
  const result = {};
  Object.entries(audit).forEach(([key, a]) => {
    const app = stockSummary.find((s) => normalizeName(s.itemName) === key);

    const totalSoldInternal = a.qtyCountedAsSold + a.damagedUnits; // what map[key].totalSold holds
    const soldShownOnCard = totalSoldInternal - a.damagedUnits;    // what your 2nd-row card shows

    result[a.product] = {
      totalOrders: a.totalOrders,
      qtyCountedAsSold: a.qtyCountedAsSold,
      damagedUnits: a.damagedUnits,
      "totalSold (internal) = counted + damaged": totalSoldInternal,
      "Sold shown on card = totalSold - damaged": soldShownOnCard,
      purchased: app?.totalPurchased ?? 0,
      returnAdded: app?.returnAdded ?? 0,
      "available = purchased - totalSold + returnAdded":
        (app?.totalPurchased ?? 0) - totalSoldInternal + (app?.returnAdded ?? 0),
      appAvailable: app?.availableUnits,
      matchesApp: app ? app.totalSold === totalSoldInternal : "not in stockSummary",
      byStatus: a.byStatus,
      ignoredStatuses: a.ignoredStatuses,
      invalidQtyOrders: a.invalidQtyOrders,
      damagedOrders: a.damagedOrders,
    };
  });

  console.log("📦 SOLD AUDIT", result);
  console.log("🪄 MAGIC MUG", result["Magic Mug"]);
  console.table(
    Object.entries(result).map(([name, r]) => ({
      name,
      orders: r.totalOrders,
      counted: r.qtyCountedAsSold,
      damaged: r.damagedUnits,
      totalSoldInternal: r["totalSold (internal) = counted + damaged"],
      available: r["available = purchased - totalSold + returnAdded"],
      matchesApp: r.matchesApp,
    }))
  );
}, [salesData, stockSummary, isInitialLoading]);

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
            {formatPkDate(val)}
          </span>
        );
      },
    },
    {
      label: "Item",
      key: "itemName",
      render: (val) => (
        <span
          className={`px-3 py-1 rounded-full text-[10px] font-black border whitespace-nowrap ${ITEM_STYLES[val] || ITEM_STYLES.default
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

  const myStockSummary = ITEM_ORDER.map((item) => {
    // const foundItem = stockSummary.find((s) => s.itemName === item);
    const foundItem = stockSummary.find(
      (s) => normalizeName(s.itemName) === normalizeName(item)
    );
    console.log(foundItem);
    return {
      itemName: item,
      totalPurchased: foundItem?.totalPurchased || 0,
      availableUnits: foundItem?.availableUnits || 0,
      returnAdded: foundItem?.returnAdded || 0,
      totalSold: foundItem?.totalSold || 0,
      damagedUnits: Number(foundItem?.damagedUnits) || 0,
      status: foundItem?.status || "OK",
    }
  })

  const firstRow = myStockSummary.slice(0, 3);
  const secondRow = myStockSummary.slice(3, myStockSummary.length);


  if (isInitialLoading) return <FullPageLoader />;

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
          <div className="mt-8 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {firstRow.map((item) => (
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


                <p>Available: {item.availableUnits} </p>


                {item.returnAdded ? (
                  <p className="text-green-600 font-semibold text-sm">
                    Returned Fine Available: {item.returnAdded}
                  </p>
                ) : null}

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

          <div className="mt-8 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {secondRow.map((item) => (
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
                <p>Sold: {Number(item.totalSold - item.damagedUnits)}</p>
                {item.damagedUnits > 0 && (
                  <p className="text-rose-600 font-semibold text-sm">
                    Damaged: {item.damagedUnits}
                  </p>
                )}
                <p>Available: {item.availableUnits} </p>


                {item.returnAdded ? (
                  <p className="text-green-600 font-semibold text-sm">
                    Returned Fine Available: {item.returnAdded}
                  </p>
                ) : null}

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
          <div className="p-5 mb-6 rounded-2xl border border-slate-200 bg-slate-300">
            {console.log(myGroupedArray)}
            <h1 className="text-slate-800 font-mono font-bold text-2xl">Returns: {filteredSales?.length} </h1>
            {myGroupedArray.map((group, idx) => (
              <>
                <div
                  key={group.status}
                  className={`flex items-center justify-between py-3 ${idx !== groupedArray.length - 1 ? "border-b border-slate-200" : ""
                    }`}
                >

                  <span className="text-sm font-medium text-slate-600">
                    {group.status}
                  </span>


                  <div className="flex gap-3">
                    <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-200 text-slate-700">
                      {group.sales.totalUnits} : Units
                    </span>

                    {group.status === "Creative Ghar Ware House" && <span onClick={() => setDrop((drop) => !drop)}>
                      <ArrowDown className="text-slate-700 cursor-pointer" />
                    </span>}

                    {group.status === "PostEx Warehouse" &&
                      <span onClick={() => setDropOfPostEx((drop) => !drop)}>
                        <ArrowDown className="text-slate-700 cursor-pointer" />
                      </span>}

                    {group.status === "Insta Warehouse" &&
                      <span onClick={() => setDropOfInsta((drop) => !drop)}>
                        <ArrowDown className="text-slate-700 cursor-pointer" />
                      </span>}


                    {group.status === "Transit" &&
                      <span onClick={() => setDropOfTransit((drop) => !drop)}>
                        <ArrowDown className="text-slate-700 cursor-pointer" />
                      </span>}



                    {group.status === "Not Found" &&
                      <span onClick={() => setDropU((dropU) => !dropU)}>
                        <ArrowDown className="text-slate-700 cursor-pointer" />
                      </span>}
                  </div>
                </div>


                {drop && group.status === "Creative Ghar Ware House" &&
                  (
                    <>
                      <div className="mt-4 space-x-3 flex items-center justify-end">

                        {/* <span className="text-xl font-mono"> <Share2 /></span> */}
                        <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-200 text-slate-700">
                          {group.sales.isBroken} : Broken
                        </span>

                        {drop &&
                          <span onClick={() => setDropOfDeclined((drop) => !drop)}>
                            <ArrowDownFromLineIcon className="text-slate-700 cursor-pointer" />
                          </span>}

                        <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-200 text-slate-700">
                          {group.sales.isDeclined} : Declined
                        </span>

                        {drop &&
                          <span onClick={() => setDropOfCreative((drop) => !drop)}>
                            <ArrowDownFromLineIcon className="text-slate-700 cursor-pointer" />
                          </span>}
                      </div>

                      <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-300"></div>
                    </>
                  )
                }

                {dropOfCreative && group.status === "Creative Ghar Ware House" && (
                  <div className="mt-4">
                    <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 shadow-sm">
                      <p className="text-slate-900 pb-2">Broken Mugs</p>
                      <div className="flex flex-wrap flex-col gap-2">
                        {group?.sales?.isBrokenIds?.map((id, idx) => (
                          <span
                            key={id}
                            className="px-3 py-1 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 shadow-sm"
                          >
                            #{idx + 1} — {id}
                          </span>
                        ))}
                      </div>

                    </div>
                  </div>
                )
                }

                {dropOfDeclined && group.status === "Creative Ghar Ware House" && (
                  <div className="mt-4">
                    <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 shadow-sm">
                      <p className="text-slate-900 pb-2">Declined Mugs</p>
                      <div className="flex flex-wrap flex-col gap-2">
                        {group?.sales?.isDeclinedIds?.map((id, idx) => (
                          <span
                            key={id}
                            className="px-3 py-1 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 shadow-sm"
                          >
                            #{idx + 1} — {id}
                          </span>
                        ))}
                      </div>

                    </div>
                  </div>
                )
                }


                {dropOfPostEx && group.status === "PostEx Warehouse" && (
                  <div className="mt-4">
                    <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 shadow-sm">
                      <p className="text-slate-900 pb-2">PostEx Returns Mugs</p>
                      <div className="flex flex-wrap flex-col gap-2">
                        {group?.sales?.postExIds?.map((id, idx) => (
                          <span
                            key={id}
                            className="px-3 py-1 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 shadow-sm"
                          >
                            #{idx + 1} — {id}
                          </span>
                        ))}
                      </div>

                    </div>
                  </div>
                )
                }


                {dropOfInsta && group.status === "Insta Warehouse" && (
                  <div className="mt-4">
                    <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 shadow-sm">
                      <p className="text-slate-900 pb-2">Insta Returns Mugs</p>
                      <div className="flex flex-wrap flex-col gap-2">
                        {group?.sales?.instaExIds?.map((id, idx) => (
                          <span
                            key={id}
                            className="px-3 py-1 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 shadow-sm"
                          >
                            #{idx + 1} — {id}
                          </span>
                        ))}
                      </div>

                    </div>
                  </div>
                )
                }


                {dropOfTransit && group.status === "Transit" && (
                  <div className="mt-4">
                    <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 shadow-sm">
                      <p className="text-slate-900 pb-2">In Transit Returns Mugs</p>
                      <div className="flex flex-wrap flex-col gap-2">
                        {group?.sales?.transitIds?.map((id, idx) => (
                          <span
                            key={id}
                            className="px-3 py-1 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 shadow-sm"
                          >
                            #{idx + 1} — {id}
                          </span>
                        ))}
                      </div>

                    </div>
                  </div>
                )
                }


                {dropU && group?.status === "Not Found" && (
                  <div className="mt-4">
                    <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 shadow-sm">



                      <div className="flex flex-wrap flex-col gap-2">
                        {group?.sales?.id?.map((id, idx) => (
                          <span
                            key={id}
                            className="px-3 py-1 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 shadow-sm"
                          >
                            #{idx + 1} — {id}
                          </span>
                        ))}
                      </div>

                    </div>
                  </div>
                )}

              </>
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




// import { useState, useMemo, useEffect } from "react";
// import { motion, AnimatePresence } from "framer-motion";
// import {
//   CheckCircle2,
//   Pencil,
//   Trash2,
//   Calendar as CalIcon,
//   Loader2,
//   Share2,
//   ArrowDown,
//   ArrowDownFromLineIcon,
// } from "lucide-react";
// import { Plus } from "lucide-react";

// import { useAddInventory } from "../../hooks/Inventory/useAddInventory";
// import { useInventory } from "../../hooks/Inventory/useInventory";
// import useUpdateInventory from "../../hooks/Inventory/useUpdateInventory";
// import useDelInventory from "../../hooks/Inventory/useDelInventory";
// import { useSales } from "../../hooks/Sales/useSales";

// import { BaseModal } from "../../components/Modal/BaseModal";
// import { SmartTable } from "../../components/Table/Table";
// import InventoryTableFooter from "./components/InventoryTableFooter";
// import InventoryModal from "./components/InventoryModel";
// import InventoryHeader from "./components/InventoryHeader";
// import { DeleteConfirmModal } from "../sales/components/DeleteConfirm";

// /* ================= CONFIG ================= */

// const normalizeName = (name = "") => name.trim().toLowerCase();

// const CATEGORIES = [
//   "Simple Mug",
//   "Magic Mug",
//   "Window Mug",
//   "Thermocol Sheet",
//   "Single Flyer",
//   "Double Flyer",
//   "Daraz commission",
//   "Design cost",
//   "Crochet Item (Gajra)",
//   "Crochet Item (Bag)"
// ];

// const ITEM_STYLES = {
//   "Simple Mug":
//     "bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20",
//   "Magic Mug":
//     "bg-purple-50 text-purple-700 border-purple-100 dark:bg-purple-500/10 dark:text-purple-400 dark:border-purple-500/20",
//   "Window Mug":
//     "bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20",
//   "Thermocol Sheet":
//     "bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20",
//   "Single Flyer":
//     "bg-indigo-50 text-indigo-700 border-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/20",
//   "Double Flyer":
//     "bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20",
//   default:
//     "bg-slate-50 text-slate-700 border-slate-100 dark:bg-slate-500/10 dark:text-slate-400 dark:border-slate-500/20",
// };

// /* ================= COMPONENT ================= */

// const Inventory = () => {
//   const [drop, setDrop] = useState(false)
//   const [dropOfCreative, setDropOfCreative] = useState(false)
//   const [dropOfDeclined, setDropOfDeclined] = useState(false)
//   const [dropOfPostEx, setDropOfPostEx] = useState(false)
//   const [dropOfInsta, setDropOfInsta] = useState(false)
//   const [dropOfTransit, setDropOfTransit] = useState(false)
//   const [dropU, setDropU] = useState(false)
//   const { Inventory: firebaseData = [], isLoading: isFetching } =
//     useInventory();
//   const { addInventory, isLoading: isAdding } = useAddInventory();
//   const { updateInventory, isLoading: isUpdating } = useUpdateInventory();
//   const { deleteItem, isLoading: isDeleting } = useDelInventory();
//   const { Sales: salesData = [], isLoading: isFetchingSales } = useSales();
//   const [selectedEntry, setSelectedEntry] = useState(null);

//   const [entries, setEntries] = useState([]);
//   const [isModalOpen, setIsModalOpen] = useState(false);
//   const [editingEntry, setEditingEntry] = useState(null);
//   const [showToast, setShowToast] = useState(false);
//   const [openDel, setOpenDel] = useState(false);

//   const placeLabelMap = {
//     Ahmed: "Creative Ghar Ware House",
//   }

//   const ALLPLACES = [
//     "Creative Ghar Ware House",
//     "PostEx Warehouse",
//     "Insta Warehouse",
//     "Transit",
//     "Not Found"
//   ]

//   const ITEM_ORDER = [
//     "Double Flyer",
//     "Single Flyer",
//     "Thermocol Sheet",
//     "Window Mug",
//     "Magic Mug",
//     "Simple Mug",
//   ];

//   const filteredSales = salesData.filter(
//     (sale) =>
//       sale.orderStatus === "Return" ||
//       sale.orderStatus === "Reattempt Returned"
//       || sale.orderStatus === "Declined"
//       || sale.orderStatus === "broken"
//   );


//   const grouped = filteredSales.reduce((acc, sale) => {
//     const rawKey = sale.productPlaceStatus || "Not Found";

//     const key = placeLabelMap[rawKey] || rawKey;
//     if (!acc[key]) {
//       acc[key] = {
//         totalOrders: 0,
//         totalUnits: 0,
//         isBroken: 0,
//         isDeclined: 0,
//         isBrokenIds: [],
//         isDeclinedIds: [],
//         postExIds: [],
//         instaExIds: [],
//         transitIds: [],
//         id: []
//       };
//     }


//     if (key === "PostEx Warehouse") {
//       acc[key].postExIds.push(sale.orderId)
//     }

//     if (key === "Insta Warehouse") {
//       acc[key].instaExIds.push(sale.orderId)
//     }

//     if (key === "Transit") {
//       acc[key].transitIds.push(sale.orderId)
//     }



//     acc[key].totalOrders += 1;
//     acc[key].totalUnits += Number(sale.quantity || 0);
//     acc[key].isBroken += sale.orderStatus === "broken" ? 1 : 0;
//     acc[key].isDeclined += sale.orderStatus === "Declined" ? 1 : 0;
//     acc[key].id.push(sale.orderId)



//     if (sale.orderStatus === "broken") {
//       acc[key].isBrokenIds.push(sale.orderId)
//     }
//     if (sale.orderStatus === "Declined") {
//       acc[key].isDeclinedIds.push(sale.orderId)
//     }


//     return acc;
//   }, {});

//   const groupedArray = Object.entries(grouped).map(([status, sales]) => ({
//     status,
//     sales,
//   }));

//   console.log(grouped);

//   const myGroupedArray = ALLPLACES.map((place) => {
//     return {
//       id: grouped[place]?.id || [],
//       status: place,
//       sales: grouped[place] === undefined ? { totalOrders: 0, totalUnits: 0 } : grouped[place],
//     }
//   })

//   console.log(myGroupedArray)

//   const LOW_STOCK_LIMIT = 10;


//   useEffect(() => {
//     if (!isFetching) {
//       setEntries(firebaseData);
//     }
//   }, [firebaseData, isFetching]);


//   const isInitialLoading = isFetching || isFetchingSales;


//   const handleSave = (newData) => {
//     if (editingEntry) {
//       setEntries((prev) =>
//         prev.map((e) =>
//           e.id === editingEntry.id ? { ...newData, id: e.id } : e,
//         ),
//       );
//       updateInventory({ ...newData, id: editingEntry.id });
//     } else {
//       const tempId = Date.now().toString();
//       setEntries((prev) => [{ ...newData, id: tempId }, ...prev]);
//       addInventory(newData);
//     }

//     setIsModalOpen(false);
//     setEditingEntry(null);
//     setShowToast(true);
//     setTimeout(() => setShowToast(false), 3000);
//   };


//   const handleDelete = (id) => {
//     if (!window.confirm("Are you sure you want to delete this record?")) return;
//     setEntries((prev) => prev.filter((item) => item.id !== id));
//     deleteItem(id);
//   };


//   const grandTotal = useMemo(
//     () => entries.reduce((acc, curr) => acc + Number(curr.totalCost || 0), 0),
//     [entries],
//   );

//   const stockSummary = useMemo(() => {
//     if (isInitialLoading) return [];

//     const map = {};

//     const DISPATCH_STATUSES = [
//       "In-Progress",
//       "Return",
//       "Delivered",
//       "Reattempt-In-Progress",
//       "Reattempt-Delivered",
//       "Reattempt Returned",
//       "Declined",
//       "broken"
//     ];

//     // ---------- PURCHASES ----------
//     entries.forEach((item) => {
//       const key = normalizeName(item.itemName);
//       if (!key || key === "design cost") return;

//       map[key] ??= {
//         itemName: item.itemName,
//         totalPurchased: 0,
//         totalSold: 0,
//         returnAdded: 0, // only thermocol will use this
//         damagedUnits: 0,
//       };

//       map[key].totalPurchased += Number(item.unitsPurchased || 0);
//     });

//     // ---------- SALES ----------
//     salesData.forEach((sale, index) => {
//       const qty = parseInt(sale.quantity, 10) || 0;

//       if (!qty) {
//         console.log(
//           `[SKIP] Sale #${index} skipped due to invalid qty:`,
//           sale.quantity,
//         );
//         return;
//       }

//       const status = sale.orderStatus || "";

//       // Any reattempt (used for thermocol + flyer double deduction)
//       const isReattempt =
//         status === "Reattempt-In-Progress" ||
//         status === "Reattempt-Delivered" ||
//         status === "Reattempt Returned";

//       // ONLY "Reattempt Returned" can be damaged
//       const isReattemptReturned = status === "Reattempt Returned";

//       const hasDamageCost =
//         sale.damageCost !== null &&
//         sale.damageCost !== undefined &&
//         Number(sale.damageCost) > 0;

//       // ===============================
//       // THERMOCOL
//       // ===============================
//       const thermoKey = normalizeName("Thermocol Sheet");
//       map[thermoKey] ??= {
//         itemName: "Thermocol Sheet",
//         totalPurchased: 0,
//         totalSold: 0,
//         returnAdded: 0,
//         soldFromReturns: 0,
//         soldFromPurchased: 0,
//       };

//       if (DISPATCH_STATUSES.includes(status)) {
//         const thermoSold = isReattempt ? qty * 2 : qty * 1;
//         map[thermoKey].totalSold += thermoSold;
//       }

//       if (
//         (status === "Return" || status === "Reattempt Returned") &&
//         sale.productCondition === "Fine"
//       ) {
//         map[thermoKey].returnAdded += qty;
//       }

//       // ===============================
//       // FLYERS
//       // ===============================
//       if (DISPATCH_STATUSES.includes(status)) {
//         const flyerKey =
//           qty <= 2
//             ? normalizeName("Single Flyer")
//             : normalizeName("Double Flyer");

//         map[flyerKey] ??= {
//           itemName: flyerKey,
//           totalPurchased: 0,
//           totalSold: 0,
//         };

//         const flyerSold = isReattempt ? 2 : 1;
//         map[flyerKey].totalSold += flyerSold;
//       }

//       // ===============================
//       // MUGS / PRODUCTS
//       // ===============================
//       const productKey = normalizeName(sale.productType);
//       map[productKey] ??= {
//         itemName: sale.productType,
//         totalPurchased: 0,
//         totalSold: 0,
//         returnAdded: 0,
//         damagedUnits: 0,
//       };

//       if (DISPATCH_STATUSES.includes(status)) {
//         map[productKey].totalSold += qty;
//       }

//       // ===============================
//       // DAMAGE: only "Reattempt Returned" + damageCost > 0
//       // (Reattempt-In-Progress and Reattempt-Delivered are NOT damage)
//       // ===============================
//       if (isReattemptReturned && hasDamageCost) {
//         map[productKey].totalSold += qty;
//         map[productKey].damagedUnits += qty;
//         console.log(
//           `[DAMAGE] #${index}`,
//           productKey,
//           "Extra deduction for damage, Qty:",
//           qty,
//           "damageCost:",
//           sale.damageCost,
//           "Total sold so far:",
//           map[productKey].totalSold,
//         );
//       }

//       if (status === "Return" && sale.productCondition === "Fine") {
//         map[productKey].returnAdded += 0;
//       }
//     });

//     // ---------- FINAL AVAILABLE CALCULATION ----------
//     return Object.values(map).map((item) => {
//       const available =
//         item.totalPurchased - item.totalSold + (item.returnAdded || 0);

//       let status = "OK";
//       if (available <= 1) status = "EMPTY";
//       else if (available <= LOW_STOCK_LIMIT) status = "LOW STOCK";

//       return {
//         ...item,
//         availableUnits: available,
//         status,
//         returnAdded: item.returnAdded || 0,
//         damagedUnits: item.damagedUnits || 0,
//       };
//     });
//   }, [entries, salesData, isInitialLoading]);


//   // ---------- DEBUG AUDIT (console only) ----------
//   useEffect(() => {
//     if (isInitialLoading) return;

//     const DISPATCH = [
//       "In-Progress", "Return", "Delivered", "Reattempt-In-Progress",
//       "Reattempt-Delivered", "Reattempt Returned", "Declined", "broken",
//     ];

//     const audit = {};

//     salesData.forEach((sale) => {
//       const key = normalizeName(sale.productType);
//       const qty = parseInt(sale.quantity, 10) || 0;
//       const status = sale.orderStatus || "";

//       audit[key] ??= {
//         product: sale.productType,
//         totalOrders: 0,
//         qtyCountedAsSold: 0,      // dispatch statuses only
//         damagedUnits: 0,          // extra deduction (Reattempt Returned + damageCost > 0)
//         byStatus: {},             // qty per status
//         ignoredQty: 0,            // statuses not in DISPATCH
//         ignoredStatuses: {},
//         invalidQtyOrders: [],
//         damagedOrders: [],
//       };
//       const a = audit[key];
//       a.totalOrders += 1;

//       if (!qty) {
//         a.invalidQtyOrders.push(sale.orderId);
//         return;
//       }

//       if (DISPATCH.includes(status)) {
//         a.qtyCountedAsSold += qty;
//         a.byStatus[status] = (a.byStatus[status] || 0) + qty;
//       } else {
//         a.ignoredQty += qty;
//         a.ignoredStatuses[status || "(empty)"] =
//           (a.ignoredStatuses[status || "(empty)"] || 0) + qty;
//       }

//       const hasDamageCost = Number(sale.damageCost) > 0;
//       if (status === "Reattempt Returned" && hasDamageCost) {
//         a.damagedUnits += qty;
//         a.damagedOrders.push({
//           orderId: sale.orderId,
//           status,
//           qty,
//           damageCost: sale.damageCost,
//         });
//       }
//     });

//     // Final shape + cross-check against your real stockSummary
//     const result = {};
//     Object.entries(audit).forEach(([key, a]) => {
//       const app = stockSummary.find((s) => normalizeName(s.itemName) === key);

//       const totalSoldInternal = a.qtyCountedAsSold + a.damagedUnits; // what map[key].totalSold holds
//       const soldShownOnCard = totalSoldInternal - a.damagedUnits;    // what the card's Sold line shows

//       result[a.product] = {
//         totalOrders: a.totalOrders,
//         qtyCountedAsSold: a.qtyCountedAsSold,
//         damagedUnits: a.damagedUnits,
//         "totalSold (internal) = counted + damaged": totalSoldInternal,
//         "Sold shown on card = totalSold - damaged": soldShownOnCard,
//         purchased: app?.totalPurchased ?? 0,
//         returnAdded: app?.returnAdded ?? 0,
//         "available = purchased - totalSold + returnAdded":
//           (app?.totalPurchased ?? 0) - totalSoldInternal + (app?.returnAdded ?? 0),
//         appAvailable: app?.availableUnits,
//         matchesApp: app ? app.totalSold === totalSoldInternal : "not in stockSummary",
//         byStatus: a.byStatus,
//         ignoredStatuses: a.ignoredStatuses,
//         invalidQtyOrders: a.invalidQtyOrders,
//         damagedOrders: a.damagedOrders,
//       };
//     });

//     console.log("📦 SOLD AUDIT", result);
//     console.log("🪄 MAGIC MUG", result["Magic Mug"]);
//     console.table(
//       Object.entries(result).map(([name, r]) => ({
//         name,
//         orders: r.totalOrders,
//         counted: r.qtyCountedAsSold,
//         damaged: r.damagedUnits,
//         totalSoldInternal: r["totalSold (internal) = counted + damaged"],
//         available: r["available = purchased - totalSold + returnAdded"],
//         matchesApp: r.matchesApp,
//       }))
//     );
//   }, [salesData, stockSummary, isInitialLoading]);

//   const columns = [
//     {
//       label: "Date",
//       key: "date",
//       sort: true,
//       render: (val) => {
//         if (!val)
//           return <span className="text-slate-400 italic text-xs">No Date</span>;
//         const dateObj = val.toDate ? val.toDate() : new Date(val);
//         return (
//           <span className="flex items-center gap-2 text-xs font-bold text-slate-500">
//             <CalIcon size={12} className="opacity-50" />
//             {dateObj.toLocaleDateString()}
//           </span>
//         );
//       },
//     },
//     {
//       label: "Item",
//       key: "itemName",
//       render: (val) => (
//         <span
//           className={`px-3 py-1 rounded-full text-[10px] font-black border whitespace-nowrap ${ITEM_STYLES[val] || ITEM_STYLES.default
//             }`}
//         >
//           {val}
//         </span>
//       ),
//     },
//     { label: "Units", key: "unitsPurchased", align: "center" },
//     { label: "Unit Cost", key: "unitCost", align: "center" },
//     {
//       label: "Total Net",
//       key: "totalCost",
//       align: "right",
//       render: (val) => (
//         <span className="font-black whitespace-nowrap">
//           Rs. {Number(val).toLocaleString()}
//         </span>
//       ),
//     },
//     {
//       label: "Actions",
//       key: "id",
//       align: "right",
//       render: (_, row) => (
//         <div className="flex justify-end gap-2">
//           <button
//             onClick={() => {
//               setEditingEntry(row);
//               setIsModalOpen(true);
//             }}
//           >
//             <Pencil size={14} />
//           </button>
//           <button
//             onClick={() => {
//               setSelectedEntry(row);
//               setOpenDel(true);
//             }}
//             disabled={isDeleting}
//           >
//             <Trash2 size={14} />
//           </button>
//         </div>
//       ),
//     },
//   ];

//   const myStockSummary = ITEM_ORDER.map((item) => {
//     const foundItem = stockSummary.find(
//       (s) => normalizeName(s.itemName) === normalizeName(item)
//     );
//     return {
//       itemName: item,
//       totalPurchased: foundItem?.totalPurchased || 0,
//       availableUnits: foundItem?.availableUnits || 0,
//       returnAdded: foundItem?.returnAdded || 0,
//       totalSold: foundItem?.totalSold || 0,
//       damagedUnits: Number(foundItem?.damagedUnits) || 0,
//       status: foundItem?.status || "OK",
//     }
//   })

//   const firstRow = myStockSummary.slice(0, 3);
//   const secondRow = myStockSummary.slice(3, myStockSummary.length);


//   if (isInitialLoading) return <FullPageLoader />;

//   return (
//     <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 min-h-screen">
//       <AnimatePresence>
//         {showToast && (
//           <motion.div
//             initial={{ opacity: 0, y: -20 }}
//             animate={{ opacity: 1, y: 0 }}
//             exit={{ opacity: 0 }}
//             className="fixed top-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-6 py-3 rounded-full text-xs font-bold flex gap-2 z-50"
//           >
//             <CheckCircle2 size={16} className="text-emerald-400" />
//             Ledger Updated
//           </motion.div>
//         )}
//       </AnimatePresence>

//       <InventoryHeader setIsModalOpen={setIsModalOpen} />

//       {isInitialLoading ? (
//         <div className="h-40 flex items-center justify-center">
//           <Loader2 className="animate-spin mr-2" />
//           Loading inventory & stock…
//         </div>
//       ) : (
//         <>
//           <div className="mt-8 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
//             {firstRow.map((item) => (
//               <div
//                 key={item.itemName}
//                 className="p-4 border rounded-lg bg-slate-300 text-slate-800"
//               >
//                 <div className="flex justify-between font-bold">
//                   <span className="truncate">{item.itemName}</span>
//                   <span
//                     className={
//                       item.status === "EMPTY" || item.status === "LOW STOCK"
//                         ? "text-rose-500"
//                         : "text-emerald-500"
//                     }
//                   >
//                     {item.status}
//                   </span>
//                 </div>
//                 <p>Purchased: {item.totalPurchased}</p>
//                 <p>Sold: {item.totalSold}</p>


//                 <p>Available: {item.availableUnits} </p>


//                 {item.returnAdded ? (
//                   <p className="text-green-600 font-semibold text-sm">
//                     Returned Fine Available: {item.returnAdded}
//                   </p>
//                 ) : null}

//                 {item.soldFromReturns ? (
//                   <p className="text-green-600 font-semibold text-sm">
//                     Sold from Returns: {item.soldFromReturns}
//                   </p>
//                 ) : null}

//                 {item.soldFromPurchased ? (
//                   <p>Available: {item.soldFromPurchased}</p>
//                 ) : null}
//               </div>
//             ))}
//           </div>

//           <div className="mt-8 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
//             {secondRow.map((item) => (
//               <div
//                 key={item.itemName}
//                 className="p-4 border rounded-lg bg-slate-300 text-slate-800"
//               >
//                 <div className="flex justify-between font-bold">
//                   <span className="truncate">{item.itemName}</span>
//                   <span
//                     className={
//                       item.status === "EMPTY" || item.status === "LOW STOCK"
//                         ? "text-rose-500"
//                         : "text-emerald-500"
//                     }
//                   >
//                     {item.status}
//                   </span>
//                 </div>
//                 <p>Purchased: {item.totalPurchased}</p>
//                 <p>Sold: {Number(item.totalSold - item.damagedUnits)}</p>
//                 {item.damagedUnits > 0 && (
//                   <p className="text-rose-600 font-semibold text-sm">
//                     Damaged: {item.damagedUnits}
//                   </p>
//                 )}
//                 <p>Available: {item.availableUnits} </p>


//                 {item.returnAdded ? (
//                   <p className="text-green-600 font-semibold text-sm">
//                     Returned Fine Available: {item.returnAdded}
//                   </p>
//                 ) : null}

//                 {item.soldFromReturns ? (
//                   <p className="text-green-600 font-semibold text-sm">
//                     Sold from Returns: {item.soldFromReturns}
//                   </p>
//                 ) : null}

//                 {item.soldFromPurchased ? (
//                   <p>Available: {item.soldFromPurchased}</p>
//                 ) : null}
//               </div>
//             ))}
//           </div>
//           <div className="p-5 mb-6 rounded-2xl border border-slate-200 bg-slate-300">
//             <h1 className="text-slate-800 font-mono font-bold text-2xl">Returns: {filteredSales?.length} </h1>
//             {myGroupedArray.map((group, idx) => (
//               <>
//                 <div
//                   key={group.status}
//                   className={`flex items-center justify-between py-3 ${idx !== groupedArray.length - 1 ? "border-b border-slate-200" : ""
//                     }`}
//                 >

//                   <span className="text-sm font-medium text-slate-600">
//                     {group.status}
//                   </span>


//                   <div className="flex gap-3">
//                     <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-200 text-slate-700">
//                       {group.sales.totalUnits} : Units
//                     </span>

//                     {group.status === "Creative Ghar Ware House" && <span onClick={() => setDrop((drop) => !drop)}>
//                       <ArrowDown className="text-slate-700 cursor-pointer" />
//                     </span>}

//                     {group.status === "PostEx Warehouse" &&
//                       <span onClick={() => setDropOfPostEx((drop) => !drop)}>
//                         <ArrowDown className="text-slate-700 cursor-pointer" />
//                       </span>}

//                     {group.status === "Insta Warehouse" &&
//                       <span onClick={() => setDropOfInsta((drop) => !drop)}>
//                         <ArrowDown className="text-slate-700 cursor-pointer" />
//                       </span>}


//                     {group.status === "Transit" &&
//                       <span onClick={() => setDropOfTransit((drop) => !drop)}>
//                         <ArrowDown className="text-slate-700 cursor-pointer" />
//                       </span>}



//                     {group.status === "Not Found" &&
//                       <span onClick={() => setDropU((dropU) => !dropU)}>
//                         <ArrowDown className="text-slate-700 cursor-pointer" />
//                       </span>}
//                   </div>
//                 </div>


//                 {drop && group.status === "Creative Ghar Ware House" &&
//                   (
//                     <>
//                       <div className="mt-4 space-x-3 flex items-center justify-end">

//                         {/* <span className="text-xl font-mono"> <Share2 /></span> */}
//                         <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-200 text-slate-700">
//                           {group.sales.isBroken} : Broken
//                         </span>

//                         {drop &&
//                           <span onClick={() => setDropOfDeclined((drop) => !drop)}>
//                             <ArrowDownFromLineIcon className="text-slate-700 cursor-pointer" />
//                           </span>}

//                         <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-200 text-slate-700">
//                           {group.sales.isDeclined} : Declined
//                         </span>

//                         {drop &&
//                           <span onClick={() => setDropOfCreative((drop) => !drop)}>
//                             <ArrowDownFromLineIcon className="text-slate-700 cursor-pointer" />
//                           </span>}
//                       </div>

//                       <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-300"></div>
//                     </>
//                   )
//                 }

//                 {dropOfCreative && group.status === "Creative Ghar Ware House" && (
//                   <div className="mt-4">
//                     <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 shadow-sm">
//                       <p className="text-slate-900 pb-2">Broken Mugs</p>
//                       <div className="flex flex-wrap flex-col gap-2">
//                         {group?.sales?.isBrokenIds?.map((id, idx) => (
//                           <span
//                             key={id}
//                             className="px-3 py-1 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 shadow-sm"
//                           >
//                             #{idx + 1} — {id}
//                           </span>
//                         ))}
//                       </div>

//                     </div>
//                   </div>
//                 )
//                 }

//                 {dropOfDeclined && group.status === "Creative Ghar Ware House" && (
//                   <div className="mt-4">
//                     <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 shadow-sm">
//                       <p className="text-slate-900 pb-2">Declined Mugs</p>
//                       <div className="flex flex-wrap flex-col gap-2">
//                         {group?.sales?.isDeclinedIds?.map((id, idx) => (
//                           <span
//                             key={id}
//                             className="px-3 py-1 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 shadow-sm"
//                           >
//                             #{idx + 1} — {id}
//                           </span>
//                         ))}
//                       </div>

//                     </div>
//                   </div>
//                 )
//                 }


//                 {dropOfPostEx && group.status === "PostEx Warehouse" && (
//                   <div className="mt-4">
//                     <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 shadow-sm">
//                       <p className="text-slate-900 pb-2">PostEx Returns Mugs</p>
//                       <div className="flex flex-wrap flex-col gap-2">
//                         {group?.sales?.postExIds?.map((id, idx) => (
//                           <span
//                             key={id}
//                             className="px-3 py-1 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 shadow-sm"
//                           >
//                             #{idx + 1} — {id}
//                           </span>
//                         ))}
//                       </div>

//                     </div>
//                   </div>
//                 )
//                 }


//                 {dropOfInsta && group.status === "Insta Warehouse" && (
//                   <div className="mt-4">
//                     <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 shadow-sm">
//                       <p className="text-slate-900 pb-2">Insta Returns Mugs</p>
//                       <div className="flex flex-wrap flex-col gap-2">
//                         {group?.sales?.instaExIds?.map((id, idx) => (
//                           <span
//                             key={id}
//                             className="px-3 py-1 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 shadow-sm"
//                           >
//                             #{idx + 1} — {id}
//                           </span>
//                         ))}
//                       </div>

//                     </div>
//                   </div>
//                 )
//                 }


//                 {dropOfTransit && group.status === "Transit" && (
//                   <div className="mt-4">
//                     <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 shadow-sm">
//                       <p className="text-slate-900 pb-2">In Transit Returns Mugs</p>
//                       <div className="flex flex-wrap flex-col gap-2">
//                         {group?.sales?.transitIds?.map((id, idx) => (
//                           <span
//                             key={id}
//                             className="px-3 py-1 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 shadow-sm"
//                           >
//                             #{idx + 1} — {id}
//                           </span>
//                         ))}
//                       </div>

//                     </div>
//                   </div>
//                 )
//                 }


//                 {dropU && group?.status === "Not Found" && (
//                   <div className="mt-4">
//                     <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 shadow-sm">



//                       <div className="flex flex-wrap flex-col gap-2">
//                         {group?.sales?.id?.map((id, idx) => (
//                           <span
//                             key={id}
//                             className="px-3 py-1 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 shadow-sm"
//                           >
//                             #{idx + 1} — {id}
//                           </span>
//                         ))}
//                       </div>

//                     </div>
//                   </div>
//                 )}

//               </>
//             ))}

//           </div>

//           <div className="overflow-x-auto">
//             <div className="flex justify-end">
//               <button
//                 onClick={() => setIsModalOpen(true)}
//                 className="w-full md:w-auto bg-blue-600 text-white px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25 active:scale-95"
//               >
//                 <Plus size={16} /> Add New Entry
//               </button>
//             </div>
//             <SmartTable
//               columns={columns}
//               data={entries}
//               filterOptions={CATEGORIES}
//               filterKey="itemName"
//             />
//           </div>

//           <InventoryTableFooter grandTotal={grandTotal} entries={entries} />
//         </>
//       )}

//       <BaseModal
//         isOpen={isModalOpen}
//         onClose={() => setIsModalOpen(false)}
//         title={editingEntry ? "Modify Record" : "New Purchase Entry"}
//       >
//         <InventoryModal
//           onSave={handleSave}
//           categories={CATEGORIES}
//           editData={editingEntry}
//           isLoading={isAdding || isUpdating}
//         />
//       </BaseModal>

//       <DeleteConfirmModal
//         isOpen={openDel}
//         onClose={() => setOpenDel(false)}
//         onConfirm={() => {
//           handleDelete(selectedEntry.id);
//           setOpenDel(false);
//         }}
//         isDeleting={isDeleting}
//         title="Delete Inventory"
//         description="This Inventory record will be permanently deleted."
//       />
//     </div>
//   );
// };

// export default Inventory;

// const FullPageLoader = () => (
//   <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-white">
//     <Loader2 className="h-10 w-10 animate-spin text-slate-700" />
//     <p className="text-xs font-bold tracking-widest text-slate-500 uppercase">
//       Loading Inventory & Stock
//     </p>
//   </div>
// );