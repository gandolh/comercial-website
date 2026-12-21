# Task 55: Ward 1.3.0 in place of 0.4.0

**Depends on:** wzd_auth task 15 (ward-auth 1.3.0).

**Builder:** Sonnet: one vendored copy nine versions newer, and one Romanian line.

**Before you start:** run `brief-board guide`.

Filed 2026-12-21 by my-personal-skills' third look at shared code.

## Context

The backend vendors Ward's library at 0.4.0 in `backend/app/vendor/ward/`, while every other app is on 1.1.0 or
newer and wzd_auth task 15 makes 1.3.0. Mercatus uses only the library's Ward client, for its own "Sign in with Ward"
flow: `wardClientOptionsFromEnv` in `backend/app/src/config.ts`, `createWardClient` in
`backend/app/src/features/ward/client.ts`, and `finishAuthorization` in `features/ward/routes.ts`. That route passes
a failure's `code` to the page as `?ward_error=<code>`, and the frontend's `wardErrorMessage` in
`frontend/src/app/modules/auth/services/ward.ts` turns it into words. Mercatus' own accounts, tokens and cookies
don't come from the library.

Read on 2026-12-21, the changelog's upgrade notes from 0.5.0 to 1.2.0 touch the Fastify plugin, the account stores,
the React bundle and the link routes, none of which Mercatus uses. One reaches the client: from 1.2.0,
`finishAuthorization` throws `WardSignInError` with the code `cancelled` when the person presses "Back to the app" at
Ward. Today that lands on the generic "Autentificarea cu Ward nu a reușit. Încearcă din nou.". 1.3.0 adds nothing the
client uses.

Checked on 2026-12-21 on a scratch copy of `backend/`, with ward-auth 1.2.0's bundle in place of 0.4.0: the
typecheck passes and all 234 tests pass, and the bundle imports no packages. The route hands the error's `code` to
the page unchanged, so `cancelled` reaches `wardErrorMessage` without a backend change.

## Decisions

All settled. None is open.

- **The copy:** from the wzd_auth checkout, `npm run vendor -- <this repo>/backend/app/vendor/ward`. Never edit it.
- **`wardErrorMessage`** gains `case "cancelled": return "Autentificarea cu Ward a fost anulată.";`, a quiet line in the
  page's own voice (owner, 2026-12-21). It shows in the same alert on the sign-in page and in settings, as the other
  codes do.
- **Nothing else changes:** the routes, the flow cookie, the client's options and the env variables keep their
  names. If the typecheck reports a type the new copy renamed, follow the changelog's note for it and say so in the
  outcome.
- **Tests:** `features/ward/routes.test.ts` passes unchanged. If the frontend has a test for `wardErrorMessage`, it
  gains the `cancelled` case; if not, add one beside `ward.ts` with that case and the default.

## Files you OWN

- `backend/app/vendor/ward/` (generated)
- `frontend/src/app/modules/auth/services/ward.ts` and its test
- `corpus/wiki/` lines that name the Ward version, `corpus/log.md`

## Files you must NOT touch

- The backend's routes and config, the vendored copy by hand, other repos

## Steps

1. Vendor ward-auth 1.3.0 over 0.4.0.
2. Add the `cancelled` line and its test.
3. `npm run check`, then the build.

## Acceptance

- [ ] `npm run check` exits 0, with `routes.test.ts` unchanged.
- [ ] `backend/app/vendor/ward/README.md` names ward-auth 1.3.0.
- [ ] `wardErrorMessage("cancelled")` returns "Autentificarea cu Ward a fost anulată." (the test shows it).
- [ ] The backend and frontend builds exit 0.
- [ ] `bash corpus/lint.sh` passes.

## Owner steps

- `node cli.ts piataro all` from the vps-deploy checkout: the backend image and the frontend both change.

## Owner decisions

- 2026-12-21, owner: the Romanian apps show a quiet line for a sign-in cancelled at Ward.

## Outcome (2026-12-21)

- `backend/app/vendor/ward/` is ward-auth 1.3.0 (the vendored `README.md` names it), copied with wzd_auth's `npm run vendor`; no hand edit. The typecheck reported no renamed type, and the backend's routes, config and `routes.test.ts` are unchanged.
- `wardErrorMessage` in `frontend/src/app/modules/auth/services/ward.ts` returns "Autentificarea cu Ward a fost anulată." for `cancelled`. The new `ward.test.ts` beside it checks that line and the default for an unknown code.
- `npm run check` exits 0: backend 234 tests (unchanged), frontend 172 (was 170, two new). Backend and frontend builds exit 0.
- Not done here: the image build and its health check (the controller's step).

## Owner steps

`node cli.ts piataro all` from the vps-deploy checkout.
