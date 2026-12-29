# Task 98: The mails' button opens the listing

**Depends on:** none

**Builder:** Sonnet: a path in two lines, with a test.

**Before you start:** run `brief-board guide`.

Filed 2026-12-29 from the open todos of this project, after each was read again in the code. Line numbers are from
that day.

## Context

The mail that says a listing is about to end and the mail about its first download each have a button to the listing.
It leads to an address that the site doesn't have, so it opens "Not Found". After this it opens the listing. The site
sends no mail today, it prints each one to its log.

From the todo `the-mails-links-lead-to-pages-that-are-not-there`, its first point. `backend/app/src/lib/email.ts:180`
and `:243` build the link as `/anunt/<id>`. The web app's page for a listing is `/anunturi/:id`
(`frontend/src/app/modules/listings/routes/index.tsx:6`). It was opened in a browser on 2026-12-27.

## Decisions

All settled. None is open.

- **The path becomes `/anunturi/<id>` in both mails.** Each mail uses the one link for its button and for its plain
  text, so both are right after it.
- **The web app gets no second address for `/anunt/`.** The site prints its mails to its log, so there is no old link
  to keep alive.
- **The test reads the web app's route file as text** and holds that the link's path matches one of the paths in it. A
  page that moves later then fails the test. The two projects share no package, so reading the file is the simplest
  tie. The server's image is built from `backend/` alone, and no test runs there.
- **The unsubscribe link and the sentence "expiră astăzi" stay as they are.** They wait until the site sends mail.

## Files you OWN

- `backend/app/src/lib/email.ts` (the two links), `backend/app/src/lib/email.test.ts`

## Files you must NOT touch

- `frontend/` (the test only reads it), `backend/app/src/features/reminders/`, `backend/app/src/features/assets/`

## What to do

1. Write the test for `expiryReminderEmail` and `firstDownloadEmail`, on the HTML and on the plain text. See it fail.
2. Correct the two lines.

## Acceptance

- In both mails the button and the plain text lead to `/anunturi/<id>` under the site's address, also when that
  address has a path of its own.
- With the route renamed for a moment in the web app's file, the test fails. The file is put back and isn't in the
  commit.
- Nothing else in the two mails changed, compared as text before and after.
- `npm run check` exits 0. Deploy step: server only, the owner's.

## Outcome (2026-12-29)

- The link in `expiryReminderEmail` and in `firstDownloadEmail` is `/anunturi/<id>`. Each mail uses the one link for its
  button and for its plain text.
- The test in `email.test.ts` holds the whole address in both places, for a site address without a path and for one with
  a path of its own. It also reads the web app's route file for listings and holds that exactly one path in it takes the
  link. The six new cases failed on the old path. With the route renamed in the web app's file for a moment, the two
  route cases failed.
- The mails as text before and after, with and without a path in the site's address: the only difference is the path of
  the link. The mail about a new message is the same.
- No mail was sent. The unsubscribe link and the sentence "expiră astăzi" are as they were.
- The full check is run once for tasks 98 and 99, after both.
- Deploy, the owner's: `node cli.ts piataro server` from vps-deploy.
