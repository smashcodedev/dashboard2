import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addStockMovements } from "../../api/StockHistory/addStockMovements";

export function useAddStockMovements() {
  const queryClient = useQueryClient();
  const { mutateAsync: addMovements, isPending: isLoading } = useMutation({
    mutationFn: addStockMovements,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["stockMovements"] }),
  });
  return { addMovements, isLoading };
}
