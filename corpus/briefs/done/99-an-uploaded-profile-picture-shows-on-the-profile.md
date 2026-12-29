# Task 99: An uploaded profile picture shows on the public profile

**Depends on:** none

**Builder:** Sonnet: one function around four values, with tests.

**Before you start:** run `brief-board guide`.

Filed 2026-12-29 from the open todos of this project, after each was read again in the code. Line numbers are from
that day.

## Context

A profile picture that was uploaded shows as a broken picture on the person's public profile. The server answers the
name under which the file is stored, and not its address. After this every reply has the address. The site has no
upload button today, so only a picture sent straight to the API meets this.

From the todo `the-mails-links-lead-to-pages-that-are-not-there`, its third point. The upload stores a bare key such
as `avatars/<user>/<file>.png` (`backend/app/src/features/users/routes.ts:353-356`). Three replies in that file give
it out as it is: `GET /users/me` (line 108), `PATCH /users/me` (line 157) and `GET /users/:id` (line 414). The reply
to a sign-in does so too (`backend/app/src/features/auth/routes.ts:39`).

The todo says that no page reads the field. The public profile does: it puts the value of `GET /users/:id` into an
`img` (`frontend/src/app/modules/public-profile/pages/PublicProfilePage.tsx:73-74`). Listings and conversations
already answer the full address. Read in the code, not run.

## Decisions

All settled. None is open.

- **All four replies go through `imageUrl`** (`backend/app/src/lib/image-url.ts`), as
  `backend/app/src/features/listings/helpers.ts:102` does for a seller. The field then means the same in every reply.
- **The sign-in reply is part of it,** though no page reads its picture today. It fills the same signed-in user as
  `GET /users/me`.
- **The stored value stays a bare key, and no row is rewritten.** A profile that was changed through `PATCH` holds a
  full address already, and `imageUrl` leaves such a value as it is.
- **The upload's own reply stays:** `public_url` and `s3_key`.
- **Nothing new is drawn.** The profile page has its place for a picture and shows the first letter of the name when
  there is none.
- **No upload button.** That would be a new control, and nobody asked for one.

## Files you OWN

- `backend/app/src/features/users/routes.ts`, `backend/app/src/features/users/routes.test.ts`
- `backend/app/src/features/auth/routes.ts`
- `corpus/wiki/accounts-and-profiles.md` (one line on what the replies hold)

## Files you must NOT touch

- `backend/app/src/lib/image-url.ts`, `backend/app/src/lib/image-url.test.ts`, `backend/migrations/`, `frontend/`

## What to do

1. Write the tests: upload a picture as "the avatar upload" in `routes.test.ts` does, then read it back through `GET
   /users/me`, `PATCH /users/me` with another field, `GET /users/:id` and a sign-in. See them fail.
2. Add a user whose stored value is a full address and one without a picture.
3. Put the function around the four values.

## Acceptance

- After an upload all four replies hold the upload's `public_url`, and a `GET` of that address gives the picture's
  bytes.
- The row in `users` holds the same bare key before and after.
- A stored full address comes back as it is, and no picture comes back as `null`.
- On a scratch database with an uploaded picture, the public profile was opened in headless Chromium and the picture
  was seen to load.
- The server's tests that exist today pass unchanged.
- `npm run check` exits 0. Deploy step: server only, the owner's.

## Outcome (2026-12-29)

- `GET /users/me`, `PATCH /users/me`, `GET /users/:id` and the sign-in put `avatar_url` through `imageUrl`. In
  `features/auth/routes.ts` the function that builds the signed-in user takes the site's public address for it.
- Three tests in `features/users/routes.test.ts`: after an upload the four replies hold the upload's `public_url`, a `GET`
  of that address gives the picture's bytes, and the row holds the same bare key before and after; a stored full address
  and no picture come back as stored. The first one failed on all four replies before the change. The other two passed
  before it too: they hold what must not change.
- Seen in headless Chromium on a scratch database with an invented person and a drawn picture sent to the upload: the
  public profile shows the picture at 1280 and at 390 wide (answered 200, 256 by 256 pixels, the served bytes the same as
  the ones sent). The row held the bare key at the end.
- The full check is run once for tasks 98 and 99, after both.
- Deploy, the owner's: `node cli.ts piataro server` from vps-deploy.
