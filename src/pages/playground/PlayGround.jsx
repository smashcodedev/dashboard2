import { useSales } from "../../hooks/Sales/useSales";
import { useState, useMemo } from "react";

export default function PlayGround() {
  const { Sales, isLoading } = useSales();
  const [search, setSearch] = useState("");

  // ✅ Filter by status
  const filteredSales = Sales?.filter(
    (s) =>
      s?.orderStatus === "Delivered" ||
      s?.orderStatus === "Reattempt-Delivered"
  );

  // ✅ Search filter
  // const searchedSales = useMemo(() => {
  //   return filteredSales?.filter((sale) => {
  //     const query = search.toLowerCase();

  //     return (
  //       sale?.orderId?.toString()?.toLowerCase()?.includes(query) ||
  //       sale?.trackingId?.toString()?.toLowerCase()?.includes(query) ||
  //       sale?.customerName?.toLowerCase()?.includes(query)
  //     );
  //   });
  // }, [search, filteredSales]);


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

  // ✅ Total sum
  const totalPaymentToReceive = searchedSales?.reduce((acc, sale) => {
    return acc + (sale.paymentToReceive || 0);
  }, 0);


  Sales?.forEach((sale) => {
    if (!sale.designCost) {
      console.log("⚠️ DesignCost missing/zero 👉", {
        orderId: sale.orderId,
        designCost: sale.designCost,
        full: sale,
      });
    }
  });


  // ✅ Debug: designCost issues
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
        PaymentToReceived Calculations (Delivered Orders)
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
        const totalAmount =
          (sale.quantity || 0) * (sale.salesPrice || 0);

        const deductions = [
          `${sale.tax || 0} (tax)`,
          // `${sale.designCost || 0} (designCost)`,
          `${sale.darazCommission || 0} (commission)`,
          `${sale.handleFee || 0} (handleFee)`,
          `${sale.paymentFee || 0} (paymentFee)`,
          `${sale.freeShipping || 0} (shipping)`,
        ];

        const calculated =
          totalAmount -
          (sale.darazCommission || 0) -
          (sale.handleFee || 0) -
          (sale.paymentFee || 0) -
          (sale.freeShipping || 0) -
          (sale.tax || 0);

        if (calculated !== sale.paymentToReceive) {
          console.log("❌ Mismatch detected:", {
            orderId: sale.orderId,
            calculated,
            actual: sale.paymentToReceive,
          });
        }

        return (
          <div key={index} className="border-b pb-3 text-slate-700">

            {/* Meta */}
            <p className="font-semibold text-black">
              Order: {sale.orderId} | Tracking: {sale.trackingId}
            </p>
            <p className="text-sm text-gray-500">
              Customer: {sale.customerName}
            </p>

            <p className="mt-2">

              {totalAmount} (total)
              {" - "}
              {deductions.join(" - ")}
              {" = "}
              <span className="font-semibold text-green-600">
                ({sale.paymentToReceive || 0}) paymentToReceive
              </span>
            </p>

          </div>
        );
      })}

      <div className="mt-6 font-bold text-lg text-green-600">
        Total Payment To Receive: {totalPaymentToReceive}
      </div>
    </div>
  );
}