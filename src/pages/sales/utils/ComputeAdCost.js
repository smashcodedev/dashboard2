export const computeAdCost = (currentAdId, Marketing, Sales, sale) => {
    if (!currentAdId || !Marketing || !Sales) return 0;
    const marketingRecord = Marketing.find((m) => m.adId === currentAdId);
    if (!marketingRecord) return 0;
    const totalAmount = marketingRecord.amount || 0;

    let salesUsingAd = Sales.filter((s) => s.ad_id === currentAdId);
    if (sale && sale.ad_id !== currentAdId)
        salesUsingAd = [...salesUsingAd, sale];

    return salesUsingAd.length ? totalAmount / salesUsingAd.length : 0;
};
