import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deletePayments as deletePaymentsApi } from "../../api/Payments/deletePayment";

function useDelPayments() {
  const queryClient = useQueryClient();
  const { mutate: deletePayments, isPending: isLoading } = useMutation({
    mutationFn: deletePaymentsApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
    },
  });

  return { deletePayments, isLoading };
}

export default useDelPayments;
