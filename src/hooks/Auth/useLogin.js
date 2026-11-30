import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { LoginWithEmail } from "../../api/Auth/Auth";

export function useLogin() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { mutate: Login, isPending: isLoading } = useMutation({
    mutationFn: ({ email, password }) => LoginWithEmail(email, password),
    onSuccess: async (data) => {
      toast.success("Welcome Back");
      // Refetch the user in the background; don't block navigation on it
      queryClient.invalidateQueries({ queryKey: ["currentUser"] });

      navigate("/", { replace: true });
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  return { Login, isLoading };
}
