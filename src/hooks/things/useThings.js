import { useQuery } from "@tanstack/react-query";
import { fetchThings } from "../../api/things/getThings";

function useThings() {
  const { data: Inventory, isLoading } = useQuery({
    queryKey: ["things"],
    queryFn: () => fetchThings(),
  });
  return { Inventory, isLoading };
}

export { useThings };
