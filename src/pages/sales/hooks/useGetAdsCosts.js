import { useEffect, useState } from "react";
import { computeAdCost } from "../utils/ComputeAdCost";
import { useMarketing } from "../../../hooks/Marketing/useMarketing";
import { useSales } from "../../../hooks/Sales/useSales";

export default function useGetAdsCosts(sale) {
    const { Sales } = useSales();
    const { Marketing } = useMarketing();
    const [adId, setAdId] = useState(sale?.ad_id || "");
    const [adCost, setAdCost] = useState(0);
    const [isCalculating, setIsCalculating] = useState(false);

    useEffect(() => {
        setAdId(sale?.ad_id || "");
    }, [sale?.ad_id]);

    useEffect(() => {
        if (!adId) {
            setAdCost(0);
            return;
        }

        setIsCalculating(true);
        // simulate small delay for calculation indicator
        const timeout = setTimeout(() => {
            const cost = computeAdCost(adId, Marketing, Sales, sale);
            setAdCost(cost);
            setIsCalculating(false);
        }, 50); // you can reduce/remove delay if you want instant

        return () => clearTimeout(timeout);
    }, [adId, Marketing, Sales, sale]);


    return { adId, setAdId, adCost, isCalculating }
}
