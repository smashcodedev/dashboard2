import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateDamag } from "../../api/Damag/updateDamag";

export function useUpdateDamag() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ id, data }) => updateDamag(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["damag"] });
    },
  });

  return {
    updateDamag: mutation.mutateAsync,
    isLoading: mutation.isLoading,
    isError: mutation.isError,
    error: mutation.error,
  };
}
