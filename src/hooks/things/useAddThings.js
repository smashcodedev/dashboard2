import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addThing } from "../../api/things/addThing";

export function useAddThing() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (newItem) => addThing(newItem),
    onSuccess: () => {
      // Invalidate & refetch the things list
      queryClient.invalidateQueries({ queryKey: ["things"] });
    },
  });

  return {
    addThing: mutation.mutateAsync,
    isLoading: mutation.isLoading,
    isError: mutation.isError,
    error: mutation.error,
  };
}
