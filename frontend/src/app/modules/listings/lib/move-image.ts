/** The images with `imageId` moved `step` places (-1 earlier, 1 later), positions renumbered; null when it cannot move. */
export function moveImage<T extends { id: string }>(
  images: T[],
  imageId: string,
  step: -1 | 1,
): (T & { position: number })[] | null {
  const from = images.findIndex((image) => image.id === imageId);
  const to = from + step;
  if (from < 0 || to < 0 || to >= images.length) {
    return null;
  }

  const reordered = [...images];
  const [moved] = reordered.splice(from, 1);
  if (!moved) {
    return null;
  }
  reordered.splice(to, 0, moved);
  return reordered.map((image, index) => ({ ...image, position: index }));
}
