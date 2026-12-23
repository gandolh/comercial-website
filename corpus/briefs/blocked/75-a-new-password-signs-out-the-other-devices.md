# Task 75: A new password signs out the other devices

**Blocked by:** someone besides the owner can sign in (today `POST /auth/register` answers 403 and only `create-owner`
makes an account)

**Depends on:** none.

**Builder:** Opus: it decides who is signed in.

**Before you start:** run `brief-board guide`. Read the files again: this brief may have waited long.

Filed 2026-12-23. The owner's answer, 2026-12-23: yes to "a new password signs out other devices, once others can sign in".
Until then there is one account and one person, so there is nothing to build
([decisions](../../wiki/decisions.md), "Only the owner signs in"). The code was read before filing. Line numbers are from
that day. Paths without a folder are under `backend/app/src/`.

## Context

A sign-in is a signed token that says who it is for and until when, one day by default (`lib/tokens.ts:23-40`,
`config.ts:56`). It ends when the person signs out or its time is up. Many services add a third way: a new password ends
every sign-in made before it, except the one on the device where it was changed. Mercatus gets it when more people have
accounts.

## Decisions

All settled. None is open.

- **Each account has a number that its sign-ins carry.** A migration adds `session_version INTEGER NOT NULL DEFAULT 1` to
  `users`. `signToken` writes the number into the token as `ver`, and a token counts only while its number is the
  account's. A time of change instead of a number would depend on whole seconds and on the server's clock.
- **A token without `ver` counts as 1**, so the deploy signs nobody out.
- **A new password raises the number in the same statement**, in both places that write one: `PATCH /users/me/password`
  (`features/users/routes.ts:342-343`) and `create-owner` (`create-owner.ts:21-23`).
- **The password route answers `{ token }`**, a new sign-in with the new number, and the page keeps it. So this device
  stays signed in, with its other tabs, which share the storage. A request still on its way with the older token does no
  harm: the page already ignores a refusal of a token it no longer holds (`frontend/src/core/lib/axios.ts:19-21`).
- **The sign-in route signs with the row it read at its start** (`features/auth/routes.ts:110`). A sign-in with the old
  password that is still under way during the change then gets the old number.
- **The number is checked in one place**, `plugins/auth.ts`, for `authenticate` and for `optionalUserId`. The plugin gets
  the database, so `app.ts` opens it before it registers the plugin. That is one read by primary key for each signed-in
  request. `optionalUserId` becomes async, and its four callers wait for it.
- **Every sign-in of the account ends**, also one made with Ward.
- **The toast says:** „Parola a fost schimbată. Celelalte dispozitive au fost deconectate."
- **The other devices need no new text.** Their next request answers 401, and the page goes to the sign-in as it does
  today.

## Files you OWN

- A migration (new), `db/schema.ts`, `lib/tokens.ts`, `plugins/auth.ts`, `app.ts` and `create-owner.ts`
- `signToken`'s two callers, `features/auth/routes.ts` and `features/ward/routes.ts`; the password route in
  `features/users/routes.ts`; `optionalUserId`'s callers there and in `features/assets/routes.ts` and
  `features/listings/routes.ts`
- `frontend/src/core/lib/auth.ts` (an action that replaces the token) and, in `frontend/src/app/modules/settings/`,
  `services/profile.ts`, `hooks/useProfile.ts` and `components/PasswordSection.tsx`
- Their tests, and `corpus/wiki/accounts-and-profiles.md`

Most of these get one line. They go together: with only one half, the person who changes the password is signed out too.

## Files you must NOT touch

- `lib/attempt-limiter.ts`, `backend/app/vendor/`

## What to do

1. The failing tests first, through the whole app: two sign-ins, a change with the first one's token. The second answers
   401 on a signed-in route and sees what a visitor sees on a public one. The new token works. A token without `ver` works
   until the first change. `create-owner` over an existing account ends its sign-ins.
2. The migration, the token, the check. A test that signs in someone who has no row in `users` gets 401 from now on: give
   it a row.
3. The page. The success case in `frontend/e2e/password.spec.ts` gets a token in its made-up answer.
4. Correct the wiki page.

## Acceptance

- In two browsers signed in to one account on a scratch database: change the password in the first. It goes on without a
  new sign-in, also in a second tab. The other browser lands on the sign-in page at its next click.
- A sign-in made before the update is still good after it.
- `npm run check` exits 0. Deploy step: the API and the web app (`piataro all`), the owner's.
