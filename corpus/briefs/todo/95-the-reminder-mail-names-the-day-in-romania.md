# Task 95: The reminder mail names the day on which a listing ends in Romania

**Depends on:** none.

**Builder:** Sonnet: one option of a date and its tests.

**Before you start:** run `brief-board guide`.

Filed 2026-12-27 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

The mail that says when a listing ends names the day in the server's time zone. The deployed server runs in UTC, so a
listing that ends between midnight and 02:00 in Romania (03:00 in summer) is dated the day before.

`expiryReminderEmail` in `backend/app/src/lib/email.ts:183-187` writes the date with `toLocaleDateString("ro-RO",
...)` and no time zone. It stands in the HTML text and in the plain text. The test at
`backend/app/src/lib/email.test.ts:160-169` holds today's behaviour: the same moment is another day on a server in
another zone. Noticed by the builder of brief 93, read in the code, not run.

## Decisions

All settled. None is open.

- **The date is always written with `timeZone: "Europe/Bucharest"`.** The site is Romanian, its prices are in RON and
  it keeps no zone per person. A setting for it would have one value.
- **The three rows of that test change,** because they hold the fault: 23:30 UTC on 22 December is 23 December on
  every server, and 02:00 UTC on 22 December is 22 December on every server. The rows stay three, one for each server
  zone.
- **The words don't change,** and neither does the moment at which a mail is sent. Only a wrong date becomes right, so
  there is no drawing.
- **Stored data stays as it is:** `expires_at` is read and not written, and what marks a reminder as sent works as
  today.

## Files you OWN

- `backend/app/src/lib/email.ts` (this one date), `backend/app/src/lib/email.test.ts`
- `corpus/wiki/expiry-reminders.md` (one line)

## Files you must NOT touch

- `backend/app/src/features/reminders/service.ts`, `backend/app/src/db/listings-store.ts`,
  `backend/app/src/lib/stored-date.ts`

## What to do

1. Change the three rows and add two: a winter end at 22:30 UTC, which is the next day in Romania, and a summer end at
   21:30 UTC, which is the next day too. See the ones fail that hold the fault.
2. Add the option.
3. Search `backend/app/src` for another date that is written for a person without a zone. On 2026-12-27 there was
   none.

## Acceptance

- The test file passes with the variable `TZ` set to `UTC`, to `Europe/Bucharest` and to `America/New_York` from
  outside.
- With `TZ=UTC`, a temporary database with the development seed and no mail server set, a listing moved to an end at
  23:30 UTC tomorrow gets its reminder, and the printed mail names the day after tomorrow. The outcome quotes the line
  before and after.
- In that run the rows of the other listings are the same before and after.
- `backend/app/src/features/reminders/service.test.ts` passes unchanged.
- `npm run check` exits 0.
