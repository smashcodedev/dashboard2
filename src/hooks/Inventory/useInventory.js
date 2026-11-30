import { useQuery } from "@tanstack/react-query";
import { fetchInventory } from "../../api/Inventory/getInventory";

function useInventory() {
  const { data: Inventory, isLoading } = useQuery({
    queryKey: ["inventory"],
    queryFn: () => fetchInventory(),
  });
  return { Inventory, isLoading };
}

export { useInventory };
