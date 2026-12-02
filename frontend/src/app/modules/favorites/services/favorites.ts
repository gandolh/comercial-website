import { axiosInstance } from "@core/lib/axios";
import type { ListingsPage } from "@app/types/listing";
import { mapListingCard, type ListingCardApi } from "@app/modules/categories/services/listings";

const PER_PAGE = 12;

interface FavoriteIdsApi {
  ids: string[];
}

export async function fetchFavoriteIds(): Promise<string[]> {
  const response = await axiosInstance.get<FavoriteIdsApi>("/me/favorites/ids");
  return response.data.ids;
}

export async function addFavorite(id: string): Promise<void> {
  await axiosInstance.post(`/favorites/${id}`);
}

export async function removeFavorite(id: string): Promise<void> {
  await axiosInstance.delete(`/favorites/${id}`);
}

export async function fetchFavoritesPage(page: number): Promise<ListingsPage> {
  const response = await axiosInstance.get<ListingCardApi[]>("/me/favorites");
  const listings = response.data.map(mapListingCard);
  const totalPages = Math.max(1, Math.ceil(listings.length / PER_PAGE));
  const current = Math.min(Math.max(1, Number.isFinite(page) ? page : 1), totalPages);
  return {
    listings: listings.slice((current - 1) * PER_PAGE, current * PER_PAGE),
    totalCount: listings.length,
    totalPages,
    page: current,
  };
}
