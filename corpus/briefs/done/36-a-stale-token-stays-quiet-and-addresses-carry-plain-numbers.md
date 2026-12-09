# Task 36: A stale token stays quiet, and addresses carry plain numbers

**Depends on:** 34 (the 401 handler's way back and `RequireSignIn`'s return path).
**Builder:** Opus: two small fixes in the shared auth and router code that every page goes through.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-09 from two todos, [a stale token sends any page to sign in](../../todos/a-stale-token-sends-any-page-to-sign-in.md)
and [numbers in list addresses are quoted](../../todos/numbers-in-list-addresses-are-quoted.md). After this brief, a
visitor with an old token in storage stays on the public page they opened, the sign-in page never sends itself back to
sign in, and a list's second page reads `?pagina=2` in the address bar.

## Context

**The stale token.** Checked against the code on 2026-12-09.

- [`frontend/src/core/lib/axios.ts:17-21`](../../../frontend/src/core/lib/axios.ts) answers every 401 except the
  sign-in call by removing the token and setting `window.location.href` to `<base>autentificare?next=<here>`.
- On load, `hydrate` ([`frontend/src/core/lib/auth.ts:46`](../../../frontend/src/core/lib/auth.ts)) asks `/users/me`
  whenever a token is stored. A stale token gets a 401 there, so the handler above moves Home or a listing to sign in,
  though neither needs an account. `hydrate`'s own `catch` (lines 48-50) already clears the token and the store.
- On the sign-in page itself the handler records `next=/autentificare`, and
  [`useLoginMutation.ts:15`](../../../frontend/src/app/modules/auth/hooks/useLoginMutation.ts) navigates to whatever
  `next` holds, so a good password lands back on the sign-in form. It would also follow `next=//elsewhere`.
- The signed-in routes don't need the handler for this case.
  [`RequireSignIn.tsx:25-37`](../../../frontend/src/app/routes/RequireSignIn.tsx) shows a spinner while a token is stored
  or `hydrate` runs, then sends the visitor to `/autentificare?next=<path>` once the token is gone.
- No other call fires on load with the stored token: the signed-in queries (`useUnreadCount`, `useFavoriteIds`,
  `useFavoritesPage`) wait for `isAuthenticated`, which only a good `/users/me` sets. `GET /users/me` has no other
  caller; `PATCH /users/me` (Settings) does, and its 401 must keep the redirect.

**The quoted numbers.** Checked against the code and TanStack Router 1.168.25 on 2026-12-09.

- [`frontend/src/core/lib/router.ts:100-109`](../../../frontend/src/core/lib/router.ts) (`useSearchParams`) hands the
  router a search object of strings. The router's default writer, `stringifySearchWith(JSON.stringify, JSON.parse)` in
  `@tanstack/router-core`'s `searchParams.ts`, JSON-quotes any string that would parse as JSON, so page 2 becomes
  `/anunturi?pagina=%222%22`. The category page and the price filter's bounds (`pret_min`, `pret_max`) go the same way.
- The default reader (`qss.ts`'s `toValue`, then `JSON.parse`) turns any all-digit value into a number, so the seed's
  order id `30000000000000000000000000000002` reads back as `3e+31` (brief 34 found it).
- The router is created in [`frontend/src/app/routes/index.tsx:98-101`](../../../frontend/src/app/routes/index.tsx) with
  the defaults. No route declares a search schema: `validateSearch` exists only as a type
  ([`routes/types.ts:14`](../../../frontend/src/app/routes/types.ts)). The places that want a number are the pages'
  `parseFilters` ([`CategoryPage.tsx:13-22`](../../../frontend/src/app/modules/categories/pages/CategoryPage.tsx),
  [`SearchResultsPage.tsx:11-20`](../../../frontend/src/app/modules/search/pages/SearchResultsPage.tsx)) and
  `FavoritesPage.tsx:10`, and each one calls `Number()` on the string itself.

## Decisions

All settled, none open. The controller's calls (2026-12-09), quoted:

- "The hydrate call's 401 (`/users/me`, frontend/src/core/lib/auth.ts) clears the token and leaves the page where it
  is: a public page stays public, and RequireSignIn already sends signed-in routes to sign in."
- "The axios 401 handler (frontend/src/core/lib/axios.ts) never redirects while on /autentificare."
- "`next` keeps only paths inside the app: same origin, starting with a single `/`, and never /autentificare itself.
  Otherwise it falls back to the default landing page."
- "A custom `stringifySearch`/`parseSearch` on the TanStack router (the shared wrapper in
  frontend/src/core/lib/router.ts, or the router's creation) writes numbers bare (`?pagina=2`). It reads a value back as
  a number only where the route's search schema wants a number, so an all-digit id such as the seed's order id stays a
  string. The price filter's bounds follow the same rule. Old quoted addresses (`?pagina=%222%22`) still open the right
  page."
- "Tests: unit tests for the 401 paths and for `next`, and for the serializer round trip, including the long all-digit
  id. See them fail first. Re-run the list specs the todo names, and add an e2e check that page 2's address reads
  `?pagina=2`, if the repo's e2e runs without docker."
- "Deploy: a frontend-only change ships with `node cli.ts piataro deploy` from vps-deploy. Any backend change makes it
  `node cli.ts piataro all`."

The builder's technical calls, made while writing this brief:

- **`hydrate` answers its own 401.** Its `/users/me` request accepts a 401 as an answer (axios's `validateStatus`), so
  the handler never sees it; `hydrate` then clears the token and the store as its `catch` does today. A per-request
  flag would need a type augmentation of axios for one call. Keying the handler on the URL would also catch
  `PATCH /users/me`.
- **The sign-in pages are `/autentificare` and the pages under it** (the Ward return, `/autentificare/ward`). The 401
  handler stays put on them, and `next` never points at them: returning to the Ward return page after a password
  sign-in would show its error.
- **One helper decides both**, in `frontend/src/core/lib/` so `axios.ts` can use it without importing from `app/`. `next`
  is checked where it is read (`useLoginMutation`), since a crafted link lands there. "Same origin" is tested by
  resolving `next` against a fixed origin and comparing origins after the single-`/` check, which also catches `/\host`
  and a tab or newline inside the value. The default landing page is `/`, as today.
- **No route gains a schema.** The router's reader returns strings only, and the numbers are made where a page wants
  them (the `parseFilters` above), which is this code's search schema today. A `validateSearch` on the list routes would
  not change what `useSearchParams` reads, so it is left out.
- **Old addresses.** The reader unwraps a quoted value only when it is exactly what the old writer made: a JSON string
  whose inside would itself parse as JSON. `%222%22` reads as `2`; a search typed with quotes (`q="logo"`) keeps them.
  The one form the two can't tell apart is a typed search for a quoted number (`q="2"`), which now reads as `2`.
- **The writer reuses `useSearchParams`'s own conversion** (`entriesToSearchParams`: `String()` on each value, arrays as
  repeated keys, `null` and `undefined` dropped), so the address shows exactly what the pages set.
- **The e2e runs without docker** (the API under `tsx` on a scratch `seed:dev` database, Vite against it, as brief 34
  did), so the page-2 check is owed. A stale-token check on Home, on the sign-in page and on `/cont` goes with it: it
  needs no password and is the only test that sees every request the page makes on load.

## Files you OWN

- `frontend/src/core/lib/axios.ts`, `frontend/src/core/lib/auth.ts`, a new `frontend/src/core/lib/sign-in.ts`, and their
  tests (`axios.test.ts`, `sign-in.test.ts`)
- `frontend/src/app/modules/auth/hooks/useLoginMutation.ts`
- `frontend/src/core/lib/router.ts`, `frontend/src/app/routes/index.tsx` (the router's options only), and
  `frontend/src/core/lib/router.test.ts`
- `frontend/e2e/category.spec.ts` (one test added), a new `frontend/e2e/stale-token.spec.ts`
- `corpus/todos/a-stale-token-sends-any-page-to-sign-in.md`, `corpus/todos/numbers-in-list-addresses-are-quoted.md`,
  `corpus/wiki/status.md`, `corpus/log.md`, this brief's outcome

## Files you must NOT touch

- Anything under `backend/` (this brief is frontend only), `RequireSignIn.tsx` (it already does its part), the pages'
  `parseFilters`, the live data.

## Steps

1. Write the unit tests first and see them fail on today's code: the 401 paths through the real axios instance and the
   real `hydrate` against a local server that answers 401, `next`'s cases, and the serializer's cases with the router's
   default reader and writer wired in. Record the failures for the outcome.
2. The stale token: `hydrate` answers its own 401, the handler skips the sign-in pages, `useLoginMutation` reads `next`
   through the new helper. Commit.
3. The plain numbers: `parseSearch` and `stringifySearch` in `router.ts`, passed to the router in `routes/index.tsx`;
   the page-2 test in `category.spec.ts` and `stale-token.spec.ts`. Commit.
4. On a scratch stack, run `category.spec.ts`, `filters.spec.ts`, `stale-token.spec.ts` and the sign-in tests in
   `a11y.spec.ts`. Then `npm run check` once.

## Acceptance

- [ ] With a stale token, Home stays on Home and the token is gone; the sign-in page stays on `/autentificare` with no
      `next`; `/cont` lands on `/autentificare?next=%2Fcont` (`stale-token.spec.ts`).
- [ ] A 401 from any call but `hydrate`'s still sends a signed-in page to sign in with the way back, under `/` and under
      `/piataro/` (unit tests).
- [ ] `next` falls back to `/` for an empty value, `//host`, `/\host`, a full URL, a value without a leading `/`, and the
      sign-in pages, with or without a query; a path inside the app with a query is kept (unit tests).
- [ ] Page 2 of `/anunturi` reads `?pagina=2`; `?pagina=%222%22` opens page 2; the 32-digit order id and a price bound
      survive a write and a read as strings (e2e and unit tests).
- [ ] Each new unit test failed on today's code before the fix.
- [ ] The list specs and the sign-in tests pass; `npm run check` exits 0; `bash corpus/lint.sh` passes.
- [ ] No file under `backend/` changed. End move `ready_for_deploy`.

## Owner steps

- `node cli.ts piataro deploy` from the vps-deploy checkout (frontend only).

## Owner decisions

- None asked. The owner said on 2026-12-09 that todos may be promoted from the backlog; the calls above are the
  controller's and the builder's.

## Outcome (2026-12-09)

Built in one session. Commits `025bb52` (this brief and the two todos), `7a5762f` (the stale token), `beefd62` (the
plain numbers), then this closeout. Ready for deploy with `node cli.ts piataro deploy`; no file under `backend/` changed.

**The stale token.** `hydrate` asks `/users/me` with a `validateStatus` that takes a 401 as an answer, so the 401
handler never sees it. A 401, or any other failure, clears the token and the store, and the page stays. The handler in
`axios.ts` skips the redirect on `/autentificare` and the pages under it, under `/` and under `/piataro/`.
`useLoginMutation` follows `next` through `safeNextPath` (`frontend/src/core/lib/sign-in.ts`). It keeps a path that
starts with a single `/`, resolves to the same origin and is not a sign-in page, and returns `/` for anything else.

**The plain numbers.** `parseSearch` and `stringifySearch` live in `frontend/src/core/lib/router.ts`, and
`routes/index.tsx` passes them to the router. The writer reuses `entriesToSearchParams`, so page 2 reads `?pagina=2`
and the price bounds `?pret_min=100`. The reader returns text only. It unwraps an old quoted value only when the old
writer made it, so `?pagina=%222%22` opens page 2 and `q="logo"` keeps its quotes.

**Tests, failing first.** The unit tests came before the fix, with today's behaviour wired in under the new names (the
router's default reader and writer, `next || "/"`). 10 of the 17 failed, each on the real fault: `?pagina=%222%22`,
`?pret_min=%22100%22&pret_max=%225000%22`, `{ order_id: 3e+31 }`, numbers for `pagina` and `pret_min`, the typed quotes
stripped from `q`, `?pagina=null` for an unset value, `//evil.example/cont` and `/autentificare` kept as the way back,
Home's `hydrate` sending the page to `/autentificare?next=%2Fanunturi%2F…`, and the sign-in page sending itself to
`/autentificare?next=%2Fautentificare%3Fnext%3D%252Fcont`. The other 7 cover what already held and must keep holding:
a good token signs in, the way back from a signed-in page under `/` and `/piataro/`, the round trip. The six new e2e
tests were not run on the old code.

- `frontend/src/core/lib/axios.test.ts` drives the real axios instance and the real `hydrate` against a local HTTP
  server that answers 401 (200 for a good token).
- `sign-in.test.ts` holds `next`'s cases; `router.test.ts` the writer, the reader and the round trip, with the
  32-digit id.
- `frontend/e2e/stale-token.spec.ts` (new): a stale token on Home, a listing and the sign-in page is cleared and the
  page stays; on `/cont` it lands on `/autentificare?next=%2Fcont`; signing in follows `next=/cont`, and goes Home for
  `//example.com/cont` and for `/autentificare`. `category.spec.ts`: page 2's address reads `?pagina=2`, and
  `?pagina=%222%22` opens page 2.

**Checks.** `npm run check` exits 0 after the last code change (167 frontend unit tests). On a scratch stack
(`seed:dev` into a scratch database, the API under `tsx`, Vite against it, a scratch password, no docker),
`category`, `filters` and `stale-token` gave 16 passed, and `a11y.spec.ts`'s two sign-in tests 2 passed. Playwright
1.63 wants Chromium headless shell build 1243, which this machine's browser cache no longer holds, so the run used a
scratch config that extends the repo's and points at the cached build 1254. `bash corpus/lint.sh` exits 0.

**Deviation.** `frontend/tsconfig.node.json`, outside this brief's files, gained `vite/client` in its types: the test
program now reaches `axios.ts`, which reads `import.meta.env`.

**Left alone.** The router matches paths without regard to case, so `next=/Autentificare` still returns to the form
(a crafted link only). The root `CLAUDE.md` and `.claude/rules/web.md` still say the frontend has two vitest files.
