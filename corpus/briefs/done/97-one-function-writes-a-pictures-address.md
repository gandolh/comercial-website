# Task 97: One function writes the address of a stored picture

**Depends on:** none.

**Builder:** Sonnet: three copies go and one function moves, with a test.

**Before you start:** run `brief-board guide`.

Filed 2026-12-27 from this repo's open todos, which the owner had read and asked to be built: stored data stays as it
is, and nothing a person sees changes without an approved drawing. The code was read again before filing. Line numbers
are from that day.

## Context

The address of a stored picture is put together by the same small function in four files of the server. A change to
one of them, such as another folder for uploads, would leave broken pictures wherever a copy was missed.

`imageUrl` stands in `backend/app/src/features/listings/helpers.ts:4-10`,
`backend/app/src/features/users/routes.ts:17-25`, `backend/app/src/features/favorites/routes.ts:21-29` and
`backend/app/src/features/messaging/routes.ts:9-17`. All four do the same: nothing for no key, a full address
unchanged, else the server's public address, `/uploads/` and the key. The last one takes the public address itself,
the others the whole config. No test names any of them. The builder of brief 93 saw two of the copies; the other two
were found while this brief was written.

## Decisions

All settled. None is open.

- **The function lives in `backend/app/src/lib/`,** in a file of its own. Four features use it, and a feature may
  import another one only through its index (`.claude/rules/server.md`), so the shared folder is its place.
- **It takes the key or `null` and the public address as a text.** Then `lib` needs nothing of the config.
- **All four copies go,** and every place that called one calls the new one.
- **What comes out doesn't change by a letter.**
- **Stored data stays as it is:** the profile route writes the result into `avatar_url`
  (`backend/app/src/features/users/routes.ts:149`). For the same key it writes the same text as today, and no row that
  exists is rewritten.

## Files you OWN

- `backend/app/src/features/listings/helpers.ts`, `backend/app/src/features/users/routes.ts`,
  `backend/app/src/features/favorites/routes.ts`, `backend/app/src/features/messaging/routes.ts` (the function and its
  calls)
- a new file in `backend/app/src/lib` with its test

## Files you must NOT touch

- `backend/app/src/features/listings/routes.ts` (the orders model covers it, and it doesn't call the function),
  `backend/app/src/lib/storage.ts`, `frontend/`

## What to do

1. Write the test over a table: `null`, an empty key, a key, a key with a slash in front, an `http` and an `https`
   address, and a public address with and without a slash at its end.
2. Move the function, take the copies out and change the calls.

## Acceptance

- `git grep "function imageUrl" backend/app/src` finds one line.
- On a temporary database with the development seed, the replies for a listing, a seller's page, the favourites and a
  conversation are the same text before and after, compared with `diff`.
- In the same run a changed profile picture is stored with the same address as before the change, and the other rows
  of `users` are the same.
- The server's tests that exist today pass unchanged.
- `npm run check` exits 0.

## Outcome (2026-12-27)

- `imageUrl` lives in `backend/app/src/lib/image-url.ts` and takes the key or `null` and the public address as a text. The
  four copies are gone, and all nine places that called one call it.
- `image-url.test.ts` holds the table. It also has a test that the task didn't ask for, on the whole app. Both addresses
  the config holds are texts, so a place that passed the site's address instead of the API's would still compile, and
  the earlier tests missed it in the four places tried. This one reads a listing, the list of listings, a seller's listings, the favourites, the conversations
  and a changed profile picture. It passes on the old code too.
- The old and the new server answered 17 calls on copies of one seeded database, once for a public address with no slash
  at its end and once for one with a path and a slash: `diff` finds nothing. The changed profile picture is stored with
  the same address on both, and the other five rows of `users` are the same.
- The full check is run once for tasks 95 to 97, after this one's commit.
- Deploy, the owner's: `node cli.ts piataro server` from vps-deploy.
