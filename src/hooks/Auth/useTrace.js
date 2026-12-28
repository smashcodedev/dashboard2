import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchTrace } from "../../api/trace/getTrace";

export function useTrace(filters) {
  const q = useInfiniteQuery({
    queryKey: ["trace", filters],
    queryFn: ({ pageParam }) => fetchTrace(filters, pageParam),
    initialPageParam: null,
    getNextPageParam: (last) => last.next,
    refetchOnWindowFocus: false, // keeps reads low
    gcTime: 0,
  });
  // only the error code goes to the console (e.g. failed-precondition = an index is missing)
  if (q.error) console.warn("Trace could not load:", q.error.code);
  return {
    lines: q.data?.pages.flatMap((p) => p.lines) || [],
    isLoading: q.isLoading,
    isError: q.isError,
    hasMore: q.hasNextPage,
    loadMore: q.fetchNextPage,
    isLoadingMore: q.isFetchingNextPage,
    refresh: q.refetch,
    isRefreshing: q.isRefetching && !q.isFetchingNextPage,
  };
}
