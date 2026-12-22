import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { toast } from "@core/components/ui";
import type { ListingImage } from "@app/types/listing";

import { useListingImagesMutations } from "../hooks/useListingImages";
import { ImageThumbnail } from "./ImageThumbnail";
import { moveImage } from "../lib/move-image";
import { ImageUploader } from "./ImageUploader";

interface ImageGalleryEditorProps {
  listingId: string;
  images: ListingImage[];
  onImagesChange?: (images: ListingImage[]) => void;
}

export function ImageGalleryEditor({ listingId, images, onImagesChange }: ImageGalleryEditorProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [localImages, setLocalImages] = useState<ListingImage[]>(images);
  const [announcement, setAnnouncement] = useState("");
  const gallery = useRef<HTMLDivElement>(null);
  const focusAfterMove = useRef<{ id: string; move: "earlier" | "later" } | null>(null);
  const mutations = useListingImagesMutations(listingId);

  // The listing's pictures win whenever they change: after an upload that failed half way, the ones that did arrive
  // must be here too, or an order would not name them all.
  const imagesKey = images.map((image) => `${image.id}:${image.position}`).join();
  const [seenImagesKey, setSeenImagesKey] = useState(imagesKey);
  if (imagesKey !== seenImagesKey) {
    setSeenImagesKey(imagesKey);
    setLocalImages(images);
  }

  const sortedImages = useMemo(() => [...localImages].sort((a, b) => a.position - b.position), [localImages]);

  async function handleUpload(files: File[]) {
    try {
      const created = await mutations.uploadFiles(files);
      const next = [...sortedImages, ...created].sort((a, b) => a.position - b.position);
      setLocalImages(next);
      onImagesChange?.(next);
    } catch {
      toast.error("Nu am putut încărca pozele. Încearcă din nou.");
    }
  }

  async function handleDelete(imageId: string) {
    try {
      await mutations.deleteImage(imageId);
      const next = sortedImages
        .filter((image) => image.id !== imageId)
        .map((image, index) => ({ ...image, position: index }));
      setLocalImages(next);
      onImagesChange?.(next);
    } catch {
      toast.error("Nu am putut șterge poza.");
    }
  }

  async function handleReorder(targetId: string) {
    if (!draggingId || draggingId === targetId) {
      return;
    }

    const fromIndex = sortedImages.findIndex((image) => image.id === draggingId);
    const toIndex = sortedImages.findIndex((image) => image.id === targetId);

    if (fromIndex < 0 || toIndex < 0) {
      return;
    }

    const reordered = [...sortedImages];
    const [moved] = reordered.splice(fromIndex, 1);
    if (!moved) {
      return;
    }
    reordered.splice(toIndex, 0, moved);

    const normalized = reordered.map((image, index) => ({ ...image, position: index }));
    setLocalImages(normalized);
    setDraggingId(null);

    try {
      await mutations.reorderImages(normalized.map((image) => image.id));
      onImagesChange?.(normalized);
    } catch {
      toast.error("Nu am putut salva ordinea pozelor.");
    }
  }

  async function handleMove(imageId: string, step: -1 | 1) {
    const normalized = moveImage(sortedImages, imageId, step);
    if (!normalized) {
      return;
    }

    const place = normalized.findIndex((image) => image.id === imageId);
    focusAfterMove.current = { id: imageId, move: step === 1 ? "later" : "earlier" };
    setAnnouncement(`Poza a fost mutată pe locul ${place + 1} din ${normalized.length}.`);
    setLocalImages(normalized);

    try {
      await mutations.reorderImages(normalized.map((image) => image.id));
      onImagesChange?.(normalized);
    } catch {
      toast.error("Nu am putut salva ordinea pozelor.");
    }
  }

  useLayoutEffect(() => {
    const target = focusAfterMove.current;
    focusAfterMove.current = null;
    const card = target ? gallery.current?.querySelector(`[data-image-id="${target.id}"]`) : null;
    const button =
      card?.querySelector<HTMLElement>(`[data-move="${target?.move}"]`) ??
      card?.querySelector<HTMLElement>("[data-move]");
    button?.focus();
  }, [sortedImages]);

  async function setAsCover(imageId: string) {
    const without = sortedImages.filter((image) => image.id !== imageId);
    const cover = sortedImages.find((image) => image.id === imageId);
    if (!cover) {
      return;
    }

    const normalized = [cover, ...without].map((image, index) => ({ ...image, position: index }));
    setLocalImages(normalized);

    try {
      await mutations.reorderImages(normalized.map((image) => image.id));
      onImagesChange?.(normalized);
    } catch {
      toast.error("Nu am putut seta poza de copertă.");
    }
  }

  return (
    <section className="space-y-6">
      <ImageUploader existingCount={sortedImages.length} onUploadFiles={handleUpload} />

      <div ref={gallery} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {sortedImages.map((image, index) => (
          <ImageThumbnail
            key={image.id}
            image={image}
            index={index}
            count={sortedImages.length}
            isCover={index === 0}
            onDelete={(id) => void handleDelete(id)}
            onSetAsCover={(id) => void setAsCover(id)}
            onMove={(id, step) => void handleMove(id, step)}
            onDragStart={setDraggingId}
            onDropOn={(id) => void handleReorder(id)}
          />
        ))}
      </div>

      <p role="status" className="sr-only">
        {announcement}
      </p>
    </section>
  );
}
