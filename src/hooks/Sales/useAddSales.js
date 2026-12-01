import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addSalesRecord } from "../../api/Sales/addSales";

function useAddSales() {
  const queryClient = useQueryClient();
  const { mutate: addSales, isPending: isLoading } = useMutation({
    mutationFn: addSalesRecord,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
  });

  return { addSales, isLoading };
}

export { useAddSales };
