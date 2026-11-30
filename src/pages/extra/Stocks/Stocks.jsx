import { useMemo } from "react";
import { useInventory } from "../../../hooks/Inventory/useInventory";
import { useSales } from "../../../hooks/Sales/useSales";
import { SmartTable } from "../../../components/Table/Table";

const ITEM_STYLES = {
  "Simple Mug": "bg-blue-500/10 text-blue-400",
  "Magic Mug": "bg-purple-500/10 text-purple-400",
  "Window Mug": "bg-emerald-500/10 text-emerald-400",
  "Thermocol Sheet": "bg-amber-500/10 text-amber-400",
  "Single Flyer": "bg-indigo-500/10 text-indigo-400",
  "Double Flyer": "bg-rose-500/10 text-rose-400",
  default: "bg-slate-50 text-slate-700",
};

export default function Stocks() {
  const { Inventory: firebaseData, isLoading: isFetchingInventory } = useInventory();
  const { Sales: salesData, isLoading: isFetchingSales } = useSales();

  const stockData = useMemo(() => {
    if (!firebaseData) return [];

    const map = {};

    // 1️⃣ Add inventory purchases
    firebaseData.forEach((row) => {
      const name = row.itemName;
      const qty = Number(row.unitsPurchased || 0);

      if (!map[name]) {
        map[name] = {
          itemName: name,
          totalPurchased: 0,
          totalSold: 0,
        };
      }

      map[name].totalPurchased += qty;
    });

    // 2️⃣ Subtract sales
    if (salesData) {
      salesData.forEach((sale) => {
        const name = sale.productType;
        const qty = Number(sale.quantity || 0);

        if (!map[name]) {
          map[name] = {
            itemName: name,
            totalPurchased: 0,
            totalSold: 0,
          };
        }

        map[name].totalSold += qty;
      });
    }

    // 3️⃣ Prepare final stock
    return Object.values(map).map(item => ({
      itemName: item.itemName,
      totalUnits: item.totalPurchased - item.totalSold,
    }));

  }, [firebaseData, salesData]);

  const columns = [
    {
      label: "Item",
      key: "itemName",
      render: (val) => (
        <span className={`px-3 py-1 rounded-full text-[11px] font-black ${ITEM_STYLES[val] || ITEM_STYLES.default}`}>
          {val}
        </span>
      ),
    },
    {
      label: "Available Units",
      key: "totalUnits",
      align: "center",
      render: (val) => (
        <span className="font-black text-lg">{val}</span>
      ),
    },
    {
      label: "Status",
      key: "totalUnits",
      align: "right",
      render: (val) =>
        val <= 5 ? (
          <span className="text-rose-500 font-bold text-xs">LOW STOCK</span>
        ) : (
          <span className="text-emerald-500 font-bold text-xs">OK</span>
        ),
    },
  ];

  const isLoading = isFetchingInventory || isFetchingSales;

  return (
    <div className="max-w-5xl mx-auto p-8 min-h-screen">
      <h1 className="text-2xl font-black mb-6">inventary</h1>

      <SmartTable
        columns={columns}
        data={stockData}
        isLoading={isLoading}
        searchKey="itemName"
      />
    </div>
  );
}
