import { SECTION_RULE, SECTION_TITLE } from "@core/components/brand";
import { useId, useState, useMemo } from "react";
import { isAxiosError } from "axios";
import { useTranslation } from "react-i18next";
import { toast } from "@core/components/ui";
import { useBundleItems, useSetBundleItems } from "../hooks/useBundleItems";
import { useMyListings } from "@app/modules/dashboard/hooks/useMyListings";
import { Pagination } from "@app/modules/categories/components/Pagination";
import { mapListingCard } from "@app/modules/categories/services/listings";
import { isFree, serverDate } from "@core/lib/formatters";
import type { ListingCard } from "@app/types/listing";
import { Badge, Checkbox, Switch } from "@core/components/ui";

interface BundleManagerSectionProps {
  listingId: string;
  isBundle: boolean;
  priceRon: number | null;
  onSaved?: () => void;
}

/** The API's own sentence when it refuses the list (422), or null when the save failed for another reason. */
function refusalOf(error: unknown): string | null {
  if (!isAxiosError<{ error?: string }>(error)) return null;
  return error.response?.status === 422 ? (error.response.data.error ?? null) : null;
}

export function BundleManagerSection({ listingId, isBundle, priceRon, onSaved }: BundleManagerSectionProps) {
  const { t } = useTranslation();
  const toggleLabelId = useId();

  // What the seller's flip of the switch asks for. Until then the switch follows the listing.
  const [choice, setChoice] = useState<boolean | null>(null);
  const localIsBundle = choice ?? isBundle;
  const [localSelectedIds, setLocalSelectedIds] = useState<string[] | null>(null);

  const { data: existingChildren, isError: childrenFailed } = useBundleItems(listingId, localIsBundle);
  // An empty list turns the bundle off, so a list that isn't here yet must not be saved as an empty one.
  const listUnknown = localIsBundle && existingChildren === undefined;

  const effectiveSelectedIds: string[] = useMemo(() => {
    if (localSelectedIds !== null) return localSelectedIds;
    return existingChildren?.map((c) => c.id) ?? [];
  }, [localSelectedIds, existingChildren]);

  const selectedSet = useMemo(() => new Set(effectiveSelectedIds), [effectiveSelectedIds]);
  // The switch turns a bundle off, never a list with nothing ticked.
  const nothingTicked = localIsBundle && selectedSet.size === 0;

  const [page, setPage] = useState(1);
  // What was ticked here, so that a listing stays in sight and in the sum when its page is left.
  const [ticked, setTicked] = useState<ListingCard[]>([]);
  const {
    data: pickList,
    isPending: pickListPending,
    isError: pickListFailed,
  } = useMyListings({ active: true, per_page: 50, page });

  // The chosen ones first: the bundle's own, paused and expired ones too, then those ticked on another page.
  const saved = (existingChildren ?? []).map(mapListingCard);
  const savedIds = new Set(saved.map((l) => l.id));
  const onPage = (pickList?.listings ?? []).filter((l) => l.id !== listingId && !savedIds.has(l.id));
  const onPageIds = new Set(onPage.map((l) => l.id));
  const tickedElsewhere = ticked.filter((l) => selectedSet.has(l.id) && !savedIds.has(l.id) && !onPageIds.has(l.id));
  const rows = [...saved, ...tickedElsewhere, ...onPage];

  const setItems = useSetBundleItems(listingId);

  const handleToggleChild = (listing: ListingCard) => {
    const { id } = listing;
    const next = new Set(selectedSet);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
      setTicked((before) => [...before.filter((l) => l.id !== id), listing]);
    }
    setLocalSelectedIds(Array.from(next));
  };

  const handleSave = async () => {
    const childIds = localIsBundle ? effectiveSelectedIds : [];
    try {
      await setItems.mutateAsync(childIds);
      setChoice(null);
      toast.success(t("bundles.edit.saved"));
      onSaved?.();
    } catch (error) {
      toast.error(refusalOf(error) ?? t("bundles.edit.saveError"));
    }
  };

  const selectedListings = rows.filter((l) => selectedSet.has(l.id));
  const allFreeOrNone =
    selectedListings.length === 0 || selectedListings.every((l) => l.priceRon == null || l.priceRon === 0);

  const sumPrices = selectedListings.reduce((acc, l) => acc + (l.priceRon ?? 0), 0);

  const discountPct =
    !allFreeOrNone && priceRon != null && priceRon > 0 && sumPrices > 0
      ? Math.round(((sumPrices - priceRon) / sumPrices) * 100)
      : null;

  const showPriceHelper = localIsBundle && !allFreeOrNone && selectedListings.length > 0;
  const bundlePriceAbove = showPriceHelper && priceRon != null && priceRon >= sumPrices;

  return (
    <section className="space-y-6 rounded-2xl border border-outline-variant bg-surface p-6">
      <h2 className={`${SECTION_TITLE} ${SECTION_RULE}`}>{t("bundles.edit.sectionTitle")}</h2>

      <div className="flex items-center justify-between gap-4">
        <div>
          <p id={toggleLabelId} className="font-semibold text-on-surface">
            {t("bundles.edit.toggleLabel")}
          </p>
          <p className="mt-0.5 text-sm text-on-surface-variant">{t("bundles.edit.toggleHint")}</p>
        </div>
        <Switch
          size="lg"
          aria-labelledby={toggleLabelId}
          checked={localIsBundle}
          onCheckedChange={() => {
            setChoice(!localIsBundle);
            // Back to the saved list, so that the switch turned off and on again changes nothing.
            setLocalSelectedIds(null);
          }}
        />
      </div>

      {localIsBundle && (
        <div className="space-y-4">
          <p className="text-sm font-medium text-on-surface">{t("bundles.edit.childPickerLabel")}</p>

          {childrenFailed && listUnknown ? (
            <p className="text-sm text-on-surface-variant">{t("bundles.loadError")}</p>
          ) : pickListFailed && !pickList ? (
            <p className="text-sm text-on-surface-variant">{t("dashboard.listings.error")}</p>
          ) : pickListPending || listUnknown ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-14 rounded-xl bg-surface-container-low motion-safe:animate-pulse" />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <p className="text-sm text-on-surface-variant italic">{t("bundles.edit.noOtherListings")}</p>
          ) : (
            <ul className="max-h-80 divide-y divide-outline-variant overflow-hidden overflow-y-auto rounded-xl border border-outline-variant">
              {rows.map((listing) => {
                const checked = selectedSet.has(listing.id);
                const priceLabel = !isFree(listing.priceRon)
                  ? `${listing.priceRon.toLocaleString("ro-RO")} RON`
                  : t("bundles.free");

                return (
                  <li key={listing.id}>
                    <label
                      className={[
                        "flex items-center gap-4 px-4 py-3 cursor-pointer transition-colors select-none",
                        checked ? "bg-primary-container/30" : "bg-surface-container-lowest hover:bg-surface-container",
                      ].join(" ")}
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => handleToggleChild(listing)}
                        aria-label={listing.title}
                      />
                      {listing.coverUrl ? (
                        <img
                          src={listing.coverUrl}
                          alt={listing.title}
                          className="h-10 w-10 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface-container">
                          <span className="material-symbols-outlined text-[18px] text-on-surface-variant">draft</span>
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-on-surface">{listing.title}</p>
                        <p className="mt-0.5 text-xs text-on-surface-variant">
                          {t(`categories.${listing.category}`, listing.category)}
                        </p>
                        {!listing.active ? (
                          <Badge variant="surface">{t("bundles.edit.paused")}</Badge>
                        ) : serverDate(listing.expiresAt) <= new Date() ? (
                          <Badge variant="error">{t("bundles.edit.expired")}</Badge>
                        ) : null}
                      </div>
                      <span className="text-sm font-bold whitespace-nowrap text-primary">{priceLabel}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}

          {pickList && <Pagination currentPage={page} totalPages={pickList.totalPages} onPageChange={setPage} />}

          {showPriceHelper && (
            <div
              className={[
                "rounded-xl border px-4 py-3 text-sm space-y-1",
                bundlePriceAbove
                  ? "border-error/40 bg-error-container/10 text-on-surface"
                  : "border-tertiary/40 bg-tertiary-container/20 text-on-surface",
              ].join(" ")}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-on-surface-variant">{t("bundles.edit.sumLabel")}</span>
                <span className="font-bold text-on-surface">{sumPrices.toLocaleString("ro-RO")} RON</span>
              </div>
              {discountPct !== null && discountPct > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-on-surface-variant">{t("bundles.edit.discountLabel")}</span>
                  <span className="font-bold text-tertiary">-{discountPct}%</span>
                </div>
              )}
              {bundlePriceAbove && (
                <p className="pt-1 text-xs font-medium text-error">{t("bundles.edit.priceWarning")}</p>
              )}
            </div>
          )}

          <p className="text-xs text-on-surface-variant">
            {t("bundles.edit.selectedCount", { count: selectedSet.size })}
          </p>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={setItems.isPending || listUnknown || nothingTicked || (!localIsBundle && !isBundle)}
          className="inline-flex items-center gap-2 rounded-control bg-action-fill px-6 py-2.5 text-base font-semibold text-on-action-fill transition-all outline-none hover:bg-action-fill-hover focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {setItems.isPending && (
            <span className="material-symbols-outlined text-xl motion-safe:animate-spin" aria-hidden="true">
              progress_activity
            </span>
          )}
          {t("bundles.edit.saveButton")}
        </button>
      </div>
    </section>
  );
}
