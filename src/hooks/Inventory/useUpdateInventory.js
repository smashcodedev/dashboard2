import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateInventory as updateInventoryApi } from "../../api/Inventory/updateInventory";

function useUpdateInventory() {
  const queryClient = useQueryClient();
  const { mutate: updateInventory, isPending: isLoading } = useMutation({
    mutationFn: updateInventoryApi,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["inventory"] }),
  });

  return { updateInventory, isLoading };
}

export default useUpdateInventory;
