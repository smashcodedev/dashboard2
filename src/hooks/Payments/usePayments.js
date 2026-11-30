import { useQuery } from "@tanstack/react-query";
import { fetchPayments } from "../../api/Payments/getPayments";

function usePayments() {
  const { data: Payments, isLoading } = useQuery({
    queryFn: fetchPayments,
    queryKey: ["payments"],
  });

  return { Payments, isLoading };
}

export { usePayments };
