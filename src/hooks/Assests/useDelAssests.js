import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteAssests as deleteAssestsApi } from "../../api/Assests/delAssests";

function useDelAssests() {
  const queryClient = useQueryClient();
  const { mutate: deleteAssests, isPending: isLoading } = useMutation({
    mutationFn: deleteAssestsApi,
    onSuccess: () => {
      queryClient.invalidateQueries(["assests"]);
    },
  });

  return { deleteAssests, isLoading };
}

export { useDelAssests };
