import { Link } from "@core/lib/router";

interface StatCardProps {
  title: string;
  value: number;
  label: string;
  to: string;
}

export function StatCard({ title, value, label, to }: StatCardProps) {
  return (
    <Link
      to={to}
      className="group rounded-2xl border border-outline-variant bg-surface-container-lowest p-6 transition-all hover:shadow-band"
    >
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-on-surface-variant">{title}</p>
          <span
            className="material-symbols-outlined text-on-surface-variant opacity-0 transition-opacity group-hover:opacity-100"
            aria-hidden="true"
          >
            arrow_forward
          </span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-on-surface tabular-nums">{value}</span>
          <span className="text-sm font-medium text-on-surface-variant">{label}</span>
        </div>
      </div>
    </Link>
  );
}
