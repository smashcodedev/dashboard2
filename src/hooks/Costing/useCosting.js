import { useQuery } from "@tanstack/react-query";
import { getCosting } from "../../api/Costing/getCosting";

function useCosting() {
  const { data: Costing, isLoading } = useQuery({
    queryFn: getCosting,
    queryKey: ["costing"],
  });

  return { Costing, isLoading };
}

export { useCosting };
