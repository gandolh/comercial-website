# An unbought paid listing still offers Download

**Status:** promoted

Promoted 2026-12-11 to [brief 46](../briefs/done/46-hide-download-on-a-listing-the-viewer-cannot-download.md).

Captured 2026-12-11, by brief 44's builder (seen on mock listing `2000…0005` with the demo account, which has not
bought it). The pricing card on `ListingDetailPage.tsx` shows an active "Descarcă asset" button next to the paywall
and the locked file row, so the page offers a download the buyer has not paid for. The server is safe: `GET /listings/:id/download` answers 403 without a paid order
(`backend/app/src/features/assets/routes.test.ts`, "download only with a paid order", checked 2026-12-11). So it is a UI
fault only: the button leads to a refusal. The fix hides it, or turns it into the buy action, until the listing is bought.
