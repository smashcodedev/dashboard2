import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addMarketing as addMarketingApi } from "../../api/Marketing/addMarketing";
import { tagSalesWithAd } from "../../api/Marketing/tagSalesWithAd";
import { getAdRange } from "../../pages/Marketing/utils/adRange";

/** Saves a new ad. If it has an order-date range, also tags the sales placed in that range. */
function useAddMarketing() {
  const queryClient = useQueryClient();
  const { mutate: addMarketing, isPending: isLoading } = useMutation({
    mutationFn: async (data) => {
      const saved = await addMarketingApi(data);
      const tagging = getAdRange(saved) ? await tagSalesWithAd({ ad: saved }) : null;
      return { ...saved, tagging };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
    },
  });

  return { addMarketing, isLoading };
}

export { useAddMarketing };
