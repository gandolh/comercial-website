# Task 54: The image drops the build tools nothing compiles with

**Depends on:** nothing. Task 52 (`better-sqlite3` 13) and Task 53 (Node 26.15.0) are built.

**Builder:** Sonnet: lines out of a Dockerfile, and the checks that prove nothing needed them.

**Before you start:** run `brief-board guide`.

Filed 2026-12-15 from the todo [the-image-still-installs-build-tools](../../todos/the-image-still-installs-build-tools.md).

## Context

Since Task 52 moved `better-sqlite3` to 13, which ships a prebuilt binding for Alpine (musl), nothing in the image
compiles. `argon2` ships its musl prebuild too. Yet the `deps` and `proddeps` stages of `infrastructure/Dockerfile`
still run `apk add --no-cache python3 make g++`, which slows every build and fills the build cache. The shipped `prod`
stage never had them, so the running app doesn't change.

## What was tried

On 2026-12-15 a copy of the repo at HEAD (`git archive`) was built with both `apk add` lines deleted and nothing else
changed, all stages, on Docker. The build passed; no step called node-gyp. The container, run with a throwaway
`JWT_SECRET` and an empty `/data`, answered `/health` with `{"status":"ok"}`, applied all 29 migrations on the fresh
database ("applied migrations" in its log), and `require('better-sqlite3')` opened the database inside it (24 tables).
The container and the image were removed afterwards.

`better-sqlite3` 13.2.0 still ships `deps/` (9.9 MB) and `src/`, so the `proddeps` line that removes them still does
something. Its `prebuilds/` holds eight bindings (darwin, win32, glibc linux and musl, each arm64 and x64, 17 MB in
all); the image can load only a musl one.

## Decisions

All settled. None is open.

- **Both `apk add` lines go**, with the comment above the first ("argon2 ships a musl prebuild and needs none of
  this").
- **`rm -rf better-sqlite3/deps better-sqlite3/src` stays.** 13.2.0 still ships both folders (checked 2026-12-15).
- **The two `find` lines for `*.o` files and `obj.target` folders go.** They clean up after a source build, and
  nothing builds from source now.
- **`better-sqlite3`'s foreign prebuilds join the blacklist:** `better-sqlite3/prebuilds/darwin-*`, `win32-*` and
  `linux-*` (the glibc ones; the glob doesn't match `linuxmusl-*`). Both musl bindings stay, so an arm64 build of the
  image still works. This follows the comment's rule: a blacklist of what the image can never be, not a whitelist.
- **The stale product name goes where it describes the product:** the root `package.json` `description` and the
  image's `org.opencontainers.image.description` label say Mercatus instead of PiațăRo. The label
  `org.opencontainers.image.title="piataro"` stays: `piataro` is vps-deploy's name for this stack.

## What to do

1. In `infrastructure/Dockerfile`: delete both `apk add --no-cache python3 make g++` lines and the comment above the
   first; in the `proddeps` clean-up `RUN`, delete the `*.o` and `obj.target` `find` lines, add the three
   `better-sqlite3/prebuilds/` globs to the `rm -rf` blacklist, and update the comment above it to say what the step
   now removes.
2. Change the root `package.json` `description` and the image's description label to name Mercatus.
3. `git grep -n "python3\|make g++\|build tools" -- '*.md'`: change the lines that say the image installs build tools
   today, and leave the dated ones.
4. Run `npm run check`.
5. Don't build the image: the controller does that after the hand-back.

## Files you OWN

- `infrastructure/Dockerfile`
- The root `package.json` (its `description` only)
- The lines in README, `docs/` and `corpus/wiki/` that say the image installs build tools, and `corpus/log.md`

## Files you must NOT touch

- The app's source, every dependency and every lockfile
- The `prod` stage's `FROM`, `ENV`, `HEALTHCHECK` and `CMD`, and the label `org.opencontainers.image.title`

## Acceptance

- `grep -n "apk add\|obj.target" infrastructure/Dockerfile` finds nothing.
- `npm run check` exits 0, with the same test counts as Task 53's run.
- The controller's image build passes with no node-gyp step, the container answers its health check, its log shows
  "applied migrations" on an empty `/data`, `node -e "require('better-sqlite3')"` works inside it, and
  `ls node_modules/better-sqlite3/prebuilds` inside it lists only the two `linuxmusl-*` files.
- The outcome names the owner step: `node cli.ts piataro server` from vps-deploy. The running app doesn't change, so
  it can wait for the next deploy of this stack.
- `bash corpus/lint.sh` is clean.

## Owner steps

`node cli.ts piataro server` from vps-deploy, whenever this stack next goes out.

## Outcome (2026-12-15)

- `infrastructure/Dockerfile`: both `apk add --no-cache python3 make g++` lines and the comment above the first are gone (`deps` and `proddeps` stages). In `proddeps`, the `*.o` and `obj.target` `find` lines are gone, `better-sqlite3/prebuilds/darwin-*`, `win32-*` and `linux-*` join the `rm -rf` blacklist (both `linuxmusl-*` stay), and the comment says what the step removes. `better-sqlite3/deps` and `src` removal stays.
- The root `package.json` `description` and the image's description label say Mercatus; the `title` label is unchanged.
- `grep -n "apk add\|obj.target" infrastructure/Dockerfile` finds nothing. No README, `docs/` or `corpus/wiki/` line said the image installs build tools; the two matches are in dated done briefs (11, 29) and stay.
- `npm run check` on Node 26.15.0 exits 0: backend 29 files, 234 tests; frontend 9 files, 170 tests. Task 53's run: the same counts.
- Not done here: the image build, its health check, the "applied migrations" log, `require('better-sqlite3')` and the `prebuilds` listing inside the image (the controller's step).

## Owner steps

`node cli.ts piataro server` from vps-deploy, whenever this stack next goes out.
