import { useQuery } from "@tanstack/react-query";
import { fetchDamag } from "../../api/Damag/getDamag";

function useDamag() {
  const { data: Damag, isLoading } = useQuery({
    queryKey: ["damag"],
    queryFn: () => fetchDamag(),
  });
  return { Damag, isLoading };
}

export { useDamag };
