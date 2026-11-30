import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addAssests } from "../../api/Assests/addAssests";

export function useAddAssests() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (newItem) => addAssests(newItem),
    onSuccess: () => {
      // Invalidate & refetch the assests list
      queryClient.invalidateQueries({ queryKey: ["assests"] });
    },
  });

  return {
    addAssests: mutation.mutateAsync,
    isLoading: mutation.isLoading,
    isError: mutation.isError,
    error: mutation.error,
  };
}
