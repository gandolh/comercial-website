import { useTranslation } from "react-i18next";
import { useAuth } from "@core/lib/auth";
import { useMyStats } from "../hooks/useMyStats";
import { StatCard } from "../components/StatCard";
import { QuotaCard } from "../components/QuotaCard";
import { ExpiringSection } from "../components/ExpiringSection";
import { RecentConversations } from "../components/RecentConversations";
import { EarningsSection } from "../components/EarningsSection";
import { ErrorCard } from "@core/components/ui/ErrorCard";
import { useMyListings } from "../hooks/useMyListings";
import { Link } from "@core/lib/router";
import { useLogoutMutation } from "@app/modules/auth/hooks/useLogoutMutation";

export function DashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data: stats, isLoading: statsLoading, isError: statsError, refetch: refetchStats } = useMyStats();
  const { data: activeListings } = useMyListings({ active: true });
  const logout = useLogoutMutation();

  const displayName = user?.display_name || user?.email?.split("@")[0] || "Utilizator";

  if (statsLoading) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-310 space-y-12 px-4 py-12 pt-8 md:px-6">
        <div className="h-12 w-64 rounded-xl bg-surface-container-low motion-safe:animate-pulse" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-surface-container-low motion-safe:animate-pulse" />
          ))}
        </div>
      </main>
    );
  }

  if (statsError) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-310 px-4 py-12 pt-8 md:px-6">
        <ErrorCard
          message={t("dashboard.error", "Nu am putut încărca datele panoului de control.")}
          onRetry={() => void refetchStats()}
        />
      </main>
    );
  }

  const filteredExpiring =
    activeListings?.listings?.filter((l: { expiresAt: string }) => {
      const expiresAt = new Date(l.expiresAt);
      const now = new Date();
      const diff = expiresAt.getTime() - now.getTime();
      return diff > 0 && diff < 7 * 24 * 60 * 60 * 1000;
    }) || [];

  const expiringSoonCount = stats?.listings.expiringSoon ?? 0;

  return (
    <main className="mx-auto min-h-screen w-full max-w-310 space-y-12 px-4 py-12 pt-8 md:px-6">
      <header className="space-y-2">
        <h1 className="font-headline text-4xl font-extrabold text-on-surface">
          {t("dashboard.greeting", "Bună")}, {displayName}!
        </h1>
        <p className="text-on-surface-variant">{t("dashboard.subtitle", "Rezumatul contului tău.")}</p>
      </header>

      {expiringSoonCount > 0 && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-2xl bg-error-container px-5 py-4 text-on-error-container"
        >
          <span className="material-symbols-outlined shrink-0 text-2xl" aria-hidden="true">
            warning
          </span>
          <p className="font-semibold">
            {t("dashboard.expiringSoon.banner", {
              count: expiringSoonCount,
              defaultValue: `Ai ${expiringSoonCount} anunț care expiră în curând. Reînnoiește-l înainte să dispară.`,
            })}
          </p>
          <Link
            to="/cont/anunturi"
            className="ml-auto shrink-0 font-bold underline transition-opacity hover:opacity-80"
          >
            {t("dashboard.expiringSoon.bannerAction", "Vezi anunțurile")}
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t("dashboard.stats.activeListings", "Anunțuri active")}
          value={stats?.listings.active || 0}
          label={t("dashboard.stats.listingsLabel", "anunțuri")}
          icon="inventory_2"
          to="/cont/anunturi"
          color="primary"
        />
        <StatCard
          title={t("dashboard.stats.unreadMessages", "Mesaje necitite")}
          value={stats?.messages.unreadCount || 0}
          label={t("dashboard.stats.messagesLabel", "noi")}
          icon="chat_bubble"
          to="/mesaje"
          color="secondary"
        />
        <StatCard
          title={t("dashboard.stats.savedFavorites", "Favorite salvate")}
          value={stats?.favoritesCount || 0}
          label={t("dashboard.stats.favoritesLabel", "anunțuri")}
          icon="favorite"
          to="/favorite"
          color="error"
        />
        <StatCard
          title={t("dashboard.stats.totalConversations", "Conversații")}
          value={stats?.messages.conversationCount || 0}
          label={t("dashboard.stats.convLabel", "totale")}
          icon="forum"
          to="/mesaje"
          color="info"
        />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-12 lg:col-span-2">
          <QuotaCard
            count={stats?.listings.weeklyPostCount || 0}
            limit={stats?.listings.weeklyPostLimit || 5}
            resetsAt={stats?.listings.weekResetsAt || new Date().toISOString()}
          />

          <EarningsSection />

          <ExpiringSection listings={filteredExpiring} />
        </div>

        <div className="space-y-8">
          <RecentConversations />

          <div className="space-y-4 rounded-2xl bg-nav-band p-6">
            <h2 className="font-bold text-on-nav-band">{t("dashboard.quickActions.title", "Acțiuni rapide")}</h2>
            <div className="grid gap-2">
              <Link
                to="/adauga-anunt"
                className="flex items-center gap-3 rounded-xl bg-surface-container-lowest p-3 font-bold text-primary transition-shadow hover:shadow-md"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  add_circle
                </span>
                {t("nav.addListing")}
              </Link>
              <Link
                to="/cont/setari"
                className="flex items-center gap-3 rounded-xl bg-surface-container-lowest p-3 font-bold text-on-surface transition-shadow hover:shadow-md"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  settings
                </span>
                {t("dashboard.quickActions.settings", "Setări cont")}
              </Link>
              <Link
                to="/comenzi"
                className="flex items-center gap-3 rounded-xl bg-surface-container-lowest p-3 font-bold text-on-surface transition-shadow hover:shadow-md"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  receipt_long
                </span>
                {t("dashboard.quickActions.orders", "Comenzile mele")}
              </Link>
              <button
                type="button"
                onClick={() => logout.mutate()}
                disabled={logout.isPending}
                className="flex items-center gap-3 rounded-xl bg-surface-container-lowest p-3 text-left font-bold text-on-surface transition-shadow hover:shadow-md disabled:opacity-60"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  logout
                </span>
                {t("dashboard.quickActions.signOut", "Deconectare")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
