import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateMarketing as updateMarketingApi } from "../../api/Marketing/updateMarketing";
import { tagSalesWithAd } from "../../api/Marketing/tagSalesWithAd";

/**
 * Saves an edited ad, then re-applies it to sales:
 * tags new sales in range, untags its own sales now out of range,
 * and recalculates adCost. Pass previousAdId when the Ad ID changed.
 */
function useUpdateMarketing() {
  const queryClient = useQueryClient();
  const { mutate: updateMarketing, isPending: isLoading } = useMutation({
    mutationFn: async ({ previousAdId, ...data }) => {
      const saved = await updateMarketingApi(data);
      const tagging = await tagSalesWithAd({ ad: saved, previousAdId });
      return { saved, tagging };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
    },
  });

  return { updateMarketing, isLoading };
}

export { useUpdateMarketing };
