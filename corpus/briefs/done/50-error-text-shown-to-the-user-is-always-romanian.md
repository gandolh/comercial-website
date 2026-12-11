# Task 50: Error text shown to the user is always Romanian

**Depends on:** nothing.
**Builder:** Sonnet: two small component changes, locale already has the text.
**Before you start:** run `brief-board guide` ([corpus/CLAUDE.md](../../CLAUDE.md)).

Filed 2026-12-11 from Owner call 6 in [the AI-tells page](../../wiki/ai-tells.md), left for its own brief by
[brief 45](45-unslop-the-rest-of-the-ui-text-and-look.md).

## Context

Checked against the code on 2026-12-11.

The server's error plugin sends English (`not found`, `forbidden`, `rate limit exceeded`, `internal error`, from
`backend/app/src/lib/api-error.ts`) in the body's `error` field (`plugins/errors.ts:21-38`). Two components print that
body raw to a Romanian-only UI (`lng: "ro"` is fixed in `frontend/src/core/lib/i18n.ts:9`):

- `frontend/src/app/modules/orders/components/BuyButton.tsx:60`: `data?.message ?? data?.error ?? t("orders.buyButton.error")`
  shows the server's text first. The locale already has `orders.buyButton.error` ("Eroare la inițierea plății.
  Încearcă din nou.", `common.json:478`).
- `frontend/src/app/modules/reviews/components/ReviewsSection.tsx:153`: `axiosErr?.response?.data?.error ??
  t("reviews.form.submitError")` shows `not found` or `forbidden` (the only errors the reviews routes throw,
  `features/reviews/routes.ts:74-121`). The locale has `reviews.form.submitError` ("Eroare la trimiterea recenziei.
  Încearcă din nou.", `common.json:464`). The owner's call named only the first; this one is the same defect with the
  same fix, so it goes in.

The owner's call also named `AssetUploadStep.tsx:47` and `:60` as showing axios's English message. That is stale:
both lines already set Romanian text ("Nu am putut încărca fișierele. Încearcă din nou." and "Nu am putut șterge
fișierul. Încearcă din nou."); nothing in `create-listing/` prints `error.message`. Nothing to change there.

Other readers of an error body were checked and stay: `CreateListingWizard.tsx:91` only tests the body's text for
"fișier" and shows fixed Romanian toasts; `ContactSellerModal.tsx:36` reads a `message` field the plugin never sends, so
it always shows the Romanian fallback.

## Decisions

All settled, none open.

The owner, 2026-12-09: "Go with recommended for all of them", and Owner call 6's recommendation is "show the Romanian
text". So a failed buy always shows `orders.buyButton.error`, and a failed review always shows
`reviews.form.submitError`, whatever the server said. This also stops the buy button showing the three Romanian
business messages the order route sends (`features/orders/routes.ts:124-129`, for example "Nu poți cumpăra propriul
anunț"): the buy button is hidden for the seller's own listing and for inactive or free ones, so the generic line is
the right one for the cases left.

## Steps

1. `BuyButton.tsx`: the `catch` sets `t("orders.buyButton.error")` and reads nothing from the error; drop the `data`
   cast.
2. `ReviewsSection.tsx`: the `catch` sets `t("reviews.form.submitError")`; drop the `AxiosError` cast and its import if
   nothing else uses it.
3. One e2e spec, `frontend/e2e/error-text.spec.ts`: route `POST /orders` to a 404 with `{"error":"not found"}` and
   assert the Romanian line is on the listing page and `not found` is not; the same for the review submit with a 403
   `{"error":"forbidden"}` if the dev seed's signed-in buyer can reach the review form, otherwise cover the review
   with a component test (`ReviewsSection.test.tsx`, vitest, mocked mutation) beside the component.
4. At close: `corpus/wiki/ai-tells.md` already records the answer to call 6; change it to say built, and add the
   closing `corpus/log.md` entry.

## Files you OWN

`BuyButton.tsx`, `ReviewsSection.tsx`, `frontend/e2e/error-text.spec.ts` (or the component test), this brief,
`corpus/wiki/ai-tells.md` (call 6 only), `corpus/log.md`, `corpus/wiki/status.md`.

## Acceptance

- [ ] With the API answering 404 `not found` to the order request, the buy button shows "Eroare la inițierea plății.
      Încearcă din nou." and no English; the same for the review with `forbidden`. The new tests failed before the
      change and pass now.
- [ ] `grep -rn "data?.message\|data?.error" frontend/src/app/modules/orders` finds nothing.
- [ ] `npm run check` exits 0; `bash corpus/lint.sh` exits 0.

## Owner steps

`node cli.ts piataro deploy` from vps-deploy (the page only).

## Outcome (2026-12-11)

Built in c5afc86, Ready for deploy. Both `catch` blocks set the locale's line and read nothing from the error. The seeded
buyer can reach the review form, so both cases are in `e2e/error-text.spec.ts`; both failed on the old code and pass now.
`npm run check` exits 0.
