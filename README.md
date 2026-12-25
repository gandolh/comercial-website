# Mercatus

A Romanian marketplace for digital files. People sell templates, fonts, graphics, source code, audio and e-books priced
in lei, and buyers download what they paid for.

<p align="center">
  <img src="docs/images/hero.webp" width="100%" alt="The listings page, Toate anunțurile, with nine results: a dark bar with the MERCATVS wordmark over a Greek key, filters for licence, format, date and price, and cards such as an SVG icon pack for 49 RON and wedding invitations for 45 RON">
</p>

**Status:** A demo, live since November 2026. Payments are simulated and no money moves. Visitors can browse, and only
the owner signs in. The [status page](corpus/wiki/status.md) says what was built when, and what still waits for a deploy.

Mercatus is Latin for market.

## What it does

- Lists files in 13 categories. Each has a licence (personal, commercial or extended), a price or none, preview pictures
  and the files themselves.
- Filters by licence, format, date, price and verified authors, and finds `șablon` when you type `sablon`.
- Keeps the files of a paid listing locked until the order is paid. Only people who bought can review.
- Sells bundles, such as a wedding pack with the invitation, the menu and the place cards.
- Takes a listing down after 30 days, with a reminder first, and allows five new ones a week per account.

It sells nothing you can hold, so it has no shipping and no locations. The interface is in Romanian.

## Screenshots

![A listing for an icon pack: the preview, the price of 49 RON, format, size and licence, a Cumpără button with a note that the payment is simulated, the included file marked Blocat, and two reviews averaging 4.5](docs/images/listing-buy.webp)

The file stays locked, *Blocat*, until the order is paid.

| On a phone | The filters on a phone |
|---|---|
| <img src="docs/images/phone-browse.webp" width="280" alt="The listings on a phone: a red Filtre button, a sort menu, the first card and a bar with Acasă, Categorii, Favorite, Mesaje and Conectare"> | <img src="docs/images/phone-filters.webp" width="280" alt="The Filtre sheet: licence, format and date choices with Comercială picked, and the buttons Resetează filtrele and Aplică filtrele"> |

![The 13 categories on the home page, each with its icon in an arch, from Grafică & Ilustrații to Diverse](docs/images/categories.webp)

The nine listings, their sellers and the reviewers are invented. [docs/images/shots.md](docs/images/shots.md) has the
recipe.

## How it works

```mermaid
flowchart LR
  web["frontend/<br/>React + Vite, port 5173"] -- "JSON over HTTP, Bearer token" --> api["backend/app<br/>Fastify, port 8080"]
  api --> db[("SQLite<br/>mercatus.db")]
  api --> files[("Files on disk<br/>public previews, private paid files")]
```

`backend/` and `frontend/` are two npm projects with their own lockfiles. Previews are public files; paid files sit in
another folder that only the API reads, after it has checked the order. More in
[docs/architecture.md](docs/architecture.md).

## Run it locally

You need Node 26 or later, and two terminals.

```bash
cd backend && npm ci
npm run seed:samples                            # the nine sample listings
JWT_SECRET=$(openssl rand -hex 32) npm run dev  # the API, on port 8080
```

```bash
cd frontend && npm ci
npm run dev
```

Open <http://localhost:5173/>. There's no sign-up. `npm run create-owner` in `backend/` makes the one account that can
sign in. [docs/getting-started.md](docs/getting-started.md) covers it, the settings and the tests.

## Project layout

| Path | What lives there |
|---|---|
| `backend/` | The API, its migrations and the sample data |
| `frontend/` | The page, and its browser tests in `frontend/e2e/` |
| `infrastructure/` | The API's Dockerfile and compose file |
| `design/` | The design, from the first drawings to the Roman identity |
| `docs/` | Setup, architecture, the deploy, and the images used here |
| `corpus/` | The project's wiki: features, market research, business rules, briefs |
| `package.json`, `vendor/` | The checks that cover both projects: `npm run check` |

## Docs

- [docs/](docs/README.md): setup, architecture, the deploy, the main flows as charts
- [corpus/](corpus/index.md): the research, the rules, where things stand
- [corpus/wiki/roman-identity.md](corpus/wiki/roman-identity.md): the look that ships

## License

[Apache License 2.0](LICENSE)
