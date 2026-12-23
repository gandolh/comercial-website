---
summary: The static legal and info pages, and the GDPR cookie-consent banner.
updated: 2026-12-23
---

# Legal & Compliance (Static Pages, Cookie Consent)

Romanian legal-baseline surface: static legal/info pages and a GDPR cookie consent banner. Originated
from todos `static-pages`, `gdpr-cookie-consent`.

## Static legal pages

A new `legal` frontend module (TanStack Router) with 6 pages of coherent Romanian content:

- `/termeni` — Termeni și Condiții (digital content delivery; the 14-day withdrawal right cites OUG 34/2014 art. 9 alin. (1) and its digital-content exception art. 16 alin. (1) lit. m) with all three conditions; ANPC and SAL through ANPC's SAL platform, no EU ODR link since the platform closed on 2025-07-20). Checked against the official text on 2026-11-24 (brief 28).
- `/confidentialitate` — Politică de Confidențialitate (GDPR / Law 190/2018; data controller, rights, ANSPDCP).
- `/politica-cookies` (alias `/cookies`) — Politică de Cookies (Law 506/2004). It lists what the app keeps: one cookie
  (the Ward sign-in, 10 minutes) and three things in the browser's storage (the sign-in, the theme, the answer to the
  banner). No analytics or advertising cookies. The router also keeps the pages' scroll positions in session
  storage while the tab is open; the page doesn't name that.
- `/despre` — Despre Mercatus.
- `/contact` — Contact.
- `/ajutor` — Ajutor & FAQ (accordion).

Termeni, Confidențialitate and Cookies say under their date that Mercatus is a demonstration
(`legal/components/DemoNote.tsx`); Contact and Ajutor say that the addresses are examples. No page promises a retention
time or an answer time (brief 74). A new cookie or stored key goes on the cookie page in the same change.

Wired into `app/routes/index.tsx` via `legalRoutes`; Footer links updated. i18n under `legal.*`.

## Cookie consent

- `CookieConsent` banner (`core/components/ui`), mounted in `MainLayout`. Shows on first visit;
  Accept all / Reject all are **equally prominent** (no dark patterns, per Law 506/2004).
- Choice persisted in `localStorage` (`cookie_consent` = `accepted|rejected`); banner does not reappear
  after a decision. Accessible (role/aria-label/keyboard). Links to `/confidentialitate` (now resolves).
  i18n under `cookies.*`.

## Open questions

- Page bodies are coherent boilerplate, not lawyer-reviewed.
- Consent is binary (accept/reject all) — no per-category cookie management.

## See also

- [gdpr-kits](gdpr-kits.md) — GDPR compliance is also a sellable product category
- [business-rules](business-rules.md) — Romanian-localization and accessibility requirements
