import { useQuery } from "@tanstack/react-query";
import { getPublicProfile, getUserListings } from "../services/profile";

export function usePublicProfile(userId: string) {
  return useQuery({
    queryKey: ["public-profile", userId],
    queryFn: () => getPublicProfile(userId),
    enabled: !!userId,
  });
}

export function useUserListings(userId: string) {
  return useQuery({
    queryKey: ["user-listings", userId],
    queryFn: () => getUserListings(userId),
    enabled: !!userId,
  });
}
