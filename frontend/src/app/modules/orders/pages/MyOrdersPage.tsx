import { PAGE_TITLE } from "@core/components/brand";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "@core/lib/router";
import { useAuth } from "@core/lib/auth";
import { ordersService, type Order } from "../services/orders.service";
import { HiddenListingFiles } from "../components/HiddenListingFiles";
import { serverDate } from "@core/lib/formatters";

const STATUS_STYLES: Record<string, string> = {
  paid: "bg-secondary-container text-on-secondary-container",
  pending: "bg-tertiary/10 text-tertiary",
  failed: "bg-error-container text-on-error-container",
  cancelled: "bg-surface-container-highest text-on-surface-variant",
};

const longDate = (value: string) =>
  serverDate(value).toLocaleDateString("ro-RO", { year: "numeric", month: "long", day: "numeric" });

export function MyOrdersPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    ordersService
      .listOrders()
      .then((data) => {
        if (!cancelled) {
          setOrders(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError(t("orders.list.loadError"));
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user, t]);

  return (
    <main className="mx-auto w-full max-w-screen-md space-y-8 px-4 pt-10 pb-20 md:px-8">
      <div className="flex items-center justify-between">
        <h1 className={`${PAGE_TITLE} text-3xl text-on-surface`}>{t("orders.list.title")}</h1>
      </div>

      {loading && (
        <div className="flex justify-center py-16" role="status">
          <div
            className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent motion-safe:animate-spin"
            aria-hidden="true"
          />
          <span className="sr-only">{t("orders.list.loading")}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl bg-error-container px-4 py-3 text-on-error-container">
          {error}
        </div>
      )}

      {!loading && !error && orders.length === 0 && (
        <div className="flex flex-col items-center space-y-4 py-16 text-center">
          <span className="material-symbols-outlined text-[64px] text-on-surface-variant" aria-hidden="true">
            receipt_long
          </span>
          <p className="text-on-surface-variant">{t("orders.list.empty")}</p>
          <Link
            to="/"
            className="rounded-control bg-action-fill px-6 py-2 font-semibold text-on-action-fill transition-opacity hover:opacity-90"
          >
            {t("orders.list.browse")}
          </Link>
        </div>
      )}

      {!loading && !error && orders.length > 0 && (
        <ul className="space-y-4">
          {orders.map((order) => (
            <li key={order.id} className="space-y-3 rounded-2xl bg-surface-container p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-1">
                  <h2 className="truncate font-semibold text-on-surface">
                    {order.listing_hidden ? (
                      (order.listing_title ?? t("orders.list.listingLink"))
                    ) : (
                      <Link to={`/anunturi/${order.listing_id}`} className="text-primary hover:underline">
                        {order.listing_title ?? t("orders.list.listingLink")}
                      </Link>
                    )}
                  </h2>
                  <p className="text-xs text-on-surface-variant">{longDate(order.created_at)}</p>
                  {order.files_updated_at && (
                    <p className="text-xs text-on-surface-variant">
                      {t("orders.list.filesUpdated", { date: longDate(order.files_updated_at) })}
                    </p>
                  )}
                </div>
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap ${STATUS_STYLES[order.status] ?? STATUS_STYLES.cancelled}`}
                >
                  {t(`orders.status.${order.status}`)}
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-lg font-bold text-gold-ink tabular-nums">
                  {order.amount_ron.toLocaleString("ro-RO")} {order.currency}
                </span>
                {order.status === "paid" && !order.listing_hidden && (
                  <Link
                    to={`/anunturi/${order.listing_id}`}
                    className="flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                    aria-label={t("orders.list.downloadActionNamed", {
                      title: order.listing_title ?? t("orders.list.listingLink"),
                    })}
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      download
                    </span>
                    {t("orders.list.downloadAction")}
                  </Link>
                )}
              </div>

              {order.status === "paid" && order.listing_hidden && <HiddenListingFiles listingId={order.listing_id} />}
              {order.children.map((child) => (
                <div key={child.listing_id} className="space-y-2 border-t border-outline-variant pt-3">
                  <p className="truncate text-sm font-semibold text-on-surface">{child.title}</p>
                  <HiddenListingFiles listingId={child.listing_id} />
                </div>
              ))}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
