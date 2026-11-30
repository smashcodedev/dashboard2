import { useQuery } from "@tanstack/react-query";
import { fetchSales } from "../../api/Sales/getSales";

function useSales() {
  const { data: Sales, isLoading, refetch } = useQuery({
    queryKey: ["sales"],
    queryFn: () => fetchSales(),
  });
  return { Sales, isLoading, refetch };
}

export { useSales };
