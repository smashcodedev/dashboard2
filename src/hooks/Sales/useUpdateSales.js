import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateSalesRecord } from "../../api/Sales/updateSales";

function useUpdateSales() {
  const queryClient = useQueryClient();
  const { mutate: updateSales, isPending: isLoading } = useMutation({
    mutationFn: ({ data, COSTING_CONFIG }) =>
      updateSalesRecord({ saleId: data.saleId, ...data, COSTING_CONFIG }),
    onSuccess: () => {
      queryClient.invalidateQueries(["sales"]);
      queryClient.invalidateQueries(["marketing"]);
    },
  });

  return { updateSales, isLoading };
}

export { useUpdateSales };
