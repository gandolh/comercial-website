import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "@core/components/ui";
import { fetchListingAssets, saveAssetFile } from "@app/modules/listings/services/listings";

interface HiddenListingFilesProps {
  listingId: string;
}

export function HiddenListingFiles({ listingId }: HiddenListingFilesProps) {
  const { t } = useTranslation();
  const files = useQuery({ queryKey: ["listing-assets", listingId], queryFn: () => fetchListingAssets(listingId) });
  const [savingId, setSavingId] = useState<string | null>(null);

  if (files.isError && !files.data) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant pt-3 text-sm"
      >
        <span className="text-on-surface-variant">{t("orders.list.filesError")}</span>
        <button type="button" onClick={() => void files.refetch()} className="font-medium text-primary hover:underline">
          {t("orders.list.retry")}
        </button>
      </div>
    );
  }

  if (!files.data || files.data.length === 0) return null;

  const save = async (assetId: string, filename: string) => {
    setSavingId(assetId);
    try {
      await saveAssetFile(listingId, assetId, filename);
    } catch {
      toast.error(t("orders.list.downloadError"));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <ul className="space-y-2 border-t border-outline-variant pt-3">
      {files.data.map((file) => (
        <li key={file.id} className="flex items-center justify-between gap-4 text-sm">
          <span className="min-w-0 truncate text-on-surface-variant">{file.original_filename}</span>
          <button
            type="button"
            onClick={() => void save(file.id, file.original_filename)}
            disabled={savingId === file.id}
            aria-label={t("orders.list.downloadActionNamed", { title: file.original_filename })}
            className="flex shrink-0 items-center gap-1 font-medium text-primary hover:underline disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              download
            </span>
            {savingId === file.id ? t("listing_files.downloading") : t("orders.list.downloadAction")}
          </button>
        </li>
      ))}
    </ul>
  );
}
