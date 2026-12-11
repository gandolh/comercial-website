# Task 42: Drop the two unused dependencies and their knip ignores

**Depends on:** none.
**Builder:** Sonnet: two `npm uninstall` runs and two config edits.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-11 from the first two items of the todo
[the rules and flags left lowered for now](../../todos/the-rules-and-flags-left-lowered-for-now.md). After this brief
both knip configs are back to the house default.

## Context

Checked against the code on 2026-12-11.

- [`backend/app/package.json`](../../../backend/app/package.json) lists `pino` and
  [`backend/knip.config.js`](../../../backend/knip.config.js) ignores it for the `app` workspace. Nothing in
  `backend/app/src` imports it; [`server.ts`](../../../backend/app/src/server.ts) passes `logger: { level }` and Fastify
  builds its own logger. No transport string names pino. The only other hit is a comment in the vendored
  `ward-auth.d.ts`.
- [`frontend/package.json`](../../../frontend/package.json) lists `@tanstack/router-devtools` and
  [`frontend/knip.config.js`](../../../frontend/knip.config.js) ignores it. Nothing in `frontend/src` mentions devtools.

## Decisions

All settled, none open.

The controller's calls (2026-12-11), quoted:

- "Verify first that each package really is unimported today; if one is in use after all, keep it and its ignore."
- "Update the lockfile with `npm uninstall` in the right workspace; no manual lockfile edits. No other dependency may
  move: the lockfile diff holds only the removed packages and their now-orphaned children."
- "The third todo item (`backend/tsconfig.base.json`) is a standing note; it stays in the todo."

## Steps

1. Re-grep both packages (source, config, Dockerfiles). From `backend/`: `npm uninstall pino --workspace @mercatus/app`;
   remove the `app.ignoreDependencies` entry from `backend/knip.config.js`.
2. From `frontend/`: `npm uninstall @tanstack/router-devtools`; remove the `ignoreDependencies` line from
   `frontend/knip.config.js`.
3. Check each `package-lock.json` diff holds only removals. Run knip in both, then `npm run check` once.

## Files you OWN

`backend/app/package.json`, `backend/package-lock.json`, `backend/knip.config.js`, `frontend/package.json`,
`frontend/package-lock.json`, `frontend/knip.config.js`, this brief, the todo, `corpus/log.md`,
`corpus/wiki/status.md`.

## Acceptance

- Neither package is listed in a `package.json`; neither ignore is in a knip config.
- Both lockfile diffs are removals only.
- knip exits 0 in `backend/` and `frontend/`; `npm run check` exits 0; `bash corpus/lint.sh` exits 0.

## Owner steps

None. Dependency-only, see the outcome.

## Outcome

Done 2026-12-11. Neither package was imported (source, configs and Dockerfiles grepped; no transport string names
pino). `pino` left `backend/app/package.json` and `@tanstack/router-devtools` left `frontend/package.json`, both
through `npm uninstall`; both knip ignores are gone. The lockfile diffs hold only removals (pino 9.6.0 with
fast-redact, pino-abstract-transport 2, real-require and thread-stream; the router devtools packages with goober),
plus one `devOptional` flag on a package that is now dev-only. Fastify keeps its own nested pino 10, so the logger is
unchanged. knip and `npm run check` exit 0. Nothing a user sees changes: the frontend bundle never contained the
devtools and the backend ran Fastify's own pino, so no deploy is needed; the next rebuild just installs fewer packages.
