import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addCosting as addCostingApi } from "../../api/Costing/addCosting";

function useAddCosting() {
  const queryClient = useQueryClient();
  const { mutate: addCosting, isPending: isLoading } = useMutation({
    mutationFn: addCostingApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["costing"] });
    },
  });

  return { addCosting, isLoading };
}
export  {useAddCosting};
