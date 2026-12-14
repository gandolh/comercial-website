# Task 53: Node 26.15.0 and npm 11.21.3, in the image and locally

**Depends on:** Task 52 (the security updates of 2026-12-12), which brings the `better-sqlite3` that runs on Node 26.

**Builder:** Sonnet: version numbers, and the checks that prove them.

**Before you start:** run `brief-board guide`.

## Context

Mercatus runs on Node 24, which now gets security fixes only. This moves the image, the local setup and the types to Node 26.15.0, with the npm 11.21.3 that comes with it.

Node 26 has been the version with long-term support since 2026-10-28, and it gets fixes until April 2029. Node 24 gets security fixes only, until April 2028. 26.15.0 is the newest 26, a security release from 2026-12-07. It brings npm 11.21.3, so npm needs no step of its own.

## What changes

| What | Where | Now | To |
|---|---|---|---|
| The repo's Node | `.nvmrc` | no file | 26.15.0 |
| The image's Node | `infrastructure/Dockerfile` | `node:24.22.1-alpine` | `node:26.15.0-alpine` |
| `engines.node` | `package.json` | `>=24` | `>=26` |
| `engines.npm` | the root `package.json` | not set | `>=11.21.3` |
| `@types/node` | `backend/package.json` | 22.10.5 | 26.6.12 |
| `@types/node` | `frontend/package.json` | 24.12.2 | 26.6.12 |

"Now" is what runs on 2026-12-12. Task 52 moves the image to 24.24.0 first.

## What was tried

On 2026-12-12 a copy of this repo, with the lockfile Task 52 will leave, ran on Node 26.15.0 in a Debian container in all 3 folders. `npm ci`, the typecheck, the tests, the build and the typecheck with `@types/node` 26.6.12 passed, and npm left the lockfile as it was.

Not tried: the lint, the image, Alpine, and anything that needs a browser.

## Decisions

All settled. None is open.

- **npm 11.21.3, not 12.** It comes with Node 26. npm 12 comes with Node 27; before that, every image and machine would need an extra install step for it.
- **The exact version in `.nvmrc` and the image.** The two say the same number, so a check on the laptop and a run in the image use the same Node.
- **`engines` says `>=26`.** The repo is tested on 26 only, and npm then warns on an older Node.
- **If something here can't run on 26 and a small change doesn't fix it, stay on 24.24.0.** It has the same security fixes. Undo the version lines, say what failed in the outcome, and write a todo.

## What to do

1. `nvm install 26.15.0`. It installs beside the Node you have and doesn't change the default. Run every command below through `nvm exec 26.15.0`.
2. Set the versions in the table. Then `npm install --ignore-scripts` in each folder that has its own lockfile, and `npm ci`.
3. Line 2 of `infrastructure/Dockerfile` explains a missing prebuilt file of `better-sqlite3` 11.7.0. If it is still there after Task 52, delete it: version 13 ships its binding.
4. `git grep -nE "Node(\.js)? ?(>= ?)?2[0-5]|node:2[0-5]|24\.2[24]\.[01]" -- '*.md'`: change the lines that say what the repo needs or runs today (README, docs, wiki), and leave the dated ones.
5. Run `npm run check`.
6. Don't build the image: the controller does that after the hand-back.

## Files you OWN

- `.nvmrc`
- The `package.json` files in the table, and their `package-lock.json`
- `infrastructure/Dockerfile`
- The lines in README, `docs/` and `corpus/wiki/` that name the Node version, and `corpus/log.md`

## Files you must NOT touch

- The app's source, except where Node 26 or its types force a change. Name each one in the outcome.
- Every other dependency, the lint rules, the compiler's flags and any `.env`.

## Acceptance

- `nvm exec` with no number, at the root, uses 26.15.0.
- `npm ci` and the checks of the last step exit 0 on it, and the number of tests is the same as before.
- The controller's image build passes, the container answers its health check, and `node --version` in it says v26.15.0.
- The outcome names the owner step: deploy `piataro`, once for this and Task 52 together.
- `bash corpus/lint.sh` is clean.

## Outcome (2026-12-14)

Built in the commit "Node 26.15.0 and npm 11.21.3 in the image and locally". Ready for deploy.

- `.nvmrc` says 26.15.0; `bash -c 'source ~/.nvm/nvm.sh && nvm exec npm --version'` at the root prints "Running node v26.15.0
  (npm v11.21.3)". Root `engines`: node `>=26`, npm `>=11.21.3`. The brief put `engines.node` in `package.json` generally;
  only the root one exists, and the two sub-projects have none.
- `@types/node` is 26.6.12 in `backend/` (was 22.10.5) and `frontend/` (was 24.12.2). The image's three `FROM` lines say
  `node:26.15.0-alpine`; Dockerfile line 2, the comment on the missing `better-sqlite3` 11.7.0 prebuild, is gone.
- `npm install --ignore-scripts` then `npm ci` in all three folders on 26.15.0: exit 0, `npm audit` 0 each. The lockfiles
  changed only for `@types/node` and the root's `engines`.
- `npm run check` on Node 26.15.0 exits 0 with the same tests as Task 52's run: backend 29 files, 234 tests; frontend 9
  files, 170 tests. No source file changed.
- README and `docs/getting-started.md` now say Node 26 (with npm 11.21.3 in the second).
- Not done here: the image build, its health check and `node --version` in it (the controller's step). Alpine with
  `better-sqlite3` 13's musl prebuild is untested until that build.

## Owner steps

`node cli.ts piataro all` from vps-deploy, once for Task 52 and Task 53 together.
