import { useQuery } from "@tanstack/react-query";
import { fetchStatusHistory } from "../../api/Sales/statusHistory";

export function useStatusHistory() {
  const { data: History, isLoading, refetch } = useQuery({ queryKey: ["orderStatusHistory"], queryFn: () => fetchStatusHistory() });
  return { History, isLoading, refetch };
}
