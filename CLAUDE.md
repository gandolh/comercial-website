# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Knowledge Base

The project corpus is at `corpus/`. Read `corpus/index.md` first, and `corpus/CLAUDE.md` for its rules: the
wiki, the numbered briefs (`todo/`, `blocked/`, `done/`, `superseded/`) and the immutable sources in `raw/`.

## Project Overview

**Mercatus** (the name the UI shows since 2026-11-21, set in `frontend/src/core/components/brand/brand.ts`, and the
code's since 2026-11-23, as in `@mercatus/app`; PiațăRo and my-olx before; the `/piataro/` base path stays) is a
Romanian **digital-files marketplace**: sellers upload downloadable files, buyers download them. No physical
goods, no shipping. Since 2026-11-03 it is being turned into a **deployed demo with fake payments**
that only the owner signs into (`corpus/wiki/decisions.md`).

Two npm projects with their own lockfiles: `backend/` (Node + TypeScript + Fastify, a workspace of
`@mercatus/app`, Kysely over SQLite with `better-sqlite3`, files on disk) and
`frontend/` (React + Vite + TanStack Router + React Query + Tailwind v4). Exact-pinned dependencies.
The root `package.json` holds the house-style tools and scripts that call into the two (vps-deploy needs
one at the checkout's root).

**Deploy:** vps-deploy's `piataro` stack serves the frontend at `/piataro/` and the API's container
(`infrastructure/`, port 8807, data in a bind-mounted `/data`) at `/piataro-api/`. See `docs/deploy.md`.

## Commands

From the repo root:

- `npm run check`: typecheck, lint, format check, conventions, tests, across both projects. Run it before every
  hand-back.
- `npm run check` keeps going after a failing step and prints one line per step, then the end of each failure. The whole
  output stays in `node_modules/.cache/check/last.log`, so read that log rather than running the gate again. While you
  work, `npm run check:fast` and any test file you touched are enough; run the full gate once, after your last change.
- `.claude/skills/verify-orders/` model-checks orders and payouts. `check:conventions` fails when a file it covers changes:
  follow its `SKILL.md`, then `node vendor/house-style/bin/check-models.mjs sync verify-orders` (Java 11 or later).
- `npm run check:fast`: both typechecks, then ESLint on the changed files. The Stop hook runs it from the
  folder of the file you saved, so `backend/` or `frontend/` alone has the same script.
- `npm run format`: Prettier writes every file it covers (Markdown stays out).
- One backend test file: `npx vitest run <file>` from `backend/`.

`npm install` at the root, then in each project: the root holds the house-style tools.

### Backend

```bash
cd backend
npm install
cp .env.example .env          # then set JWT_SECRET; the API reads backend/.env when it exists
npm run dev                   # tsx watch on port 8080; migrations run at start
npm run build                 # tsc -b for the app, then its static data
npm test                      # builds the app first (pretest), then vitest
```

Data defaults to `backend/app/data/` (the SQLite file and uploads; gitignored), relative to the folder
the API runs in.

### Frontend

```bash
cd frontend
npm install
npm run dev                   # Vite on port 5173
npm run build                 # tsc + vite build
npm run typecheck             # tsc -b
npm run lint                  # ESLint, the house config
```

The frontend calls the API at `VITE_API_URL` (default `http://localhost:8080` in dev and
`/piataro-api` in a build; `frontend/src/core/lib/api-url.ts`). `PIATARO_BASE` sets the base path.

## Places that mislead

- Three `package.json` files, three lockfiles: `backend/`, `frontend/`, and the root for the tools. None is a
  workspace of another.
- `backend/` is a workspace of one package, `@mercatus/app` (`core/` was folded into `app/src` on 2026-11-13).
- The frontend's vitest files cover plain functions and the stylesheet read as text (dark-theme contrast, the
  browser-bar colours); flows are checked in Playwright. Its gate is typecheck, lint, those tests and build.
- `vendor/house-style/` is a generated copy: never edit it, `npm run house-style:sync` refreshes it.
  `backend/app/vendor/` is Ward's generated library: never edit that either.
- `backend/tsconfig.base.json` writes the house flags out instead of extending the vendored base, because the
  Docker build copies only `backend/`. Change it by hand when the house base changes.
- Two lint rules are still warnings, each with a reason: `no-non-null-assertion` in 19 backend test lines, and the
  house preset's unused-export notes from knip. `corpus/todos/house-style-warnings.md` says what was cleared.
- The server's image runs in UTC and a developer's machine doesn't, so a fault in reading a stored time shows only in
  development. A time without a zone in the database is UTC.

## Hard rules

- **No secrets.** Never read, print or commit a `.env` file; name a secret by its variable.
- **Exact version pins** in every `package.json`; `.npmrc` sets `save-exact=true`.
- **No CI.** Don't add GitHub Actions, runners or other GitHub-specific automation.
- **Builders commit locally.** Pushing is the controller's job, after a secret scan.
- **Deploys are owner steps.** Write the exact commands down and hand them over.
- Fix a house-rule finding in code; a rule that looks wrong here is reported, not patched.

## Architecture

### Backend

```
backend/
  app/src/        @mercatus/app: server.ts (the entry: listens), app.ts (buildApp), config.ts (the one
                  reader of the environment), features/<name>/ (routes.ts, schemas.ts, service.ts,
                  store.ts, index.ts: auth, users, favorites, listings, images, assets, bundles,
                  messaging, orders, reviews, payouts, ward, health, reminders),
                  plugins/ (errors, http: CORS, compression, multipart, /uploads/; auth: the authenticate
                  preHandler; each a fastify-plugin; they read no environment), lib/ (AppError, JWT +
                  Argon2 tokens, email, disk storage; no Fastify), db/ (Kysely, SQLite, the migrator,
                  the stores several features share), startup/ (prepareStorage: folders,
                  migrations, the asset move), testing/ (startTestApp)
  migrations/     raw .sql files, applied at start
```

Routes live in `app/src/features/<name>/routes.ts`, each feature a `FastifyPluginAsyncZod` that `app.ts`
registers through its `index.ts`. Every route declares its zod schemas (params, querystring, body and a
response schema per success status; streams and redirects inputs only), through
`@fastify/type-provider-zod`. Handlers throw `AppError`, which the error plugin maps to a status and
`{ error }` JSON (422 for validation, which runs before the `authenticate` preHandler). The route schemas
are the API contract. `.claude/rules/server.md` has the rules.

### Frontend

- **Routing:** TanStack Router; the route tree is in `src/app/routes/`, and `src/core/lib/router.ts`
  wraps the router's hooks and components (`Navigate`, `useNavigate`, `useParams`).
- **Shared:** `src/core/lib/` holds axios with the bearer token, auth, i18n and the query client.
- **Server state:** React Query v5 + Axios. **i18n:** react-i18next, Romanian default.

### Design system: the Roman identity

Since 2026-11-21 (briefs 21-25), on brief 14's layout and Material 3 role names. Tokens in
`frontend/src/index.css` (`@theme` light, `:root[data-theme="dark"]`) and `design/design-system/roman-identity.json`
(light values). Two faces, self-hosted: **Cinzel** (`font-cap`) for the wordmark, fixed page titles and section titles
only, never user content; **Alegreya Sans** for everything else, with lining figures and a 0.5 size adjust at the root.
The roles: porphyry `nav-band` (`#2d1026`) for the shell; vexillum red `primary` (`#9a2617`) for links, the current
place, the selected state (outline and tint) and a control in use, and `action-fill` for the one filled action per
screen; `gold` (`#b8892e`) for lines and ornament only, `gold-ink` (bronze, `#6f5216`) for prices and small words;
`niche` for the category niches; travertine and marble neutrals. Radii 6px (4px segments). The ornament (laurel,
frieze, Home's tablet and columns) is in `frontend/src/core/components/brand/`, with `BRAND`, the visible name, and
the title classes. What shipped is [corpus/wiki/roman-identity.md](corpus/wiki/roman-identity.md); Carpathian Clear
(`carpathian-clear.json`, [corpus/wiki/carpathian-clear.md](corpus/wiki/carpathian-clear.md)) is history.

### Key business rules

See `corpus/wiki/business-rules.md`. In short: 5 listings per rolling week per user; listings expire
30 days after creation; publishing needs at least one downloadable asset (images are previews);
prices in RON, `null` is free; 13 categories (`backend/app/src/features/listings/helpers.ts`); Romanian UI with
correct diacritics (ă, â, î, ș, ț).

## brief-board

Brief progress goes on brief-board. Run `brief-board guide` before you start or resume a brief, and follow it.
