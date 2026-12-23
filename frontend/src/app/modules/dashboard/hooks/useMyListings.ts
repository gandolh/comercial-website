import { useQuery } from "@tanstack/react-query";
import { fetchMyListings, type MyListingsParams } from "../services/dashboard";

export function useMyListings(params: MyListingsParams) {
  return useQuery({
    queryKey: ["me", "listings", params],
    queryFn: () => fetchMyListings(params),
    staleTime: 30_000,
  });
}
