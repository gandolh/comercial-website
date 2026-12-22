import type React from "react";
import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button } from "@core/components/ui";
import { Badge } from "@core/components/ui";
import { differenceInDays, differenceInMinutes } from "date-fns";
import { toast } from "@core/components/ui";
import { renewListingDashboard } from "@app/modules/dashboard/services/dashboard";
import { serverDate } from "@core/lib/formatters";

interface RenewButtonProps {
  listingId: string;
  expiresAt: string;
  alwaysShow?: boolean;
  className?: string;
}

export const RenewButton: React.FC<RenewButtonProps> = ({
  listingId,
  expiresAt,
  alwaysShow = false,
  className = "",
}) => {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [isPending, setIsPending] = useState(false);
  const [rateLimitSecondsLeft, setRateLimitSecondsLeft] = useState(0);

  useEffect(() => {
    if (rateLimitSecondsLeft <= 0) return;
    const id = setInterval(() => {
      setRateLimitSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [rateLimitSecondsLeft]);

  const expiryDate = serverDate(expiresAt);
  const now = new Date();
  const daysRemaining = differenceInDays(expiryDate, now);

  if (!alwaysShow && daysRemaining > 7) return null;

  const isRateLimited = rateLimitSecondsLeft > 0;
  const isExpired = daysRemaining < 0;

  const handleRenew = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isPending || isRateLimited) return;

    setIsPending(true);
    try {
      const result = await renewListingDashboard(listingId);
      if (result.success) {
        toast.success(t("renew.success", "Anunț reînnoit pentru 30 de zile"));
        void qc.invalidateQueries({ queryKey: ["me", "listings"] });
        void qc.invalidateQueries({ queryKey: ["me", "stats"] });
        void qc.invalidateQueries({ queryKey: ["listing", listingId] });
      } else {
        setRateLimitSecondsLeft(result.retryAfterSeconds);
        const minutesLeft = Math.ceil(result.retryAfterSeconds / 60);
        toast.warning(
          t("dashboard.renew.rateLimitedToast", {
            minutes: minutesLeft,
            defaultValue: `Poți reînnoi din nou în ${minutesLeft} minute`,
          }),
        );
      }
    } catch {
      toast.error(t("renew.error", "Nu am putut reînnoi anunțul. Încearcă din nou."));
    } finally {
      setIsPending(false);
    }
  };

  if (isRateLimited) {
    const minutesLeft = Math.ceil(rateLimitSecondsLeft / 60);
    return (
      <Badge variant="surface" icon="schedule" className={className}>
        {t("dashboard.renew.rateLimited", {
          minutes: minutesLeft,
          defaultValue: `Reînnoire posibilă în ${minutesLeft} min`,
        })}
      </Badge>
    );
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      iconLeft="refresh"
      loading={isPending}
      onClick={(e) => void handleRenew(e)}
      className={`border-2 border-primary text-primary hover:bg-primary-container ${className}`}
    >
      {isExpired ? (
        t("renew.button", "Reînnoiește (+30 zile)")
      ) : differenceInMinutes(expiryDate, now) < 24 * 60 ? (
        t("renew.expiresInHours", "Expiră astăzi. Reînnoiește")
      ) : (
        <>
          {t("renew.remaining", {
            days: daysRemaining,
            defaultValue: `Expiră în ${daysRemaining} zile`,
          })}
          <span className="sr-only">. {t("listing.actions.renew", "Reînnoiește")}</span>
        </>
      )}
    </Button>
  );
};
