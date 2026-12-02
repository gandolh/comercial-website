import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "@core/lib/router";
import { useAuth } from "@core/lib/auth";
import { signInPath } from "@app/routes/RequireSignIn";
import { ordersService } from "../services/orders.service";

interface BuyButtonProps {
  listingId: string;
  priceRon: number;
  hasPaidOrder?: boolean;
  onAlreadyPaid?: () => void;
}

export function BuyButton({ listingId, priceRon, hasPaidOrder = false, onAlreadyPaid }: BuyButtonProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (hasPaidOrder) {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-secondary-container px-4 py-3 text-sm font-semibold text-on-secondary-container">
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          verified
        </span>
        {t("orders.buyButton.owned")}
      </div>
    );
  }

  const handleBuy = async () => {
    if (!user) {
      navigate(signInPath(`/anunturi/${listingId}`));
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const base = `${window.location.origin}${import.meta.env.BASE_URL}`;
      const returnUrl = `${base}comenzi/confirmare`;
      const cancelUrl = `${base}anunturi/${listingId}`;

      const result = await ordersService.createOrder(listingId, returnUrl, cancelUrl);

      if (result.already_paid) {
        onAlreadyPaid?.();
        return;
      }

      if (result.checkout_url) {
        window.location.href = result.checkout_url;
      }
    } catch (err) {
      const data = (err as { response?: { data?: { message?: string; error?: string } } } | null | undefined)?.response
        ?.data;
      const msg: string = data?.message ?? data?.error ?? t("orders.buyButton.error");
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <button
        onClick={() => void handleBuy()}
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-control bg-tertiary-container px-6 py-3 text-base font-bold tracking-wide text-on-tertiary-container transition-colors outline-none hover:bg-tertiary-fixed-dim focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60"
        aria-label={t("orders.buyButton.ariaLabel", { price: priceRon })}
      >
        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
          {loading ? "hourglass_empty" : "shopping_cart"}
        </span>
        {loading
          ? t("orders.buyButton.loading")
          : t("orders.buyButton.label", { price: priceRon.toLocaleString("ro-RO") })}
      </button>
      <p className="px-2 text-center text-xs text-on-surface-variant">{t("orders.buyButton.simulated")}</p>
      {error && (
        <p role="alert" className="px-2 text-center text-xs text-error">
          {error}
        </p>
      )}
    </div>
  );
}
