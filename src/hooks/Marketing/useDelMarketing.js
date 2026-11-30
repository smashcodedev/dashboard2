import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteMarketing as deleteMarketingApi } from "../../api/Marketing/deleteMarketing";

function useDelMarketing() {
  const queryClient = useQueryClient();
  const { mutate: deleteMarketing, isPending: isLoading } = useMutation({
    mutationFn: deleteMarketingApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketing"] });
    },
  });

  return { deleteMarketing, isLoading };
}

export default useDelMarketing;
