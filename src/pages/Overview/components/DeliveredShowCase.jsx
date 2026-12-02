import { ChevronDown, ChevronUp } from "lucide-react";
import { format } from "../utils/OverviewFormating";

export default function DeliveredShowCase({ summary, openRows, setOpenRows }) {
    return (
        <div className="mt-6 bg-gray-300 text-gray-600 rounded-lg shadow-lg p-4 border-4 border-gray-400">
            <h3 className="text-xl font-semibold mb-4 text-gray-800">
                Financial Details of Delivered Product
            </h3>
            <div className="overflow-x-auto">
                <table
                    className="w-full table-fixed border border-gray-700"
                    style={{ minWidth: "720px" }}
                >
                    <tbody>
                        <tr
                            className="bg-gray-300 text-gray-800 border-b border-gray-900 cursor-pointer"
                            onClick={() =>
                                setOpenRows((prev) => ({ ...prev, netSales: !prev.netSales }))
                            }
                        >
                            <td className="p-2 font-semibold flex justify-between items-center">
                                Net Sales (PKR)
                                {openRows.netSales ? (
                                    <ChevronUp size={16} />
                                ) : (
                                    <ChevronDown size={16} />
                                )}
                            </td>
                            <td className="p-2 text-right">{format(summary.netSales)}</td>
                        </tr>

                        {openRows.netSales &&
                            Object.entries(summary.platformBreakdown).map(
                                ([plat, data]) => (
                                    <tr key={plat}>
                                        <td className="p-2 pl-6">{plat}</td>
                                        <td className="p-2 text-right">
                                            {format(data.totalAmount)}
                                        </td>
                                    </tr>
                                ),
                            )}

                        <tr
                            className="bg-gray-300 border-b border-gray-700 cursor-pointer"
                            onClick={() =>
                                setOpenRows((prev) => ({ ...prev, netUnits: !prev.netUnits }))
                            }
                        >
                            <td className="p-2 font-semibold flex justify-between items-center">
                                Net Sales (Units)
                                {openRows.netUnits ? (
                                    <ChevronUp size={16} />
                                ) : (
                                    <ChevronDown size={16} />
                                )}
                            </td>
                            <td className="p-2 text-right">{format(summary.netUnits)}</td>
                        </tr>

                        {openRows.netUnits &&
                            Object.entries(summary.platformBreakdown).map(
                                ([plat, data]) => (
                                    <tr key={plat + "-units"}>
                                        <td className="p-2 pl-6">{plat}</td>
                                        <td className="p-2 text-right">{data.units}</td>
                                    </tr>
                                ),
                            )}

                        <tr className="bg-gray-300 border-b border-gray-700">
                            <td className="p-2 font-semibold">Direct Costs</td>
                            <td className="p-2 text-right">
                                {format(summary.directCosts)}
                            </td>
                        </tr>
                        <tr className="bg-gray-300 border-b border-gray-700">
                            <td className="p-2 font-semibold">Gross Profit</td>
                            <td className="p-2 text-right">
                                {format(summary.grossProfit)}
                            </td>
                        </tr>
                        <tr className="bg-gray-300 border-b border-gray-700">
                            <td className="p-2 font-semibold">Indirect Costs</td>
                            <td className="p-2 text-right">
                                {format(summary.indirectCosts)}
                            </td>
                        </tr>
                        <tr className="bg-gray-300 border-b border-gray-700">
                            <td className="p-2 font-semibold">Advertisement Expense</td>
                            <td className="p-2 text-right">
                                {format(summary.advertisement)}
                            </td>
                        </tr>

                        <tr className="bg-gray-300 border-b border-gray-700">
                            <td className="p-2 font-semibold">Damag Cost</td>
                            <td className="p-2 text-right">{format(summary.damagCost)}</td>
                        </tr>

                        <tr
                            className="bg-gray-300 border-b border-gray-700 cursor-pointer"
                            onClick={() =>
                                setOpenRows((prev) => ({ ...prev, returns: !prev.returns }))
                            }
                        >
                            <td className="p-2 font-semibold flex justify-between items-center">
                                Returns{" "}
                                {openRows.returns ? (
                                    <ChevronUp size={16} />
                                ) : (
                                    <ChevronDown size={16} />
                                )}
                            </td>
                            <td className="p-2 text-right">
                                {format(
                                    summary.returnsDaraz.amount + summary.returnsWebsite.amount + summary.returnWhatapp.amount + (summary.returnsOther?.amount || 0),
                                )}
                            </td>
                        </tr>

                        {openRows.returns && (
                            <>
                                <tr>
                                    <td className="p-2 pl-6">Daraz Returns</td>
                                    <td className="p-2 text-right">
                                        Rs {format(summary.returnsDaraz.amount)} (
                                        {summary.returnsDaraz.quantity} units)
                                    </td>
                                </tr>
                                <tr>
                                    <td className="p-2 pl-6">Website Returns</td>
                                    <td className="p-2 text-right">
                                        Rs {format(summary.returnsWebsite.amount)} (
                                        {summary.returnsWebsite.quantity} units)
                                    </td>
                                </tr>
                                <tr>
                                    <td className="p-2 pl-6">Whatapp Returns</td>
                                    <td className="p-2 text-right">
                                        Rs {format(summary.returnWhatapp.amount)} (
                                        {summary.returnWhatapp.quantity} units)
                                    </td>
                                </tr>
                            </>
                        )}

                        <tr className="bg-gray-300 border-t border-gray-700">
                            <td className="p-2 font-semibold">Net Profit/Loss</td>
                            <td
                                className={`p-2 text-right font-semibold ${summary.netProfit >= 0 ? "text-green-500" : "text-red-500"
                                    }`}
                            >
                                {format(summary.netProfit)}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    )
}
