import { useState, useMemo, useEffect } from "react";
import { confirmDialog, promptDialog } from "../../components/Modal/dialogs";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  Trash2,
  Eye,
  Loader2,
  CalendarIcon,
  ChevronDown,
  Copy,
  CopyCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import DatePicker from "react-datepicker";
import PkDatePicker from "../../components/PkDatePicker";
import { getRelevantDate, isInRange, isRangeValid, DATE_FILTERS } from "../Overview/utils/OverviewDateHelpers";
import { formatPkDate, pickerDayStart } from "../../utils/pkTime";

import { useSales } from "../../hooks/Sales/useSales";
import { useDeleteSales } from "../../hooks/Sales/useDeleteSales";
import { movementsForSaleChange, DISPATCH_STATUSES, IN_PRODUCTION_STATUSES } from "../../utils/stockModel";
import { oversellMessage } from "../../api/StockHistory/stockLines";
import { deliveredBeforeOrderMessage } from "./utils/dateGuards";
import { useInventory } from "../../hooks/Inventory/useInventory";
import { useUpdateSaleSimple } from "../../hooks/Sales/useUpdateSalesSimple";

import { BaseModal } from "../../components/Modal/BaseModal";
import { EditableSmartTable } from "../../components/Table/Table";

import SalesDetailModal from "./components/SalesDetailedModal";
import { DamageCostInput } from "./components/DamagCostInput";
import { MultiImageUploadModal } from "./components/UploadImageModal";
import { DeleteConfirmModal } from "./components/DeleteConfirm";
import { PAYMENT_STATUS, PLATFORMS, PRODUCTS, SALESMANS, ORDER_STATUS } from "./Constants";

import { EditableAdCell } from "./components/EditableCell";
import { deliveredStatuses, inProgressStatuses, returnStatuses, underAttemptStatuses } from "../../utils/Constants";
import StateShower from "./components/StateShower";


export default function Sales() {
  const [generatedCosting, setGeneratedCosting] = useState([]);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [currentRowForUpload, setCurrentRowForUpload] = useState(null);
  const [openDel, setOpenDel] = useState(false);


  const { Inventory } = useInventory();

  useEffect(() => {
    if (!Inventory || !Inventory.length) return;

    const newCosting = Inventory.map((item) => ({
      id: item.id,
      product: item.itemName,
      cost: item.unitCost,
      effectiveFrom: item.date,
      createdAt: item.createdAt,
    }));

    setGeneratedCosting(newCosting);
  }, [Inventory]);

  const { Sales: salesData, isLoading } = useSales();
  const { deleteSale, isLoading: isDeleting } = useDeleteSales();
  const [entries, setEntries] = useState([]);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [showToast, setShowToast] = useState(false);
  const [copy, setCopy] = useState(false);

  const [paymentFilter, setPaymentFilter] = useState("All");
  const [orderFilter, setOrderFilter] = useState("All");
  const [productFilter, setProductFilter] = useState("All");
  const [saleManFilter, setSalemanFilter] = useState("All");

  const [rowUpdating, setRowUpdating] = useState({});
  const [dateFilter, setDateFilter] = useState("all");
  const [customRange, setCustomRange] = useState([null, null]);
  const [startDate, endDate] = customRange;




  //   useEffect(() => {
  //   if (!entries || entries.length === 0) return;

  //   // ---- Last month window (rolling: same day last month -> today) ----
  //   const end = new Date();
  //   end.setHours(23, 59, 59, 999);

  //   const start = new Date();
  //   start.setMonth(start.getMonth() - 1);
  //   start.setHours(0, 0, 0, 0);

  //   const fmt = (d) =>
  //     d
  //       ? d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" })
  //       : "No Date";

  //   // ---- Keep only sales in the window (uses the same date logic as your filter) ----
  //   const lastMonthSales = entries.filter((sale) => {
  //     const d = getRelevantDate(sale);
  //     return d && d >= start && d <= end;
  //   });

  //   // ---- Group: productType -> orderStatus -> [sales] ----
  //   const grouped = {};
  //   lastMonthSales.forEach((sale) => {
  //     const product = sale.productType || "Unknown Product";
  //     const status = sale.orderStatus || "No Status";
  //     grouped[product] ??= {};
  //     grouped[product][status] ??= [];
  //     grouped[product][status].push(sale);
  //   });

  //   // ---- Print ----
  //   console.log(
  //     `%cShowing last month: ${fmt(start)} to ${fmt(end)} (${lastMonthSales.length} sales)`,
  //     "font-weight:bold;font-size:14px;color:#2563eb",
  //   );
  //   console.group("All products sorted");

  //   Object.keys(grouped)
  //     .sort((a, b) => a.localeCompare(b))
  //     .forEach((product) => {
  //       const statuses = grouped[product];
  //       const totalQty = Object.values(statuses)
  //         .flat()
  //         .reduce((sum, s) => sum + (Number(s.quantity) || 0), 0);

  //       console.group(`${product} (total qty: ${totalQty})`);

  //       Object.keys(statuses)
  //         .sort((a, b) => a.localeCompare(b))
  //         .forEach((status) => {
  //           const sales = statuses[status];
  //           const statusQty = sales.reduce(
  //             (sum, s) => sum + (Number(s.quantity) || 0),
  //             0,
  //           );

  //           console.group(`${status}: ${sales.length} orders, qty ${statusQty}`);
  //           sales.forEach((s) => {
  //             console.log(
  //               `qty: ${s.quantity} | date: ${fmt(getRelevantDate(s))} | status: ${s.orderStatus} | id: ${s.id} | tracking: ${s.trackingId} | customer: ${s.customerName} | product: ${s.productType}`,
  //             );
  //           });
  //           console.groupEnd();
  //         });

  //       console.groupEnd();
  //     });

  //   console.groupEnd();
  // }, [entries]);


  useEffect(() => {
    if (!entries || entries.length === 0) return;

    // ---- Last month window (rolling: same day last month -> today) ----
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const start = new Date();
    start.setMonth(start.getMonth() - 1);
    start.setHours(0, 0, 0, 0);

    const fmt = (d) => formatPkDate(d, "No Date");

    // ---- Filter sales in the window ----
    const lastMonthSales = entries.filter((sale) => {
      const d = getRelevantDate(sale);
      return d && d >= start && d <= end;
    });

    // ---- Group: productType -> orderStatus -> [sales] ----
    const grouped = {};
    lastMonthSales.forEach((sale) => {
      const product = sale.productType || "Unknown Product";
      const status = sale.orderStatus || "No Status";
      grouped[product] ??= {};
      grouped[product][status] ??= [];
      grouped[product][status].push(sale);
    });

    // ---- Build one text block ----
    const lines = [];
    lines.push("===== SALES REPORT START =====");
    lines.push(
      `Showing last month: ${fmt(start)} to ${fmt(end)} | Total sales: ${lastMonthSales.length}`,
    );
    lines.push("");

    Object.keys(grouped)
      .sort((a, b) => a.localeCompare(b))
      .forEach((product) => {
        const statuses = grouped[product];
        const totalQty = Object.values(statuses)
          .flat()
          .reduce((sum, s) => sum + (Number(s.quantity) || 0), 0);

        lines.push(`PRODUCT: ${product} (total qty: ${totalQty})`);

        Object.keys(statuses)
          .sort((a, b) => a.localeCompare(b))
          .forEach((status) => {
            const sales = statuses[status];
            const statusQty = sales.reduce(
              (sum, s) => sum + (Number(s.quantity) || 0),
              0,
            );

            lines.push(`  STATUS: ${status} (${sales.length} orders, qty ${statusQty})`);

            sales.forEach((s) => {
              lines.push(
                `    - qty: ${s.quantity} | date: ${fmt(getRelevantDate(s))} | status: ${s.orderStatus} | id: ${s.id} | tracking: ${s.trackingId} | customer: ${s.customerName} | product: ${s.productType}`,
              );
            });
          });

        lines.push("");
      });

    lines.push("===== SALES REPORT END =====");

    console.log(lines.join("\n"));
  }, [entries]);

  // const isInRange = (timestamp) => {
  //   if (!timestamp?.seconds) return true;
  //   const itemDate = new Date(timestamp.seconds * 1000);
  //   const now = new Date();

  //   if (startDate && endDate) {
  //     const start = new Date(startDate);
  //     const end = new Date(endDate);
  //     end.setHours(23, 59, 59, 999);
  //     return itemDate >= start && itemDate <= end;
  //   }

  //   if (dateFilter === "all") return true;

  //   if (dateFilter === "today") {
  //     return (
  //       itemDate.getDate() === now.getDate() &&
  //       itemDate.getMonth() === now.getMonth() &&
  //       itemDate.getFullYear() === now.getFullYear()
  //     );
  //   }

  //   const days = Number(dateFilter);
  //   const diffDays = (now - itemDate) / (1000 * 60 * 60 * 24);
  //   return diffDays <= days;
  // };



  const isCustomRangeValid = isRangeValid(startDate, endDate);

  // Set entries
  useMemo(() => {
    if (salesData) setEntries(salesData);
  }, [salesData]);

  const filteredData = useMemo(() => {
    if (!entries || !Array.isArray(entries)) return [];

    let result = [...entries];

    // Payment filter
    if (paymentFilter !== "All") {
      result = result.filter((item) => {
        const status = item.paymentStatus?.toLowerCase() || "";
        const filterStatus = paymentFilter.toLowerCase();
        if (!item.paymentStatus) {
          console.warn("Missing paymentStatus for item:", item);
        }
        return status === filterStatus;
      });
    }

    // Order filter
    if (orderFilter !== "All") {
      result = result.filter((item) => {
        if (!item.orderStatus) {
          console.warn("Missing orderStatus for item:", item);
          return false; // skip undefined
        }

        // Normalize strings: lowercase + remove spaces/hyphens for comparison
        const itemStatusNorm = item.orderStatus
          .toLowerCase()
          .replace(/[\s-]/g, "");
        const filterStatusNorm = orderFilter
          .toLowerCase()
          .replace(/[\s-]/g, "");

        const match = itemStatusNorm === filterStatusNorm;
        if (!match) {
        }
        return match;
      });
    }

    if (productFilter !== "All") {
      result = result.filter((item) => {
        if (!item.productType) {
          console.warn("Missing productType for item:", item);
          return false; // skip undefined
        }

        const itemStatusNorm = item.productType
          .toLowerCase()
          .replace(/[\s-]/g, "");
        const filterStatusNorm = productFilter
          .toLowerCase()
          .replace(/[\s-]/g, "");

        const match = itemStatusNorm === filterStatusNorm;
        if (!match) {
        }
        return match;
      });
    }

    if (saleManFilter !== "All") {
      result = result.filter((item) => {
        if (!item.saleman) {
          console.warn("Missing productType for item:", item);
          return false; // skip undefined
        }

        const itemStatusNorm = item.saleman.toLowerCase().replace(/[\s-]/g, "");
        const filterStatusNorm = saleManFilter
          .toLowerCase()
          .replace(/[\s-]/g, "");

        const match = itemStatusNorm === filterStatusNorm;
        if (!match) {
        }
        return match;
      });
    }

    console.log(result.reduce((acc, curr) => (acc += curr.quantity), 0));
    return result;
  }, [entries, paymentFilter, orderFilter, productFilter, saleManFilter]);

  // const filteredSalesData = filteredData.filter((s) =>
  //   isCustomRangeValid ? isInRange(s.date) : true,
  // );

  const filteredSalesData = filteredData.filter((s) => {
    if (!isCustomRangeValid) return false;

    // Date range / presets filter by the status date
    // (deliveredAt, returnedAt, inProgressAt, underAttempt), falling back to the order date.
    return isInRange(getRelevantDate(s), startDate, endDate, dateFilter);
  }
  );



  // Delete sale
  const handleDelete = async (id) => {
    const target = entries.find((e) => e.id === id);
    let reason = "";
    if (target && (movementsForSaleChange(target, null).length > 0 || IN_PRODUCTION_STATUSES.includes(target.orderStatus))) {
      reason = await promptDialog({ title: "Why are you deleting this sale?", message: "Deleting it changes your stock (a sent order goes back, a printed mug is written off). The reason is saved in Stock History.", placeholder: "For example: customer cancelled after printing", confirmText: "Delete sale" });
      if (!reason) return;
    }
    setEntries((prev) => prev.filter((e) => e.id !== id));
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
    deleteSale({ saleId: id, reason });
  };

  const updateAdInline = (rowId, updated) => {
    setEntries((prev) =>
      prev.map((e) => (e.id === rowId ? { ...e, ...updated } : e)),
    );
  };

  const EditablePlatformCell = ({ sale, updateSaleInline }) => {
    const { updateSale } = useUpdateSaleSimple();
    const [platformStatus, setPlatformStatus] = useState(
      sale.platformStatus || "",
    );
    const [isUpdating, setIsUpdating] = useState(false);

    const PLATFORM_STATUS_OPTIONS = [
      "Shipper Advice",
      "Returned to shipper",
      "Uncollected",
      "Delivery",
      "Out for delivery",
      "en-route",
      "In Transit",
      "At Destination Warehouse",
      "At Origin Warehouse",
    ];

    const handleChange = async (newStatus) => {
      setPlatformStatus(newStatus);
      setIsUpdating(true);

      try {
        await updateSale({
          saleId: sale.id || sale.trackingId,
          platformStatus: newStatus || null,
        });
        updateSaleInline(sale.id, { platformStatus: newStatus }); // update local state
      } catch (err) {
        console.error("Failed to update Platform Status", err);
      } finally {
        setIsUpdating(false);
      }
    };

    // Only editable if orderStatus is "Return"
    const isEditable =
      sale.orderStatus === "Return" ||
      sale.orderStatus === "In-Progress" ||
      sale.orderStatus === "Reattempt-In-Progress" ||
      sale.orderStatus === "Reattempt Returned" ||
      sale.orderStatus === "Declined" ||
      sale.orderStatus === "broken";

    return (
      <div className="flex items-center gap-2">
        <select
          value={platformStatus}
          onChange={(e) => handleChange(e.target.value)}
          className={`px-2 py-1 border rounded text-sm ${isEditable
            ? "bg-white"
            : "bg-gray-100 text-gray-500 cursor-not-allowed"
            }`}
          disabled={!isEditable || isUpdating}
        >
          <option value="">-- Select Platform Status --</option>
          {PLATFORM_STATUS_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
        {isUpdating && (
          <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
        )}
      </div>
    );
  };

  const EditableManagerActionCell = ({ sale, updateSaleInline }) => {
    const { updateSale } = useUpdateSaleSimple();
    const [managerAction, setManagerAction] = useState(
      sale.managerAction || "",
    );
    const [callDate, setCallDate] = useState(
      sale.callDate ? new Date(sale.callDate) : null,
    );
    const [isUpdating, setIsUpdating] = useState(false);

    const MANAGER_ACTION_OPTIONS = [
      "Re attempt",
      "Call No picked",
      "Call Picked",
      "Declined",
      "Rush Delivery",
    ];

    const handleActionChange = async (newAction) => {
      setManagerAction(newAction);

      setIsUpdating(true);

      try {
        await updateSale({
          saleId: sale.id || sale.trackingId,
          managerAction: newAction || null,
        });
        updateSaleInline(sale.id || sale.trackingId, {
          managerAction: newAction,
        });
      } catch (err) {
        console.error("Failed to update Manager Action", err);
      } finally {
        setIsUpdating(false);
      }
    };

    const handleCallDateChange = async (date) => {
      setCallDate(date);
      setIsUpdating(true);

      try {
        await updateSale({
          saleId: sale.id || sale.trackingId,
          callDate: date ? date.toISOString() : null,
        });
        updateSaleInline(sale.id || sale.trackingId, { callDate: date });
      } catch (err) {
        console.error("Failed to update Call Date", err);
      } finally {
        setIsUpdating(false);
      }
    };

    const isEditable =
      sale.orderStatus === "Return" ||
      sale.orderStatus === "In-Progress" ||
      sale.orderStatus === "Reattempt-In-Progress" ||
      sale.orderStatus === "Reattempt Returned" ||
      sale.orderStatus === "Declined" ||
      sale.orderStatus === "broken";

    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <select
            value={managerAction}
            onChange={(e) => handleActionChange(e.target.value)}
            className={`px-2 py-1 border rounded text-sm ${isEditable
              ? "bg-white"
              : "bg-gray-100 text-gray-500 cursor-not-allowed"
              }`}
            disabled={!isEditable || isUpdating}
          >
            <option value="">-- Select Manager Action --</option>
            {MANAGER_ACTION_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          {isUpdating && (
            <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
          )}
        </div>

        {managerAction === "Call No picked" && (
          <div className="flex flex-col mt-1">
            <label className="text-xs font-semibold text-gray-700 ml-1">
              Call Date:
            </label>
            <PkDatePicker
              disabled={!isEditable || isUpdating}
              selected={callDate}
              onChange={handleCallDateChange}
              className="px-2 py-1 border rounded text-sm w-full"
              dateFormat="dd/MM/yyyy"
              placeholderText="Select Call Date"
            />
          </div>
        )}
      </div>
    );
  };

  const EditableProductPlaceCell = ({ sale, updateSaleInline }) => {
    const { updateSale } = useUpdateSaleSimple();
    const [productPlaceStatus, setProductPlaceStatus] = useState(
      sale.productPlaceStatus || "",
    );
    const [productCondition, setProductCondition] = useState(
      sale.productCondition || "",
    );
    const [isUpdating, setIsUpdating] = useState(false);

    // Toggle for showing condition
    const [showCondition, setShowCondition] = useState(false);

    const PRODUCT_PLACE_OPTIONS = [
      "Insta Warehouse",
      "Transit",
      "Ahmed",
      "PostEx Warehouse",
    ];
    const PRODUCT_CONDITION_OPTIONS = ["Fine", "Damaged"];

    const handlePlaceChange = async (newPlace) => {
      setProductPlaceStatus(newPlace);

      // Only show toggle button if Ahmed
      if (newPlace !== "Ahmed") {
        setShowCondition(false);
        setProductCondition(""); // reset condition if switching away
      }

      setIsUpdating(true);
      try {
        await updateSale({
          saleId: sale.id || sale.trackingId,
          productPlaceStatus: newPlace || null,
          productCondition: newPlace === "Ahmed" ? productCondition : null,
        });
        updateSaleInline(sale.id || sale.trackingId, {
          productPlaceStatus: newPlace,
          productCondition: newPlace === "Ahmed" ? productCondition : null,
        });
      } catch (err) {
        console.error("Failed to update Product Place", err);
      } finally {
        setIsUpdating(false);
      }
    };

    const handleConditionChange = async (newCondition) => {
      setProductCondition(newCondition);
      setIsUpdating(true);

      try {
        await updateSale({
          saleId: sale.id || sale.trackingId,
          productCondition: newCondition || null,
        });
        updateSaleInline(sale.id || sale.trackingId, {
          productCondition: newCondition,
        });
      } catch (err) {
        console.error("Failed to update Product Condition", err);
      } finally {
        setIsUpdating(false);
      }
    };

    // Editable only if orderStatus is Return
    const isEditable =
      sale.orderStatus === "Return" ||
      sale.orderStatus === "Reattempt Returned" ||
      sale.orderStatus === "Declined" ||
      sale.orderStatus === "broken";

    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <select
            value={productPlaceStatus}
            onChange={(e) => handlePlaceChange(e.target.value)}
            className={`px-2 py-1 border rounded text-sm ${isEditable
              ? "bg-white"
              : "bg-gray-100 text-gray-500 cursor-not-allowed"
              }`}
            disabled={!isEditable || isUpdating}
          >
            <option value="">-- Select Product Place --</option>
            {PRODUCT_PLACE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === "Ahmed" ? "Creative ghar Warehouse" : opt}
              </option>
            ))}
          </select>

          {/* Show toggle only if Ahmed */}
          {productPlaceStatus === "Ahmed" && (
            <button
              type="button"
              onClick={() => setShowCondition((prev) => !prev)}
              className="p-1 text-gray-500 hover:text-gray-800"
              title="Toggle Product Condition"
            >
              <ChevronDown
                size={16}
                className={`transition-transform ${showCondition ? "rotate-180" : "rotate-0"
                  }`}
              />
            </button>
          )}

          {isUpdating && (
            <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
          )}
        </div>

        {showCondition && (
          <div className="flex flex-col mt-1">
            <label className="text-xs font-semibold text-gray-700 ml-1">
              Thermocol Condition:
            </label>
            <select
              value={productCondition}
              onChange={(e) => handleConditionChange(e.target.value)}
              className="px-2 py-1 border rounded text-sm w-full bg-white text-slate-900"
              disabled={!isEditable || isUpdating}
            >
              <option value="">-- Product Condition --</option>
              {PRODUCT_CONDITION_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    );
  };

  const [pendingStatus, setPendingStatus] = useState(null); // new

  const OrderStatusCell = ({ row, updateSaleInline, rowUpdating }) => {

    const DELIVERED_STATUSES = [
      "Delivered",
      "Reattempt-Delivered"
    ];

    const RETURN_STATUSES = [
      "Return",
      "Reattempt Returned",
      "Declined",
      "broken"
    ];

    const INPROGRESS_STATUSES = [
      "In-Progress",
      "Reattempt-In-Progress"
    ];

    const underAttemptStatuses = [
      "order-confirm",
      "design-done",
      "Pasting",
      "Packed",
      "Pasted",
      "Printed",
    ];

    const { updateSale } = useUpdateSaleSimple();
    const rowId = row.id || row.trackingId;

    const [localStatus, setLocalStatus] = useState(row.orderStatus || "");
    const [isUpdating, setIsUpdating] = useState(false);

    const STATUS_OPTIONS = [
      "order-confirm",
      "design-done",
      "Printed",
      "Pasted",
      "Packed",
      "In-Progress",
      "Return",
      "Delivered",
      "Reattempt-In-Progress",
      "Reattempt Returned",
      "Reattempt-Delivered",
      "Declined",
      "broken"
    ];

    // ✅ STATUS PRIORITY (index = priority)
    const STATUS_PRIORITY = {
      "order-confirm": 0,
      "design-done": 1,
      Printed: 2,
      Pasted: 3,
      Packed: 4,
      "In-Progress": 5,
      Return: 6,
      Delivered: 7,
      "Reattempt-In-Progress": 8,
      "Reattempt Returned": 9,
      "Reattempt-Delivered": 10,
      Declined: 11,
      broken: 12
    };

    // keep local state in sync
    useEffect(() => {
      setLocalStatus(row.orderStatus || "");
    }, [row.orderStatus]);

    const handleChange = async (newStatus) => {

      const now = new Date()

      const updatePayload = {
        orderStatus: newStatus
      }

      const historyEntry = {
        status: newStatus,
        date: now
      };


      updatePayload.statusHistory = [
        ...(row.statusHistory || []),
        historyEntry
      ];

      const currentStatus = row.orderStatus;

      // 🔒 BLOCK BACKWARD STATUS CHANGE
      if (
        currentStatus &&
        STATUS_PRIORITY[newStatus] < STATUS_PRIORITY[currentStatus]
      ) {
        alert(
          `You cannot change status from "${currentStatus}" back to "${newStatus}".`,
        );
        return;
      }

      // 🔒 REQUIRE IMAGE BEFORE DESIGN DONE
      if (
        newStatus === "design-done" &&
        (!row?.packedImageLinks || row?.packedImageLinks.length === 0)
      ) {
        setPendingStatus(newStatus);
        setCurrentRowForUpload(row);
        setIsUploadModalOpen(true);
        return;
      }

      if (DELIVERED_STATUSES.includes(newStatus)) {
        updatePayload.deliveredAt = now;
      }

      if (RETURN_STATUSES.includes(newStatus)) {
        updatePayload.returnedAt = now;
      }

      if (INPROGRESS_STATUSES.includes(newStatus)) {
        updatePayload.inProgressAt = now;
      }

      if (underAttemptStatuses.includes(newStatus)) {
        updatePayload.underAttempt = now;
      }

      if (DELIVERED_STATUSES.includes(newStatus)) {
        const early = deliveredBeforeOrderMessage(row.date, now);
        if (early && !(await confirmDialog({ title: "Delivered before it was ordered", message: early, confirmText: "Save anyway" }))) return;
      }

      // sending more than we have: warn, but allow
      if (!DISPATCH_STATUSES.includes(currentStatus) && DISPATCH_STATUSES.includes(newStatus)) {
        const over = await oversellMessage({ product: row.productType, qty: row.quantity, kind: "send" });
        if (over && !(await confirmDialog({ title: over.title, message: over.message, confirmText: "Continue anyway" }))) return;
      }

      setLocalStatus(newStatus);
      setIsUpdating(true);

      try {
        console.log({
          saleId: rowId,
          ...updatePayload
        })
        // await updateSale({
        //   saleId: rowId,
        //   orderStatus: newStatus,
        // });
        await updateSale({
          saleId: rowId,
          ...updatePayload
        });

        // updateSaleInline(rowId, { orderStatus: newStatus });
        updateSaleInline(rowId, updatePayload);
      } catch (err) {
        console.error("Failed to update Order Status", err);
        setLocalStatus(currentStatus); // rollback
      } finally {
        setIsUpdating(false);
      }
    };

    return (
      <div className="space-y-1">
        <div className="flex items-center gap-1">
          <select
            value={localStatus}
            onChange={(e) => handleChange(e.target.value)}
            className="px-2 py-1 border rounded text-sm"
            disabled={rowUpdating?.[rowId] || isUpdating}
          >
            <option value="">-- Select Status --</option>

            {STATUS_OPTIONS.map((status) => {
              const disabled =
                row.orderStatus &&
                STATUS_PRIORITY[status] < STATUS_PRIORITY[row.orderStatus];

              return (
                <option key={status} value={status} disabled={disabled}>
                  {status === "order-confirm"
                    ? "Order Confirmed"
                    : status === "design-done"
                      ? "Design Done"
                      : status === "Reattempt Returned"
                        ? "Reattempt Return" :
                        status === "Declined" ?
                          "Reattempt Declined" :
                          status === "broken" ? "Reattempt Broken"
                            : status}
                </option>
              );
            })}
          </select>

          {isUpdating && (
            <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
          )}
        </div>
      </div>
    );
  };

  // Editable Damage Cost Cell using DamageCostInput
  const EditableDamageCell = ({ sale, updateSaleInline, rowUpdating }) => {
    const { updateSale } = useUpdateSaleSimple(); // <-- needed to update Firebase

    const isEditable = [
      "Reattempt-In-Progress",
      "Reattempt-Delivered",
    ].includes(sale.orderStatus);

    const handleChange = async (val) => {
      updateSaleInline(sale.id, { damageCost: val }); // update local UI immediately
      try {
        await updateSale({
          saleId: sale.id,
          damageCost: val !== "" && val !== undefined ? Number(val) : null,
        });
        // optional: re-sync inline state after successful save
        updateSaleInline(sale.id, {
          damageCost: val !== "" && val !== undefined ? Number(val) : null,
        });
      } catch (err) {
        console.error("Failed to update Damage Cost", err);
      }
    };

    if (!isEditable) return <span className="text-gray-400 italic">-</span>;

    return (
      <div className="flex flex-col">
        <p className="ml-2 mb-1 text-xs font-semibold">Reattempt Cost (Rs.):</p>
        <DamageCostInput
          rowId={sale.id || sale.trackingId}
          value={sale.damageCost || ""}
          onChange={handleChange}
          disabled={rowUpdating?.[sale.id || sale.trackingId]}
        />
      </div>
    );
  };

  const columns = [
    {
      label: "Date",
      key: "date",
      sort: true,
      render: (val) => {
        if (!val)
          return <span className="text-slate-400 italic text-xs">No Date</span>;
        return (
          <span className="flex items-center gap-2 text-xs text-slate-600 font-bold whitespace-nowrap">
            <CalendarIcon size={12} className="opacity-60" />
            {formatPkDate(val)}
          </span>
        );
      },
    },
    { label: "Order ID", key: "orderId" },
    { label: "Customer", key: "customerName" },
    { label: "Product Type", key: "productType" },
    { label: "Quantity", key: "quantity", align: "center" },
    {
      label: "Total Amount",
      key: "totalAmount",
      align: "right",
      render: (val) => (
        <span className="font-bold text-slate-800 whitespace-nowrap">
          Rs. {Number(val).toLocaleString()}
        </span>
      ),
    },
    {
      label: "Order Status",
      key: "orderStatus",
      render: (_, row) => {
        return (
          <OrderStatusCell
            row={row}
            updateSaleInline={(id, updated) =>
              setEntries((prev) =>
                prev.map((e) => (e.id === id ? { ...e, ...updated } : e)),
              )
            }
            rowUpdating={rowUpdating}
          />
        );
      },
    },

    {
      label: "Latest Event Update Date", key: "latestEventDate", render: (_, row) => (
        <StateShower sale={row} updateSaleInline={updateAdInline} />
      ),
    },
    {
      label: "Platform Status",
      key: "platformStatus",
      render: (_, row) => (
        <EditablePlatformCell sale={row} updateSaleInline={updateAdInline} />
      ),
    },



    {
      label: "Manager Action",
      key: "managerAction",
      render: (_, row) => (
        <EditableManagerActionCell
          sale={row}
          updateSaleInline={updateAdInline}
        />
      ),
    },

    {
      label: "Product Place",
      key: "productPlaceStatus",
      render: (_, row) => (
        <EditableProductPlaceCell
          sale={row}
          updateSaleInline={updateAdInline}
        />
      ),
    },

    {
      label: "Reattempt Cost",
      key: "damageCost",
      render: (_, row) => (
        <EditableDamageCell
          sale={row}
          updateSaleInline={(id, updated) => {
            // update local state immediately
            setEntries((prev) =>
              prev.map((e) => (e.id === id ? { ...e, ...updated } : e)),
            );
          }}
          rowUpdating={rowUpdating}
        />
      ),
    },

    {
      label: "Ad",
      key: "ad_id",
      render: (_, row) => (
        <EditableAdCell sale={row} updateSaleInline={updateAdInline} />
      ),
    },

    {
      label: "Payment Status",
      key: "paymentStatus",
      render: (val, row) => (
        <span className="inline-flex flex-wrap items-center gap-1">
          <span>{val}</span>
          {Number(row.advance) > 0 && (
            <span className="rounded-full bg-amber-100 text-amber-700 px-2 py-0.5 text-[10px] font-bold whitespace-nowrap" title={`Customer paid Rs ${Number(row.advance).toLocaleString()} up front`}>
              Advance paid
            </span>
          )}
        </span>
      ),
    },


    { label: "Platform", key: "platform" },

    {
      label: "Actions",
      key: "actions",
      align: "right",
      render: (_, row) => (
        <div className="flex flex-wrap gap-2 justify-end">
          {/* {row?.platform !== "daraz" && (
            <button
              onClick={() => {
                setSelectedEntry(row);
                setCopy(() => setCopy(row.id));
                const message = `Aoa
          Apka order number: ${selectedEntry.orderId} against tracking number: ${selectedEntry.trackingId} confirm hogya hai 
Tracking link: https://postex.pk/tracking
Thank you for booking your order.`;
                navigator.clipboard.writeText(message);
              }}
              className="p-2 text-blue-600 hover:text-blue-800 rounded-lg"
              title="Copy Message"
            >
              {copy === row.id ? <CopyCheck size={16} /> : <Copy size={16} />}
            </button>
          )} */}
          {row?.platform !== "daraz" && (
            <button
              onClick={() => {
                setSelectedEntry(row); // still fine for UI purposes
                setCopy(row.id); // just set copy state

                //                 const message = `Aoa
                // Apka order number:   ${row.orderId} against tracking number: ${row.trackingId} confirm hogya hai
                // Tracking link: https://postex.pk/tracking
                // Thank you for booking your order.
                // Regards,
                // Creative gher`;

                //                 const message = `Aoa Apka order number:   ${row.orderId} against tracking number: ${row.trackingId} confirm hogya hai
                //  Tracking link: https://postex.pk/tracking
                //  Thank you for booking your order.
                //  Regards,
                //  Creative ghar Team`;

                const message = `Aoa Apka order number: ${row.orderId} against tracking number: ${row.trackingId} confirm hogya hai
Tracking link: https://postex.pk/tracking
Thank you for booking your order.
Regards,
Creative Ghar Team`;

                navigator.clipboard
                  .writeText(message.trim())
                  .then(() => console.log("Copied!"))
                  .catch((err) => console.error("Failed to copy text: ", err));
              }}
              className="p-2 text-blue-600 hover:text-blue-800 rounded-lg"
              title="Copy Message"
            >
              {copy === row.id ? <CopyCheck size={16} /> : <Copy size={16} />}
            </button>
          )}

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
          <button
            onClick={() => {
              setSelectedEntry(row);
              setOpenDel(true);
            }}
            className="p-2 text-red-600 hover:text-red-800 rounded-lg"
            title="Delete Sale"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  const dataWithId = filteredSalesData.map((row) => ({
    ...row,
    id: row.id || row.trackingId,
  }));

  const { updateSale } = useUpdateSaleSimple();

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 min-h-screen bg-slate-50">
      {/* Top Bar */}
      <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <Link
          to="/addSales"
          className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-xl text-white font-bold w-full sm:w-auto text-center"
        >
          Add Sales
        </Link>

        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <div className="flex flex-col">
            <p className="text-slate-600 mb-2 ml-2">Payment Status:</p>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 w-full sm:w-auto"
            >
              <option value="All">All Status</option>
              {PAYMENT_STATUS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col">
            <p className="text-slate-600 mb-2 ml-2">Order Status:</p>
            <select
              value={orderFilter}
              onChange={(e) => setOrderFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 w-full sm:w-auto"
            >
              <option value="All">All Order </option>
              {ORDER_STATUS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col">
            <p className="text-slate-600 mb-2 ml-2">Products Types:</p>
            <select
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 w-full sm:w-auto"
            >
              <option value="All">All Products </option>
              {PRODUCTS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col">
            <p className="text-slate-600 mb-2 ml-2">Salemans:</p>
            <select
              value={saleManFilter}
              onChange={(e) => setSalemanFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 w-full sm:w-auto"
            >
              <option value="All">All Salesman </option>
              {SALESMANS.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div>
        <div className="flex gap-3 mb-10 flex-wrap items-center ">
          {DATE_FILTERS.map(({ key: f, label }) => (
            <button
              key={f}
              onClick={() => {
                setDateFilter(f);
                // setCustomRange({ start: "", end: "" });
                setCustomRange([null, null]);
              }}
              className={`px-4 py-2 rounded border font-medium ${dateFilter === f && !startDate
                ? "bg-black text-white"
                : "bg-gray-100 text-gray-800"
                }`}
            >
              {label}
            </button>
          ))}

          <div className="flex gap-3 items-center ml-4 flex-wrap">
            <DatePicker
              selectsRange
              startDate={startDate}
              endDate={endDate}
              onChange={(update) => setCustomRange(update)}
              isClearable
              placeholderText="Select date range"
              className="border rounded px-3 py-1 bg-white text-black"
              dateFormat="yyyy-MM-dd"
            />

            {startDate && endDate && (
              <span className="text-sm text-gray-700">
                {formatPkDate(pickerDayStart(startDate))} →{" "}
                {formatPkDate(pickerDayStart(endDate))}
              </span>
            )}
          </div>
        </div>

        {!isCustomRangeValid && (
          <div className="text-red-500 mb-2 font-medium">
            Invalid date range! "From" date cannot be after "To" date.
          </div>
        )}
      </div>
      {/* Toast */}
      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-[200] bg-white text-slate-800 border border-slate-200 px-6 py-3 rounded-full text-xs font-bold shadow-xl flex items-center gap-2"
          >
            <CheckCircle2 size={16} className="text-emerald-500" />
            Sale Deleted
          </motion.div>
        )}
      </AnimatePresence>
      {/* Loading */}
      {(isLoading || isDeleting) && entries.length === 0 ? (
        <div className="w-full h-80 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
            Loading Sales Data...
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <EditableSmartTable
            columns={columns}
            data={dataWithId}
            searchKey={"customerName"}
            searchKeys={["customerName", "orderId"]}
            filterKey={"platform"}
            filterOptions={PLATFORMS}
            filterName="All Platforms"
            showSerialNumber
            enablePagination
            pageSize={20}
          />
        </div>
      )}
      {/* Detail Modal */}
      <BaseModal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        title="Sale Details"
      >
        <SalesDetailModal
          onClose={() => setIsDetailOpen(false)}
          sale={selectedEntry}
        />
      </BaseModal>

      <MultiImageUploadModal
        isOpen={isUploadModalOpen}
        onClose={async () => {
          if (currentRowForUpload && pendingStatus) {
            try {
              await updateSale({
                saleId: currentRowForUpload.id,
                orderStatus: pendingStatus,
              });

              setEntries((prev) =>
                prev.map((e) =>
                  e.id === currentRowForUpload.id
                    ? { ...e, orderStatus: pendingStatus }
                    : e,
                ),
              );
            } catch (err) {
              console.error("Failed to update status on modal close", err);
            }
          }

          setIsUploadModalOpen(false);
          setCurrentRowForUpload(null);
          setPendingStatus(null);
        }}
        title="Upload Packed Images"
        maxImages={currentRowForUpload?.quantity || 1}
        // onUpload={async (links) => {
        //   if (!currentRowForUpload) return;

        //   try {
        //     await updateSale({
        //       saleId: currentRowForUpload.id,
        //       packedImageLinks: links, // 👈 ARRAY
        //       orderStatus: "packed",
        //     });

        //     setEntries((prev) =>
        //       prev.map((e) =>
        //         e.id === currentRowForUpload.id
        //           ? {
        //               ...e,
        //               packedImageLinks: links,
        //               orderStatus: "packed",
        //             }
        //           : e
        //       )
        //     );
        //   } catch (err) {
        //     console.error("Failed to save image links", err);
        //   } finally {
        //     setIsUploadModalOpen(false);
        //     setCurrentRowForUpload(null);
        //   }
        // }}
        // onUpload={}
        onUpload={async (links) => {
          if (!currentRowForUpload) return;

          try {
            await updateSale({
              saleId: currentRowForUpload.id,
              packedImageLinks: links,
              orderStatus: pendingStatus || "design-done", // commit pending status
            });

            setEntries((prev) =>
              prev.map((e) =>
                e.id === currentRowForUpload.id
                  ? {
                    ...e,
                    packedImageLinks: links,
                    orderStatus: pendingStatus || "design-done",
                  }
                  : e,
              ),
            );
          } catch (err) {
            console.error("Failed to save image links", err);
          } finally {
            setIsUploadModalOpen(false);
            setCurrentRowForUpload(null);
            setPendingStatus(null); // clear pending
          }
        }}
      />

      <DeleteConfirmModal
        isOpen={openDel}
        onClose={() => setOpenDel(false)}
        onConfirm={() => {
          handleDelete(selectedEntry.id);
          setOpenDel(false);
        }}
        isDeleting={isDeleting}
        title="Delete Sale"
        description="This sale record will be permanently deleted."
      />
    </div>
  );
};
