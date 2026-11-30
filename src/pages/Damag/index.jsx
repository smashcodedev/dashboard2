import { useMemo, useState, useEffect } from "react";
import { useSales } from "../../hooks/Sales/useSales";
import { useDamag } from "../../hooks/Damag/useDamag";
import { useAddDamag } from "../../hooks/Damag/useAddDamag";
import { useUpdateDamag } from "../../hooks/Damag/useUpdateDamag";
import { useDelDamag } from "../../hooks/Damag/useDelDamag";

import { Loader2, CalendarIcon, Plus, Trash2, Edit2 } from "lucide-react";
import { BaseModal } from "../../components/Modal/BaseModal";
import DamageModal from "./component/DamagModal";
import { DeleteConfirmModal } from "../sales/components/DeleteConfirm";

function Damag() {
  const { Sales = [], isLoading: isSalesLoading } = useSales();
  const { Damag: myDamage = [], isLoading: isDamagLoading } = useDamag();
  const { addDamag, isLoading: isAdding } = useAddDamag();
  const { updateDamag, isLoading: isUpdating } = useUpdateDamag();
  const { deleteDamag, isLoading: isDeleting } = useDelDamag();
  const [openDel, setOpenDel] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  console.log(myDamage);
  // -------------------------
  // Sales Damage Table
  // -------------------------
  const filteredSales = Sales.filter(
    (sale) =>
      sale.orderStatus === "Reattempt-In-Progress" ||
      sale.orderStatus === "Reattempt-Delivered" ||
      sale.orderStatus === "Reattempt Returned",
  );

  const damageSales = useMemo(() => {
    return filteredSales
      .filter(
        (s) =>
          s.damageCost !== null &&
          s.damageCost !== undefined &&
          Number(s.damageCost) > 0,
      )
      .sort((a, b) => {
        const d1 = a.date?.toDate?.() || new Date(a.date);
        const d2 = b.date?.toDate?.() || new Date(b.date);
        return d2 - d1;
      });
  }, [filteredSales]);

  // -------------------------
  // Damage Added By You Table
  // -------------------------
  const myDamageSorted = useMemo(() => {
    return [...myDamage].sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [myDamage]);


  // -------------------------
// DAMAGE REPORT (last month) -> single copy-paste console block
// -------------------------
// useEffect(() => {
//   if (isSalesLoading || isDamagLoading) return;

//   const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sept","Oct","Nov","Dec"];
//   const toDate = (v) => {
//     if (!v) return null;
//     if (typeof v.toDate === "function") return v.toDate();
//     if (v.seconds) return new Date(v.seconds * 1000);
//     const d = new Date(v);
//     return isNaN(d) ? null : d;
//   };
//   const fmt = (d) =>
//     d
//       ? `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
//       : "—";
//   const norm = (s = "") => String(s).trim().toLowerCase();
//   const bucketOf = (name) => {
//     const k = norm(name);
//     if (k === "simple mug") return "Simple Mug";
//     if (k === "magic mug") return "Magic Mug";
//     if (k === "window mug") return "Window Mug";
//     return name ? `Other (${name})` : "Other (no product)";
//   };

//   const REATTEMPT = ["Reattempt-In-Progress", "Reattempt-Delivered", "Reattempt Returned"];

//   const end = new Date();
//   const start = new Date();
//   start.setMonth(start.getMonth() - 1);
//   start.setHours(0, 0, 0, 0);
//   const inRange = (d) => d && d >= start && d <= end;

//   // Normalize both sources into one list
//   const rows = [];

//   // A) From Sales (reattempt + damageCost > 0)
//   Sales.forEach((s) => {
//     if (!REATTEMPT.includes(s.orderStatus)) return;
//     if (!(Number(s.damageCost) > 0)) return;
//     const d = toDate(s.date);
//     if (!inRange(d)) return;
//     rows.push({
//       source: "From Sales (Reattempt)",
//       product: bucketOf(s.productType),
//       qty: parseInt(s.quantity, 10) || 0,
//       cost: Number(s.damageCost),
//       date: d,
//       status: s.orderStatus,
//       id: s.id || "—",
//       tracking: s.trackingId || s.orderId || "—",
//       customer: s.customerName || "—",
//       description: "—",
//     });
//   });

//   // B) Added by you (manual records)
//   myDamage.forEach((m) => {
//     const d = toDate(m.date);
//     if (!inRange(d)) return;
//     const product = m.productType ?? m.itemName ?? m.product ?? m.item;
//     rows.push({
//       source: "Added By You",
//       product: bucketOf(product),
//       qty: parseInt(m.units ?? m.quantity ?? m.qty, 10) || 1,
//       cost: Number(m.damageCost || 0),
//       date: d,
//       status: "Manual",
//       id: m.id || "—",
//       tracking: "—",
//       customer: m.customer || "—",
//       description: m.description || "—",
//     });
//   });

//   // Group: product -> source
//   const byProduct = {};
//   rows.forEach((r) => {
//     byProduct[r.product] ??= {};
//     (byProduct[r.product][r.source] ??= []).push(r);
//   });

//   const sum = (arr, k) => arr.reduce((a, r) => a + r[k], 0);
//   const money = (n) => `Rs. ${n.toLocaleString()}`;
//   const lines = [];

//   lines.push("===== DAMAGE REPORT START =====");
//   lines.push(
//     `Showing last month: ${fmt(start)} to ${fmt(end)} | Total damage records: ${rows.length} | Total cost: ${money(sum(rows, "cost"))}`,
//   );

//   Object.entries(byProduct).forEach(([product, sources]) => {
//     const all = Object.values(sources).flat();
//     lines.push(
//       `PRODUCT: ${product} (total qty: ${sum(all, "qty")} | total cost: ${money(sum(all, "cost"))})`,
//     );
//     Object.entries(sources).forEach(([source, items]) => {
//       lines.push(
//         `SOURCE: ${source} (${items.length} records, qty ${sum(items, "qty")}, cost ${money(sum(items, "cost"))})`,
//       );
//       items
//         .sort((a, b) => b.date - a.date)
//         .forEach((r) => {
//           lines.push(
//             `- qty: ${r.qty} | cost: ${money(r.cost)} | date: ${fmt(r.date)} | status: ${r.status} | id: ${r.id} | tracking: ${r.tracking} | customer: ${r.customer} | product: ${r.product} | note: ${r.description}`,
//           );
//         });
//     });
//   });

//   // Overall split by source
//   lines.push("SUMMARY BY SOURCE");
//   ["From Sales (Reattempt)", "Added By You"].forEach((src) => {
//     const items = rows.filter((r) => r.source === src);
//     lines.push(
//       `- ${src}: ${items.length} records, qty ${sum(items, "qty")}, cost ${money(sum(items, "cost"))}`,
//     );
//   });
//   lines.push("===== DAMAGE REPORT END =====");

//   console.log(lines.join("\n"));
// }, [Sales, myDamage, isSalesLoading, isDamagLoading]);




// -------------------------
// DAMAGE REPORT (month wise) -> single copy-paste console block
// -------------------------
useEffect(() => {
  if (isSalesLoading || isDamagLoading) return;

  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sept","Oct","Nov","Dec"];
  const toDate = (v) => {
    if (!v) return null;
    if (typeof v.toDate === "function") return v.toDate();
    if (v.seconds) return new Date(v.seconds * 1000);
    const d = new Date(v);
    return isNaN(d) ? null : d;
  };
  const fmt = (d) =>
    `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  const monthKey = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const monthLabel = (key) => {
    const [y, m] = key.split("-");
    return `${MONTHS[Number(m) - 1]} ${y}`;
  };
  const norm = (s = "") => String(s).trim().toLowerCase();
  const bucketOf = (name) => {
    const k = norm(name);
    if (k === "simple mug") return "Simple Mug";
    if (k === "magic mug") return "Magic Mug";
    if (k === "window mug") return "Window Mug";
    return name ? `Other (${name})` : "Other (no product)";
  };
  const REATTEMPT = ["Reattempt-In-Progress", "Reattempt-Delivered", "Reattempt Returned"];
  const SRC_SALES = "From Sales (Reattempt)";
  const SRC_YOU = "Added By You";

  const rows = [];

  // A) From Sales
  Sales.forEach((s) => {
    if (!REATTEMPT.includes(s.orderStatus)) return;
    if (!(Number(s.damageCost) > 0)) return;
    const d = toDate(s.date);
    if (!d) return;
    rows.push({
      source: SRC_SALES,
      product: bucketOf(s.productType),
      qty: parseInt(s.quantity, 10) || 0,
      cost: Number(s.damageCost),
      date: d,
      status: s.orderStatus,
      id: s.id || "—",
      tracking: s.trackingId || s.orderId || "—",
      customer: s.customerName || "—",
      note: "—",
    });
  });

  // B) Added by you
  myDamage.forEach((m) => {
    const d = toDate(m.date);
    if (!d) return;
    const product = m.productType ?? m.itemName ?? m.product ?? m.item;
    rows.push({
      source: SRC_YOU,
      product: bucketOf(product),
      qty: parseInt(m.units ?? m.quantity ?? m.qty, 10) || 0, // 0 if no real qty
      cost: Number(m.damageCost || 0),
      date: d,
      status: "Manual",
      id: m.id || "—",
      tracking: "—",
      customer: m.customer || "—",
      note: m.description || "—",
    });
  });

  const sum = (arr, k) => arr.reduce((a, r) => a + r[k], 0);
  const money = (n) => `Rs. ${n.toLocaleString()}`;

  // Group: month -> product -> source
  const byMonth = {};
  rows.forEach((r) => {
    const mk = monthKey(r.date);
    byMonth[mk] ??= {};
    byMonth[mk][r.product] ??= {};
    (byMonth[mk][r.product][r.source] ??= []).push(r);
  });

  const monthKeys = Object.keys(byMonth).sort().reverse(); // newest first
  const lines = [];

  lines.push("===== DAMAGE REPORT (MONTH WISE) START =====");
  lines.push(
    `Total records: ${rows.length} | Total units: ${sum(rows, "qty")} | Total cost: ${money(sum(rows, "cost"))}`,
  );

  monthKeys.forEach((mk) => {
    const monthRows = Object.values(byMonth[mk])
      .flatMap((p) => Object.values(p).flat());
    lines.push("");
    lines.push(
      `MONTH: ${monthLabel(mk)} | records: ${monthRows.length} | units: ${sum(monthRows, "qty")} | cost: ${money(sum(monthRows, "cost"))}`,
    );

    Object.entries(byMonth[mk]).forEach(([product, sources]) => {
      const all = Object.values(sources).flat();
      lines.push(
        `PRODUCT: ${product} (units: ${sum(all, "qty")} | cost: ${money(sum(all, "cost"))})`,
      );
      Object.entries(sources).forEach(([source, items]) => {
        lines.push(
          `SOURCE: ${source} (${items.length} records, units ${sum(items, "qty")}, cost ${money(sum(items, "cost"))})`,
        );
        items
          .sort((a, b) => b.date - a.date)
          .forEach((r) => {
            lines.push(
              `- qty: ${r.qty} | cost: ${money(r.cost)} | date: ${fmt(r.date)} | status: ${r.status} | id: ${r.id} | tracking: ${r.tracking} | customer: ${r.customer} | product: ${r.product} | note: ${r.note}`,
            );
          });
      });
    });
  });

  // Summary by month
  lines.push("");
  lines.push("SUMMARY BY MONTH");
  monthKeys.forEach((mk) => {
    const monthRows = Object.values(byMonth[mk])
      .flatMap((p) => Object.values(p).flat());
    const fromSales = monthRows.filter((r) => r.source === SRC_SALES);
    const byYou = monthRows.filter((r) => r.source === SRC_YOU);
    lines.push(
      `- ${monthLabel(mk)}: units ${sum(monthRows, "qty")} | cost ${money(sum(monthRows, "cost"))} | from sales: ${sum(fromSales, "qty")} units, ${money(sum(fromSales, "cost"))} | added by you: ${byYou.length} entries, ${money(sum(byYou, "cost"))}`,
    );
  });
  lines.push("===== DAMAGE REPORT (MONTH WISE) END =====");

  console.log(lines.join("\n"));
}, [Sales, myDamage, isSalesLoading, isDamagLoading]);

  // -------------------------
  // DEBUG: Damage report per product (console only)
  //  - fromComputed: derived from Sales (reattempt + damageCost > 0)
  //  - byYou: manual records from useDamag()
  //  - total: fromComputed + byYou
  // -------------------------
  useEffect(() => {
    if (isSalesLoading || isDamagLoading) return;

    const norm = (s = "") => String(s).trim().toLowerCase();
    const bucketOf = (name) => {
      const k = norm(name);
      if (k === "simple mug") return "Simple Mug";
      if (k === "magic mug") return "Magic Mug";
      if (k === "window mug") return "Window Mug";
      return name ? `Other (${name})` : "Other (no product)";
    };

    const REATTEMPT = [
      "Reattempt-In-Progress",
      "Reattempt-Delivered",
      "Reattempt Returned",
    ];

    const empty = () => ({
      fromComputed: { orders: 0, units: 0, cost: 0, orderIds: [] },
      byYou: { entries: 0, units: 0, cost: 0, unassignedEntries: 0, addIds: [] },
      total: { units: 0, cost: 0 },
    });
    const report = {};
    const get = (k) => (report[k] ??= empty());

    // A) COMPUTED from Sales (same rule Inventory uses)
    Sales.forEach((s) => {
      if (!REATTEMPT.includes(s.orderStatus)) return;
      if (!(Number(s.damageCost) > 0)) return;

      const qty = parseInt(s.quantity, 10) || 0;
      const r = get(bucketOf(s.productType)).fromComputed;
      r.orders += 1;
      r.units += qty;
      r.cost += Number(s.damageCost);
      r.orderIds.push(s.orderId || s.trackingId);
    });

    // B) ADDED BY YOU from useDamag()
    // Tries common product/unit field names; if none exist the entry
    // goes under "Other (no product)" and counts as 1 unit.
    myDamage.forEach((d) => {
      const product = d.productType ?? d.itemName ?? d.product ?? d.item;
      const units = parseInt(d.units ?? d.quantity ?? d.qty, 10);
      const r = get(bucketOf(product)).byYou;
      r.entries += 1;
      r.units += units || 1;
      r.cost += Number(d.damageCost || 0);
      r.addIds.push(d.id);
      if (!product) r.unassignedEntries += 1;
    });

    // C) TOTALS
    Object.values(report).forEach((v) => {
      v.total.units = v.fromComputed.units + v.byYou.units;
      v.total.cost = v.fromComputed.cost + v.byYou.cost;
    });

    console.log("💥 DAMAGE REPORT (click to expand each product)", report);
    console.log("🪄 Magic Mug", report["Magic Mug"]);
    console.log("🪄 Magic Mug IDs", {
      addIds: report["Magic Mug"]?.byYou.addIds || [],
      computedIds: report["Magic Mug"]?.fromComputed.orderIds || [],
    });
    console.log("☕ Simple Mug", report["Simple Mug"]);
    console.table(
      Object.entries(report).map(([name, v]) => ({
        product: name,
        computedUnits: v.fromComputed.units,
        byYouUnits: v.byYou.units,
        totalUnits: v.total.units,
        computedCost: v.fromComputed.cost,
        byYouCost: v.byYou.cost,
        totalCost: v.total.cost,
      })),
    );
    console.log("Sample 'added by you' record (check its fields):", myDamage[0]);
  }, [Sales, myDamage, isSalesLoading, isDamagLoading]);

  // -------------------------
  // Modal Save Handler
  // -------------------------
  const handleSave = async (data) => {
    try {
      setIsSaving(true);

      if (editingEntry?.id) {
        console.log(data);
        await updateDamag({ id: editingEntry.id, data });
      } else {
        await addDamag(data);
      }

      setIsModalOpen(false);
      setEditingEntry(null);
    } catch (err) {
      console.error("Failed to save damage:", err);
    } finally {
      setIsSaving(false);
    }
  };

  // -------------------------
  // Open Modal for Edit
  // -------------------------
  const handleEdit = (entry) => {
    setEditingEntry(entry);
    setIsModalOpen(true);
  };

  // -------------------------
  // Delete Handler
  // -------------------------
  const handleDelete = async (id) => {
    console.log(id);
    // if (!confirm("Are you sure you want to delete this record?")) return;
    try {
      await deleteDamag(id);
    } catch (err) {
      console.error("Failed to delete:", err);
    }
  };

  // -------------------------
  // Loading
  // -------------------------
  if (isSalesLoading || isDamagLoading || isDeleting) {
    return (
      <div className="h-80 flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin mb-3" />
        <p className="text-xs font-bold text-slate-400">
          Loading Damage Data...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 bg-slate-50 min-h-screen space-y-16">
      {/* ------------------------- */}
      {/* Damaged Orders Table */}
      {/* ------------------------- */}
      <section>
        <h1 className="text-xl font-black text-slate-800 mb-6">
          💥 Reattempt Damage Costs
        </h1>

        <div className="overflow-x-auto bg-white rounded-xl shadow border">
          {damageSales.length !== 0 ? (
            <table className="min-w-full border-collapse">
              <thead className="bg-slate-100 text-slate-700 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Order ID</th>
                  <th className="px-4 py-3 text-left">Customer</th>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-right">Damage Cost</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {damageSales.map((sale) => {
                  let dateObj;

                  if (!sale.date) {
                    dateObj = null;
                  } else if (typeof sale.date.toDate === "function") {
                    // Firestore Timestamp
                    dateObj = sale.date.toDate();
                  } else if (sale.date.seconds) {
                    // Raw timestamp object
                    dateObj = new Date(sale.date.seconds * 1000);
                  } else {
                    // Already JS Date or string
                    dateObj = new Date(sale.date);
                  }

                  return (
                    <tr
                      key={sale.id || sale.trackingId}
                      className="hover:bg-slate-50 transition"
                    >
                      <td className="px-4 py-3 text-sm font-semibold text-slate-700">
                        {sale.orderId || sale.trackingId}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {sale.customerName || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 flex items-center gap-1">
                        <CalendarIcon size={12} className="opacity-60" />
                        {dateObj && !isNaN(dateObj)
                          ? dateObj.toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-red-600">
                        Rs. {Number(sale.damageCost).toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="h-40 flex items-center justify-center text-slate-400 text-sm font-semibold">
              No damaged sales found
            </div>
          )}
        </div>
      </section>

      {/* ------------------------- */}
      {/* Damage Added By You Table */}
      {/* ------------------------- */}
      <section>
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-xl font-black text-slate-800">
            📝 Damage Added By You
          </h1>

          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-green-600 text-white px-4 py-2 rounded text-xs font-bold flex items-center gap-2 hover:bg-green-700 transition-all"
          >
            <Plus size={16} /> Add Damage
          </button>
        </div>

        <div className="overflow-x-auto bg-white rounded-xl shadow border">
          {myDamageSorted.length !== 0 ? (
            <table className="min-w-full border-collapse">
              <thead className="bg-slate-100 text-slate-700 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Customer</th>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-right">Damage Cost</th>
                  <th className="px-4 py-3 text-right">Description</th>
                  <th className="px-4 py-3 text-center">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {myDamageSorted.map((d) => {
                  let dateObj;

                  if (d.date?.toDate) {
                    // Already a Firestore Timestamp object
                    dateObj = d.date.toDate();
                  } else if (d.date?.seconds) {
                    // Raw object from Firebase
                    dateObj = new Date(d.date.seconds * 1000);
                  } else {
                    // fallback
                    dateObj = new Date(d.date);
                  }
                  return (
                    <tr key={d.id} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3 text-sm text-slate-600">
                        {d.customer}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 flex items-center gap-1">
                        <CalendarIcon size={12} className="opacity-60" />
                        {dateObj.toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-red-600">
                        Rs. {Number(d.damageCost).toLocaleString()}
                      </td>
                      <td className="px-4 text-center py-3 text-sm text-slate-600">
                        {d.description}
                      </td>
                      <td className="px-4 py-3 flex justify-center gap-2">
                        <button
                          onClick={() => handleEdit(d)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedEntry(d);
                            setOpenDel(true);
                          }}
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="h-40 flex items-center justify-center text-slate-400 text-sm font-semibold">
              No damage added by you
            </div>
          )}
        </div>
      </section>

      {/* ------------------------- */}
      {/* Damage Modal */}
      {/* ------------------------- */}
      <BaseModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingEntry(null);
        }}
        title={editingEntry ? "Modify Damage Record" : "Add Damage"}
      >
        <DamageModal
          onSave={handleSave}
          editData={editingEntry}
          isLoading={isSaving || isAdding || isUpdating}
        />
      </BaseModal>

      <DeleteConfirmModal
        isOpen={openDel}
        onClose={() => setOpenDel(false)}
        onConfirm={() => {
          handleDelete(selectedEntry?.id);
          setOpenDel(false);
        }}
        isDeleting={isDeleting}
        title="Delete Damag Field"
        description="This Damag  record will be permanently deleted."
      />
    </div>
  );
}

export default Damag;