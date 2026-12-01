import { axiosInstance } from "@core/lib/axios";
import type { ListingAsset } from "@app/types/listing";

export type { ListingAsset };

interface ListingAssetApi {
  id: string;
  listing_id: string;
  original_filename: string;
  file_size_bytes: number;
  content_type: string;
  position: number;
  created_at: string;
}

export interface UploadAssetOptions {
  onUploadProgress?: (progress: number) => void;
}

export async function uploadAsset(listingId: string, file: File, options?: UploadAssetOptions): Promise<ListingAsset> {
  const form = new FormData();
  form.append("file", file, file.name);

  const response = await axiosInstance.post<ListingAssetApi>(`/listings/${listingId}/assets`, form, {
    onUploadProgress: (event) => {
      if (!options?.onUploadProgress || !event.total) return;
      const progress = Math.round((event.loaded * 100) / event.total);
      options.onUploadProgress(progress);
    },
  });

  return mapAsset(response.data);
}

export async function deleteAsset(listingId: string, assetId: string): Promise<void> {
  await axiosInstance.delete(`/listings/${listingId}/assets/${assetId}`);
}

function mapAsset(asset: ListingAssetApi): ListingAsset {
  return {
    id: asset.id,
    originalFilename: asset.original_filename,
    fileSizeBytes: asset.file_size_bytes,
    contentType: asset.content_type,
    position: asset.position,
    publicUrl: undefined,
  };
}
