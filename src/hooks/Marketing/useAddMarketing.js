import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addMarketing as addMarketingApi } from "../../api/Marketing/addMarketing";

function useAddMarketing() {
  const queryClient = useQueryClient();
  const { mutate: addMarketing, isPending: isLoading } = useMutation({
    mutationFn: addMarketingApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing"] });
    },
  });

  return { addMarketing, isLoading };
}

export { useAddMarketing };
