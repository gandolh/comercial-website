/**
 * `attachment` with the name twice: `filename` in plain ASCII, for clients that don't read the other form, and
 * `filename*` with the whole name (RFC 6266). A header refuses ș, ț or ă as they are.
 */
export function attachmentDisposition(filename: string): string {
  const plain = filename
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^ -~]/gu, "_")
    .replace(/["\\]/g, "\\$&");
  // encodeURIComponent leaves ' ( ) * as they are, and `filename*` doesn't allow them.
  const encoded = encodeURIComponent(filename).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${plain}"; filename*=UTF-8''${encoded}`;
}
