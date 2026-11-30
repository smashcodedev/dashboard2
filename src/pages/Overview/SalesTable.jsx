import { useMemo } from "react";
import { useSales } from "../../hooks/Sales/useSales";

function PlatformSalesTable() {
  const { Sales = [], isLoading: salesLoading } = useSales();

  const summary = useMemo(() => {
    const platforms = ["Website", "Daraz", "whatsapp"];
    const platformBreakdown = {};

    platforms.forEach((plat) => {
      const filtered = Sales.filter(
        s => s.platform?.toLowerCase() === plat.toLowerCase()
      );
      const totalAmount = filtered.reduce((sum, s) => sum + (s.totalAmount || 0), 0);
      const units = filtered.reduce((sum, s) => sum + (s.quantity || 0), 0);
      platformBreakdown[plat] = { totalAmount, units };
    });

    const netSales = Object.values(platformBreakdown).reduce((sum, data) => sum + data.totalAmount, 0);
    const netUnits = Object.values(platformBreakdown).reduce((sum, data) => sum + data.units, 0);

    return { platformBreakdown, netSales, netUnits };
  }, [Sales]);

  if (salesLoading) return <div>Loading sales data...</div>;

  const format = (num) => num.toLocaleString("en-PK", { minimumFractionDigits: 0 });

  return (
    <div style={{ padding: "20px", backgroundColor: "#0f172a", borderRadius: "12px" }}>
      <h3 style={{ color: "#e5e7eb", marginBottom: "12px" }}>Platform Sales</h3>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th style={{ color: "#94a3b8", textAlign: "left", padding: "8px" }}>Platform</th>
            <th style={{ color: "#94a3b8", textAlign: "right", padding: "8px" }}>Sales (Rs)</th>
            <th style={{ color: "#94a3b8", textAlign: "right", padding: "8px" }}>Units Sold</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(summary.platformBreakdown).map(([plat, data]) => (
            <tr key={plat}>
              <td style={{ color: "#e5e7eb", padding: "8px" }}>{plat}</td>
              <td style={{ color: "#e5e7eb", textAlign: "right", padding: "8px" }}>Rs {format(data.totalAmount)}</td>
              <td style={{ color: "#e5e7eb", textAlign: "right", padding: "8px" }}>{data.units}</td>
            </tr>
          ))}
          <tr style={{ borderTop: "1px solid #334155", fontWeight: "700" }}>
            <td style={{ color: "#e5e7eb", padding: "8px" }}>Total</td>
            <td style={{ color: "#e5e7eb", textAlign: "right", padding: "8px" }}>Rs {format(summary.netSales)}</td>
            <td style={{ color: "#e5e7eb", textAlign: "right", padding: "8px" }}>{summary.netUnits}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export default PlatformSalesTable;
