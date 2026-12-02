import { useQuery } from "@tanstack/react-query";
import { fetchStockMovements } from "../../api/StockHistory/getStockMovements";

export function useStockMovements() {
  const { data: Movements, isLoading, refetch } = useQuery({ queryKey: ["stockMovements"], queryFn: () => fetchStockMovements() });
  return { Movements, isLoading, refetch };
}
