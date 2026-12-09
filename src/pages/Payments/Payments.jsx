import { formatPkDate } from "../../utils/pkTime";
import { useState, useEffect, useMemo, useCallback } from "react";
import { CheckCircle2, Loader2, Pencil, Trash2 } from "lucide-react";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";

import { usePayments } from "../../hooks/Payments/usePayments";
import { useSales } from "../../hooks/Sales/useSales";
import { useUpdatePayments } from "../../hooks/Payments/useUpdatePayments";
import { SmartTable } from "../../components/Table/Table";
import { BaseModal } from "../../components/Modal/BaseModal";
import PaymentsModal from "./components/Modal/PaymentModal";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import useDelPayments from "../../hooks/Payments/useDelPayments";
import { DeleteConfirmModal } from "../sales/components/DeleteConfirm";
import AdvancePending from "./components/AdvancePending";

export default function Payments() {
  const { Payments: paymentsData, isLoading } = usePayments();
  const { Sales, isLoading: isSaling } = useSales();
  const { updatePayment, isLoading: isUpdating } = useUpdatePayments();
  const { deletePayments, isLoading: isDeleting } = useDelPayments();
  const [openDel, setOpenDel] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState(null);

  const [entries, setEntries] = useState([]);
  const [entriesWithReceivable, setEntriesWithReceivable] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [showToast, setShowToast] = useState(false);
  const [expandedRows, setExpandedRows] = useState({});
  const [tab, setTab] = useState("payments");


  const isInitialLoading = isLoading || isSaling;

  // Sync payments
  useEffect(() => {
    if (paymentsData) setEntries(paymentsData);

    // Add globally
    window.getFaultySales = function () {
      if (typeof window.getPaymentForOrder !== "function")
        return "getPaymentForOrder function not found";

      if (!Array.isArray(Sales)) return "Sales data missing";

      const faulty = Sales.filter(sale => {
        const result = window.getPaymentForOrder(sale.orderId);
        return result === "No payment found for this sale";
      });

      return faulty.length ? faulty : "No faulty sales found";
    };
    window.getPaymentForOrder = function (orderIdInput) {
      if (!orderIdInput) return "Please provide an orderId";

      // Normalize input as string
      const orderIdStr = String(orderIdInput).trim();

      // Find the sale with this orderId (convert both to string to be safe)
      const sale = Sales?.find(s => String(s.orderId).trim() === orderIdStr);
      if (!sale) return "No sale found with this orderId";

      const saleId = String(sale.id).trim();

      // Find the payment that includes this sale ID in its orderIds
      const payment = paymentsData?.find(p =>
        Array.isArray(p.orderIds) &&
        p.orderIds.some(id => String(id).trim() === saleId)
      );

      if (!payment) return "No payment found for this sale";

      return payment.id; // Payment ID
    };
    window.getPaymentForOrderSales = function (orderIdInput) {
      if (!orderIdInput) return "Please provide an orderId";

      // Normalize input as string
      const orderIdStr = String(orderIdInput).trim();

      // Find the sale with this orderId (convert both to string to be safe)
      const sale = Sales?.find(s => String(s.orderId).trim() === orderIdStr);
      if (!sale) return "No sale found with this orderId";

      const saleId = String(sale.id).trim();

      // Find the payment that includes this sale ID in its orderIds
      const payment = paymentsData?.find(p =>
        Array.isArray(p.orderIds) &&
        p.orderIds.some(id => String(id).trim() === saleId)
      );

      if (!payment) return "No payment found for this sale";

      return payment.id; // Payment ID
    };
    window.getUnlinkedReceivedSales = function () {
      if (!Array.isArray(Sales) || !Array.isArray(paymentsData)) return "Sales or Payments data missing";

      const result = [];

      Sales?.forEach(sale => {
        if (String(sale.paymentStatus).trim() === "Received") {
          const saleId = String(sale.id).trim();

          const paymentFound = paymentsData.some(p =>
            Array.isArray(p.orderIds) &&
            p.orderIds.some(id => String(id).trim() === saleId)
          );

          if (!paymentFound) {
            result.push({
              saleId: sale.id,
              orderId: sale.orderId,
              customerName: sale.customerName
            });
          }
        }
      });

      if (result.length === 0) return "All Received sales are linked to payments";

      return result;
    };

    const paidSaleIds = new Set();
    paymentsData?.forEach(payment => {
      payment.orderIds.forEach(orderId => paidSaleIds.add(orderId));
    });

    // Step 2: Filter sales that are 'received' but not in any payment
    const unpaidReceivedSales = Sales?.filter(
      sale => sale.status === "received" && !paidSaleIds.has(sale.id)
    );

    console.log("unpaidReceivedSales");
    console.log(unpaidReceivedSales);


  }, [paymentsData]);

  // Incrementally compute paymentsToBeReceived
  useEffect(() => {
    if (!entries || entries.length === 0) {
      setEntriesWithReceivable([]);
      return;
    }

    // Initialize table with placeholder
    setEntriesWithReceivable(
      entries.map((e) => ({ ...e, paymentsToBeReceived: null }))
    );

    entries.forEach(async (payment) => {
      if (!Array.isArray(payment.orderIds) || payment.orderIds.length === 0) {
        setEntriesWithReceivable((prev) =>
          prev.map((p) =>
            p.id === payment.id ? { ...p, paymentsToBeReceived: 0 } : p
          )
        );
        return;
      }

      const amounts = await Promise.all(
        payment.orderIds.map(async (saleId) => {
          const saleRef = doc(db, "sales", saleId);
          const saleSnap = await getDoc(saleRef);
          if (!saleSnap.exists()) return 0;
          return saleSnap.data()?.paymentToReceive || 0;
        })
      );

      const totalReceivable = amounts.reduce((sum, val) => sum + val, 0);

      setEntriesWithReceivable((prev) =>
        prev.map((p) =>
          p.id === payment.id
            ? { ...p, paymentsToBeReceived: totalReceivable }
            : p
        )
      );
    });
  }, [entries]);

  const formatDate = (timestamp) => formatPkDate(timestamp);

  const handleSave = async (data) => {
    try {
      if (editingEntry?.id) {
        await updatePayment({
          paymentId: editingEntry.id,
          updatedData: { ...data, amount: Number(data.amount) },
          previousOrderIds: editingEntry.orderIds || [],
        });

        setEntries((prev) =>
          prev.map((e) =>
            e.id === editingEntry.id
              ? { ...e, ...data, amount: Number(data.amount) }
              : e
          )
        );
      } else {
        const newPayment = {
          ...data,
          id: Date.now().toString(),
          amount: Number(data.amount),
        };
        setEntries((prev) => [newPayment, ...prev]);

        if (newPayment.orderIds?.length > 0) {
          newPayment.orderIds.forEach(async (id) => {
            const saleRef = doc(db, "sales", id);
            await updateDoc(saleRef, { paymentStatus: "Received" });
          });
        }
      }

      closeModal();
    } catch (err) {
      console.error("Error saving payment:", err);
    }
  };

  const handleDelete = useCallback(
    (id) => {
      setEntries((prev) => prev.filter((e) => e.id !== id));
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
      deletePayments(id);
      // deleteMarketing(id);
    },
    [deletePayments]
  );

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingEntry(null);
  };

  const columns = useMemo(
    () => [
      {
        label: "Date",
        key: "date",
        sort: true,
        render: (val) => formatDate(val),
      },
      { label: "Source", key: "source" },

      {
        label: "Amount",
        key: "amount",
        render: (val) => (
          <span className="font-bold">Rs. {Number(val).toLocaleString()}</span>
        ),
      },
      {
        label: "Payments to be received",
        key: "paymentsToBeReceived",
        render: (val) =>
          val === null ? (
            <span className="text-gray-400 animate-pulse">Calculating...</span>
          ) : (
            <span className="font-semibold text-green-400">
              Rs. {Number(val || 0).toLocaleString()}
            </span>
          ),
      },
      {
        label: "Payment's Comments",
        key: "comments",
        render: (val) => (
          <span className="font-bold">
            {val}</span>
        ),
      },
      {
        label: "Order IDs",
        key: "orderIds",
        render: (_, row) => {
          if (!Array.isArray(row.orderIds) || row.orderIds.length === 0)
            return "-";

          const orderNumbers = row.orderIds.map((docId) => {
            const sale = Sales.find((s) => s.id === docId);
            return sale ? sale.orderId : docId;
          });


          const toggleRow = (rowId) => {
            setExpandedRows((prev) => ({
              ...prev,
              [rowId]: !prev[rowId],
            }));
          };

          return (
            // <div className="flex flex-wrap gap-1">
            //   {orderNumbers.map((id, idx) => (
            //     <span
            //       key={idx}
            //       className=" !text-black px-2 py-0.5 rounded-full text-xs"
            //     >
            //       {id}
            //     </span>
            //   ))}
            // </div>
            <div className="flex flex-wrap gap-1 items-center">
              {(expandedRows[row.id] ? orderNumbers : orderNumbers.slice(0, 3)).map(
                (id, idx) => (
                  <span
                    key={idx}
                    className="text-black bg-gray-100 px-2 py-0.5 rounded-full text-xs"
                  >
                    {id}
                  </span>
                )
              )}

              {/* Show expand button ONLY if more than 3 */}
              {orderNumbers.length > 3 && (
                <button
                  onClick={() => toggleRow(row.id)}
                  className="text-xs text-blue-600 hover:text-blue-800 font-medium ml-1"
                >
                  {expandedRows[row.id]
                    ? "Show less"
                    : `+${orderNumbers.length - 3} more`}
                </button>
              )}
            </div>
          );
        },
      },
      {
        label: "Actions",
        key: "id",
        align: "right",
        render: (_, row) => (
          <div className="flex flex-wrap gap-2 justify-end">
            <button
              onClick={() => {
                setEditingEntry(row);
                setIsModalOpen(true);
              }}
              className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
            >
              <Pencil size={14} />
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
    ],
    [Sales, expandedRows]
  );

  if (isInitialLoading) return <FullPageLoader />;

  return (
    <div className="max-w-6xl mx-auto p-8 min-h-screen text-white">
      <div className="mb-4 flex gap-2">
        {[["payments", "Payments"], ["advance", "Advance orders (balance not received)"]].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-xl text-sm font-bold ${tab === id ? "bg-blue-500 text-white" : "bg-slate-200 text-slate-700"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "advance" && <AdvancePending Sales={Sales} />}

      <div className={`mb-4 flex justify-between items-center ${tab === "advance" ? "hidden" : ""}`}>
        <Link to="/addPayments">
          <button className="bg-blue-400 px-4 py-2 rounded-xl text-white font-bold">
            Add Payment
          </button>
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
            <CheckCircle2 size={16} className="text-emerald-400" /> Entry
            Updated
          </motion.div>
        )}
      </AnimatePresence>

      {tab === "advance" ? null : (isLoading || isSaling || isUpdating || isDeleting) &&
        entriesWithReceivable.length === 0 ? (
        <div className="w-full h-80 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
            Loading Payments...
          </p>
        </div>
      ) : (
        <SmartTable
          columns={columns}
          data={entriesWithReceivable}
          filterOptions={[
            "insta",
            "jazzcash",
            "Daraz",
            "easypaisa",
            "PostEx",
            "PK-Dex"
          ]}
          filterKey={"source"}

          isLoading={isLoading || isSaling || isUpdating}
        />
      )}

      <BaseModal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingEntry ? "Edit Payment" : "Add Payment"}
      >
        <PaymentsModal
          isOpen={true}
          onClose={closeModal}
          onSave={handleSave}
          editData={editingEntry}
          isLoading={isUpdating}
          Sales={Sales}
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
        title="Delete Sale"
        description="This sale record will be permanently deleted."
      />
    </div>
  );
}

const FullPageLoader = () => (
  <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-white">
    <Loader2 className="h-10 w-10 animate-spin text-slate-700" />
    <p className="text-xs font-black tracking-widest text-slate-500 uppercase">
      Loading Payments
    </p>
  </div>
);
