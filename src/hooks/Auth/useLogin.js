import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { LoginWithEmail, GetCurrentUser } from "../../api/Auth/Auth";

export function useLogin() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { mutate: Login, isPending: isLoading } = useMutation({
    mutationFn: ({ email, password }) => LoginWithEmail(email, password),
    onSuccess: async (data) => {
      toast.success("Welcome Back");
      // Load the signed-in user before leaving the login page; otherwise the
      // route guard still sees the old "not logged in" value and sends you back.
      await queryClient.fetchQuery({ queryKey: ["currentUser"], queryFn: GetCurrentUser, staleTime: 0 });

      navigate("/", { replace: true });
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  return { Login, isLoading };
}
