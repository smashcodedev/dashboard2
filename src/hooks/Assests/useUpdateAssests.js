import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateAssests } from "../../api/Assests/updateAssests";

export function useUpdateAssests() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ id, data }) => updateAssests(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assests"] });
    },
  });

  return {
    updateAssests: mutation.mutateAsync,
    isLoading: mutation.isLoading,
    isError: mutation.isError,
    error: mutation.error,
  };
}
