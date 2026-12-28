import { QueryClient } from "@tanstack/react-query";

// One shared client: the pages use it for loading, and tracedWrite reads the lists already loaded from it.
// Do not re-read everything every time you return to the tab; data stays fresh 5 minutes (the Refresh button and live listeners keep it current).
export const queryClient = new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, staleTime: 5 * 60 * 1000 } } });
