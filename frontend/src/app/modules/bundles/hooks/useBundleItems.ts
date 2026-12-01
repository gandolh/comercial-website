import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchBundleItems, setBundleItems } from "../services/bundles.service";
import type { BundleChildCard } from "../types/bundle";

export function useBundleItems(listingId: string, isBundle: boolean) {
  return useQuery<BundleChildCard[]>({
    queryKey: ["bundle-items", listingId],
    queryFn: () => fetchBundleItems(listingId),
    enabled: Boolean(listingId) && isBundle,
    staleTime: 60_000,
  });
}

export function useSetBundleItems(listingId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (childIds: string[]) => setBundleItems(listingId, childIds),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["bundle-items", listingId] });
    },
  });
}
