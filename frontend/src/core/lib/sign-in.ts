const LANDING = "/";
const SIGN_IN = "/autentificare";
const SOMEWHERE = "https://app.invalid";

export function isSignInPath(path: string): boolean {
  const lower = path.toLowerCase();
  return lower === SIGN_IN || lower.startsWith(`${SIGN_IN}/`);
}

/** The sign-in page's address for a plain link, which the router doesn't put under the base path. */
export function signInHref(next?: string): string {
  const query = next ? `?next=${encodeURIComponent(next)}` : "";
  return `${import.meta.env.BASE_URL}autentificare${query}`;
}

export function safeNextPath(next: string | null): string {
  if (!next?.startsWith("/") || next.startsWith("//")) return LANDING;
  const url = new URL(next, SOMEWHERE);
  if (url.origin !== SOMEWHERE || isSignInPath(url.pathname)) return LANDING;
  return next;
}
