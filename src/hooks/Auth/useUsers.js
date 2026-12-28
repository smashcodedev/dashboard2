import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { fetchUsers, makeSuperAdmin, setUserRole } from "../../api/Users/users";

export function useUsers() {
  const q = useQuery({ queryKey: ["users"], queryFn: fetchUsers, staleTime: 30 * 1000 });
  return { users: q.data || [], isLoading: q.isLoading, isError: q.isError };
}

export function useSetUserRole() {
  const queryClient = useQueryClient();
  const { mutate, isPending, variables } = useMutation({
    mutationFn: setUserRole,
    onSuccess: () => toast.success("Saved"),
    onError: () => toast.error("Could not change the role."),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });
  return { setRole: mutate, isSaving: isPending, savingUid: isPending ? variables?.uid : null };
}

export function useMakeSuperAdmin() {
  const queryClient = useQueryClient();
  const { mutate, isPending } = useMutation({
    mutationFn: makeSuperAdmin,
    onSuccess: () => toast.success("Now a super admin"),
    onError: (err) => toast.error(err.code === "permission-denied" ? "Wrong password, or not allowed." : "Could not save."),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["users"] }),
  });
  return { makeSuper: mutate, isSaving: isPending };
}
