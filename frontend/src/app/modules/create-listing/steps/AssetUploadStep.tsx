import { PAGE_TITLE } from "@core/components/brand";
import { isAxiosError } from "axios";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { uploadAsset, deleteAsset } from "../services/assets";
import type { ListingAsset } from "../services/assets";

// The server refuses a larger file, after all of it was sent.
const MAX_ASSET_BYTES = 500 * 1024 * 1024;

interface AssetUploadStepProps {
  listingId: string;
  assets: ListingAsset[];
  onAssetsChange: () => void;
  onNext?: () => void;
  onBack?: () => void;
  hideFooter?: boolean;
  showHeading?: boolean;
}

export function AssetUploadStep({
  listingId,
  assets,
  onAssetsChange,
  onNext,
  onBack,
  hideFooter = false,
  showHeading = true,
}: AssetUploadStepProps) {
  const { t } = useTranslation();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  const handleUploadFiles = async (files: File[]) => {
    if (files.length === 0) return;
    if (files.some((file) => file.size > MAX_ASSET_BYTES)) {
      setUploadError(t("listing_files.tooLarge"));
      return;
    }

    setIsUploading(true);
    setUploadError(null);
    setAnnouncement("");

    try {
      for (const file of files) {
        await uploadAsset(listingId, file);
      }

      onAssetsChange();
      setAnnouncement(`Am încărcat: ${files.map((file) => file.name).join(", ")}.`);
    } catch {
      setUploadError("Nu am putut încărca fișierele. Încearcă din nou.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteAsset = async (assetId: string, filename: string) => {
    try {
      setIsUploading(true);
      setUploadError(null);
      await deleteAsset(listingId, assetId);
      onAssetsChange();
      setAnnouncement(`Am șters: ${filename}.`);
      fileInputRef.current?.focus();
    } catch (error) {
      const lastFile = isAxiosError(error) && error.response?.status === 422;
      setUploadError(
        lastFile
          ? "Un anunț publicat sau cumpărat are nevoie de cel puțin un fișier."
          : "Nu am putut șterge fișierul. Încearcă din nou.",
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!isUploading) void handleUploadFiles(files);
    e.target.value = "";
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const files = Array.from(e.dataTransfer.files);
    void handleUploadFiles(files);
  };

  const hasAssets = assets.length > 0;

  return (
    <div className="space-y-8 duration-500">
      {showHeading && (
        <div className="space-y-2 text-center">
          <h2 className={`${PAGE_TITLE} text-2xl`}>Adaugă fișierele de descărcare</h2>
          <p className="text-on-surface-variant">
            Aceasta este cea mai importantă parte, iar anunțurile cu fișiere clare primesc mai multe descărcări.
          </p>
        </div>
      )}

      {uploadError && (
        <div role="alert" className="rounded-2xl border border-error/20 bg-error/10 p-4 text-sm text-error">
          {uploadError}
        </div>
      )}

      <div className="space-y-6">
        <div
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          className="group cursor-pointer space-y-4 rounded-2xl border-2 border-dashed border-outline-variant bg-surface-container-low p-12 text-center transition-colors hover:border-primary hover:bg-primary/5 has-[:focus-visible]:border-primary has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary"
        >
          <label htmlFor="file-input" className="block cursor-pointer">
            <span
              className="material-symbols-outlined mb-4 block text-5xl text-on-surface-variant transition-colors group-hover:text-primary"
              aria-hidden="true"
            >
              cloud_upload
            </span>
            <p className="mb-1 font-semibold text-on-surface">Trage fișierele aici</p>
            <p className="mx-auto max-w-xs text-sm text-on-surface-variant">sau selectează din calculator</p>
            <input
              id="file-input"
              type="file"
              multiple
              onChange={handleFileInputChange}
              ref={fileInputRef}
              className="sr-only"
              accept="*/*"
            />
          </label>
        </div>

        {hasAssets && (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-bold">Fișierele tale ({assets.length})</h3>
            </div>
            <div className="space-y-3">
              {assets.map((asset) => (
                <div
                  key={asset.id}
                  className="group flex items-center justify-between rounded-2xl border border-outline-variant bg-surface-container-low p-4 transition-colors hover:bg-surface-container-high"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <span className="material-symbols-outlined shrink-0 text-primary" aria-hidden="true">
                      file_present
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{asset.originalFilename}</p>
                      <p className="text-xs text-on-surface-variant">{formatFileSize(asset.fileSizeBytes)}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAsset(asset.id, asset.originalFilename)}
                    disabled={isUploading}
                    aria-label={`Șterge ${asset.originalFilename}`}
                    className="shrink-0 rounded-full p-2 text-error transition-colors hover:bg-error/10 disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-sm" aria-hidden="true">
                      delete
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {!hasAssets && !isUploading && (
          <div className="space-y-4 rounded-2xl border-2 border-dashed border-outline-variant bg-surface-container-low p-12 text-center">
            <span className="material-symbols-outlined text-5xl text-on-surface-variant" aria-hidden="true">
              download_for_offline
            </span>
            <p className="mx-auto max-w-xs text-sm text-on-surface-variant">
              Încarcă cel puțin un fișier pentru a putea publica anunțul.
            </p>
          </div>
        )}

        <p role="status" className="sr-only">
          {announcement}
        </p>

        {isUploading && (
          <div className="space-y-4 rounded-2xl border-2 border-dashed border-primary bg-surface-container-low p-12 text-center">
            <span
              className="material-symbols-outlined text-5xl text-primary motion-safe:animate-spin"
              aria-hidden="true"
            >
              progress_activity
            </span>
            <p className="text-sm text-on-surface-variant">Se încarcă fișierele...</p>
          </div>
        )}
      </div>

      {!hideFooter && (
        <div className="flex gap-4 pt-4">
          <button
            type="button"
            onClick={onBack}
            disabled={isUploading}
            className="flex-1 rounded-control border border-outline px-5 py-3 font-semibold transition-colors hover:bg-surface-container-low disabled:opacity-50"
          >
            Înapoi
          </button>
          <button
            type="button"
            disabled={!hasAssets || isUploading}
            onClick={onNext}
            className={`flex-[2] rounded-full px-8 py-4 font-bold shadow-md transition-all ${
              hasAssets && !isUploading
                ? "bg-action-fill text-on-action-fill hover:bg-action-fill-hover"
                : "cursor-not-allowed bg-surface-container-highest text-on-surface-variant shadow-none"
            }`}
          >
            {isUploading ? "Se încarcă..." : "Continuă"}
          </button>
        </div>
      )}
    </div>
  );
}
