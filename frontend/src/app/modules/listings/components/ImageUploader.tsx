import { useRef, useState } from "react";
import { Button } from "@core/components/ui";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface ImageUploaderProps {
  existingCount: number;
  onUploadFiles: (files: File[]) => Promise<void>;
}

export function ImageUploader({ existingCount, onUploadFiles }: ImageUploaderProps) {
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const remainingSlots = Math.max(0, 10 - existingCount);

  async function handleFiles(input: FileList | null) {
    if (!input || input.length === 0) {
      return;
    }

    const selected = Array.from(input).slice(0, remainingSlots);
    const mimeError = selected.find((file) => !ALLOWED_MIME_TYPES.includes(file.type));
    if (mimeError) {
      setError("Formatul fișierului nu este suportat. Acceptăm JPG, PNG, WebP.");
      return;
    }

    const sizeError = selected.find((file) => file.size > MAX_FILE_SIZE_BYTES);
    if (sizeError) {
      setError("Un fișier depășește 10MB. Redu dimensiunea și încearcă din nou.");
      return;
    }

    setError(null);
    setAnnouncement("");
    setIsUploading(true);
    try {
      await onUploadFiles(selected);
      setAnnouncement(`Am încărcat: ${selected.map((file) => file.name).join(", ")}.`);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  return (
    <section className="space-y-3">
      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          if (remainingSlots === 0 || isUploading) {
            return;
          }
          void handleFiles(event.dataTransfer.files);
        }}
        className="rounded-2xl border-2 border-dashed border-outline bg-surface-container p-6 text-center"
      >
        <p className="font-semibold text-on-surface">Trage poze aici sau selectează din telefon</p>
        <p className="mt-1 text-sm text-on-surface-variant">
          JPG, PNG, WebP. Maxim 10MB per fișier. {remainingSlots} sloturi rămase.
        </p>
        <Button
          type="button"
          size="sm"
          disabled={remainingSlots === 0}
          loading={isUploading}
          onClick={() => fileInputRef.current?.click()}
          className="mt-4"
          iconLeft="add_photo_alternate"
        >
          {remainingSlots === 0 ? "Ai atins limita de 10 poze" : "Alege poze"}
        </Button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(event) => void handleFiles(event.target.files)}
      />

      {error ? (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      ) : null}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </section>
  );
}
