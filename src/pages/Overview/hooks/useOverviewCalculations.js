import { useMemo } from "react";
import { useOverviewData } from "./useOverviewData";
import { deliveredStatuses } from "../../../utils/Constants";
import { getRelevantDate } from "../utils/OverviewDateHelpers";


export default function useOverviewCalculations(startDate, endDate, dateFilter, platform, showMarketing, showDamage) {
    const { filteredSales, filteredSalesTotal, filteredSalesConfirm, filteredPayments, filteredMarketing, filteredDamag, inProgressSales, underProgressSales, inReturnSale } = useOverviewData(startDate, endDate, dateFilter, platform)


    const { totalToReceive, totalReceived, pendingAmount, summary } =
        useMemo(() => {
            const damagBrokenReturn = filteredSales.filter(
                (s) => s.orderStatus === "Declined" || s.orderStatus === "broken",
            )

            const damagBrokenReturnAmount = damagBrokenReturn.reduce((acc, sum) => acc += sum.totalAmount, 0)
            const damagBrokenReturnUnit = damagBrokenReturn.reduce((acc, sum) => acc += sum.quantity, 0)


            const totalToReceive = filteredSales.reduce(
                (sum, s) =>
                    s?.orderStatus === "Delivered" ||
                        s?.orderStatus === "Reattempt-Delivered"
                        ? sum + (Number(s?.paymentToReceive) || 0)
                        : sum,
                0,
            );

            const totalReceived = filteredPayments.reduce(
                (sum, p) => sum + (p.amount || 0),
                0,
            );

            const pendingAmount = totalToReceive - totalReceived;

            // Advance money customers already paid us (kept on the sale, not in Payments). To Receive above is already lowered by it.
            // advanceDelivered: orders that reached the customer, the same orders To Receive is built from.
            // advanceOpen: everything else (in production, with the courier, returned): cash in hand for orders not delivered yet.
            const isDelivered = (s) => s?.orderStatus === "Delivered" || s?.orderStatus === "Reattempt-Delivered";
            const advanceDelivered = filteredSales.reduce((sum, s) => (isDelivered(s) ? sum + (Number(s?.advance) || 0) : sum), 0);
            const advanceOpen = filteredSales.reduce((sum, s) => (!isDelivered(s) ? sum + (Number(s?.advance) || 0) : sum), 0);

            const platforms = ["Website", "Daraz", "whatsapp", "self"];
            const summary = {
                advanceDelivered: 0,
                advanceOpen: 0,
                totalSalesUnfiltered: 0,
                totalUnitsUnfiltered: 0,
                totalSalesDates: 0,
                totalUnitsDates: 0,
                totalSales: 0,
                totalUnits: 0,
                netSales: 0,
                netUnits: 0,
                directCosts: 0,
                grossProfit: 0,
                indirectCosts: 0,
                advertisement: 0,
                returnsWebsite: { amount: 0, quantity: 0 },
                returnsDaraz: { amount: 0, quantity: 0 },
                returnWhatapp: { amount: 0, quantity: 0 },
                netProfit: 0,
                damagCost: 0,
                platformBreakdown: {},
                damagBrokenReturn: {}
            };


            summary.advanceDelivered = advanceDelivered;
            summary.advanceOpen = advanceOpen;

            summary.totalSales = filteredSales.reduce(
                (sum, s) => sum + (s.totalAmount || 0),
                0,
            );

            summary.totalSalesDates = filteredSalesTotal.reduce(
                (sum, s) => sum + (s.totalAmount || 0),
                0,
            );

            summary.totalUnitsDates = filteredSalesTotal.reduce(
                (sum, s) => sum + (s.quantity || 0),
                0,
            );

            summary.totalSalesUnfiltered = filteredSalesConfirm.reduce(
                (sum, s) => sum + (s.totalAmount || 0),
                0,
            );

            summary.totalUnitsUnfiltered = filteredSalesConfirm.reduce(
                (sum, s) => sum + (s.quantity || 0),
                0,
            );

            summary.totalUnits = filteredSales.reduce(
                (sum, s) => sum + (s.quantity || 0),
                0,
            );

            summary.damagBrokenReturn = {
                amount: damagBrokenReturnAmount,
                units: damagBrokenReturnUnit
            }

            platforms.forEach((plat) => {
                const returns = filteredSales.filter(
                    (s) =>
                        s.platform?.toLowerCase() === plat.toLowerCase() &&
                        (s.orderStatus === "Return" ||
                            s.orderStatus === "Reattempt Returned" ||
                            s.orderStatus === "Declined" || s.orderStatus === "broken"));

                // const amount = returns?.reduce(
                //   (sum, s) =>
                //     sum +
                //     (s.productCost || 0) +
                //     (s.designCost || 0) +
                //     // (s.productCondition === "Fine" ? -60 : 0) +
                //     (s.freeShipping || 0) +
                //     // (s.adCost || 0) +
                //     (s.paymentFee || 0),
                //   0,
                // );

                const amount = returns?.reduce((sum, s) => {

                    const designCost =
                        (s.designCost || 0) -
                        (
                            (s.productCondition === "Fine" &&
                                (s.orderStatus === "Return" || s.orderStatus === "Reattempt Returned" || s.orderStatus === "Declined" || s.orderStatus === "broken"))
                                ? 60
                                : 0
                        );

                    return (
                        sum +
                        (s.productCost || 0) +
                        designCost +
                        (s.freeShipping || 0) +
                        (s.paymentFee || 0)
                    );
                }, 0);

                const quantity = returns.reduce((sum, s) => sum + (s.quantity || 0), 0);
                if (plat === "Daraz") summary.returnsDaraz = { amount, quantity };
                if (plat === "Website") summary.returnsWebsite = { amount, quantity };
                if (plat === "whatsapp") summary.returnWhatapp = { amount, quantity }
            });

            platforms.forEach((plat) => {
                const filtered = filteredSales.filter((s, index) => {
                    if (!s || typeof s !== "object") return false;

                    const platformName =
                        typeof s.platform === "string" && s.platform.trim() !== ""
                            ? s.platform.toLowerCase()
                            : undefined;
                    const platformStatus =
                        typeof s.platformStatus === "string" &&
                            s.platformStatus.trim() !== ""
                            ? s.platformStatus.toLowerCase()
                            : undefined;
                    const orderStatus =
                        typeof s.orderStatus === "string" ? s.orderStatus : "";

                    // Log only if platform or platformStatus is missing
                    if (!platformName && !platformStatus) {
                        console.log("Sale with missing platform info at index", index, s);
                    }

                    return (
                        (platformName === plat.toLowerCase() ||
                            platformStatus === plat.toLowerCase()) &&
                        (orderStatus === "Delivered" ||
                            orderStatus === "Reattempt-Delivered")
                    );
                });

                const totalAmount = filtered.reduce(
                    (sum, s) => sum + (s.totalAmount || 0),
                    0,
                );
                const units = filtered.reduce((sum, s) => sum + (s.quantity || 0), 0);

                summary.platformBreakdown[plat] = { totalAmount, units };
                summary.netSales += totalAmount;
                summary.netUnits += units;
            });

            summary.directCosts = filteredSales
                .filter(
                    (s) =>
                        s.orderStatus === "Delivered" ||
                        s.orderStatus === "Reattempt-Delivered",
                )
                .reduce(
                    (sum, s) => sum + (s.productCost || 0) + (s.designCost || 0),
                    0,
                );

            console.log(filteredSales)
            console.log(summary.directCosts, "directCosts")
            summary.grossProfit = summary.netSales - summary.directCosts;

            summary.indirectCosts = filteredSales
                .filter(
                    (s) =>
                        s.orderStatus === "Delivered" ||
                        s.orderStatus === "Reattempt-Delivered",
                )
                .reduce(
                    (sum, s) =>
                        sum +
                        (s.darazCommission || 0) +
                        (s.handleFee || 0) +
                        (s.freeShipping || 0) +
                        (s.paymentFee || 0) +
                        (s.tax || 0),
                    0,
                );


            const deliveredSales = filteredSales.filter((s) =>
                deliveredStatuses.includes(s.orderStatus),
            );


            summary.advertisement = filteredMarketing.reduce(
                (sum, m) => sum + (m.amount || 0),
                0,
            );

            // a typed damage cost counts on ANY status (Decision 2c), not only reattempts

            const damagSales = filteredSales
                .filter(
                    (s) =>
                        s.damageCost !== null &&
                        s.damageCost !== undefined &&
                        Number(s.damageCost) > 0,
                )
                .sort((a, b) => {
                    const d1 = getRelevantDate(a);
                    const d2 = getRelevantDate(b);
                    return d2 - d1;
                });
            // .sort((a, b) => {
            //   const d1 = a.date?.toDate?.() || new Date(a.date);
            //   const d2 = b.date?.toDate?.() || new Date(b.date);
            //   return d2 - d1; // latest first
            // });


            const damagPayments = damagSales.reduce(
                (acc, cur) => acc + Number(cur.paymentToReceive || 0),
                0,
            );

            const DamagSales = damagSales.reduce(
                (acc, cur) => acc + Number(cur.damageCost || 0),
                0,
            );

            const DamagCost = filteredDamag.reduce(
                (acc, cur) => acc + Number(cur.damageCost || 0),
                0,
            );

            const damagCost = DamagSales + DamagCost
            summary.damagCost = showDamage ? damagCost : 0
            summary.damagSalesFor = DamagSales



            // const netProfitCalculation =
            //     summary.grossProfit -
            //     summary.indirectCosts -
            //     summary.advertisement -
            //     summary.damagCost -
            //     summary.returnsDaraz.amount -
            //     summary.returnsWebsite.amount -
            //     summary.returnWhatapp.amount


            const netProfitCalculation =
                summary.grossProfit -
                summary.indirectCosts -
                (showMarketing ? summary.advertisement : 0) -
                (showDamage ? summary.damagCost : 0) -
                summary.returnsDaraz.amount -
                summary.returnsWebsite.amount -
                summary.returnWhatapp.amount;



            summary.netProfit = netProfitCalculation;

            return {
                totalToReceive,
                totalReceived,
                pendingAmount,
                summary,
                damagPayments,
            };
        }, [filteredSales, filteredSalesTotal, filteredSalesConfirm, filteredPayments, filteredMarketing, filteredDamag]);

    const inProgressSummary = {
        totalSales: inProgressSales.reduce(
            (sum, s) => sum + (s.totalAmount || 0),
            0,
        ),
        totalUnits: inProgressSales.reduce((sum, s) => sum + (s.quantity || 0), 0),
    };

    const underProgressSummary = {
        totalSales: underProgressSales.reduce(
            (sum, s) => sum + (s.totalAmount || 0),
            0,
        ),
        totalUnits: underProgressSales.reduce(
            (sum, s) => sum + (s.quantity || 0),
            0,
        ),
    };

    const inReturnSummary = {
        totalSales: inReturnSale.reduce((sum, s) => sum + (s.totalAmount || 0), 0),
        totalUnits: inReturnSale.reduce((sum, s) => sum + (s.quantity || 0), 0),
        totalFreeShipping: inReturnSale.reduce((sum, s) => sum + (s.freeShipping || 0), 0),
    };

    return { totalToReceive, totalReceived, pendingAmount, inProgressSummary, underProgressSummary, inReturnSummary, summary }
}
