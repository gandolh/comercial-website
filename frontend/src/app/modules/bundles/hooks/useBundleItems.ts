import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchBundleItems, setBundleItems } from "../services/bundles.service";
import type { ListingDetail } from "@app/types/listing";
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
    onSuccess: (_saved, childIds) => {
      // The API's rule: a list turns the bundle on, an empty one turns it off.
      queryClient.setQueryData<ListingDetail>(
        ["listing", listingId],
        (listing) => listing && { ...listing, isBundle: childIds.length > 0 },
      );
      void queryClient.invalidateQueries({ queryKey: ["bundle-items", listingId] });
    },
  });
}
