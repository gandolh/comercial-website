import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ListingImage } from "@app/types/listing";

import { deleteImage, reorderImages, uploadImage } from "../services/images";

const MAX_CONCURRENT_UPLOADS = 3;

export function useListingImagesMutations(listingId: string) {
  const queryClient = useQueryClient();
  const [progressByFile, setProgressByFile] = useState<Record<string, number>>({});

  const uploadMutation = useMutation({
    mutationFn: ({ file, onUploadProgress }: { file: File; onUploadProgress: (progress: number) => void }) =>
      uploadImage(listingId, file, { onUploadProgress }),
    onSuccess: invalidateListing,
  });

  const reorderMutation = useMutation({
    mutationFn: (order: string[]) => reorderImages(listingId, order),
    onSuccess: invalidateListing,
  });

  const deleteMutation = useMutation({
    mutationFn: (imageId: string) => deleteImage(listingId, imageId),
    onSuccess: invalidateListing,
  });

  async function uploadFiles(files: File[]): Promise<ListingImage[]> {
    const queue = [...files];
    const uploaded: ListingImage[] = [];

    const workers = Array.from({
      length: Math.min(MAX_CONCURRENT_UPLOADS, queue.length),
    }).map(async () => {
      while (queue.length > 0) {
        const file = queue.shift();
        if (!file) {
          break;
        }

        const fileKey = `${file.name}-${file.lastModified}`;

        const image = await uploadMutation.mutateAsync({
          file,
          onUploadProgress: (progress) => {
            setProgressByFile((prev) => ({ ...prev, [fileKey]: progress }));
          },
        });

        uploaded.push(image);
        setProgressByFile((prev) => ({ ...prev, [fileKey]: 100 }));
      }
    });

    await Promise.all(workers);
    return uploaded.sort((a, b) => a.position - b.position);
  }

  function invalidateListing() {
    void queryClient.invalidateQueries({ queryKey: ["listing", listingId] });
    void queryClient.invalidateQueries({ queryKey: ["listing-related", listingId] });
    void queryClient.invalidateQueries({ queryKey: ["favorites"] });
  }

  const isUploading = uploadMutation.isPending;

  return {
    uploadFiles,
    reorderImages: reorderMutation.mutateAsync,
    deleteImage: deleteMutation.mutateAsync,
    isUploading,
    isReordering: reorderMutation.isPending,
    isDeleting: deleteMutation.isPending,
    progressByFile,
  };
}
