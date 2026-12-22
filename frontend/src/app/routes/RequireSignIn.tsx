import { useState, type ComponentType, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ErrorCard } from "@core/components/ui/ErrorCard";
import { useAuth } from "@core/lib/auth";
import { Navigate } from "@core/lib/router";

function currentPath(): string {
  const base = import.meta.env.BASE_URL;
  return `/${window.location.pathname.slice(base.length)}${window.location.search}`;
}

export function signInPath(next: string): string {
  return `/autentificare?next=${encodeURIComponent(next)}`;
}

export function RequireSignIn({ children }: { children: ReactNode }) {
  const isAuthenticated = useAuth((state) => state.isAuthenticated);
  const isHydrating = useAuth((state) => state.isHydrating);
  const startFailed = useAuth((state) => state.startFailed);
  const hydrate = useAuth((state) => state.hydrate);
  const { t } = useTranslation();
  const [next] = useState(currentPath);
  const [wasSignedIn, setWasSignedIn] = useState(isAuthenticated);
  if (isAuthenticated && !wasSignedIn) setWasSignedIn(true);

  if (isAuthenticated) return <>{children}</>;

  if (wasSignedIn) return null;

  if (startFailed) {
    return (
      <main className="flex min-h-[50vh] items-center justify-center px-4">
        <ErrorCard message={t("session.startFailed")} onRetry={() => void hydrate()} />
      </main>
    );
  }

  if (isHydrating || localStorage.getItem("auth_token")) {
    return (
      <main className="flex min-h-[50vh] items-center justify-center" aria-busy="true">
        <span
          className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent motion-safe:animate-spin"
          aria-hidden="true"
        />
        <span className="sr-only">Se încarcă…</span>
      </main>
    );
  }

  return <Navigate to={signInPath(next)} replace />;
}

export function signedInOnly(Page: ComponentType): ComponentType {
  return function SignedInPage() {
    return (
      <RequireSignIn>
        <Page />
      </RequireSignIn>
    );
  };
}
