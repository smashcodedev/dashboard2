import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateMarketing as updateMarketingApi } from "../../api/Marketing/updateMarketing";

function useUpdateMarketing() {
  const queryClient = useQueryClient();
  const { mutate: updateMarketing, isPending: isLoading } = useMutation({
    mutationFn: updateMarketingApi,
    onSuccess: () => {
      // read the marketing list again straight away, so the Overview and every total use the new values
      queryClient.invalidateQueries({ queryKey: ["marketing"] });
    },
  });

  return { updateMarketing, isLoading };
}

export { useUpdateMarketing };
