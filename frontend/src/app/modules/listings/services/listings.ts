import { apiUrl } from "@core/lib/api-url";
import { axiosInstance } from "@core/lib/axios";
import type { ListingCard, ListingDetail } from "@app/types/listing";
import { mapListingCard } from "@app/modules/categories/services/listings";

interface ListingImageApi {
  id: string;
  url: string;
  position: number;
}

interface ListingAssetApi {
  id: string;
  original_filename: string;
  file_size_bytes: number;
  content_type: string;
  position: number;
}

interface ListingSellerApi {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  phone_verified: boolean;
  member_since: string;
  active_listings_count: number;
}

interface ListingDetailApi {
  id: string;
  title: string;
  description: string;
  price_ron: number | null;
  category: string;
  category_label: string;
  images: ListingImageApi[];
  view_count: number;
  posted_at: string;
  expires_at: string;
  active: boolean;
  seller: ListingSellerApi;
  license_type?: "personal" | "commercial" | "extended";
  file_format?: string;
  file_size_bytes?: number;
  download_count?: number;
  assets?: ListingAssetApi[];
  rating_avg?: number | null;
  rating_count?: number;
  is_bundle?: boolean;
  can_download?: boolean;
}

export function mapListingDetail(detail: ListingDetailApi): ListingDetail {
  return {
    id: detail.id,
    title: detail.title,
    description: detail.description,
    priceRon: detail.price_ron,
    category: detail.category,
    categoryLabel: detail.category_label,
    images: detail.images,
    viewCount: detail.view_count,
    postedAt: detail.posted_at,
    expiresAt: detail.expires_at,
    active: detail.active,
    seller: {
      id: detail.seller.id,
      displayName: detail.seller.display_name,
      avatarUrl: detail.seller.avatar_url,
      phoneVerified: detail.seller.phone_verified,
      memberSince: detail.seller.member_since,
      activeListingsCount: detail.seller.active_listings_count,
    },
    licenseType: detail.license_type,
    fileFormat: detail.file_format,
    fileSizeBytes: detail.file_size_bytes,
    downloadCount: detail.download_count,
    assets: (detail.assets ?? []).map((asset) => ({
      id: asset.id,
      originalFilename: asset.original_filename,
      fileSizeBytes: asset.file_size_bytes,
      contentType: asset.content_type,
      position: asset.position,
    })),
    ratingAvg: detail.rating_avg ?? null,
    ratingCount: detail.rating_count ?? 0,
    isBundle: detail.is_bundle ?? false,
    canDownload: detail.can_download ?? false,
  };
}

export interface UpdateListingRequest {
  title?: string;
  description?: string;
  price_ron?: number | null;
  category?: string;
  active?: boolean;
}

export async function updateListing(id: string, patch: UpdateListingRequest): Promise<void> {
  await axiosInstance.patch(`/listings/${id}`, patch);
}

export async function renewListing(id: string): Promise<void> {
  await axiosInstance.post(`/listings/${id}/renew`);
}

export async function deactivateListing(id: string): Promise<void> {
  await axiosInstance.post(`/listings/${id}/deactivate`);
}

export async function activateListing(id: string): Promise<void> {
  await axiosInstance.post(`/listings/${id}/activate`);
}

export async function deleteListing(id: string): Promise<void> {
  await axiosInstance.delete(`/listings/${id}`);
}

export async function fetchListingDetail(id: string): Promise<ListingDetail> {
  const response = await axiosInstance.get<ListingDetailApi>(`/listings/${id}`);
  return mapListingDetail(response.data);
}

export async function fetchRelatedListings(id: string): Promise<ListingCard[]> {
  const response = await axiosInstance.get<
    Array<{
      id: string;
      title: string;
      price_ron: number | null;
      category: string;
      cover_url: string | null;
      seller_verified: boolean;
      posted_at: string;
      active: boolean;
      expires_at: string;
    }>
  >(`/listings/${id}/related`);

  return response.data.map(mapListingCard);
}

export async function fetchSellerPhone(listingId: string): Promise<string> {
  const response = await axiosInstance.get<{ phone: string }>(`/listings/${listingId}/seller-phone`);
  return response.data.phone;
}

export interface ListingAssetMeta {
  id: string;
  original_filename: string;
  file_size_bytes: number;
  content_type: string;
  position: number;
}

export async function fetchListingAssets(listingId: string): Promise<ListingAssetMeta[]> {
  const response = await axiosInstance.get<ListingAssetMeta[]>(`/listings/${listingId}/assets`);
  return response.data;
}

function getAssetDownloadUrl(listingId: string, assetId: string): string {
  return apiUrl(`/listings/${listingId}/assets/${assetId}/download`);
}

export async function saveAssetFile(listingId: string, assetId: string, filename: string): Promise<void> {
  const token = localStorage.getItem("auth_token");
  const response = await fetch(getAssetDownloadUrl(listingId, assetId), {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) throw new Error("Download failed");
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
}

export async function savePrimaryFile(listingId: string): Promise<void> {
  const assets = await fetchListingAssets(listingId);
  const primary = [...assets].sort((a, b) => a.position - b.position)[0];
  if (!primary) throw new Error("The listing has no file");
  await saveAssetFile(listingId, primary.id, primary.original_filename);
}
