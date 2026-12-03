import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addMarketing as addMarketingApi } from "../../api/Marketing/addMarketing";
import { tagSalesWithAd } from "../../api/Marketing/tagSalesWithAd";

/** Saves a new ad, then tags sales in its order-date range. */
function useAddMarketing() {
  const queryClient = useQueryClient();
  const { mutate: addMarketing, isPending: isLoading } = useMutation({
    mutationFn: async (data) => {
      const saved = await addMarketingApi(data);
      const tagging = await tagSalesWithAd({ ad: saved });
      return { saved, tagging };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
    },
  });

  return { addMarketing, isLoading };
}

export { useAddMarketing };
