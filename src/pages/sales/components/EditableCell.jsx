import { useState } from "react";
import { useMarketing } from "../../../hooks/Marketing/useMarketing";
import { useUpdateSaleSimple } from "../../../hooks/Sales/useUpdateSalesSimple";
import useGetAdsCosts from "../hooks/useGetAdsCosts";
import { Loader2 } from "lucide-react";

export const EditableAdCell = ({ sale, updateSaleInline }) => {
    const { Marketing } = useMarketing();
    const { updateSale } = useUpdateSaleSimple();
    const [isUpdating, setIsUpdating] = useState(false);
    const { adId, setAdId, adCost, isCalculating } = useGetAdsCosts(sale)

    console.log(adId)

    const handleChange = async (newAdId) => {
        setAdId(newAdId);
        setIsUpdating(true);

        try {
            await updateSale({
                saleId: sale.id || sale.trackingId,
                ad_id: newAdId,
                adCost,
            });
            updateSaleInline(sale.id || sale.trackingId, { ad_id: newAdId, adCost });
        } catch (err) {
            console.error("Failed to update Ad", err);
        } finally {
            setIsUpdating(false);
        }
    };

    console.log(adId)

    return (
        <div className="flex items-center gap-2">
            <select
                value={adId}
                onChange={(e) => handleChange(e.target.value)}
                className="px-2 py-1 border rounded text-sm bg-white"
                disabled={isUpdating || isCalculating}
            >
                <option value="">-- Select Ad --</option>
                {Marketing?.map((m) => (
                    <option key={m.adId} value={m.adId}>
                        {m.adId} ({m.amount} Rs.)
                    </option>
                ))}
            </select>

            <span className="px-2 py-1 text-sm font-semibold bg-gray-100 rounded flex items-center gap-1">
                Rs. {adCost.toFixed(2)}
                {isCalculating && (
                    <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                )}
            </span>

            {isUpdating && (
                <Loader2 className="w-4 h-4 text-green-600 animate-spin" />
            )}
        </div>
    );

};
