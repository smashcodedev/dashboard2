import { useMutation } from "@tanstack/react-query";
import { deleteInventoryItem } from "../../api/Inventory/deleteInventory";

function useDelInventory() {
  const { mutate: deleteItem, isPending: isLoading } = useMutation({
    mutationFn: deleteInventoryItem,
  });

  return { deleteItem, isLoading };
}

export default useDelInventory;
