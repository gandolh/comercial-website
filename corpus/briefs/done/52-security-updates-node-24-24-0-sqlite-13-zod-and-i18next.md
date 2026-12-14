# Task 52: Security updates: Node 24.24.0, SQLite 13, zod and i18next

**Depends on:** Step 1 waits for my-personal-skills 70 (house-style 1.9.0); the other steps don't.

**Builder:** Sonnet: pinned versions and the checks that prove them.

**Before you start:** run `brief-board guide`.

## Context

Mercatus runs a Node two security releases old and a SQLite binding two major versions behind the other apps. Its forms check input with a `zod` that can run out of memory on a large list. This brief moves them and takes `npm audit` from 15 findings to zero.

It comes from an audit of every dependency in the estate on 2026-12-12. A package moves for one of three reasons: a known fault, the end of its support, or a fix this repo needs. A newer version alone is not a reason.

## What reaches the running app

In the browser: `zod` and `i18next`. In the running API: `glob` and `minimatch` under the static files plugin, which never get a pattern from a request. The rest is in the lint tools.

## What changes

| Folder | `npm audit` today | After |
|---|---|---|
| root | 10 (1 critical, 9 moderate) | 0 |
| `backend/` | 2 (2 moderate) | 0 |
| `frontend/` | 3 (2 high, 1 moderate) | 0 |

The After column was tested on a copy of each lockfile. On 2026-12-12 that lockfile also went through an install, the typecheck, the tests and a build in a container on Node 26.15.0; Task 53 has the result. No lint, no image build and no run on Node 24 yet; that is this brief's job.

| Package | Now | To | Where | Why |
|---|---|---|---|---|
| `@fastify/static` | 10.1.7 | 10.1.10 | `backend/app/package.json` | brings `glob` 14 and `minimatch` 11, whose older versions a crafted pattern can exhaust |
| `better-sqlite3` | 11.7.0 | 13.2.0 | `backend/app/package.json` | SQLite 3.54.1, prebuilt bindings (no install script needed), a fix for a start that can hang on a DNS lookup |
| `@types/better-sqlite3` | 7.6.12 | 9.6.0 | `backend/app/package.json` | goes with it |
| `i18next` | 26.0.6 | 26.7.2 | `frontend/package.json` | a crafted translation object can overwrite shared built-ins |
| `zod` | 4.3.6 | 4.6.7 | `frontend/package.json` | memory exhaustion while validating a large constrained list |

These follow inside the ranges the lockfile already allows: `cross-spawn` 7.1.2, `follow-redirects` 1.16.3, `glob` 14.0.9, `minimatch` 11.0.12.

| Image | Now | To | Why |
|---|---|---|---|
| Node, in `infrastructure/Dockerfile` | 24.22.1 | 24.24.0 | two security releases (2026-11-10 and 2026-12-07): faults in the HTTP parser, HTTP/2 and TLS that a request can reach |

## Decisions

All settled. None is open.

- **`better-sqlite3` goes from 11 to 13.** Read its 12.0.0 and 13.0.0 release notes first, and list in the outcome what applied here.
- **`argon2` stays** as it is: nothing is reported against it.
- **Node 26 comes next, in Task 53.** 24.24.0 is the safe stop on the way, and the fallback. Built in one run, the two need one image build, after Task 53.
- **If one new version breaks something a small change can't fix, leave that one at its old version**, finish the rest, and say so in the outcome and in a todo. Nothing here is worth a rewrite.
- **Never `npm audit fix --force`.** What it offers here are downgrades.

## What to do

1. House-style first, as its own commit: `npm run house-style:sync -- house-style-v1.9.0`, then `eslint` 10.17.0 and `typescript-eslint` 8.75.0 in the `package.json` beside it. Fix what the newer lint finds without lowering a rule.
2. Set the versions above in each folder of the first table. Then `npm install --ignore-scripts`, and `npm update --ignore-scripts minimatch glob i18next`, because a plain install keeps the old copies the lockfile already holds. Then `npm audit fix --ignore-scripts`.
3. Install scripts: `npm install-scripts ls`, then `npm install-scripts deny better-sqlite3`. Version 13 ships its binding, so it needs no approval; delete an old `better-sqlite3@...: true` line from `allowScripts`. Then `npm ci`, which has to pass with `strict-allow-scripts=true`.
4. The image, as its own commit: the new Node in the files named above. Then `grep -rn '24\.22\.1\|bookworm' --include='*.md' docs corpus/wiki README.md`: change the lines that say what runs today, and leave the dated ones.
5. Run `npm run check` at the root, which runs every folder's.
6. Don't build the image: the controller does that after the hand-back.

## Files you OWN

- `package.json` and `package-lock.json` in the folders above
- `vendor/house-style/`, through the sync only
- `infrastructure/Dockerfile`
- `corpus/wiki/status.md`, the pages that name a version, `corpus/log.md`

## Files you must NOT touch

- The app's source, except where a new version's types or lint force a change. Name each one in the outcome.
- The lint rules and the compiler's flags, and any `.env`

## Acceptance

- `npm audit` reports 0 in every folder of the first table, and `npm ci` passes with install scripts still blocked.
- The checks of the last step all exit 0.
- The API starts on a copy of a filled database, and a listing can be made, edited and deleted.
- The language switch still changes every page.
- The controller's image build passes, its container answers its health check, and `node --version` in it says v24.24.0.
- The outcome names the owner step: deploy `piataro`.
- `bash corpus/lint.sh` is clean.

## Outcome (2026-12-14)

Built in accf3a8 (house-style 1.9.0, `eslint` 10.17.0, `typescript-eslint` 8.75.0), ce02add (the packages) and 0714cbc
(the image's Node 24.24.0). Ready for deploy.

- **Audit:** `npm audit` reports 0 in the root, `backend/` and `frontend/`. `npm ci` passes in all three with install
  scripts still blocked (`strict-allow-scripts=true`). `npm audit fix` found nothing to do in `backend/`; in
  `frontend/` it moved `follow-redirects` to 1.16.3. `npm update minimatch glob` (and `i18next`) kept the lockfiles on
  the fixed copies.
- **Install scripts:** `better-sqlite3@13.2.0` still lists a `node-gyp rebuild` install script, so it was denied
  (`"better-sqlite3": false` in `allowScripts`, replacing the pinned `better-sqlite3@11.7.0: true`). Version 13 ships
  its binding under `prebuilds/` (linux x64 and musl among them), and nothing in the app builds it.
- **better-sqlite3 12.0.0 and 13.0.0 release notes**, read through the GitHub release API. 12.0.0: drops Node 18 and
  Electron 26 to 28; the repo runs Node 24, so it does not apply. 13.0.0: the codebase moves to N-API and ships its
  prebuilt binaries inside the package (no `prebuild-install`); new `db.explain()` and `statement.toString()`, and a
  `SqliteError` fix for other realms. None is a breaking change for this backend: it uses only `new Database`, `prepare`,
  `exec` and the Kysely dialect, and no `loadExtension`, `serialize` or native-addon path. The backend suite (234 tests,
  real SQLite files) and a start on an empty scratch database (migrations ran, `/health` answered `ok`) passed.
- **Lint with the new typescript-eslint:** 10 type-only React imports in `frontend/src` (messaging, auth, listings,
  settings) became `import type`. No rule was changed. These ten files are the only source changes.
- **Image:** the three `FROM` lines of `infrastructure/Dockerfile` say `node:24.24.0-alpine`. Line 2's comment on
  `better-sqlite3` 11.7.0 is Task 53's to remove. No doc or wiki page named 24.22.1; "Node 24 or later" lines stay for
  Task 53.
- **Tests, `npm run check` (exit 0):** backend 29 files, 234 tests; frontend 9 files, 170 tests. Task 53 compares its
  count with these.

Not done here: the image build, its health check and `node --version` in it (the controller's step); a browser check of
the language switch and a listing made, edited and deleted by hand (the backend's listing tests cover the API on real
SQLite; no browser walk was run).

## Owner steps

`node cli.ts piataro all` from vps-deploy, once for Task 52 and Task 53 together (the server image and the web client
both change).
