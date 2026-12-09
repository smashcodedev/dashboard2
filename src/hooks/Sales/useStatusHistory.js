import { useQuery } from "@tanstack/react-query";
import { fetchStatusHistory } from "../../api/Sales/statusHistory";

export function useStatusHistory() {
  const { data, isLoading, error } = useQuery({ queryKey: ["orderStatusHistory"], queryFn: () => fetchStatusHistory() });
  return { History: data || [], isLoading, error };
}
