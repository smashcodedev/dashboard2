import { useQuery } from "@tanstack/react-query";
import { fetchSaleById } from "../../api/Sales/getSaleById";

function useSalesById(id) {
    const { data: sale, isLoading, error } = useQuery({
        queryKey: ["sale", id],
        queryFn: () => fetchSaleById(id),
        enabled: !!id,
    });

    return { sale, isLoading, error };
}

export { useSalesById };