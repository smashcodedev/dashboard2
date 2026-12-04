import { format } from "../utils/OverviewFormating";

export default function TopStatsRow({ summary, inReturnSummary, inProgressSummary, underProgressSummary }) {
    return (
        <div className="mb-4 p-4 bg-gray-300 text-gray-600 rounded-lg shadow-inner border-4 border-gray-400 flex flex-col sm:flex-row gap-4">
            <div className="flex-1 flex flex-col sm:border-r-4 border-gray-600 p-2">
                <span className="text-sm text-gray-900">Total Sales (PKR)</span>
                {/* Always by order (created) date, never by status date */}
                <span className="text-lg font-semibold">
                    {format(summary.totalSalesDates)}
                </span>
                <span className="text-sm text-gray-900">
                    Units:
                    {summary.totalUnitsDates}
                </span>
            </div>

            <div className="flex-1 flex flex-col sm:border-r-4 border-gray-600 p-2">
                <span className="text-sm text-gray-900">Total Returns (PKR)</span>
                <span className="text-lg font-semibold">
                    {format(inReturnSummary.totalSales)}
                </span>
                <span className="text-sm text-gray-900">
                    Units:
                    {inReturnSummary.totalUnits}
                </span>
            </div>

            <div className="flex-1 flex flex-col sm:border-r-4 border-gray-600 p-2">
                <span className="text-sm font-semibold text-gray-900">
                    In-Progress Sales (PKR)
                </span>
                <span className="text-lg font-semibold">
                    {format(inProgressSummary.totalSales)}
                </span>
                <span className="text-sm text-gray-900">
                    Units: {inProgressSummary.totalUnits}
                </span>
            </div>

            <div className="flex-1 flex flex-col p-2">
                <span className="text-sm font-semibold text-gray-900">
                    Under-Progress Sales (PKR)
                </span>
                <span className="text-lg font-semibold">
                    {format(underProgressSummary.totalSales)}
                </span>
                <span className="text-sm text-gray-900">
                    Units: {underProgressSummary.totalUnits}
                </span>
            </div>
        </div>
    )
}
