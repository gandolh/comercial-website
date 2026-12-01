export const API_BASE: string = (
  import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? "/piataro-api" : "http://localhost:8080")
).replace(/\/$/, "");

export function apiUrl(path: string): string {
  return `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}
