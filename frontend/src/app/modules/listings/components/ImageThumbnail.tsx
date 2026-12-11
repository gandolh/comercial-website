import type { ListingImage } from "@app/types/listing";

interface ImageThumbnailProps {
  image: ListingImage;
  index: number;
  count: number;
  isCover: boolean;
  onDelete: (imageId: string) => void;
  onSetAsCover: (imageId: string) => void;
  onMove: (imageId: string, step: -1 | 1) => void;
  onDragStart: (imageId: string) => void;
  onDropOn: (imageId: string) => void;
}

const MOVE_BUTTON = "flex h-8 w-8 items-center justify-center rounded-full bg-surface-bright/90 text-on-surface";

export function ImageThumbnail({
  image,
  index,
  count,
  isCover,
  onDelete,
  onSetAsCover,
  onMove,
  onDragStart,
  onDropOn,
}: ImageThumbnailProps) {
  return (
    <article
      data-image-id={image.id}
      draggable
      onDragStart={() => onDragStart(image.id)}
      onDragOver={(event) => event.preventDefault()}
      onDrop={() => onDropOn(image.id)}
      className="relative overflow-hidden rounded-xl border border-outline-variant bg-surface"
    >
      <img src={image.url} alt={`Poza ${index + 1}`} className="aspect-square w-full object-cover" />

      <div className="absolute top-2 left-2 flex gap-2">
        {isCover ? (
          <span className="rounded-full bg-nav-band px-2 py-1 text-xs font-bold text-on-nav-band">Copertă</span>
        ) : (
          <button
            type="button"
            onClick={() => onSetAsCover(image.id)}
            aria-label={`Setează copertă: poza ${index + 1}`}
            className="rounded-full bg-surface-bright/90 px-2 py-1 text-xs font-semibold text-on-surface"
          >
            Setează copertă
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => onDelete(image.id)}
        className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-error text-on-error"
        aria-label={`Șterge poza ${index + 1}`}
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          delete
        </span>
      </button>

      <div className="absolute bottom-2 left-2 flex gap-2">
        {index > 0 ? (
          <button
            type="button"
            data-move="earlier"
            onClick={() => onMove(image.id, -1)}
            className={MOVE_BUTTON}
            aria-label={`Mută mai devreme: poza ${index + 1}`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
        ) : null}
        {index < count - 1 ? (
          <button
            type="button"
            data-move="later"
            onClick={() => onMove(image.id, 1)}
            className={MOVE_BUTTON}
            aria-label={`Mută mai târziu: poza ${index + 1}`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_forward
            </span>
          </button>
        ) : null}
      </div>
    </article>
  );
}
