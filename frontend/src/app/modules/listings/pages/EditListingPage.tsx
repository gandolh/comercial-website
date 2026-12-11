import { PAGE_TITLE, SECTION_RULE, SECTION_TITLE } from "@core/components/brand";
import { useEffect } from "react";
import { useParams, useNavigate } from "@core/lib/router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { toast } from "@core/components/ui";
import { fetchListingDetail } from "@app/modules/listings/services/listings";
import { useListingMutations } from "@app/modules/listings/hooks/useListingMutations";
import { DetailsStep } from "@app/modules/create-listing/steps/DetailsStep";
import { LocationPriceStep } from "@app/modules/create-listing/steps/LocationPriceStep";
import { AssetUploadStep } from "@app/modules/create-listing/steps/AssetUploadStep";
import { PhotosStep } from "@app/modules/create-listing/steps/PhotosStep";
import { RenewButton } from "@app/modules/listings/components/RenewButton";
import { BundleManagerSection } from "@app/modules/bundles/components/BundleManagerSection";
import { useAuth } from "@core/lib/auth";
import { RequireSignIn } from "@app/routes/RequireSignIn";
import { ChevronLeft } from "lucide-react";

export function EditListingPage() {
  return (
    <RequireSignIn>
      <EditListing />
    </RequireSignIn>
  );
}

function EditListing() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { update, deactivate, activate } = useListingMutations();

  const {
    data: listing,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["listing", id],
    queryFn: () => fetchListingDetail(id),
    enabled: !!id,
  });

  useEffect(() => {
    if (listing && user && listing.seller.id !== user.id) {
      toast.error("Nu ai permisiunea să editezi acest anunț");
      navigate(`/anunturi/${id}`);
    }
  }, [listing, user, id, navigate]);

  if (isLoading) {
    return (
      <main className="mx-auto max-w-2xl py-24 text-center" aria-busy="true">
        <span className="material-symbols-outlined text-5xl text-primary motion-safe:animate-spin" aria-hidden="true">
          progress_activity
        </span>
        <span className="sr-only">Se încarcă anunțul…</span>
      </main>
    );
  }

  if (error || !listing) {
    return (
      <main className="mx-auto max-w-2xl space-y-4 py-24 text-center">
        <h1 className={`${PAGE_TITLE} text-2xl`}>Anunțul nu a fost găsit.</h1>
        <button onClick={() => navigate("/")} className="font-bold text-primary hover:underline">
          Înapoi la prima pagină
        </button>
      </main>
    );
  }

  const handleUpdate = async (patch: Record<string, unknown>) => {
    try {
      await update.mutateAsync({ id: listing.id, patch });
      toast.success(t("edit.success"));
    } catch {
      toast.error("Nu am putut actualiza anunțul.");
    }
  };

  const toggleActive = async () => {
    try {
      if (listing.active) {
        await deactivate.mutateAsync(listing.id);
      } else {
        await activate.mutateAsync(listing.id);
      }
      toast.success(t("edit.success"));
    } catch {
      toast.error("Nu am putut schimba statusul anunțului.");
    }
  };

  return (
    <main className="mt-8 pb-24">
      <div className="mx-auto max-w-4xl space-y-12 px-6">
        <button
          onClick={() => navigate(`/anunturi/${listing.id}`)}
          className="flex items-center gap-2 font-medium text-on-surface-variant transition-colors hover:text-on-surface"
        >
          <ChevronLeft className="h-4 w-4" />
          Înapoi la anunț
        </button>

        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <h1 className={`${PAGE_TITLE} text-3xl`}>{t("edit.title")}</h1>
          <div className="flex items-center gap-3">
            <RenewButton listingId={listing.id} expiresAt={listing.expiresAt} />
            <button
              onClick={() => void toggleActive()}
              className={`rounded-lg border-2 px-4 py-2 text-sm font-bold transition-colors ${
                listing.active
                  ? "border-outline text-on-surface hover:bg-surface-container"
                  : "border-primary text-primary hover:bg-primary-container"
              }`}
            >
              {listing.active ? t("listing.actions.deactivate") : t("listing.actions.activate")}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8">
          <section className="space-y-6 rounded-2xl border border-outline-variant bg-surface p-6">
            <h2 className={`${SECTION_TITLE} ${SECTION_RULE}`}>{t("edit.sections.details")}</h2>
            <DetailsStep
              initialData={{
                title: listing.title,
                description: listing.description,
              }}
              onNext={(data) =>
                void handleUpdate({
                  title: data.title,
                  description: data.description,
                })
              }
              hideFooter
              submitLabel={t("edit.save")}
            />
          </section>

          <section className="space-y-6 rounded-2xl border border-outline-variant bg-surface p-6">
            <h2 className={`${SECTION_TITLE} ${SECTION_RULE}`}>{t("edit.sections.photos")}</h2>
            <PhotosStep
              listingId={listing.id}
              images={listing.images}
              onImagesChange={() => void refetch()}
              hideFooter
            />
          </section>

          <section className="space-y-6 rounded-2xl border border-outline-variant bg-surface p-6">
            <h2 className={`${SECTION_TITLE} ${SECTION_RULE}`}>{t("edit.sections.files")}</h2>
            <AssetUploadStep
              listingId={listing.id}
              assets={listing.assets}
              onAssetsChange={() => void refetch()}
              hideFooter
              showHeading={false}
            />
          </section>

          <section className="space-y-6 rounded-2xl border border-outline-variant bg-surface p-6">
            <h2 className={`${SECTION_TITLE} ${SECTION_RULE}`}>{t("edit.sections.locationPrice")}</h2>
            <LocationPriceStep
              initialData={{
                priceRon: listing.priceRon,
                isFree: listing.priceRon === 0,
              }}
              onNext={(data) =>
                void handleUpdate({
                  price_ron: data.isFree ? 0 : data.priceRon,
                })
              }
              hideFooter
              submitLabel={t("edit.save")}
            />
          </section>

          <BundleManagerSection
            listingId={listing.id}
            isBundle={listing.isBundle ?? false}
            priceRon={listing.priceRon}
            onSaved={() => void refetch()}
          />
        </div>
      </div>
    </main>
  );
}
