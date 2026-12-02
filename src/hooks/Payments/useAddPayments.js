import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addPayment as addPaymentApi } from "../../api/Payments/addPayments";

function useAddPayments() {
  const queryClient = useQueryClient();
  const { mutate: addPayment, isPending: isLoading } = useMutation({
    mutationFn: addPaymentApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
    },
  });

  return { addPayment, isLoading };
}

export { useAddPayments };
