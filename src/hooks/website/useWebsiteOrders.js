import { useQuery } from "@tanstack/react-query";
import { fetchWebsiteOrder } from "../../api/website/getWebsiteOrder";

function useWebsiteOrders() {
  const { data: orderWebsite, isLoading } = useQuery({
    queryKey: ["ordersFromWebsite"],
    queryFn: () => fetchWebsiteOrder(),
  });
  return { orderWebsite, isLoading };
}

export { useWebsiteOrders };
