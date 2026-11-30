import { underAttemptStatuses } from "../../../utils/Constants";
import { getRelevantDate, isInRange, isPlatformMatch } from "./OverviewDateHelpers";

export const filteredSalesRaw = (Sales, startDate, endDate, dateFilter, isCustomRangeValid, platform) => Sales.filter((s) => {
    if (!isCustomRangeValid) return true;

    const relevantDate = getRelevantDate(s);
    const dateMatch = isInRange(relevantDate, startDate, endDate, dateFilter);
    const platformMatch = isPlatformMatch(s, platform);
    return dateMatch && platformMatch;
});

export const filteredSalesTotalRaw = (Sales, startDate, endDate, dateFilter, isCustomRangeValid, platform) => Sales.filter((s) => {
    if (!isCustomRangeValid) return true;

    const relevantDate = getRelevantDate(s, true);

    const dateMatch = isInRange(relevantDate, startDate, endDate, dateFilter);
    const platformMatch = isPlatformMatch(s, platform);
    return dateMatch && platformMatch
})

export const filteredPaymentsRaw = (Payments, startDate, endDate, dateFilter, isCustomRangeValid) => Payments.filter((p) =>
    isCustomRangeValid ? isInRange(p.date, startDate, endDate, dateFilter) : true
);

export const filteredMarketingRaw = (Marketing, startDate, endDate, dateFilter, isCustomRangeValid) => Marketing.filter((m) =>
    isCustomRangeValid ? isInRange(m.date, startDate, endDate, dateFilter) : true
);

export const filteredDamagRaw = (Damag, startDate, endDate, dateFilter, isCustomRangeValid) => Damag.filter((d) =>
    isCustomRangeValid ? isInRange(d.date, startDate, endDate, dateFilter) : true
);

export const inProgressSalesRaw = (filteredSales, platform) => filteredSales.filter((s) => {

    const isinProgress = () => {
        return s.orderStatus === "In-Progress" ||
            s.orderStatus === "In-Process" ||
            s.orderStatus === "Reattempt-In-Progress"
    }

    const PlatformMatch = isPlatformMatch(s, platform);

    return isinProgress() && PlatformMatch;
},
);

export const underProgressSalesRaw = (filteredSales, platform) => filteredSales.filter((s) => {

    const isUnderProgress = () => {
        return s.orderStatus === "order-confirm" ||
            s.orderStatus === "design-done" ||
            s.orderStatus === "Pasting" ||
            s.orderStatus === "Packed" ||
            s.orderStatus === "Pasted" ||
            s.orderStatus === "Printed"
    }

    const PlatformMatch = isPlatformMatch(s, platform);

    return isUnderProgress() && PlatformMatch;
});

export const inReturnSaleRaw = (filteredSales, platform) => filteredSales.filter((s) => {
    const isInReturn = () => {
        return s.orderStatus === "Return" ||
            s.orderStatus === "Reattempt Returned" ||
            s.orderStatus === "Declined" ||
            s.orderStatus === "broken"
    }

    const PlatformMatch = isPlatformMatch(s, platform);

    return isInReturn() && PlatformMatch;
    // s.orderStatus === "Return" || s.orderStatus === "Reattempt Returned" || s.orderStatus === "Declined" || s.orderStatus === "broken"
});

export const filteredSalesConfirmRaw = (filteredSalesTotal, platform) => filteredSalesTotal?.filter((s) => {
    const isInunderattempt = () => {
        return underAttemptStatuses.includes(s.orderStatus)
    }
    return isInunderattempt() && isPlatformMatch(s, platform);
})