import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addDamag } from "../../api/Damag/addDamag";

export function useAddDamag() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (newItem) => addDamag(newItem),
    onSuccess: () => {
      // Invalidate & refetch the assests list
      queryClient.invalidateQueries({ queryKey: ["damag"] });
    },
  });

  return {
    addDamag: mutation.mutateAsync,
    isLoading: mutation.isLoading,
    isError: mutation.isError,
    error: mutation.error,
  };
}
