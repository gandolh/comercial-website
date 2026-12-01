import { axiosInstance } from "@core/lib/axios";
import type { ListingImage } from "@app/types/listing";

interface ListingImageApi {
  id: string;
  listing_id: string;
  url: string;
  position: number;
}

export interface UploadImageOptions {
  onUploadProgress?: (progress: number) => void;
}

export interface PutFileOptions {
  onUploadProgress?: (progress: number) => void;
}

export async function uploadImage(listingId: string, file: File, options?: UploadImageOptions): Promise<ListingImage> {
  const form = new FormData();
  form.append("file", file, file.name);

  const response = await axiosInstance.post<ListingImageApi>(`/listings/${listingId}/images`, form, {
    onUploadProgress: (event) => {
      if (!options?.onUploadProgress || !event.total) return;
      const progress = Math.round((event.loaded * 100) / event.total);
      options.onUploadProgress(progress);
    },
  });

  return mapImage(response.data);
}

/**
 * @deprecated Use uploadImage() instead.
 * Kept for backward compatibility with useListingImages hook.
 * Performs the full upload in one step and stashes the resulting image on a
 * per-request token so that the subsequent putImageToSignedUrl/commitImage
 * calls are no-ops that still return the correct data.
 */
const _pendingUploads = new Map<string, ListingImage>();

export async function requestUploadUrl(
  listingId: string,
  file: File,
  options?: PutFileOptions,
): Promise<{ upload_url: string; s3_key: string; public_url: string }> {
  const image = await uploadImage(listingId, file, options);
  const token = `__done__${image.id}`;
  _pendingUploads.set(token, image);
  return { upload_url: token, s3_key: token, public_url: image.url };
}

export async function putImageToSignedUrl(_uploadUrl: string, _file: File, _options?: PutFileOptions): Promise<void> {
  // Upload was already performed.  Nothing to do.
}

export async function commitImage(
  _listingId: string,
  data: { s3_key: string; width?: number; height?: number; bytes?: number },
): Promise<ListingImage> {
  const stashed = _pendingUploads.get(data.s3_key);
  if (stashed) {
    _pendingUploads.delete(data.s3_key);
    return stashed;
  }
  throw new Error("commitImage: no pending upload found for key " + data.s3_key);
}

export async function reorderImages(listingId: string, order: string[]): Promise<ListingImage[]> {
  const response = await axiosInstance.patch<ListingImageApi[]>(`/listings/${listingId}/images/reorder`, {
    order,
  });
  return response.data.map(mapImage);
}

export async function deleteImage(listingId: string, imageId: string): Promise<void> {
  await axiosInstance.delete(`/listings/${listingId}/images/${imageId}`);
}

function mapImage(image: ListingImageApi): ListingImage {
  return {
    id: image.id,
    url: image.url,
    position: image.position,
  };
}
