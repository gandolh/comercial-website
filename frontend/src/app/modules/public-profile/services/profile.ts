import { axiosInstance } from "@core/lib/axios";
import type { ListingCard } from "@app/types/listing";
import { mapListingCard, type ListingCardApi } from "@app/modules/categories/services/listings";

export interface PublicUserResponse {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  phone_verified: boolean;
  member_since: string;
  active_listings_count: number;
  total_downloads: number;
}

export async function getPublicProfile(userId: string): Promise<PublicUserResponse> {
  const res = await axiosInstance.get(`/users/${userId}`);
  return res.data;
}

export async function getUserListings(userId: string): Promise<ListingCard[]> {
  const res = await axiosInstance.get<ListingCardApi[]>(`/users/${userId}/listings`, { params: { active: "true" } });
  return res.data.map(mapListingCard);
}
