import { isFree } from "@core/lib/formatters";
import { FavoriteToggle } from "@app/modules/favorites/components/FavoriteToggle";
import { Link } from "@core/lib/router";
import { useTranslation } from "react-i18next";
import { useAuth } from "@core/lib/auth";
import { useNavigate } from "@core/lib/router";
import { signInPath } from "@app/routes/RequireSignIn";
import { useState } from "react";
import { savePrimaryFile } from "@app/modules/listings/services/listings";
import { Button, toast } from "@core/components/ui";
import { Panel } from "./Panel";
import { ContactSellerModal } from "@app/modules/messaging/components/ContactSellerModal";

interface PricingCardProps {
  listingId: string;
  sellerId: string;
  sellerName: string;
  title: string;
  priceRon: number | null;
  viewCount: number;
  downloadCount?: number;
  isDigitalAsset?: boolean;
  canDownload?: boolean;
}

export function PricingCard({
  listingId,
  sellerId,
  sellerName,
  title,
  priceRon,
  viewCount,
  downloadCount = 0,
  isDigitalAsset = false,
  canDownload = false,
}: PricingCardProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const isOwner = user?.id === sellerId;
  const navigate = useNavigate();
  const [isDownloading, setIsDownloading] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);

  const handleDownload = async () => {
    if (!user) {
      navigate(signInPath(`/anunturi/${listingId}`));
      return;
    }
    setIsDownloading(true);
    try {
      await savePrimaryFile(listingId);
    } catch (error) {
      // eslint-disable-next-line no-console -- a developer diagnostic; the user is told through the UI
      console.error("Download failed:", error);
      toast.error(t("orders.list.downloadError"));
    } finally {
      setIsDownloading(false);
    }
  };

  const contact = () => {
    if (!user) {
      navigate(signInPath(`/anunturi/${listingId}`));
      return;
    }
    setIsContactModalOpen(true);
  };

  return (
    <Panel aria-label="Preț" className="gap-4">
      <div className="flex items-start justify-between gap-3">
        <h1 className="font-headline font-extrabold tracking-[-0.01em] text-on-surface max-md:text-2xl max-md:leading-[1.875rem] md:text-title">
          {title}
        </h1>
        <FavoriteToggle listingId={listingId} className="size-11 flex-none bg-surface-container-low shadow-none" />
      </div>
      <p className="text-3xl leading-9 font-extrabold text-gold-ink tabular-nums">
        {!isFree(priceRon) ? (
          <>
            {priceRon.toLocaleString("ro-RO")}
            <small className="ml-1.5 text-lg font-bold tracking-[0.04em]">RON</small>
          </>
        ) : (
          "Gratuit"
        )}
      </p>

      <div className="flex flex-col gap-3">
        {isOwner ? (
          <Link
            to={`/anunturi/${listingId}/editeaza`}
            className="inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-control bg-action-fill px-5 text-body font-bold tracking-wide text-on-action-fill no-underline transition-colors hover:bg-action-fill-hover focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:brightness-90"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              edit
            </span>
            {t("listing.actions.edit")}
          </Link>
        ) : isDigitalAsset ? (
          <>
            {canDownload && (
              <Button
                onClick={() => void handleDownload()}
                disabled={isDownloading}
                iconLeft="download"
                className="w-full"
              >
                {isDownloading ? "Se descarcă..." : t("listing.download.button")}
              </Button>
            )}
            <Button variant="secondary" onClick={contact} iconLeft="mail" className="w-full">
              {t("listing.download.contactAuthor")}
            </Button>
          </>
        ) : (
          <Button onClick={contact} iconLeft="chat" className="w-full">
            Trimite mesaj
          </Button>
        )}
      </div>

      <ContactSellerModal
        listingId={listingId}
        sellerName={sellerName}
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
      />

      <div className="flex justify-between gap-3 border-t border-outline-variant pt-4 text-control text-on-surface-variant tabular-nums">
        {isDigitalAsset && (
          <span className="inline-flex items-center gap-2">
            <span className="material-symbols-outlined" style={{ fontSize: "18px" }} aria-hidden="true">
              download
            </span>
            {t("listing.specs.downloads", { count: downloadCount })}
          </span>
        )}
        <span className="ml-auto inline-flex items-center gap-2">
          <span className="material-symbols-outlined" style={{ fontSize: "18px" }} aria-hidden="true">
            visibility
          </span>
          {viewCount} vizualizări
        </span>
      </div>
    </Panel>
  );
}
