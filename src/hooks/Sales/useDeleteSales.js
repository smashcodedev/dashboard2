import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteSale as deleteSaleApi } from "../../api/Sales/deleteSales";

function useDeleteSales() {
  const queryClient = useQueryClient();
  const { mutate: deleteSale, isPending: isLoading } = useMutation({
    mutationFn: deleteSaleApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
    },
  });

  return { deleteSale, isLoading };
}

export { useDeleteSales };
