import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addWebsiteSales } from "../../api/Sales/addWebsiteSales";

function useAddWebsiteSales() {
  const queryClient = useQueryClient();
  const { mutate: addWebsiteSalesMutate, isPending: isLoading } = useMutation({
    mutationFn: addWebsiteSales,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
  });
  return { addWebsiteSales: addWebsiteSalesMutate, isLoading };
}

export { useAddWebsiteSales };
