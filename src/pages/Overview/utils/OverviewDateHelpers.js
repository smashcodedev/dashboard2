import { deliveredStatuses, inProgressStatuses, returnStatuses, underAttemptStatuses } from "../../../utils/Constants";

const getDate = (timestamp) => {
    if (!timestamp) return null;

    if (timestamp?.seconds) {
        return new Date(timestamp.seconds * 1000);
    }

    if (timestamp?.toDate) {
        return timestamp.toDate();
    }

    return new Date(timestamp);
};


export const getRelevantDate = (sale, ByDate = false) => {
    const status = sale.orderStatus;

    if (ByDate) {
        return getDate(sale.date) || getDate(sale.createdAt);
    }

    if (deliveredStatuses.includes(status)) {
        return getDate(sale.deliveredAt) || getDate(sale.date);
    }

    if (returnStatuses.includes(status)) {
        return getDate(sale.returnedAt) || getDate(sale.date);
    }

    if (inProgressStatuses.includes(status)) {
        return getDate(sale.inProgressAt) || getDate(sale.date);
    }

    if (underAttemptStatuses.includes(status)) {
        return getDate(sale.underAttempt) || getDate(sale.date);
    }


    return getDate(sale.date) || getDate(sale.createdAt);
};



export const isInRange = (dateValue, startDate, endDate, dateFilter, platform) => {
    if (!dateValue) return true; // missing dates should pass

    let itemDate = null;

    // Firestore timestamp with seconds
    if (dateValue?.seconds) {
        itemDate = new Date(dateValue.seconds * 1000);
    }
    // Firestore Timestamp object
    else if (dateValue?.toDate) {
        itemDate = dateValue.toDate();
    }
    // Plain number (timestamp in ms or s)
    else if (typeof dateValue === "number") {
        // heuristic: >1e12 assume ms, else s
        itemDate = dateValue > 1e12 ? new Date(dateValue) : new Date(dateValue * 1000);
    }
    // String or Date
    else {
        itemDate = new Date(dateValue);
    }

    // invalid date fallback
    if (isNaN(itemDate.getTime())) return false;

    const now = new Date();

    // --- CUSTOM RANGE ---
    if (startDate && endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        start.setHours(0, 0, 0, 0); // normalize start
        end.setHours(23, 59, 59, 999); // normalize end
        return itemDate >= start && itemDate <= end;
    }

    // --- PRESET FILTERS ---
    if (dateFilter === "all") return true;

    if (dateFilter === "today") {
        return (
            itemDate.getDate() === now.getDate() &&
            itemDate.getMonth() === now.getMonth() &&
            itemDate.getFullYear() === now.getFullYear()
        );
    }

    // --- LAST X DAYS ---
    const days = Number(dateFilter);
    if (!isNaN(days) && days > 0) {
        const diffDays = (now - itemDate) / (1000 * 60 * 60 * 24);
        return diffDays <= days;
    }

    // fallback
    return true;
};

export const isPlatformMatch = (sale, platform) => {
    console.log("platform:", platform, typeof platform);
    console.log(platform)
    if (!platform || platform === "all" || platform === undefined) return true;
    return sale?.platform?.toLowerCase() === platform?.toLowerCase();
}

