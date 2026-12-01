import { useMemo, useState } from "react";
import { calculateSalesValues } from "../sales/AddSales/utils/calculateSalesValues";
import { transformCostingData } from "../sales/utils/transformCosting";
import { useInventory } from "../../hooks/Inventory/useInventory";
import { useSales } from "../../hooks/Sales/useSales";
import { useUpdateSales } from "../../hooks/Sales/useUpdateSales";
import { BaseModal } from "../../components/Modal/BaseModal";

import { collection, getDocs, updateDoc, Timestamp } from "firebase/firestore";
import { db } from "../../firebase/firebase";

/* --------------------------------------------------
   CONFIG
-------------------------------------------------- */
const REQUIRED_FIELDS = [
  "id",
  "quantity",
  "salesPrice",
  "productType",
  "orderStatus",
  "date",
];
const COMPARISON_FIELDS = [
  "productCost",
  "netProfit",
  "totalAmount",
  "paymentToReceive",
];
const FLOAT_TOLERANCE = 0.01;

/* --------------------------------------------------
   HELPERS
-------------------------------------------------- */
const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

const validateSaleFields = (sale) => {
  const issues = [];
  REQUIRED_FIELDS.forEach((field) => {
    if (
      sale[field] === undefined ||
      sale[field] === null ||
      sale[field] === ""
    ) {
      issues.push({
        type: "error",
        message: `Missing required field: ${field}`,
      });
    }
  });
  if (sale.quantity <= 0)
    issues.push({ type: "error", message: "Invalid quantity (<= 0)" });
  if (!sale.date?.seconds)
    issues.push({ type: "error", message: "Invalid or missing sale date" });
  return issues;
};

const safelyRecalculateSale = (sale, COSTING_CONFIG) => {
  try {
    const recalculated = calculateSalesValues({
      ...sale,
      quantity: Number(sale.quantity) || 0,
      salesPrice: Number(sale.salesPrice) || 0,
      COSTING_CONFIG,
    });
    console.log(sale)
    if (sale.saleId === "TwmAfZkYRYiNpeZF3p5t") {
      console.log("jcnjcvnfc");
      console.log(COSTING_CONFIG)
      console.log(recalculated);
    }
    return {
      ...recalculated,
      __breakdown: {
        quantity: Number(sale.quantity) || 0,
        salesPrice: Number(sale.salesPrice) || 0,
        productCost: recalculated.productCost,
        designCost: recalculated.designCost,
        totalAmount: recalculated.totalAmount,
        paymentToReceive: recalculated.paymentToReceive,
        netProfit: recalculated.netProfit,
      },
    };
  } catch (err) {
    return { __error: true, message: err.message || "Calculation failed" };
  }
};

const compareValues = (sale, recalculated) => {
  const results = [];
  COMPARISON_FIELDS.forEach((field) => {
    const calculatedValue = recalculated[field];
    if (typeof calculatedValue !== "number" || isNaN(calculatedValue)) {
      results.push({
        type: "error",
        message: `${field} calculated as NaN!`,
        calculation: recalculated.__breakdown?.[field],
      });
      return;
    }
    const stored = round2(Number(sale[field]) || 0);
    const calculated = round2(calculatedValue);
    const diff = Math.abs(stored - calculated);

    if (diff === 0) return;
    results.push({
      type: diff <= FLOAT_TOLERANCE ? "warning" : "error",
      message:
        diff <= FLOAT_TOLERANCE
          ? `${field} minor float diff (stored: ${stored}, calculated: ${calculated})`
          : `${field} mismatch (stored: ${stored}, calculated: ${calculated})`,
      calculation: recalculated.__breakdown?.[field],
    });
  });
  return results;
};

/* --------------------------------------------------
   COMPONENT
-------------------------------------------------- */
const SalesRepairPage = () => {
  const { Inventory } = useInventory();
  const { Sales, isLoading, refetch: refetchSales } = useSales();
  const { updateSales } = useUpdateSales();

  const [auditResults, setAuditResults] = useState([]);
  const [dryRunData, setDryRunData] = useState([]);
  const [activeTab, setActiveTab] = useState("errors");
  const [isProcessing, setIsProcessing] = useState(false);
  const [expandedRows, setExpandedRows] = useState({});
  const [confirmBox, setConfirmBox] = useState(null); // popup before any "Fix" writes data

  /* --------------------------------------------------
     COSTING CONFIG
  -------------------------------------------------- */
  const COSTING_CONFIG = useMemo(() => {
    if (!Inventory?.length) return [];
    return transformCostingData(
      Inventory.map((item) => ({
        id: item.id,
        product: item.itemName,
        cost: item.unitCost,
        effectiveFrom: item.date,
        createdAt: item.createdAt,
      }))
    );
  }, [Inventory]);

  /* --------------------------------------------------
     FAULTY SALES
  -------------------------------------------------- */
  const faultySales = useMemo(() => {
    if (!Array.isArray(Sales)) return [];
    return Sales.filter(
      (s) => s.productCost === 0 && s.quantity > 0 && s.productType
    );
  }, [Sales]);

  /* --------------------------------------------------
     BACKUP EXPORT
  -------------------------------------------------- */
  const handleBackupExport = () => {
    if (!Sales?.length) return alert("Sales not loaded");
    const cleanSales = Sales.map((sale) => {
      const cleaned = {};
      Object.entries(sale).forEach(([k, v]) => {
        if (v?.seconds) cleaned[k] = new Date(v.seconds * 1000).toISOString();
        else if (v instanceof Date) cleaned[k] = v.toISOString();
        else if (v !== undefined && typeof v !== "function") cleaned[k] = v;
      });
      return cleaned;
    });

    const blob = new Blob(
      [
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            totalSales: cleanSales.length,
            faultySalesCount: faultySales.length,
            data: cleanSales,
          },
          null,
          2
        ),
      ],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sales-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  /* --------------------------------------------------
     AUDIT
  -------------------------------------------------- */
  const handleAuditSales = () => {
    if (!COSTING_CONFIG.length) return alert("Costing config missing");
    const results = [];

    Sales.forEach((sale) => {
      const issues = [...validateSaleFields(sale)];
      const recalculated = safelyRecalculateSale(sale, COSTING_CONFIG);

      if (recalculated.__error)
        issues.push({ type: "error", message: recalculated.message });
      else issues.push(...compareValues(sale, recalculated));

      if (issues.length) {
        results.push({
          saleId: sale.id,
          orderId: sale.orderId,
          productType: sale.productType,
          orderStatus: sale.orderStatus,
          issues,
          calculations: recalculated.__breakdown || {},
        });
      }
    });

    setAuditResults(results);
  };

  /* --------------------------------------------------
     DRY RUN
  -------------------------------------------------- */
  const handleDryRun = () => {
    if (!COSTING_CONFIG.length) return alert("Costing config missing");
    setDryRunData(
      faultySales.map((sale) => ({
        saleId: sale.id,
        before: { productCost: sale.productCost, netProfit: sale.netProfit },
        after: safelyRecalculateSale(sale, COSTING_CONFIG),
      }))
    );
  };

  /* --------------------------------------------------
     FIX SINGLE SALE
  -------------------------------------------------- */
  const rs = (n) => `Rs. ${Math.round(Number(n) || 0).toLocaleString()}`;

  // Popup first: how many sales change and by how much
  const askFixSale = (saleId, recalculated) => {
    const s = Sales.find((x) => x.id === saleId) || {};
    setConfirmBox({
      count: 1,
      lines: [
        `Order ${s.orderId || saleId}: product cost ${rs(s.productCost)} becomes ${rs(recalculated?.productCost)}.`,
        `Profit ${rs(s.netProfit)} becomes ${rs(recalculated?.netProfit)}.`,
      ],
      onConfirm: () => fixSale(saleId, recalculated),
    });
  };

  const askFixAll = () => {
    if (!COSTING_CONFIG.length) return alert("Costing config missing");
    if (!auditResults.length) return alert("No sales with errors");
    let cost = 0, profit = 0;
    auditResults.forEach((r) => {
      const s = Sales.find((x) => x.id === r.saleId) || {};
      const n = safelyRecalculateSale(s, COSTING_CONFIG);
      cost += (Number(n.productCost) || 0) - (Number(s.productCost) || 0);
      profit += (Number(n.netProfit) || 0) - (Number(s.netProfit) || 0);
    });
    setConfirmBox({
      count: auditResults.length,
      lines: [
        `${auditResults.length} sale(s) will change.`,
        `Total product cost changes by ${cost >= 0 ? "+" : "-"}${rs(Math.abs(cost))}.`,
        `Total profit changes by ${profit >= 0 ? "+" : "-"}${rs(Math.abs(profit))}.`,
      ],
      onConfirm: fixAllSales,
    });
  };

  const fixSale = async (saleId, recalculated) => {
    setIsProcessing(true);
    try {
      console.log({
        saleId,
        ...recalculated,
        repairedAt: new Date(),
        repairedBy: "audit-tool",
      });
      await updateSales({
        data: { saleId, ...recalculated, repairedAt: new Date(), repairedBy: "audit-tool" },
        COSTING_CONFIG,
      });
      await refetchSales();
      handleAuditSales();
      setDryRunData([]); // reset dry run
      alert("✅ Sale updated successfully");
    } catch (err) {
      console.error(err);
      alert("❌ Failed to update sale");
    } finally {
      setIsProcessing(false);
    }
  };

  /* --------------------------------------------------
     FIX ALL SALES
  -------------------------------------------------- */
  const fixAllSales = async () => {
    if (!COSTING_CONFIG.length) return alert("Costing config missing");
    if (!auditResults.length) return alert("No sales with errors");

    setIsProcessing(true);
    try {
      for (const r of auditResults) {
        const recalculated = safelyRecalculateSale(
          Sales.find((s) => s.id === r.saleId),
          COSTING_CONFIG
        );
        await updateSales({
          data: {
            saleId: r.saleId,
            ...recalculated,
            repairedAt: new Date(),
            repairedBy: "audit-tool",
          },
          COSTING_CONFIG,
        });
      }
      await refetchSales();
      handleAuditSales();
      setDryRunData([]); // reset dry run
      alert("✅ All sales updated successfully");
    } catch (err) {
      console.error(err);
      alert("❌ Failed to update sales");
    } finally {
      setIsProcessing(false);
    }
  };

  /* --------------------------------------------------
     UI
  -------------------------------------------------- */
  if (isLoading) return <p className="p-6">Loading sales…</p>;

  const errors = auditResults.filter((r) =>
    r.issues.some((i) => i.type === "error")
  );
  const warnings = auditResults.filter((r) =>
    r.issues.every((i) => i.type === "warning")
  );

  const toggleRow = (id) =>
    setExpandedRows((prev) => ({ ...prev, [id]: !prev[id] }));

  const renderTable = (data, isErrorTab = false) => (
    <div className="overflow-auto max-h-[500px] border rounded-xl">
      <table className="w-full text-left border-collapse">
        <thead className="bg-gray-100 sticky top-0">
          <tr>
            <th className="p-2 border">Sale ID</th>
            <th className="p-2 border">Order ID</th>
            <th className="p-2 border">Product</th>
            <th className="p-2 border">Status</th>
            <th className="p-2 border">Issues</th>
            <th className="p-2 border">Breakdown</th>
            {isErrorTab && <th className="p-2 border">Action</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((r) => (
            <tr key={r.saleId} className="border-b hover:bg-gray-50 text-black">
              <td className="p-2 border">{r.saleId}</td>
              <td className="p-2 border">{r.orderId}</td>
              <td className="p-2 border">{r.productType}</td>
              <td className="p-2 border">{r.orderStatus}</td>
              <td className="p-2 border">
                {r.issues.map((i, idx) => (
                  <div
                    key={idx}
                    className={
                      i.type === "error"
                        ? "text-red-600"
                        : i.type === "warning"
                          ? "text-yellow-600"
                          : "text-blue-600"
                    }
                  >
                    {i.message}
                  </div>
                ))}
              </td>
              <td className="p-2 border">
                <button
                  className="text-blue-600 underline"
                  onClick={() => toggleRow(r.saleId)}
                >
                  {expandedRows[r.saleId] ? "Hide" : "Show"}
                </button>
                {expandedRows[r.saleId] && (
                  <pre className="mt-2 text-xs bg-gray-50 p-2 rounded max-h-64 overflow-auto border">
                    {JSON.stringify(r.calculations, null, 2)}
                  </pre>
                )}
              </td>
              {isErrorTab && (
                <td className="p-2 border">
                  <button
                    className="px-2 py-1 bg-green-600 text-white rounded disabled:opacity-50"
                    onClick={() => askFixSale(r.saleId, r.calculations)}
                    // onClick={() => console.log(r)}
                    disabled={isProcessing}
                  >
                    {isProcessing ? "Updating…" : "Fix"}
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <>
      <div className="p-6 space-y-6 max-w-7xl mx-auto bg-white">
        <h1 className="text-2xl font-bold text-gray-800">
          Sales Repair, Audit & Recovery Tool
        </h1>

        <div className="flex gap-3 flex-wrap">
          <button
            onClick={handleBackupExport}
            className="px-4 py-2 rounded bg-gray-900 text-white"
          >
            Export Full Backup
          </button>
          <button
            onClick={handleAuditSales}
            className="px-4 py-2 rounded bg-purple-600 text-white"
          >
            Run Audit
          </button>
          {errors.length > 0 && (
            <button
              onClick={askFixAll}
              disabled={isProcessing}
              className="px-4 py-2 rounded bg-green-600 text-white disabled:opacity-50"
            >
              {isProcessing ? "Updating…" : "Fix All Errors"}
            </button>
          )}
          <button
            onClick={handleDryRun}
            disabled={isProcessing || faultySales.length === 0}
            className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-50"
          >
            Dry Run
          </button>
        </div>

        <div className="flex gap-2 mt-4">
          <button
            onClick={() => setActiveTab("errors")}
            className={`px-4 py-2 rounded ${activeTab === "errors" ? "bg-red-600 text-white" : "bg-gray-200"
              }`}
          >
            Errors ({errors.length})
          </button>
          <button
            onClick={() => setActiveTab("warnings")}
            className={`px-4 py-2 rounded ${activeTab === "warnings"
              ? "bg-yellow-500 text-black"
              : "bg-gray-200"
              }`}
          >
            Warnings ({warnings.length})
          </button>
          <button
            onClick={() => setActiveTab("dryRun")}
            className={`px-4 py-2 rounded ${activeTab === "dryRun" ? "bg-green-600 text-white" : "bg-gray-200"
              }`}
          >
            Dry Run ({dryRunData.length})
          </button>
          {/* <button onClick={() => handleCli()}
            className={`px-4 py-2 rounded ${activeTab === "errors" ? "bg-red-600 text-white" : "bg-gray-200"
              }`}
          >
            Miagrate Dates
          </button> */}
        </div>

        {activeTab === "errors" && renderTable(errors, true)}
        {activeTab === "warnings" && renderTable(warnings)}
        {activeTab === "dryRun" &&
          renderTable(
            dryRunData.map((d) => ({
              saleId: d.saleId,
              orderId: "-",
              productType: "-",
              orderStatus: "-",
              issues: [{ type: "info", message: "Dry Run Result" }],
              calculations: d.after.__breakdown || {},
            }))
          )}
      </div>
      {confirmBox && (
        <BaseModal isOpen onClose={() => setConfirmBox(null)} title="Check before saving" size="short">
          <div className="space-y-3 text-sm text-slate-700">
            {confirmBox.lines.map((l) => (<p key={l}>{l}</p>))}
            <p className="text-xs text-slate-500">This re-prices the sale(s) with today&apos;s purchase prices. It cannot be undone from the app (use the backup file).</p>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setConfirmBox(null)} className="px-4 py-2 rounded-lg text-sm font-medium bg-gray-200">Cancel</button>
              <button onClick={() => { const go = confirmBox.onConfirm; setConfirmBox(null); go(); }} className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-red-600 hover:bg-red-500">Yes, change {confirmBox.count} sale(s)</button>
            </div>
          </div>
        </BaseModal>
      )}
    </>
  );
};



 const findBadDateDocs = async () => {
  const DATE_FIELDS = [
    "returnedAt",
    "deliveredAt",
    "inProgressAt",
    "underAttempt",
  ];

  const snap = await getDocs(collection(db, "sales"));

  const isBadDate = (val) => {
    return (
      typeof val === "number" ||
      typeof val === "string"
    );
  };

  for (const d of snap.docs) {
    const data = d.data();
    let isBad = false;

    // 🔹 Check top-level fields
    for (const field of DATE_FIELDS) {
      if (data[field] && isBadDate(data[field])) {
        isBad = true;
      }
    }

    // 🔹 Check statusHistory
    if (data.statusHistory) {
      for (const item of data.statusHistory) {
        if (
          (item.date && isBadDate(item.date)) ||
          (item.data && isBadDate(item.data))
        ) {
          isBad = true;
        }
      }
    }

    // 🔥 Log only bad ones
    if (isBad) {
      console.log({
        docId: d.id,
        orderId: data.orderId,
      });
    }
  }
};



findBadDateDocs()
export default SalesRepairPage;
