import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteThings  as deleteThingsApi} from "../../api/things/deleteThings";

function useDelThings() {
  const queryClient = useQueryClient();
  const { mutate: deleteThings, isPending: isLoading } = useMutation({
    mutationFn: deleteThingsApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["things"] });
    },
  });

  return { deleteThings, isLoading };
}

export { useDelThings };
