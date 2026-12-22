# Task 69: A conversation opens on its messages, and times are local

**Depends on:** none. Task 63 changes three of the same messaging files, and task 62 one line of `formatters.ts`:
build them one after the other.

**Builder:** Sonnet: one scroll, one height, one date helper and four small screen fixes.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by the second, deeper improvements sweep over the estate's repos. The code was read again before
filing. Line numbers are from that day.

## Context

On a phone a conversation opens on the site's footer, and every time in the app is two hours off (three in summer).
Four smaller faults on the same screens go with them.

Seen in a browser at 390x844 and 1280x800 on 2026-12-22.

- **The conversation scrolls away.** `scrollIntoView` (`ConversationPage.tsx:28-30`) moves the whole page, not only
  the message list. On a phone the page ends 415 px down: no message and no name is visible, only the empty end of the
  list, the writing field and the footer. On a computer it moves 231 px.
- **The writing field is half covered.** With the page at the top, the bottom bar hides it on a phone.
  `ConversationsPage.tsx:19` takes the header off the height but not the 4rem bar.
- **Times are read in the wrong zone.** SQLite's `2026-12-22 12:18:33` is UTC, but `new Date(...)` reads it as local.
  A listing published now says "Acum 2 ore", and a message sent at 14:18 shows 12:18. `EarningsSection.tsx:74` already
  does it right by hand.
- **One card shows two numbers of days.** The badge says "Expiră în 7 zile" and the button under it "Expiră în 6
  zile". On the dashboard the badge also covers half of the heart button.
- **A server fault reads as a missing listing.** With the server answering 500, the listing page says "Anunțul nu a
  fost găsit sau a fost dezactivat".
- **"Nu există recenzii încă. Lasă prima recenzie." stands twice**, one line under the other, on every listing without
  reviews.
- **The title's counter covers the title.** In the wizard and on the edit page "43/200" is drawn over the end of a
  longer title.

## Decisions

All settled. None is open.

- **Only the message list scrolls** (`scrollTop = scrollHeight` on the list). The page stays at the top.
- **The height takes off the header, its ornament and the bottom bar** on a phone, and the header alone on wide
  screens.
- **One helper, `serverDate()`** in `core/lib/formatters.ts`: a value with no zone is UTC, any other is read as it is.
  Every place that shows a server time uses it, `EarningsSection` too. The API doesn't change.
- **Both labels count whole days left**, the button's way. Less than a day is "Expiră astăzi". The badge moves to the
  top left of the card, away from the heart.
- **Only a 404 says the listing is gone.** Anything else says "Nu am putut încărca anunțul." with the same retry
  button.
- **The review line stays once**, the lower one.
- **The counter goes under the field**, on the right, for the title and the description.

## Files you OWN

- `frontend/src/core/lib/formatters.ts` and a test
- `frontend/src/app/modules/messaging/`, `reviews/components/ReviewsSection.tsx`, `dashboard/components/`,
  `dashboard/pages/MyListingsPage.tsx`
- `ListingCard.tsx`, `ListingGrid.tsx`, `ListingDescription.tsx`, `SellerCard.tsx`, `PublicProfilePage.tsx`,
  `MyOrdersPage.tsx` (the date lines only), the error branch in `ListingDetailPage.tsx`, `DetailsStep.tsx`

## Files you must NOT touch

- The backend, `RenewButton.tsx`'s rules, the bottom bar

## What to do

1. Test `serverDate()` with both forms, in the Bucharest and the UTC zone, in summer and in winter.
2. Replace `new Date(` on server values. Search for it when you think you are done.
3. Fix the messages page and check it with 3 and with 60 messages.
4. Do the four small ones.

## Acceptance

- On a phone, opening a conversation shows the person's name, the last message and the whole writing field, and the
  page isn't scrolled. The same with 60 messages.
- A listing published now says "Acum câteva minute", and a message shows the clock's time.
- The badge and the button on one card give the same number.
- `npm run check` exits 0. Deploy step: web only, the owner's.

## Outcome (2026-12-22)

- Only the message list scrolls (`scrollTop = scrollHeight`); the messages page takes off the header, its frieze and,
  on phones, the bottom bar.
- `serverDate()` in `core/lib/formatters.ts` reads a time with no zone as UTC; every place that shows a server time
  uses it, `RenewButton`'s parsing included (its rules are unchanged).
- `expiryLabel()` there counts whole days for the dashboard's badge and My listings. The badge sits top left. My
  listings also no longer prints a raw `{{count}}`.
- A listing page says "not found" for a 404 only, and stays as it is when a background refetch fails.
- The empty-reviews line is said once, and the title's and description's counters sit under their fields.
- Tests: `formatters.test.ts` (both zones, summer and winter), `e2e/conversation-view.spec.ts` (390x844 and
  1280x800, 3 and 60 messages) and `e2e/listing-load.spec.ts`.
- Left as it was: `RenewButton` says "1 zile" for one day.
- Deploy, the owner's: from vps-deploy, `node cli.ts piataro deploy`.
