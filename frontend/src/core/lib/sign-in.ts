const LANDING = "/";
const SIGN_IN = "/autentificare";
const SOMEWHERE = "https://app.invalid";

export function isSignInPath(path: string): boolean {
  const lower = path.toLowerCase();
  return lower === SIGN_IN || lower.startsWith(`${SIGN_IN}/`);
}

export function safeNextPath(next: string | null): string {
  if (!next?.startsWith("/") || next.startsWith("//")) return LANDING;
  const url = new URL(next, SOMEWHERE);
  if (url.origin !== SOMEWHERE || isSignInPath(url.pathname)) return LANDING;
  return next;
}
