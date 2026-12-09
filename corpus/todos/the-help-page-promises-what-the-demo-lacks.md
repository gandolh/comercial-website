# The help page promises what the demo lacks

**Status:** promoted

Promoted 2026-12-09 to [brief 41](../briefs/todo/41-the-help-page-answers-only-what-the-demo-does.md).

Captured 2026-12-02, during brief 33. Brief 33 made two answers on Ajutor
(`frontend/src/app/modules/legal/pages/AjutorPage.tsx`) true: "Cum primesc factura?" (no invoices in a fake-payments
demo) and "Cum raportez un anunț suspect?" (the button now opens an email to support). These answers still describe
features Mercatus does not have:

- "Cum îmi creez un cont?" names a „Înregistrare" button in the bar. Sign-up has been closed since brief 05; only the
  owner has an account.
- "Am uitat parola. Ce fac?" names an „Am uitat parola" link and a reset email. The sign-in page has neither; the reset
  is an owner step in `docs/deploy.md`.
- "Ce metode de plată acceptați?" names cards and bank transfer. Payments are simulated (brief 04).
- "Cum descarc un activ achiziționat?" points to a purchase history in the account; the orders list (`/comenzi`) is
  reached only from an order's confirmation.
- "Ce fac dacă un fișier descărcat conține malware?" promises a refund; nothing is charged.

Each wants new copy, which is the owner's call on tone (the unslop todo's rules apply). The questions could also go,
leaving the ones a visitor to the demo can act on.
