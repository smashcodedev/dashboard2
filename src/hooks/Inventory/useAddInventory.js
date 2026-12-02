import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addInventory as addInventoryApi } from "../../api/Inventory/addInventory";

function useAddInventory() {
  const queryClient = useQueryClient();
  const { mutate: addInventory, isPending: isLoading } = useMutation({
    mutationFn: addInventoryApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
    },
  });

  return { addInventory, isLoading };
}

export { useAddInventory };
