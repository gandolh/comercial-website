import { PAGE_TITLE, SECTION_RULE, SECTION_TITLE } from "@core/components/brand";
import { useParams } from "@core/lib/router";
import { usePublicProfile, useUserListings } from "../hooks/usePublicProfile";
import type { PublicUserResponse } from "../services/profile";
import { ListingCard } from "@app/modules/home/components/ListingCard";
import { format } from "date-fns";
import { ro } from "date-fns/locale";
import { Calendar, Package, Download, Globe, AtSign, Link2, ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@core/components/ui";
import { ErrorCard } from "@core/components/ui/ErrorCard";
import { serverDate } from "@core/lib/formatters";

interface SellerProfile extends PublicUserResponse {
  bio: string | null;
  website: string | null;
  social_twitter: string | null;
  social_instagram: string | null;
  social_github: string | null;
  total_downloads: number;
}

export function PublicProfilePage() {
  const { id } = useParams<{ id: string }>();
  const profileQuery = usePublicProfile(id);
  const { data: _profileRaw, isLoading: isProfileLoading } = profileQuery;
  const profile = _profileRaw as SellerProfile | undefined;
  const listingsQuery = useUserListings(id);
  const { data: listings, isLoading: isListingsLoading } = listingsQuery;
  const { t } = useTranslation();

  if (isProfileLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12">
        <div className="mb-12 rounded-2xl bg-surface-container-low p-8 motion-safe:animate-pulse">
          <div className="flex flex-col items-center gap-8 md:flex-row">
            <div className="h-32 w-32 rounded-full bg-surface-container-high" />
            <div className="flex-1 space-y-4">
              <div className="h-8 w-48 rounded-sm bg-surface-container-high" />
              <div className="h-4 w-32 rounded-sm bg-surface-container-high" />
            </div>
          </div>
        </div>
      </main>
    );
  }

  const profileStatus = (profileQuery.error as { response?: { status?: number } } | null)?.response?.status;
  if (!profile && profileQuery.isError && profileStatus !== 404) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-12">
        <ErrorCard message={t("seller.loadError")} onRetry={() => void profileQuery.refetch()} />
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-24 text-center">
        <h1 className={`${PAGE_TITLE} mb-4 text-4xl max-md:text-[28px] max-md:leading-9`}>{t("seller.notFound")}</h1>
        <p className="text-on-surface-variant">{t("seller.notFoundDesc")}</p>
      </main>
    );
  }

  const hasSocialLinks = profile.social_twitter || profile.social_instagram || profile.social_github;

  return (
    <main className="mx-auto max-w-7xl px-4 py-12">
      <div className="mb-12 rounded-2xl border border-outline-variant bg-surface-container-low p-8 shadow-card">
        <div className="flex flex-col items-center gap-8 md:flex-row">
          <div className="h-32 w-32 shrink-0 overflow-hidden rounded-full border-4 border-surface-container-lowest bg-surface-container-high shadow-md">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-full w-full items-center justify-center text-4xl font-bold text-on-surface-variant"
              >
                {profile.display_name?.[0] || "U"}
              </div>
            )}
          </div>

          <div className="flex-1 text-center md:text-left">
            <div className="mb-2 flex flex-wrap items-center justify-center gap-3 md:justify-start">
              <h1 className="text-3xl font-extrabold">{profile.display_name || "Utilizator"}</h1>
              {profile.phone_verified && (
                <Badge variant="verified" icon="verified">
                  {t("seller.verifiedSeller")}
                </Badge>
              )}
            </div>

            <div className="mb-4 flex flex-wrap justify-center gap-6 text-on-surface-variant md:justify-start">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                <span>
                  {t("seller.memberSince")}{" "}
                  {format(serverDate(profile.member_since), "MMMM yyyy", {
                    locale: ro,
                  })}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                <span>
                  {profile.active_listings_count} {t("seller.activeListings")}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Download className="h-5 w-5" />
                <span>
                  {profile.total_downloads ?? 0} {t("seller.totalDownloads")}
                </span>
              </div>
            </div>

            {profile.bio && (
              <p className="mb-4 max-w-xl text-center text-sm leading-relaxed text-on-surface-variant md:text-left">
                {profile.bio}
              </p>
            )}

            <div className="flex flex-wrap justify-center gap-4 md:justify-start">
              {profile.website && (
                <a
                  href={profile.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                  aria-label={t("seller.website")}
                >
                  <Globe className="h-4 w-4" />
                  <span>{profile.website.replace(/^https?:\/\//, "")}</span>
                </a>
              )}
              {hasSocialLinks && (
                <div className="flex items-center gap-3">
                  {profile.social_twitter && (
                    <a
                      href={`https://twitter.com/${profile.social_twitter.replace(/^@/, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t("seller.twitter")}
                      className="flex items-center gap-1 text-sm text-on-surface-variant transition-colors hover:text-primary"
                    >
                      <AtSign className="h-4 w-4" />
                      <span>{profile.social_twitter}</span>
                    </a>
                  )}
                  {profile.social_instagram && (
                    <a
                      href={`https://instagram.com/${profile.social_instagram.replace(/^@/, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t("seller.instagram")}
                      className="flex items-center gap-1 text-sm text-on-surface-variant transition-colors hover:text-primary"
                    >
                      <ExternalLink className="h-4 w-4" />
                      <span>{t("seller.instagram")}</span>
                    </a>
                  )}
                  {profile.social_github && (
                    <a
                      href={`https://github.com/${profile.social_github}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t("seller.github")}
                      className="flex items-center gap-1 text-sm text-on-surface-variant transition-colors hover:text-primary"
                    >
                      <Link2 className="h-4 w-4" />
                      <span>{profile.social_github}</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <h2 className={`${SECTION_TITLE} ${SECTION_RULE} mb-8`}>{t("seller.listingsTitle")}</h2>

      {isListingsLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-80 rounded-2xl bg-surface-container-low motion-safe:animate-pulse" />
          ))}
        </div>
      ) : listingsQuery.isError && !listings ? (
        <ErrorCard message={t("seller.listingsError")} onRetry={() => void listingsQuery.refetch()} />
      ) : listings && listings.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-container-low p-12 text-center">
          <p className="text-on-surface-variant">{t("seller.noListings")}</p>
        </div>
      )}
    </main>
  );
}
