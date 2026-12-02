import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteInventoryItem } from "../../api/Inventory/deleteInventory";

function useDelInventory() {
  const queryClient = useQueryClient();
  const { mutate: deleteItem, isPending: isLoading } = useMutation({
    mutationFn: deleteInventoryItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["inventory"] });
      queryClient.invalidateQueries({ queryKey: ["stockMovements"] });
    },
  });

  return { deleteItem, isLoading };
}

export default useDelInventory;
