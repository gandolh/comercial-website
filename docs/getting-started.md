# Getting started

Run Mercatus on your own machine: the API in `backend/` and the web app in
`frontend/`. They are separate npm projects with their own lockfiles.

## Prerequisites

- Node 26 or later with npm 11.21.3 or later. `.nvmrc` names 26.15.0, and the root `package.json` asks for both (`engines`).
- `openssl`, or any other way to make a random string for `JWT_SECRET`.
- Nothing else. There is no Docker, no database server and no mail server; the
  SQLite file and the uploads folder are created on first start.

## Backend

```bash
cd backend
npm ci
cp .env.example .env    # then set JWT_SECRET, e.g. to the output of: openssl rand -hex 32
npm run dev
```

`npm ci` installs the exact versions in the lockfile. Every `package.json` here
pins its versions exactly.

`npm run dev` runs the app under `tsx watch`, applies any new migrations
from `backend/migrations/`, and listens on port 8080 on every interface.

A `JWT_SECRET` that changes signs everyone out; the one in `.env` stays put.

### Configuration

The API reads `backend/.env` at start when the file exists; real environment
variables (the command line, your shell, a container) win over it.
`backend/.env.example` lists the values.

| Variable | Purpose | Default |
|---|---|---|
| `JWT_SECRET` | Signs sign-in tokens. **Required**: the API stops at start-up without it | none |
| `JWT_EXPIRY_SECONDS` | Token lifetime | `86400` |
| `HOST`, `PORT` | Where the API listens | `0.0.0.0`, `8080` |
| `DATABASE_PATH` | The SQLite file | `data/mercatus.db` under the folder the API runs in, which is `backend/app/` |
| `UPLOADS_DIR` | Listing preview images, served publicly at `/uploads/` | `data/uploads` under the same folder |
| `ASSETS_DIR` | The files for sale, outside the public folder; they go out only through the download routes | `data/assets` under the same folder |
| `PUBLIC_BASE_URL` | The API's own address, used in image and file URLs | `http://localhost:<PORT>` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated origins the browser may call from | `http://localhost:5173` |
| `FRONTEND_BASE_URL` | The web app's address, used in the links inside emails | `http://localhost:5173` |
| `LOG_LEVEL` | Fastify log level | `info` |
| `TRUSTED_PROXIES` | Comma-separated addresses or ranges whose `X-Forwarded-For` the API believes | `loopback` |

`backend/app/data/`, where a local run keeps the database and uploads, is
gitignored.

## Frontend

```bash
cd frontend
npm ci
npm run dev
```

Vite serves the app on <http://localhost:5173/>. In dev the app calls the API
at `http://localhost:8080`; a production build calls `/piataro-api` on its own
origin. `VITE_API_URL` overrides either (set it in `frontend/.env`, from
`frontend/.env.example`).

### Building for the deploy

The deploy serves the app at `/piataro/` and the API at `/piataro-api/`, with
the prefix stripped before the API sees it:

```bash
cd frontend && PIATARO_BASE=/piataro/ npm run build
```

`PIATARO_BASE` sets Vite's `base`, the router's base path and where the
translations load from. On the API side, set `PUBLIC_BASE_URL` to the API's
public address (`https://<host>/piataro-api`), which image URLs are built from,
and `FRONTEND_BASE_URL` to the app's (`https://<host>/piataro`), which Ward's
redirects and email links use. The container and the deploy itself:
[deploy.md](deploy.md).

## The demo data

A new database has no accounts and no listings. For local work, create the demo
data with:

```bash
cd backend
NODE_ENV=development PIATARO_E2E_PASSWORD=<a password you choose> npm run seed:dev
```

It refuses to run without `NODE_ENV=development`, applies the migrations first,
then the rows in `backend/seed/dev/`, then a TypeScript step
(`backend/app/src/seed-dev-mock.ts`). A rerun changes nothing. Together they
leave:

- six accounts at `example.com` addresses, with verified email and phone
  (`demo@example.com` is the one the Playwright specs sign in as; one seller has
  a company profile);
- 46 listings: the five SQL ones, 39 more (three in each of the thirteen
  categories, free to 349 RON, some with several pictures, one bundle of three
  listings), and an expired one and a draft for the demo account;
- generated 640 by 400 pictures and a demo ZIP for each, written under the
  uploads and assets folders (no image is committed);
- for the demo account: six paid orders (four with a review in Romanian), four
  sales of its own listings, three conversations (one with an unread message)
  and eleven favorites.

`PIATARO_E2E_PASSWORD` is the sign-in password for all six accounts. The seed
hashes it into them; it is never written to a file. Leave it out and the
accounts keep the password hash from the SQL file, which nobody knows. Point
`DATABASE_PATH`, `UPLOADS_DIR` and `ASSETS_DIR` at scratch folders when you do
not want to touch `backend/app/data/`.

The seed is dev-only. The image's Dockerfile deletes `seed-dev*`, and the live
site keeps the nine sample listings from `seed:samples`.

Until 2026-11-03 these rows were migrations, so a database made before then
already has them; nothing removes them from it.

The sample listings below are what the README's screenshots show.

## The sample listings

The deployed demo shows nine sample listings, seeded with:

```bash
cd backend
npm run seed:samples
```

It adds three seller profiles that cannot sign in, the nine listings with a
preview (`backend/seed/samples/previews/`) and a small ZIP that says it is a
demo file, and two reviews. Samples never expire (`is_sample`, an expiry date at
the end of time) and get no reminder emails. A rerun changes nothing, which is
why the deploy can run it on every deploy.

## Signing in

There is no sign-up: only the owner has an account (the demo decision of
2026-11-03). Create or update it with:

```bash
cd backend
OWNER_EMAIL=you@example.com OWNER_PASSWORD='at least 12 characters' OWNER_NAME='Your name' npm run create-owner
```

It applies the migrations first, marks the email verified, and resets the
password when run again with a new one. With `--if-missing` it only creates the
account and leaves an existing one alone; the deploy runs it that way. There is
no email password reset.

**Sign in with Ward** turns on when the five `WARD_OIDC_*` settings are set
(`WARD_OIDC_ISSUER`, `WARD_OIDC_CLIENT_ID`, `WARD_OIDC_CLIENT_KEY`,
`WARD_OIDC_REDIRECT_URI`, and optionally `WARD_OIDC_POST_LOGOUT_REDIRECT_URI`);
with `WARD_OIDC_ISSUER` unset, only the password login shows. The redirect URI
is the API's `/auth/ward/callback` as the browser sees it. Sign in with the
password first and link Ward once from **Setări**; after that "Intră cu Ward"
works. Ward identifies an account only by its subject, so an unlinked Ward
account is refused.

## Email

No SMTP server is wired in (`createEmailService({})` in
`backend/app/src/app.ts`), so every email, such as expiry reminders,
is written to the API's log instead of being sent.

## Payments

Payments are simulated, here and in the deployed demo: a fake provider handles
checkout, and `POST /orders/:id/mark-paid` lets the buyer mark their own order
paid. No money moves. There is no payment-provider integration (Stripe was
removed on 2026-11-03).

## Test, typecheck, lint, build

Every check runs from the repo root. The root has its own install, which holds
the house-style tools (ESLint, Prettier, knip, dependency-cruiser):

```bash
npm ci           # at the root, once
npm run check    # typecheck, lint, format check, conventions and tests, in both projects
```

`npm run check:fast` runs both typechecks and ESLint on the changed files only.
One project at a time:

```bash
cd backend && npm test && npm run typecheck   # builds the app, then vitest; tsc over the app
cd frontend && npm test && npm run build      # vitest; tsc + vite build
```

On 2026-11-16 `npm run check` passed: 193 backend tests, 107 frontend tests,
no lint errors. It still prints warnings: 19 non-null assertions in backend
tests, and knip's notes on unused exports.

The frontend's flows are Playwright specs in `frontend/e2e/`: focus rings,
reduced motion, no overflow at 390 px, the theme switch, the filters, the
overlays and the password form. They run against a dev server and an API on a
scratch database seeded with `seed:dev` (run it with `NODE_ENV=development` and `PIATARO_E2E_PASSWORD` set, then give the specs the
same variable and `PIATARO_E2E_API`, the scratch API's address) and `seed:samples`;
`frontend/playwright.config.ts` and `frontend/e2e/fixtures.ts` name the
variables they read.

## Common problems

- **`JWT_SECRET environment variable is required`.** Set it in `backend/.env`
  (copied from `.env.example`), which the API reads when it exists.
- **`ENOSPC: System limit for number of file watchers reached`.** Something
  else, often VS Code, holds most of the watchers. Run either dev server with
  `CHOKIDAR_USEPOLLING=1 CHOKIDAR_INTERVAL=300` in front.
- **Every API call fails with a CORS error.** Vite moved to another port
  because 5173 was taken, and the API only allows 5173. Free the port, or add
  the new origin to `CORS_ALLOWED_ORIGINS`.
