# Mercatus

A Romanian marketplace for digital files. Creators sell templates, graphics, fonts, source code, audio, e-books and other downloads, priced in lei, and buyers pay and download them. Nothing physical, so no shipping. The code uses the same name.

<p align="center">
  <img src="docs/images/hero.webp" width="100%" alt="The Mercatus listings page, Toate anunțurile with 9 results: a dark plum top bar with the gold MERCATVS wordmark and a laurel over a Greek-key frieze, a filter band with choices for licence type, file format and publication date, a price slider and a verified-author switch, and two rows of listing cards with preview pictures and bronze prices in RON, such as an SVG icon pack for 49 RON, a GDPR kit for 99 RON and wedding invitations for 45 RON">
</p>

**Status:** Being turned into a deployed demo, decided on 2026-11-03. Payments are simulated, only the owner signs in, and visitors browse read-only. Browsing, listing pages, creating listings, and buying and reviewing through the built-in fake payment provider work locally. The UI was redesigned on 2026-11-13 and given a Roman identity, under the name Mercatus, on 2026-11-21. On 2026-12-02 the invoice generator was removed and the public and signed-in screens were made to pass an axe accessibility check. The deploy is written but has not run, so there is no live link; the project wiki's status page lists the owner's steps. Emails only go to the server log. It takes no real money. The images show `main` on 2026-12-07.

## What it does

- Lists digital files in 13 categories, from graphics, templates and fonts to legal documents, 3D models and digital invitations. Each listing has a licence (personal, commercial or extended), a price in lei or none, preview images and the files themselves.
- Lets buyers filter by licence, file format, date, price and verified authors, and search without diacritics: `sablon` finds `șablon`.
- Keeps a paid listing's files locked until the order is paid, then lets the buyer download them. Only buyers who paid can leave a review.
- Sells bundles: one listing that grants the files of several others, such as a wedding pack of invitation, menu and place cards.
- Expires listings after 30 days, with reminder emails before and on the day, and allows 5 new listings a week per account.

The market research in the corpus found no Romanian platform that combines Romanian-language listings, prices in lei; the closest local shops sell only legal documents. Mercatus leaves out physical goods, shipping and locations on purpose.

## Screenshots

![A listing page for an SVG icon pack, its section titles in Roman capitals over gold rules: format ZIP, commercial licence; a paid-asset box with a Cumpără button for 49 RON and a note that the payment is simulated; the included file iconite-svg.zip marked Blocat; and buyer reviews averaging 4.5 from two reviewers](docs/images/listing-buy.webp)

A paid listing. The file stays locked (Blocat) until the order is paid, and only buyers who paid can review.

![Categorii populare on the home page, in Roman capitals over a gold rule: a grid of 13 category cards, each icon in an arched niche, from Grafică & Ilustrații and Șabloane & Template-uri to Modele 3D & AR and Invitații Digitale](docs/images/categories.webp)

The home page's categories.

| On a phone | The filters on a phone |
|---|---|
| <img src="docs/images/phone-browse.webp" width="300" alt="The listings page on a phone: the MERCATVS bar, 9 results, a red Filtre button, a sort menu, a row of filter chips, the first card, an SVG icon pack for 49 RON, and a five-place bar at the bottom: Acasă, Categorii, Favorite, Mesaje, Conectare"> | <img src="docs/images/phone-filters.webp" width="300" alt="The Filtre sheet open on a phone: licence, file format and publication date choices with Comercială picked, and the buttons Resetează Filtre and Aplică filtrele"> |

On a phone the filters move into a sheet, and the picks apply together from **Aplică filtrele**.

The screens show the nine sample listings `npm run seed:samples` adds, the same ones the demo shows, browsed signed out. Their content and preview pictures are invented. How each image was made: [docs/images/shots.md](docs/images/shots.md).

## How it works

Two separate npm projects. `backend/` is a Fastify API in one package, `@mercatus/app`. Its `features/` folder holds the marketplace routes (listings, files, orders, reviews, bundles, messages, payouts), and `db/`, `lib/` and `plugins/` hold the engine (SQLite through Kysely with migrations that run at start-up, JWT and Argon2 sign-in, files on disk, email). `frontend/` is a React app on Vite with TanStack Router, React Query, Base UI, Tailwind CSS v4 and react-i18next, in Romanian by default. Payments go through a fake provider; no money moves.

```mermaid
flowchart LR
  web["frontend/<br/>React + Vite, port 5173"] -- "JSON over HTTP, Bearer token" --> api["backend/app<br/>Fastify, port 8080"]
  api --> db[("SQLite<br/>mercatus.db")]
  api --> files[("Files on disk<br/>public previews, private paid files")]
```

More in [docs/architecture.md](docs/architecture.md).

## Run it locally

Needs Node 26 or later (`.nvmrc` and the root `package.json`). Run the API and the web app in two terminals.

```bash
cd backend && npm ci
npm run seed:samples                            # the nine sample listings the demo shows
JWT_SECRET=$(openssl rand -hex 32) npm run dev  # API on http://localhost:8080
```

```bash
cd frontend && npm ci
npm run dev                                     # web app on http://localhost:5173
```

Then open <http://localhost:5173/>. Instead of passing `JWT_SECRET` each time, you can copy `backend/.env.example` to `backend/.env` and set it there. There is no sign-up. `npm run create-owner` in `backend/` makes the one account that signs in, from `OWNER_EMAIL`, `OWNER_PASSWORD` and `OWNER_NAME`. Env vars, the accounts, tests and common problems: [docs/getting-started.md](docs/getting-started.md).

## Project layout

| Path | What lives there |
|---|---|
| `backend/app/` | `@mercatus/app`, the server: plugins, lib, db and the marketplace features |
| `backend/migrations/` | SQL migrations, applied at start-up |
| `backend/seed/` | The local demo data (`npm run seed:dev`, development only: six accounts and 46 listings with pictures, orders, reviews, messages) and the sample listings' previews (`npm run seed:samples`) |
| `frontend/` | The React app, and its Playwright specs in `frontend/e2e/` |
| `infrastructure/` | The API's container: `Dockerfile` and `docker-compose.yml` ([docs/deploy.md](docs/deploy.md)) |
| `design/` | The design systems (the Roman identity, and Carpathian Clear as history), the comps and the HTML mock-ups |
| `corpus/` | Project wiki: features, market research, business rules, log |
| `docs/` | Setup, the deploy, architecture and the images here |
| `package.json`, `vendor/`, `scripts/` | The house-style tools and checks; `npm run check` at the root runs them over both projects |

## Docs

- [docs/](docs/README.md): setup, the deploy, architecture, and the images used here
- [corpus/](corpus/index.md): the project wiki, with the features, market research and business rules
- [design/](design/README.md): the design systems, the Roman rebrand's comps and the mock-ups the UI was first built from; the look that ships, Cinzel capitals over Alegreya Sans with a porphyry shell, vexillum red and gold, is in [corpus/wiki/roman-identity.md](corpus/wiki/roman-identity.md)

## License

[Apache License 2.0](LICENSE).
