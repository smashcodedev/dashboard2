import { useQuery } from "@tanstack/react-query";
import { GetCurrentUser } from "../../api/Auth/Auth";

export function useUser() {
  const { data: user, isLoading } = useQuery({
    queryFn: GetCurrentUser,
    queryKey: ["currentUser"],
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  return { user, isLoading };
}
