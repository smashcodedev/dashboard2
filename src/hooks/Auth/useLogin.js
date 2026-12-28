import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { LoginWithEmail } from "../../api/Auth/Auth";

/** The login page leaves by itself once the live session knows who is signed in. */
export function useLogin() {
  const { mutate: Login, isPending: isLoading } = useMutation({
    mutationFn: ({ email, password }) => LoginWithEmail(email, password),
    onSuccess: () => toast.success("Welcome Back"),
    onError: (err) => toast.error(err.message),
  });

  return { Login, isLoading };
}
