import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateWebsiteOrder } from "../../api/website/editWebsiteOrder";

export const useUpdateWebsiteOrder = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: updateWebsiteOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ordersFromWebsite"] });
    },
  });

  return {
    updateOrder: mutation.mutate,
    isUpdating: mutation.isPending,
  };
};
