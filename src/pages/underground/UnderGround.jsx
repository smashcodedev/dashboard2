import { useSales } from "../../hooks/Sales/useSales";
import { useState, useMemo } from "react";

export default function UnderGround() {
  const { Sales, isLoading } = useSales();
  const [search, setSearch] = useState("");

  // ✅ Filter by status
  const filteredSales = Sales?.filter(
    (s) =>
      s?.orderStatus === "Return" ||
      s?.orderStatus === "Reattempt Returned" ||
      s?.orderStatus === "Declined" ||
      s?.orderStatus === "broken"
  );

  // ✅ Search filter (safe version)
  const searchedSales = useMemo(() => {
    const query = String(search || "").toLowerCase();

    return filteredSales?.filter((sale) => {
      return (
        String(sale?.orderId ?? "").toLowerCase().includes(query) ||
        String(sale?.trackingId ?? "").toLowerCase().includes(query) ||
        String(sale?.customerName ?? "").toLowerCase().includes(query)
      );
    });
  }, [search, filteredSales]);

  // ✅ Total sum (ALL costs)
  const totalCost = searchedSales?.reduce((acc, sale) => {
    return (
      acc +
      (sale.productCost || 0) +
      (sale.designCost || 0) +
      (sale.freeShipping || 0) +
      (sale.paymentFee || 0)
    );
  }, 0);

  // ✅ Debug (only once)
  searchedSales?.forEach((sale) => {
    if (!sale.designCost) {
      console.log("⚠️ DesignCost missing/zero 👉", {
        orderId: sale.orderId,
        designCost: sale.designCost,
        full: sale,
      });
    }
  });

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="space-y-4">

      <h1 className="text-slate-900 font-bold text-2xl text-center font-mono">
        Total Cost Calculations (Returned Orders)
      </h1>

      <div className="flex justify-center">
        <input
          type="text"
          placeholder="Search by Order ID, Tracking ID, Customer Name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full text-slate-700 max-w-md px-4 py-2 border rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500"
        />
      </div>

      {searchedSales?.map((sale, index) => {
        const costs = [
          `${sale.productCost || 0} (productCost)`,
          `${sale.designCost || 0} (designCost)`,
          `${sale.freeShipping || 0} (shipping)`,
          `${sale.paymentFee || 0} (paymentFee)`,
        ];

        const total =
          (sale.productCost || 0) +
          (sale.designCost || 0) +
          (sale.freeShipping || 0) +
          (sale.paymentFee || 0);

        return (
          <div key={index} className="border-b pb-3 text-slate-700">

            {/* Meta */}
            <p className="font-semibold text-black">
              Order: {sale.orderId} | Tracking: {sale.trackingId}
            </p>
            <p className="text-sm text-gray-500">
              Customer: {sale.customerName}
            </p>

            {/* Formula UI (same style as your PlayGround) */}
            <p className="mt-2">
              {costs.join(" + ")}
              {" = "}
              <span className="font-semibold text-red-600">
                ({total}) totalCost
              </span>
            </p>

          </div>
        );
      })}

      <div className="mt-6 font-bold text-lg text-green-600">
        Total Cost (All Orders): {totalCost}
      </div>
    </div>
  );
}