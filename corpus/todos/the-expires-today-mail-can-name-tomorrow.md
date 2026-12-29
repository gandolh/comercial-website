# The "expires today" mail can name tomorrow

**Status:** open

Captured 2026-12-27, while the reminder mail's date became task 95. Read in the code, not run.

- The "azi" reminder goes to every listing that ends within the next 24 hours (the second half of the query in
  `backend/app/src/db/listings-store.ts`, `expiryIs("<=", "+1 day", ...)`). Its subject and its first line say "expiră astăzi"
  (`backend/app/src/lib/email.ts`), and the mail then names the listing's last day. For a listing that ends tomorrow
  morning the two disagree: "today" above tomorrow's date.
- A repair changes a sentence that people read, or the hour at which the mail goes out. Either needs a drawing and
  the owner's yes first.

**Sorted on 2026-12-29.** The whole card stays. It waits until the site sends mail (today it prints each mail to its log),
and then needs a drawing of the subject and the first two lines.
