import { useQuery } from "@tanstack/react-query";
import { fetchMarketing } from "../../api/Marketing/getMarketing";

function useMarketing() {
  const { data: Marketing, isLoading } = useQuery({
    queryFn: fetchMarketing,
    queryKey: ["marketing"],
  });

  return { Marketing, isLoading };
}

export { useMarketing };
