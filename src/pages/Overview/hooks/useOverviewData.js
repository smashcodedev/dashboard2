import { useDamag } from "../../../hooks/Damag/useDamag";
import { useMarketing } from "../../../hooks/Marketing/useMarketing";
import { usePayments } from "../../../hooks/Payments/usePayments";
import { useSales } from "../../../hooks/Sales/useSales";
import { isRangeValid } from "../utils/OverviewDateHelpers";
import { filteredDamagRaw, filteredMarketingRaw, filteredPaymentsRaw, filteredSalesConfirmRaw, filteredSalesRaw, filteredSalesTotalRaw, inProgressSalesRaw, inReturnSaleRaw, underProgressSalesRaw } from "../utils/OverviewFilteredData";

export const useOverviewData = (startDate, endDate, dateFilter, platform) => {
    const { Sales = [], isLoading: salesLoading } = useSales();
    const { Payments = [], isLoading: paymentsLoading } = usePayments();
    const { Marketing = [], isLoading: marketingLoading } = useMarketing();
    const { Damag = [], isLoading: DamagLoading } = useDamag();
    const isLoading = salesLoading || paymentsLoading || marketingLoading || DamagLoading;
    const isCustomRangeValid = isRangeValid(startDate, endDate);
    const filteredSales = filteredSalesRaw(Sales, startDate, endDate, dateFilter, isCustomRangeValid, platform)
    const filteredSalesTotal = filteredSalesTotalRaw(Sales, startDate, endDate, dateFilter, isCustomRangeValid, platform)
    const filteredSalesConfirm = filteredSalesConfirmRaw(filteredSalesTotal, platform)
    const filteredPayments = filteredPaymentsRaw(Payments, startDate, endDate, dateFilter, isCustomRangeValid, platform);
    const filteredMarketing = filteredMarketingRaw(Marketing, startDate, endDate, dateFilter, isCustomRangeValid, platform)
    const filteredDamag = filteredDamagRaw(Damag, startDate, endDate, dateFilter, isCustomRangeValid, platform)
    const inProgressSales = inProgressSalesRaw(filteredSales, platform)
    const underProgressSales = underProgressSalesRaw(filteredSales, platform)
    const inReturnSale = inReturnSaleRaw(filteredSales, platform)


    return { filteredSales, filteredSalesTotal, filteredSalesConfirm, filteredPayments, filteredMarketing, filteredDamag, inProgressSales, underProgressSales, inReturnSale, isLoading }
}