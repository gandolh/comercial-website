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
