import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateMarketing as updateMarketingApi } from "../../api/Marketing/updateMarketing";
import { tagSalesWithAd } from "../../api/Marketing/tagSalesWithAd";
import { getAdRange } from "../../pages/Marketing/utils/adRange";

/**
 * Edits one marketing entry. Only when the entry has an order-date range are sales
 * re-tagged and their ad cost recalculated; without a range, sales keep the ad cost they saved.
 * Pass previousAdId when the Ad ID may have changed.
 */
function useUpdateMarketing() {
  const queryClient = useQueryClient();
  const { mutate: updateMarketing, isPending: isLoading } = useMutation({
    mutationFn: async ({ previousAdId, ...data }) => {
      const saved = await updateMarketingApi(data);
      const tagging = getAdRange(saved) ? await tagSalesWithAd({ ad: saved, previousAdId }) : null;
      return { ...saved, tagging };
    },
    onSuccess: () => {
      // read the marketing list again straight away, so the Overview and every total use the new values
      queryClient.invalidateQueries({ queryKey: ["marketing"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
    },
  });

  return { updateMarketing, isLoading };
}

export { useUpdateMarketing };
