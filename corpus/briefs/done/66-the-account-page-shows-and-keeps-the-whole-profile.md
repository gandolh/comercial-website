# Task 66: The account page shows and keeps the whole profile

**Depends on:** none. Task 61 is about the phone code on the same page: build one after the other.

**Builder:** Sonnet: the auth store, three hooks and one condition, with tests.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by the second, deeper improvements sweep over the estate's repos. The code was read again before
filing. Line numbers are from that day.

## Context

The app keeps the signed-in person in one store, `frontend/src/core/lib/auth.ts`. It is filled with half the profile,
never refreshed, and emptied too early.

- **Saving wipes the profile.** `POST /auth/login` answers without the bio, the website and the three social names
  (`backend/app/src/features/auth/routes.ts:81-90`). After signing in with a password, Setările contului shows those
  five fields empty. Pressing "Salvează profilul" then sends `null` for each (`ProfileSection.tsx:73-80`), and the
  server deletes them. A sign-in through Ward loads the whole profile and is fine.
- **A saved change comes back old.** `useUpdateProfile` and `usePhoneVerify` refresh the query key `["me"]`, which no
  query uses. Leave the page and return, and the old values are in the fields. The next save writes them back. After a
  good phone code the page still says "Neverificat".
- **One failed request at start signs you out.** `signedInUser()` turns every error into "no user" (`auth.ts:32-39`),
  and `hydrate` then deletes the token (`:65`). A 503 while the server restarts is enough.
- **Coming back to a listing loses your text.** `ListingDetailPage.tsx:219` shows the loader whenever it refetches,
  which happens when you return to the app after five minutes. The page is thrown away with an open message or a
  half-written review in it.

## Decisions

All settled. None is open.

- **A password sign-in loads `/users/me` the way the Ward return page does**: store the token, then `hydrate()`. The
  server's answer to the sign-in doesn't change.
- **A saved profile goes into the store** with `setUser` and the answer of `PATCH /users/me`, which is the whole
  profile. A good phone code reloads the person.
- **Only a 401 deletes the token.** On any other failure `hydrate` tries again after 1 and 3 seconds. After that it
  keeps the token and marks the start as failed.
- **A failed start shows the error card** with "Încearcă din nou" on signed-in pages, in place of the endless loader.
  Public pages show as signed out until it works.
- **The listing page shows its loader only when it has nothing to show** (`isPending`).

## Files you OWN

- `frontend/src/core/lib/auth.ts` and a new test, `frontend/src/app/routes/RequireSignIn.tsx`
- `useLoginMutation.ts`, `usePhoneVerify.ts`, `useProfile.ts` (only `useUpdateProfile`)
- `ListingDetailPage.tsx` (the one condition), one e2e spec, one key in the Romanian locale

## Files you must NOT touch

- The backend, `useAvatarUpload` (task 62 removes it), the 401 rule in `core/lib/axios.ts`

## What to do

1. Write the store's tests with a 401, a 503 followed by a 200, and no network.
2. Make the changes above.
3. Write one e2e: sign in with a password, change only the name, read the bio from the API.

## Acceptance

- After that save the bio, the website and the social names are unchanged.
- Leaving the page and returning shows the saved values. A verified phone says so at once.
- With `/users/me` answering 503 the token is still there, and "Încearcă din nou" signs the person back in.
- A message being typed on a listing survives six minutes in another app.
- `npm run check` exits 0. Deploy step: web only, the owner's.

## Outcome (2026-12-22)

- A password sign-in stores the token and calls `hydrate()`; the store's `login` action had no other user and is gone.
- A saved profile goes into the store: `updateProfile` in `settings/services/profile.ts` now returns the answer of
  `PATCH /users/me`. A good phone code calls `hydrate()`, which puts no loader over someone already signed in, so the
  create wizard, which also opens the phone dialog, keeps what was typed.
- `hydrate` deletes the token on a 401 only. Otherwise it tries again after 1 and 3 seconds, then sets `startFailed`,
  and `RequireSignIn` shows the error card (`session.startFailed` in the Romanian locale).
- The listing page shows its loader while `isPending`.
- `e2e/account.spec.ts` covers the save after a password sign-in, the 503 start, and a review being typed: the page's
  clock is moved six minutes on and the page told it is visible again, and the text stays after the refetch. That last
  test fails with the old condition.
- Checks: `npm run check`, the new spec, `stale-token.spec.ts` and `error-text.spec.ts`.
- Deploy, the owner's: from vps-deploy, `node cli.ts piataro deploy`.
