import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateSalesRecord } from "../../api/Sales/updateSales";

function useUpdateSales() {
  const queryClient = useQueryClient();
  const { mutate: updateSales, mutateAsync: updateSalesAsync, isPending: isLoading } = useMutation({
    mutationFn: ({ data, COSTING_CONFIG }) =>
      updateSalesRecord({ saleId: data.saleId, ...data, COSTING_CONFIG }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["marketing"] });
      queryClient.invalidateQueries({ queryKey: ["orderStatusHistory"] });
    },
  });

  return { updateSales, updateSalesAsync, isLoading };
}

export { useUpdateSales };
