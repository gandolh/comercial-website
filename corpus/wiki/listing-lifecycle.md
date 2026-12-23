---
summary: The listing preview before publishing, and expiry and renewal in the dashboard.
updated: 2026-12-23
---

# Listing Lifecycle UI (Create, Preview, Renew, Expiry)

Front-of-house lifecycle UX: a buyer-accurate preview before publishing, and expiry/renewal management
in the dashboard. Originated from todos `listing-preview-before-publish`,
`listing-renewal-and-expiry-ui`.

## Preview before publish

- The create-listing wizard's `ReviewStep` renders the collected draft (title, description, category
  label, price, license, images, asset file list) styled like the public listing — "exactly how buyers
  will see it" — before the Publish action. Reads existing wizard form state; no new data fetching.
- Back navigation to edit is preserved; the existing publish flow is unchanged. i18n under `createListing.preview.*`.

## Renewal & expiry

Listings expire 30 days after creation (see [business-rules](business-rules.md)).

- Expiry status surfaces on `MyListingsPage` and `DashboardPage`: "expiră în N zile" / "expiră azi" /
  "expirat" badges, with urgency coloring (red ≤ 3 days).
- `ExpiringSection` lists soon-to-expire listings on the dashboard with a warning banner.
- `RenewButton` calls `POST /listings/:id/renew` (extends +30 days), shows loading + success, and is
  rate-limit aware: on `429` it shows a live countdown ("poți reînnoi din nou în X minute") and
  invalidates the relevant React Query caches on success.
- Activate/deactivate toggles and the expired-listings tab were pre-existing and retained. i18n under `dashboard.*`.

## Open questions

- Rate-limit retry-after field name (`retry_after_seconds`) is assumed from the backend response shape.
- Expiry *reminder emails* are a separate, deferred concern — see [notifications](notifications.md).

## See also

- [listing](listing.md) — lifecycle, expiry, renew endpoint
- [notifications](notifications.md) — deferred expiry-reminder emails
- [business-rules](business-rules.md) — 30-day expiry, 5-listings/week quota

## Drafts (2026-11-03)

The create wizard (`/adauga-anunt`) starts with an empty, inactive draft (`POST /listings` with
`active: false`) and fills it step by step; publishing (`POST /listings/:id/publish`) checks the
title (5-200 characters), the description (10+), at least one asset and the weekly limit. Since brief 39,
"Activează" on a draft that was never published (`published_at` null) runs the same checks; re-activating a
listing published before checks its expiry and that it has a file (brief 91). A listing created live must be
complete at once. "Anunțurile mele" lists the owner's listings with `GET /me/listings`.

## Replacing the files (2026-12-11)

The edit page's "Fișiere" section adds and deletes files on a live listing. Both stamp `listings.files_updated_at`, and a
buyer who paid before that sees the date on their order and downloads the new files. A listing that is active or has
any order, its own or a bundle's and whatever the status, keeps at least one file (422), so a replacement is added before
the old one is deleted. A draft, and a paused listing nobody ordered, may be emptied; an empty listing can't be activated
(422). The check and the row's deletion are one SQL statement, and the file leaves the disk after it (brief 91).
