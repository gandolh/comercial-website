import { useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, toast } from "@core/components/ui";
import { ErrorCard } from "@core/components/ui/ErrorCard";
import { fetchEarnings, requestPayout } from "../services/earnings";
import { serverDate } from "@core/lib/formatters";

const ron = (v: number) => `${v.toLocaleString("ro-RO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} RON`;

export function EarningsSection() {
  const queryClient = useQueryClient();
  const earnings = useQuery({ queryKey: ["me", "earnings"], queryFn: fetchEarnings });
  const requestId = useRef<string>(crypto.randomUUID());
  const payout = useMutation({
    mutationFn: () => requestPayout(requestId.current),
    onSuccess: () => {
      requestId.current = crypto.randomUUID();
      void queryClient.invalidateQueries({ queryKey: ["me", "earnings"] });
    },
    onError: () => toast.error("Retragerea nu a reușit. Încearcă din nou."),
  });
  const e = earnings.data;
  if (!e) {
    return earnings.isError ? (
      <section className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-6">
        <h2 className="text-lg font-bold text-on-surface">Câștiguri</h2>
        <ErrorCard message="Nu am putut încărca câștigurile." onRetry={() => void earnings.refetch()} />
      </section>
    ) : null;
  }
  const feePercent = (e.fee_rate * 100).toLocaleString("ro-RO");
  const lastPayout = e.payouts[0];

  return (
    <section className="space-y-5 rounded-2xl border border-outline-variant bg-surface-container-lowest p-6 tabular-nums">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="mb-1 text-lg font-bold text-on-surface">Câștiguri</h2>
          <p className="text-sm text-on-surface-variant">
            Din vânzări, după comisionul Mercatus de {feePercent}%. Retragerile sunt simulate: nu se transferă bani.
          </p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-extrabold text-on-surface">{ron(e.balance_ron)}</div>
          <div className="text-xs text-on-surface-variant">disponibil</div>
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-4 text-sm">
        <div>
          <dt className="text-on-surface-variant">Vânzări</dt>
          <dd className="font-semibold">{ron(e.gross_ron)}</dd>
        </div>
        <div>
          <dt className="text-on-surface-variant">Comision</dt>
          <dd className="font-semibold">{ron(e.fees_ron)}</dd>
        </div>
        <div>
          <dt className="text-on-surface-variant">Retras</dt>
          <dd className="font-semibold">{ron(e.paid_out_ron)}</dd>
        </div>
      </dl>

      {e.sales.length > 0 && (
        <ul className="divide-y divide-outline-variant text-sm">
          {e.sales.slice(0, 5).map((s) => (
            <li key={s.order_id} className="flex justify-between gap-4 py-2">
              <span className="truncate">{s.title}</span>
              <span className="whitespace-nowrap text-on-surface-variant">
                {ron(s.amount_ron)} − {ron(s.fee_ron)} = <strong className="text-on-surface">{ron(s.net_ron)}</strong>
              </span>
            </li>
          ))}
        </ul>
      )}

      <Button onClick={() => payout.mutate()} loading={payout.isPending} disabled={e.balance_ron <= 0}>
        Retrage (simulat)
      </Button>
      <p className="text-xs text-on-surface-variant" role="status">
        {lastPayout && (
          <>
            Ultima retragere simulată: {ron(lastPayout.amount_ron)},{" "}
            {serverDate(lastPayout.created_at).toLocaleDateString("ro-RO")}.
          </>
        )}
      </p>
    </section>
  );
}
