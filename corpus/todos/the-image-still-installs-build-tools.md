# The image still installs build tools nothing compiles with

**Status:** promoted ([task 54](../briefs/done/54-the-image-drops-the-build-tools-nothing-compiles-with.md), 2026-12-15)

Since [brief 52](../briefs/done/52-security-updates-node-24-24-0-sqlite-13-zod-and-i18next.md) moved
`better-sqlite3` to 13, which ships its prebuilt binding for Alpine (musl), nothing in the image compiles.
`argon2` ships its musl prebuild too. Brief 53's image check (2026-12-14) confirmed the binding loads on
Node 26.15.0 Alpine: all migrations ran on a fresh database.

Left over in `infrastructure/Dockerfile`:

- The `deps` and `proddeps` stages still `apk add --no-cache python3 make g++`. Without them the build
  should be faster and the build cache smaller; the shipped `prod` stage doesn't change.
- The `proddeps` line that removes `better-sqlite3/deps` and `better-sqlite3/src` was written for a source
  build. Check whether 13 still ships those folders; if not, the line is a no-op and can go.

Also: the root `package.json`'s `description` still says PiațăRo; the product is Mercatus.

Done when the image builds without the build tools, answers its health check, and the migrations run on a
fresh database (the same check as brief 53's).
