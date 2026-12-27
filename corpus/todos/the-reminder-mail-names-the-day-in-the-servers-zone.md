# The reminder mail names the day in the server's zone

Promoted on 2026-12-27 to [task 95](../briefs/todo/95-the-reminder-mail-names-the-day-in-romania.md), [task
96](../briefs/todo/96-the-edit-pages-price-section-is-headed-pret.md) and [task
97](../briefs/todo/97-one-function-writes-a-pictures-address.md).

**Status:** promoted (tasks 95, 96 and 97, filed 2026-12-27)

Captured 2026-12-25, noticed during brief 93. Read in the code, not run.

- `expiryReminderEmail` in `backend/app/src/lib/email.ts` writes the last day of a listing with `toLocaleDateString("ro-RO", …)` and
  no time zone, so in UTC once deployed. A listing that ends between midnight and 02:00 in Romania (03:00 in summer) is dated the
  day before. `timeZone: "Europe/Bucharest"` in the options settles it, with a test at such an hour.
- The edit page's price section is still headed "Locație și preț" (`frontend/public/locales/ro/common.json:71`), though a listing has
  no location. A person reads that, so it needs the owner's yes.
- `imageUrl` is written out twice, in `features/users/routes.ts` and `features/favorites/routes.ts` of the backend.
