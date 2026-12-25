# A seeded listing can 404 early, and a free listing cannot pass the price step again

Promoted on 2026-12-24 to [task 93](../briefs/done/93-a-time-without-a-zone-is-read-as-utc.md) and [task
94](../briefs/done/94-a-free-listing-passes-the-price-step-again.md).

**Status:** promoted (briefs 93 and 94, built and closed 2026-12-25)

Seen 2026-12-22.

- **Expiry dates in the seeds' form are read as local time.** The seeds store `expires_at` as `YYYY-MM-DD HH:MM:SS`,
  which is UTC. The detail, renew and activate routes (`backend/app/src/features/listings/routes.ts`) read it with
  `new Date(...)`, which takes that form as local time. East of UTC, a listing that ends within the offset gets a 404 on
  its own page. The `toDate` in `features/users/routes.ts` is the same `new Date(...)`, so it reads the form the same
  way.
- **Back from the review of a free listing, then "Continuă", says "Preț invalid".** The price step gets `priceRon` 0 for
  a free listing and `priceStepSchema` (`frontend/src/app/modules/create-listing/schemas.ts`) wants a positive number.
  The error sits on a disabled field.
