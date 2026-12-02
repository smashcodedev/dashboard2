import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteDamag  as deleteDamagApi} from "../../api/Damag/delDamag";

function useDelDamag() {
  const queryClient = useQueryClient();
  const { mutate: deleteDamag, isPending: isLoading } = useMutation({
    mutationFn: deleteDamagApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["damag"] });
    },
  });

  return { deleteDamag, isLoading };
}

export { useDelDamag };
