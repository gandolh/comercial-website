import { PAGE_TITLE } from "@core/components/brand";
import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useMyListings } from "../hooks/useMyListings";
import { Pagination } from "@app/modules/categories/components/Pagination";
import { useListingMutations } from "@app/modules/listings/hooks/useListingMutations";
import { RenewButton } from "@app/modules/listings/components/RenewButton";
import { isAxiosError } from "axios";
import { differenceInDays, format } from "date-fns";
import { ErrorCard } from "@core/components/ui/ErrorCard";
import { Tabs, ConfirmDialog, Badge, toast } from "@core/components/ui";
import { Link } from "@core/lib/router";
import type { ListingCard as ListingCardType } from "@app/types/listing";
import { isFree, expiryLabel, serverDate } from "@core/lib/formatters";

type TabType = "active" | "inactive" | "expired";

function ExpiryInfo({ expiresAt, t }: { expiresAt: string; t: (key: string, fallback?: string) => string }) {
  const expiryDate = serverDate(expiresAt);
  const now = new Date();
  const isExpired = expiryDate <= now;
  const daysLeft = differenceInDays(expiryDate, now);

  if (isExpired) {
    return (
      <Badge variant="error" icon="schedule_send">
        {t("dashboard.listings.expired", "Expirat")}
      </Badge>
    );
  }

  if (daysLeft <= 3) {
    return (
      <Badge variant="error" icon="warning">
        {expiryLabel(expiresAt)}
      </Badge>
    );
  }

  return (
    <div className="flex items-center gap-1 text-sm text-on-surface-variant">
      <span className="material-symbols-outlined text-sm" aria-hidden="true">
        timer
      </span>
      {expiryLabel(expiresAt)}
    </div>
  );
}

export function MyListingsPage() {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabType>("active");
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const now = useMemo(() => new Date().getTime(), []);

  const { data, isPending, isFetching, isError, refetch } = useMyListings({
    active: activeTab === "active",
    expired: activeTab === "expired",
    page,
  });

  // The last listing of this page left it (deleted, paused or renewed): go to the page before.
  if (data && !isFetching && page > 1 && page > data.totalPages) setPage(Math.max(data.totalPages, 1));

  const { deactivate, activate, remove } = useListingMutations();

  const actionError = () => t("dashboard.listings.actionError", "Nu am putut actualiza anunțul. Încearcă din nou.");

  // The reason comes from the status, never from the server's text.
  const activateError = (error: unknown) => {
    const status = isAxiosError(error) ? error.response?.status : undefined;
    if (status === 422) {
      return t(
        "dashboard.listings.activateNeedsFile",
        "Adaugă cel puțin un fișier descărcabil înainte să activezi anunțul.",
      );
    }
    if (status === 409) {
      return t(
        "dashboard.listings.activateExpired",
        "Cele 30 de zile ale anunțului au trecut. Reînnoiește-l din Expirate, apoi activează-l.",
      );
    }
    return actionError();
  };

  const handleAction = async (action: () => Promise<unknown>, errorText: (error: unknown) => string = actionError) => {
    try {
      await action();
      void refetch();
    } catch (error) {
      toast.error(errorText(error));
    }
  };

  const tabs = [
    {
      value: "active",
      label: t("dashboard.listings.tabs.active", "Active"),
      icon: "check_circle",
    },
    {
      value: "inactive",
      label: t("dashboard.listings.tabs.inactive", "Inactive"),
      icon: "pause_circle",
    },
    {
      value: "expired",
      label: t("dashboard.listings.tabs.expired", "Expirate"),
      icon: "history",
    },
  ];

  return (
    <main className="mx-auto min-h-screen w-full max-w-310 space-y-8 px-4 py-12 pt-8 md:px-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className={`${PAGE_TITLE} text-3xl text-on-surface`}>
            {t("dashboard.listings.title", "Anunțurile mele")}
          </h1>
          <p className="text-on-surface-variant">
            {t("dashboard.listings.subtitle", "Gestionează și actualizează anunțurile tale.")}
          </p>
        </div>
        <Link
          to="/adauga-anunt"
          className="flex items-center justify-center gap-2 rounded-xl bg-action-fill px-6 py-3 font-bold text-on-action-fill transition-all hover:bg-action-fill-hover"
        >
          <span className="material-symbols-outlined" aria-hidden="true">
            add_circle
          </span>
          {t("nav.addListing")}
        </Link>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(v: string) => {
          setActiveTab(v as TabType);
          setPage(1);
        }}
        tabs={tabs}
      >
        <></>
      </Tabs>

      {activeTab === "expired" && (data?.listings?.length ?? 0) > 0 && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-outline-variant bg-surface-container-low px-5 py-4 text-sm text-on-surface-variant"
        >
          <span className="material-symbols-outlined shrink-0 text-xl" aria-hidden="true">
            info
          </span>
          {t(
            "dashboard.listings.expiredBanner",
            "Anunțurile expirate nu mai sunt vizibile cumpărătorilor. Reînnoiește-le pentru a le reactiva.",
          )}
        </div>
      )}

      {isPending ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-surface-container-low motion-safe:animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <ErrorCard
          message={t("dashboard.listings.error", "Nu am putut încărca anunțurile.")}
          onRetry={() => void refetch()}
        />
      ) : data?.listings?.length === 0 ? (
        <div className="space-y-4 rounded-2xl border border-outline-variant bg-surface-container-lowest p-12 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-surface-container-low text-on-surface-variant">
            <span className="material-symbols-outlined text-4xl" aria-hidden="true">
              inventory
            </span>
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-on-surface">
              {t("dashboard.listings.empty.title", "Niciun anunț în această categorie")}
            </h2>
            <p className="mx-auto max-w-sm text-on-surface-variant">
              {t("dashboard.listings.empty.subtitle", "Postează un anunț ca să apară aici.")}
            </p>
          </div>
          <Link
            to="/adauga-anunt"
            className="inline-block rounded-xl border border-outline px-8 py-3 font-bold text-on-surface transition-colors hover:bg-surface-container-low"
          >
            {t("nav.addListing")}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          {data?.listings.map((listing: ListingCardType) => {
            const expiryDate = serverDate(listing.expiresAt);
            const isExpired = expiryDate <= new Date();
            const daysLeft = differenceInDays(expiryDate, new Date());
            const isExpiringSoon = !isExpired && daysLeft <= 7 && expiryDate.getTime() - now < 7 * 24 * 60 * 60 * 1000;

            return (
              <div
                key={listing.id}
                className={[
                  "bg-surface-container-lowest border rounded-2xl p-4 flex flex-col md:flex-row gap-6 hover:shadow-card transition-shadow",
                  isExpired
                    ? "border-error/40 bg-error-container/5"
                    : daysLeft <= 3
                      ? "border-error/30"
                      : "border-outline-variant",
                ].join(" ")}
              >
                <div className="h-32 w-full shrink-0 overflow-hidden rounded-xl bg-surface-container-low md:w-48">
                  {listing.coverUrl ? (
                    <img src={listing.coverUrl} alt={listing.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-on-surface-variant">
                      <span className="material-symbols-outlined text-4xl" aria-hidden="true">
                        image
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between py-1">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-on-surface-variant">
                      <span className="rounded-sm bg-surface-container-high px-2 py-0.5">
                        {t(`categories.${listing.category}`, listing.category)}
                      </span>
                    </div>
                    <h2 className="truncate text-lg font-bold text-on-surface">{listing.title}</h2>
                    <div className="text-xl font-extrabold text-gold-ink tabular-nums">
                      {isFree(listing.priceRon) ? t("listing.free") : `${listing.priceRon} RON`}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-on-surface-variant md:mt-0">
                    <div className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm" aria-hidden="true">
                        calendar_today
                      </span>
                      {t("dashboard.listings.postedAt", "Postat pe")}{" "}
                      {format(serverDate(listing.postedAt), "dd.MM.yyyy")}
                    </div>
                    <ExpiryInfo expiresAt={listing.expiresAt} t={t as (key: string, fallback?: string) => string} />
                  </div>
                </div>

                <div className="flex flex-row flex-wrap justify-center gap-2 md:flex-col">
                  <Link
                    to={`/anunturi/${listing.id}/editeaza`}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-surface-container-low px-4 py-2 font-bold text-on-surface transition-colors hover:bg-surface-container-high md:flex-none"
                  >
                    <span className="material-symbols-outlined text-sm" aria-hidden="true">
                      edit
                    </span>
                    {t("listing.actions.edit")}
                    <span className="sr-only"> {listing.title}</span>
                  </Link>

                  {activeTab === "active" && (
                    <button
                      onClick={() => void handleAction(() => deactivate.mutateAsync(listing.id))}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-surface-container-low px-4 py-2 font-bold text-on-surface transition-colors hover:bg-surface-container-high md:flex-none"
                    >
                      <span className="material-symbols-outlined text-sm" aria-hidden="true">
                        pause
                      </span>
                      {t("listing.actions.deactivate")}
                      <span className="sr-only"> {listing.title}</span>
                    </button>
                  )}

                  {activeTab === "inactive" && (
                    <button
                      onClick={() => void handleAction(() => activate.mutateAsync(listing.id), activateError)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-outline px-4 py-2 font-bold text-on-surface transition-colors hover:bg-surface-container-low md:flex-none"
                    >
                      <span className="material-symbols-outlined text-sm" aria-hidden="true">
                        play_arrow
                      </span>
                      {t("listing.actions.activate")}
                      <span className="sr-only"> {listing.title}</span>
                    </button>
                  )}

                  {(activeTab === "expired" || isExpiringSoon) && (
                    <RenewButton
                      listingId={listing.id}
                      expiresAt={listing.expiresAt}
                      alwaysShow={activeTab === "expired"}
                      className="flex-1 rounded-xl md:flex-none"
                    />
                  )}

                  <button
                    onClick={() => setDeleteTarget(listing.id)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 font-bold text-error transition-colors hover:bg-error/10 md:flex-none"
                  >
                    <span className="material-symbols-outlined text-sm" aria-hidden="true">
                      delete
                    </span>
                    {t("listing.actions.delete")}
                    <span className="sr-only"> {listing.title}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {data && <Pagination currentPage={page} totalPages={data.totalPages} onPageChange={setPage} />}

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            void handleAction(() => remove.mutateAsync(deleteTarget));
            setDeleteTarget(null);
          }
        }}
        title={t("dashboard.listings.deleteTitle", "Șterge anunțul")}
        description={t(
          "dashboard.listings.deleteConfirm",
          "Ești sigur că vrei să ștergi acest anunț? Această acțiune nu poate fi anulată.",
        )}
        confirmLabel={t("listing.actions.delete", "Șterge")}
        variant="danger"
      />
    </main>
  );
}
