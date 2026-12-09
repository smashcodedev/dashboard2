// hooks/Sales/useUpdateSaleSimple.js
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateSaleSimple } from "../../api/Sales/updateSaleRecord";

export const useUpdateSaleSimple = () => {
  const queryClient = useQueryClient();

  const { mutate: updateSale, mutateAsync: updateSaleAsync, isPending: isLoading } = useMutation({
    mutationFn: (data) => updateSaleSimple(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["orderStatusHistory"] });
    },
    onError: (err) => console.error("Failed to update sale:", err),
  });

  return { updateSale, updateSaleAsync, isLoading };
};
