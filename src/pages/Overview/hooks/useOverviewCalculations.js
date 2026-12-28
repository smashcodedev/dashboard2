import { useMemo } from "react";
import { useOverviewData } from "./useOverviewData";
import { calculateOverviewSummary, calculateStatusTotals } from "../utils/overviewCalc";


export default function useOverviewCalculations(startDate, endDate, dateFilter, platform, showMarketing, showDamage) {
    const data = useOverviewData(startDate, endDate, dateFilter, platform)
    const { filteredSales, filteredSalesTotal, filteredSalesConfirm, filteredPayments, filteredMarketing, filteredDamag } = data

    const { totalToReceive, totalReceived, pendingAmount, summary } = useMemo(
        () => calculateOverviewSummary({ filteredSales, filteredSalesTotal, filteredSalesConfirm, filteredPayments, filteredMarketing, filteredDamag }, { showMarketing, showDamage }),
        [filteredSales, filteredSalesTotal, filteredSalesConfirm, filteredPayments, filteredMarketing, filteredDamag, showMarketing, showDamage]);

    const { inProgressSummary, underProgressSummary, inReturnSummary } = calculateStatusTotals(data);

    return { totalToReceive, totalReceived, pendingAmount, inProgressSummary, underProgressSummary, inReturnSummary, summary }
}
