---
summary: Locked calls future briefs must not relitigate — the project is a deployed demo with fake payments (Stripe removed, no live ANAF), only the owner signs in (own login plus Ward, linked by Ward subject), a fake payout ledger at 2.5%, the /piataro address, sample listings that never expire, the house style and its checks (vendored, width 120).
updated: 2026-11-26
---

# Decisions

Settled at the owner's grill of 2026-11-03 ([log.md](../log.md)). Changing one needs an explicit
revisit and a `log.md` note.

## A deployed demo, not a live shop
_2026-11-03_ — PiațăRo runs as a working demo on the owner's server with **fake payments**; the live
ANAF e-Factura verification is dropped (the offline generator stayed then; revisited 2026-12-02: it is gone too, see below and [invoicing](invoicing.md)).
Rejected: launching for real (it needs a company, a usable name, seller KYC and live PSP and ANAF
work) and fixing it locally only (the owner wants it visible).

## Only the owner signs in; the public browses read-only
_2026-11-03_ — Sign-up is closed. Rejected: open sign-up, because strangers' uploads would be served
from the owner's domain (malware, pirated files) and fake payments let anyone "buy" anything; and a
shared demo login, for the same upload risk.

## Two ways in: the app's own login and Ward
_2026-11-03_ — The owner keeps the email-and-password login (the account is created by `npm run
create-owner` at deploy, the password from vps-deploy's secrets) **and** gets "Sign in with Ward",
like the estate's other apps. Rejected: Ward only (the app stays usable without Ward) and own login
only (the estate signs in through Ward).

**Linked by Ward subject, from Settings** (revised the same day, while building brief 05). The grill
assumed linking by email. Ward's verified ID token carries no email, only a stable subject, and the
vendored `ward-auth` library's rule is to link by subject only: matching by name or email is account
takeover on a shared origin. So the owner links Ward once from Settings while signed in with the
password (`users.ward_subject`); a Ward sign-in finds its user by that subject, and an unlinked Ward
account is refused. Nothing creates accounts from Ward.

## Stripe removed
_2026-11-03_ — The Stripe provider and its webhook (which marked orders paid without checking the
signature) are deleted; only the fake provider remains. Rejected: fixing the signature check (code
nothing would run) and leaving the hole documented.

## A fake payout ledger, 2.5% platform fee
_2026-11-03_ — Each paid order records a 2.5% platform fee; a seller sees their balance and requests
a payout, which settles at once, marked simulated. Changing the fee only affects new sales. Rejected:
parking payouts until a real launch (the owner wants the whole money loop visible), and 10% (the
owner's first pick, changed the same day).

## Served at `<domain>/piataro`, the API at `/piataro-api`
_2026-11-03_ — A path on the main domain, like Shelfmark and Almanac, with the API on its own route
as brief-board does. Rejected: a `piataro.` subdomain (no base path needed, but a new DNS name).

## Sample listings never expire
_2026-11-03_ — The first deploy seeds sample listings under seller profiles that cannot sign in;
samples are marked so the 30-day expiry skips them, and the owner's own listings expire normally.
Rejected: renewing samples on each deploy (a quiet month empties the site) and no seed (the public
would see an empty site).

## The house style, formatted and checked
_2026-11-11_ — The estate's `house-style` configs are **vendored** at `vendor/house-style/` (version 1.1.0),
refreshed by `npm run house-style:sync`. The tool pins (ESLint, Prettier, TypeScript, knip,
dependency-cruiser and the plugins) sit in the root `package.json`, because the vendored ESLint config
resolves its plugins from where it sits; the root has no workspaces, and `backend/` and `frontend/` keep
their own lockfiles and their own `eslint.config.js`, `knip.config.js` and `check:fast`. Prettier is one
config at the root, at width 120 with trailing commas, Markdown out. The 48 single-quote frontend files
moved to double quotes and semicolons in the one reformat commit, which `.git-blame-ignore-revs` hides.
The backend's TypeScript went from 5.7.3 to 6.0.3 so `erasableSyntaxOnly` applies, and the frontend gained
`strict` and `noUncheckedIndexedAccess`. `backend/tsconfig.base.json` writes the house flags out instead
of extending the vendored base, because the Docker build copies only `backend/`. `house-style:sync` and its
`--check` never see those flags, so change them by hand when the house base changes. `npm run check` is
typecheck, lint, format check, conventions (knip, dependency-cruiser and the two checkers) and the backend
tests. Rejected: a `github:` or tarball dependency on the library (the image has no `git`), npm
workspaces across the two projects (the Dockerfile and the deploy build them apart), and fixing every
finding at once (a dated warning in each ESLint config holds `no-explicit-any`, `n/no-process-env`,
`no-console` and `no-misused-promises` until a brief of their own).

## Base UI everywhere, and a theme switch
_2026-11-10, built 2026-11-12 (brief 12)_ — Every interactive widget starts from Base UI 1.9.0 behind a wrapper
in `frontend/src/core/components/ui/<Name>/` (the folder-per-wrapper layout stays; Base UI is imported only
there). `sonner` is gone: a `toast` object in `ui/Toast/` keeps its call shape over Base UI's Toast, and an
error toast stays until dismissed. The native `<select>` (the sort bar; the invoice form's went with the invoice generator on 2026-12-02) **stays native**:
it is used on phones, where the native picker is the better control (Q16). The cookie banner stays
hand-built: it is non-modal and Base UI has no banner part. Rejected: keeping `sonner` (it injects its own CSS at
run time) and an `Icon` wrapper (66 files; the unlayered `.material-symbols-outlined` rule and the 31 inline
icon sizes stay as recorded exceptions).

## The theme: Light, Dark or System, on this device
_2026-11-10, built 2026-11-12 (brief 12)_ — A `data-theme` attribute on `<html>` carries the choice; `dark:` keys
off it, never off the system setting. A first visit is light; the choice lives in `localStorage` under `piataro.theme` since brief 30 (the bare `theme` was shared by every app on the
domain; it is read once to carry the choice over, never written) (no server
setting, since only the owner has an account); System is resolved in script and follows the browser live. The
control is a `RadioGroup` in the footer, reachable signed out. Rejected: following the system on a first visit
and a toggle in the profile menu.

## The server in the house code structure
_2026-11-10, built 2026-11-12 (brief 13)_ — The backend follows the `code-structure` skill. The separate `core` package was folded
into `backend/app` on 2026-11-13 (brief 18, the owner's answer): its code is now `app/src/`'s `plugins/` (errors, http, auth: each a
`fastify-plugin` with typed options, registered by name) and `lib/` (no Fastify) plus `db/`; it reads no
environment. `backend/app/src` has `server.ts` (listens), `app.ts` (`buildApp`), `config.ts` (the one reader
of the environment, `JWT_SECRET` required everywhere) and `features/<name>/`, with the stores several
features share in `db/` (Q54). Every route declares zod schemas through `@fastify/type-provider-zod`, a
response schema for each success status, so a column added to a table no longer reaches a client; streams,
file bodies and redirects declare inputs only. The error body stays `{ error }` and validation stays 422,
now before the `authenticate` preHandler (Q52), and Fastify's own 4xx keep their status (they answered 500).
Rejected: `@fastify/autoload` (registration by name keeps the order and the option types visible), TypeBox
(zod was already the repo's validator, and the skill's provider is zod), the layer split
(`routes/`/`services/`/`repositories/`, which spreads one domain over four folders), and folding `core` into
`app` (the owner's to call: it is asked on the board).

## The filter band redesign: a new identity, a bottom bar and one staged apply
_2026-11-13, built the same day (brief 14); the owner approved "The filter band" on the estate redesign board with every question standing as proposed_ — Three decisions of earlier pages changed:

- **The Carpathian Clear identity** (reopened). Before: Manrope headlines, Inter body, primary `#0056D2`,
  secondary `#008B8B` teal, 8px radius. Now: one face, Schibsted Grotesk; primary `#1a5f9e` (Voroneț azure) with a
  navy `nav-band` shell; teal leaves the UI (`secondary` is a slate blue used only in the footer wordmark); radii 10
  for controls, 12 for cards and tracks, 16 for the call-to-action and sheets. The Material 3 role names, both
  languages and the marketplace's structure stand. Rejected: the runner-up "Carpathian Clear, settled" (the same
  identity with the old blue), because a settled look still left the phone with no filter and no navigation.
- **Phone navigation** (brief 14, step 5, which proposed a `Drawer`). Now a bottom bar of five places (Acasă,
  Categorii, Favorite, Mesaje, Conectare or Contul meu); Adaugă Anunț stays in the top bar when signed in. Rejected:
  the Drawer, since the estate's default for phones is a bar and three places plus the account fit it.
- **Filters apply at once** (the old behaviour). On a phone the `Filtre` sheet now holds several picks and applies
  them together from `Aplică filtrele`, with the same query the band sets. The band on a wider screen still applies
  each pick at once. The owner's controller approved this as a behaviour change.

Copy: sentence case for `Verificat` / `Verified` and `Vânzător verificat`; new strings `Filtre`, `Aplică filtrele`
and `Fără previzualizare` (both locales). A free listing keeps printing `0 RON`.

## The Roman identity replaces Carpathian Clear's look
_2026-11-21 (brief 21); the owner approved the refined "Alternative: a Roman rebrand" row of the estate redesign
board, as drawn, and picked the name Mercatus_ — The identity of brief 14 is reopened a second time; its layout, places,
copy and Material 3 role names stand. Now: Cinzel capitals for the wordmark and fixed titles only, Alegreya Sans for
the rest (listing titles included), a porphyry shell, vexillum red for the one filled action and the selected state,
gold for lines and ornament only with a bronze shade for prices, 6px stone-cut radii. Four tokens are new
(`action-fill`, `gold`, `gold-ink`, `niche`; plus `on-action-fill` and `action-fill-hover`, since dark needs white on a
deeper red than its salmon `primary`). Rejected: keeping "The filter band" look (the owner asked for the Roman
alternative), and Cinzel on `--font-headline` (it sits on listing titles, which are user content). See
[roman-identity.md](roman-identity.md).

## The product is called Mercatus
_2026-11-21 (brief 26); the owner picked the name on the Roman rebrand row's ask_ — The visible name changes from
PiațăRo to Mercatus, Latin for "market" (Mercurius, the god of trade, shares the root), set in one constant (`BRAND`,
`frontend/src/core/components/brand/brand.ts`); the wordmark letters it MERCATVS, the way Roman inscriptions cut U as V.
Only what users see changes: the code name `my-olx`, the `@my-olx/*` packages, the repo, the `/piataro/` base path and
`/piataro-api`, vps-deploy's `piataro` stack, the container and the database stay, because renaming them is a deploy
change with redirects and can be its own brief. Rejected: keeping PiațăRo in the same Roman capitals (the identity
card's third lockup), which the owner did not pick.

## The code name my-olx is retired
_2026-11-23 (brief 27); the owner asked for every my-olx to take the new name_ — The code says Mercatus too: the
package `@mercatus/app`, the backend project `mercatus-backend`, the database file `mercatus.db` (config default,
Dockerfile, compose file), and Mercatus in every sentence the legal pages and the new-message email showed my-olx in.
The database file's rename means the box's `/data/my-olx.db` has to move to `/data/mercatus.db` before the deploy, or
the API starts on an empty file. The contact addresses on the legal pages become `@mercatus.example`, and Contact says
they are examples (owner's pick). Rejected: `@mercatus.ro`, a live domain with mail that belongs to someone else;
keeping `@my-olx.ro`, which would leave the old name on screen. `/piataro/`, `/piataro-api`, the `piataro` stack and
container, and the repo name are not my-olx and stay.

## A seller's new files replace the old ones for every buyer
_2026-12-11 (brief 49); the owner: "New files for all"_ — The edit page can add and delete a listing's files. A file
replaced after a sale is gone for past buyers too: the download route reads the listing's current `listing_assets`
rows, and a paid order shows "Fișiere actualizate pe <date>" (from `listings.files_updated_at`) so the buyer knows the
files changed. No email to buyers (mail is retired). An active listing keeps at least one file. Rejected: per-order
file versions (buyers keep what they paid for, at the cost of storing every old file and a version on every order),
and locking the files after the first sale (a wrong file would force deleting the listing again).
