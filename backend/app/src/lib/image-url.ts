/** The public address of a stored picture. A key that is a full address already stays as it is. */
export function imageUrl(key: string | null, publicBaseUrl: string): string | null {
  if (!key) return null;
  if (key.startsWith("http://") || key.startsWith("https://")) return key;
  return `${publicBaseUrl.replace(/\/$/, "")}/uploads/${key.replace(/^\//, "")}`;
}
