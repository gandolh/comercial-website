# Task 32: A richer dev seed, so every screen has data

**Depends on:** nothing.
**Runs before:** 33 and 34 (their walks use this data).
**Builder:** Sonnet: one seed step, one image generator, their tests.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-02. After this brief, `NODE_ENV=development npm run seed:dev` leaves a scratch database with listings in
all thirteen categories, several sellers, working pictures, reviews, orders, messages and favorites, so every screen the
owner can open has something on it. It is dev-only: the live database is not touched.

## Context

The owner wrote on 2026-12-02: "Make sure everything is accesible and functional, you can create mock-up records."

Two seeds exist today:

- `seed:samples` ([`seed-samples.ts`](../../../backend/app/src/seed-samples.ts)) is the production seed: three sellers
  who cannot sign in, nine sample listings with preview PNGs, a ZIP each and two reviews. The deploy runs it every time
  (`node cli.ts piataro deploy` seeds the samples; a rerun adds nothing). It is not changed here, so the live site keeps
  its nine samples.
- `seed:dev` ([`seed-dev.ts`](../../../backend/app/src/seed-dev.ts)) applies the SQL files in
  [`backend/seed/dev/`](../../../backend/seed/dev/): three accounts at `example.com` addresses and five listings with
  asset rows. It refuses to run without `NODE_ENV=development`, and the image's Dockerfile deletes `seed-dev.*` from
  the build, so the server never has it.

The dev data is thin. The five listings name pictures (`uikit1.jpg`, `fonts1.jpg`, `cv1.jpg`, `code1.jpg` and one
more) that exist nowhere in the repo, so a dev listing shows a broken picture. There are no orders, reviews, messages or
bundles, so Orders, Messages, the earnings section and a listing's reviews are empty on a scratch database.
`frontend/e2e/fixtures.ts` depends on three ids and the demo account (`IDS.listing` `…0002`, `IDS.ownListing` `…0003`,
`IDS.seller`, and `demo@example.com`), so those must not change.

## Decisions

All settled. None of them is open.

- **Dev-only, behind the guard that exists.** The new step runs inside `seed:dev`, after the SQL files, and nowhere
  else. It does not run in `seed:samples`, in the deploy, or in the image (the Dockerfile's `seed-dev.*` deletion also
  removes it; keep the new code in files that deletion matches, or extend the deletion in the same commit and say so).
  The live database is never touched. The outcome note says so in one line.
- **Extend `seed-dev.ts` with a TypeScript step**, `seed-dev-mock.ts`, imported by it. The SQL files stay as they are.
  Every insert is `INSERT OR IGNORE` on fixed ids, so a rerun changes nothing, like the rest.
- **What it adds:** three more sellers (so six accounts in all, all with the dev password, verified email and phone,
  one with a company profile); 39 more listings, three per category across the thirteen categories (slugs in
  `HomePage.tsx`'s `CATEGORIES`), with a spread of prices (free, 9 to 349 RON), formats, licences, and `created_at`
  dates over the last 90 days; two with several pictures; one of each status the dashboard shows (active, expired,
  draft); 6 orders from the demo account (fake payment, paid) with a review on four of them, written in Romanian; 3
  conversations with a few messages each, one unread; favorites for the demo account; one bundle of three
  listings. The listing text is realistic Romanian, short, with diacritics, and names no real brand or person.
- **Pictures are generated, none committed.** A pure function builds a PNG from a title and a category colour: a
  640 by 400 flat colour with two soft shapes, written through `node:zlib`, a few hundred bytes each. The seed writes
  them under the uploads directory the way `seed-samples.ts` writes its previews. It also writes files for the five
  old keys (`uikit1.jpg` and the rest) as PNG bytes, so the existing listings show a picture; their MIME follows the
  extension in the file server, so if a `.jpg` name with PNG bytes does not render, update those five rows' `s3_key` in
  the new step instead (an `UPDATE … WHERE s3_key = …`, dev data only).
- **Asset files** reuse `sampleZip` from `seed-samples.ts` (a 64 KB ZIP that says it is a demo), written to the assets
  directory.
- **The dev password stays in the SQL file's top comment**; the new code reads no secret and prints no password.
- **No change to migrations, the schema, or the samples.**

## Files you OWN

- `backend/app/src/seed-dev.ts`, `backend/app/src/seed-dev-mock.ts` (new) and its image helper
  (`backend/app/src/lib/placeholder-png.ts`, new) with a test each
- `backend/app/package.json` only if a script line is needed (none expected)
- `docs/getting-started.md` ("The demo data" section), `README.md` (the seed line), `corpus/wiki/status.md`,
  `corpus/log.md`

## Files you must NOT touch

- `seed-samples.ts`, the migrations, the Dockerfile unless the deletion needs the one-line extension above, the
  frontend, other repos, any `.env` file.
- The three e2e ids and `demo@example.com`.

## Steps

1. Write `placeholder-png.ts` and a test: the output starts with the PNG signature, decodes to 640 by 400, is under
   2 KB, and the same title and colour give the same bytes.
2. Write `seed-dev-mock.ts`: the sellers, listings (with `listing_images`, `assets`), orders and reviews, conversations
   and messages, favorites and the bundle, all `INSERT OR IGNORE` with fixed ids; write the picture and ZIP files.
3. Call it from `seed-dev.ts` after the SQL files.
4. A test on a scratch database (the repo's `startTestApp` or an in-memory database, as `seed-samples.test.ts` does):
   after the seed, every category has at least three active listings; the demo account has orders, a review and a
   conversation; a second run changes no row count; `loadDevSeedConfig` still refuses without `NODE_ENV=development`.
5. On a scratch database (never the live one): `NODE_ENV=development npm run seed:dev`, start the API and the Vite
   server, open Home, a category, a listing, Orders, Messages and the dashboard once in the browser and confirm there
   are pictures and rows. Run the two e2e specs that read seed data (`category.spec.ts` and `filters.spec.ts`) as the
   repo's `CLAUDE.md` runs them; if a spec counts rows the seed changed, update its expected count and say so.
6. Update the docs and the status line, and log it.

## Acceptance

- [ ] `npm run check` exits 0 (read `node_modules/.cache/check/last.log`, not a second run).
- [ ] On a scratch database after `seed:dev`: the thirteen category pages each list at least three listings with a
      picture; Orders, Messages, Favorites and the dashboard's earnings are not empty for `demo@example.com`.
- [ ] A second `seed:dev` run changes no count; the guard still refuses without `NODE_ENV=development`.
- [ ] `seed-samples.ts` and the live deploy path are unchanged (`git diff --stat` shows neither).
- [ ] `bash corpus/lint.sh` passes. End move `ready_for_deploy`.

## Owner steps

- None. The seed never runs on the server: the image drops it, and the live samples stay at nine.

## Owner decisions

- Asked 2026-12-02 (owner): "Make sure everything is accesible and functional, you can create mock-up records."
- Controller's call (owner may overrule): the mock records are dev-only. If the owner wants some of them on the live
  demo, that is a separate decision, because the demo is signed into by the owner alone and a larger public catalogue
  changes what visitors see.
- Mine (technical): generated PNGs instead of committed images; three listings per category.

## Outcome (2026-12-02)

- Built: `lib/placeholder-png.ts` (a 640 by 400 palette PNG, about 1.3 KB, same bytes for the same title and colour),
  `seed-dev-mock.ts` and `seed-dev-mock-data.ts`, called from `seed-dev.ts` after the SQL files. Everything is
  `INSERT OR IGNORE` on fixed ids; a second run changes no count (tested).
- Counts after `seed:dev`: 6 accounts, 46 listings (5 SQL + 39 mock, three per category, one of them a bundle of three,
  prices free to 349 RON, created over the last 90 days, two with three pictures; plus an expired and a draft listing for
  the demo account, which makes 41 added, not 39), 10 orders (6 bought by the demo account, 4 sales of its listings), 11 demo favorites, 6 reviews, 3 conversations with 8 messages (one unread message for the demo account).
- Password: nothing is committed. The SQL file has no password comment (the old docs were wrong). `seed:dev` reads
  `PIATARO_E2E_PASSWORD` (through `loadDevMockConfig` in `config.ts`, the one environment reader) and, when set, hashes it
  into all six accounts. Unset, the accounts keep the unknown hash from the SQL file.
- Deviations: `config.ts` gained `loadDevMockConfig` (not in the files list; the env rule needs it there). The
  Dockerfile deletion became `seed-dev*` so `seed-dev-mock.*` is dropped from the image. Company profile is `bio` and
  `website` on one seller, because the invoice profile table is unused since brief 35. The five old `.jpg` keys got PNG
  bytes and render in the browser; no `UPDATE` was needed.
- Checked on a scratch database: all 13 category pages list 3 or 4 cards and every picture loads; listing detail, `/cont`
  (8 active listings, 1 unread message), `/cont/anunturi` and `/comenzi` have rows; `category.spec.ts` and
  `filters.spec.ts` pass (10) with no count changed.
- Found, not fixed (frontend, out of scope): `/favorite` shows "Nu am putut încărca favoritele" because `GET /me/favorites`
  returns a bare array while the page's mapper reads an object with `listings`; `/comenzi` rows are titled
  "Anunț <listing id>" instead of the listing title. Briefs 33 and 34 should pick these up.
- The seed never runs on the server: the image drops it, the live database and its nine samples are untouched.
