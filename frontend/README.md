# The Mercatus web app

What a buyer and a seller see: browsing, buying, uploading and messaging, in Romanian. It's a React page that calls the
API in [`backend/`](../backend/).

![The listings page: a filter band over two rows of files for sale, each with a preview, a price and a seller](../docs/images/hero.webp)

The [main README](../README.md) says what Mercatus is, and [getting-started.md](../docs/getting-started.md) sets up both
halves.

## Run it

You need Node 26 and npm 11.21.3 or later. With the API running on port 8080:

```bash
cd frontend
npm ci
npm run dev          # http://localhost:5173/
npm test             # unit tests
npm run build        # types, then static files in dist/
```

`VITE_API_URL` points it at another API, and `PIATARO_BASE=/piataro/` builds it for that address.

## Where things are

```
src/
  app/
    routes/            puts the modules' pages together; RequireSignIn guards a page
    modules/<name>/    one folder per part of the site
  core/
    components/ui/     buttons, dialogs, fields, tabs: use these before making one
    components/layout/ the header, the footer, the phone's bottom bar
    components/brand/  the name, the columns and the laurels
    lib/               the API client, sign-in, theme, translations, prices and dates
  index.css            the colours, type and shadows, light and dark
public/locales/        the interface's words
e2e/                   the browser tests
```

A module has some of `pages/`, `components/`, `hooks/`, `services/` (its calls to the API), `lib/`, `types/` and `routes/`. A
new page goes into its module's `routes/`, and [routes/index.tsx](src/app/routes/index.tsx) picks it up if the module is new.

## House rules

- **No `any`.** Take the type from the library or write one. There is none in `src/` today. If a library's own types leave
  no way out, disable the lint rule on that line and say why in the same comment.
- **Read data with React Query,** through the module's `services/`, so the page can show its loading and error states.
- **Use a colour's name, not its number.** The names are in `index.css`, and a test checks their contrast in both themes.
- **A signed-in page is wrapped in `signedInOnly`.** It sends a visitor to sign in and brings them back.

From the repo root, `npm run check` runs everything a change has to pass.

## Docs

- [Getting started](../docs/getting-started.md): demo data, signing in, and the browser tests
- [Architecture](../docs/architecture.md) and [user flows](../docs/user-flows.md)
- [How it should look](../design/README.md)
