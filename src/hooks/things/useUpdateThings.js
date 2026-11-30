import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateThing } from "../../api/things/updateThing";

export function useUpdateThing() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ id, data }) => updateThing(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["things"] });
    },
  });

  return {
    updateThing: mutation.mutateAsync,
    isLoading: mutation.isLoading,
    isError: mutation.isError,
    error: mutation.error,
  };
}
