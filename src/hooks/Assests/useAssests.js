import { useQuery } from "@tanstack/react-query";
import { fetchAssests } from "../../api/Assests/getAssests";

function useAssests() {
  const { data: Assests, isLoading } = useQuery({
    queryKey: ["assests"],
    queryFn: () => fetchAssests(),
  });
  return { Assests, isLoading };
}

export { useAssests };
