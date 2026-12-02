// import { useMutation, useQueryClient } from "@tanstack/react-query";
// import { updatePayment as updatePaymentApi } from "../../api/Payments/updatePayments";

// export function useUpdatePayments() {
//   const queryClient = useQueryClient();
//   const { mutate: updatePayment, isPending: isLoading } = useMutation({
//     mutationFn: (paymentId, updatedData) =>
//       updatePaymentApi(paymentId, updatedData),
//     onSuccess: () => {
//       queryClient.invalidateQueries(["payments"]);
//     },
//   });

//   return { updatePayment, isLoading };
// }


import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updatePayment as updatePaymentApi } from "../../api/Payments/updatePayments";

export function useUpdatePayments() {
  const queryClient = useQueryClient();

  const { mutate: updatePayment, isPending: isLoading } = useMutation({
    mutationFn: ({ paymentId, updatedData, previousOrderIds }) =>
      updatePaymentApi({ paymentId, updatedData, previousOrderIds }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
    },
  });

  return { updatePayment, isLoading };
}
