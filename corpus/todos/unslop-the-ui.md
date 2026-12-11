---
title: Unslop Mercatus's text and look
created: 2026-12-01
status: promoted
---

Promoted to [brief 45](../briefs/todo/45-unslop-the-rest-of-the-ui-text-and-look.md) on 2026-12-11 (briefs 33 and 34 took their rows earlier).

Researched in [the AI-tells page](../wiki/ai-tells.md) (brief 31, nothing outside `corpus/` changed). This todo waits for
the owner's go on that page: nothing here is a brief yet. It holds every Change finding. The Owner calls and the Keep
reasons stay on the wiki page. Today's text is copied from the source as of 2026-12-01 (the Romanian locale file is
`frontend/public/locales/ro/common.json`, the English one `.../en/common.json`; English is never shown, see the page).
Paths are from the repo root. Each Change keeps every fact, number and name of today's text.

## The words

### Home and shell (the board draws these words; the fix is mechanical)

| File:line | Today | Proposed | Pattern |
|---|---|---|---|
| `frontend/public/locales/ro/common.json:15` | `Categorii Populare` | `Categorii populare` (en:15 `Popular Categories`) | 17. Promoted to brief 33. |
| `frontend/public/locales/ro/common.json:17` | `Anunțuri Recomandate` | `Anunțuri recomandate` (en:17 `Featured Listings`) | 17. Promoted to brief 33. |
| `frontend/public/locales/ro/common.json:22` | `Postează un Anunț Acum` | `Postează un anunț acum` (en:22 `Post a Listing Now`) | 17. Promoted to brief 33. |
| `frontend/public/locales/ro/common.json:6` | `Adaugă Anunț` | `Adaugă anunț` (en:6 `Add Listing`); `frontend/e2e/shell.spec.ts:98` asserts the name | 17. Promoted to brief 33. |
| `frontend/public/locales/ro/common.json:91` | `Termeni și Condiții` | `Termeni și condiții` | 17. Promoted to brief 33. |
| `frontend/public/locales/ro/common.json:92` | `Politică de Confidențialitate` | `Politică de confidențialitate` | 17. Promoted to brief 33. |
| `frontend/public/locales/ro/common.json:93` | `Politică Cookies` | `Politică cookies` | 17. Promoted to brief 33. |
| `frontend/public/locales/ro/common.json:389` | `Politica de Confidențialitate` | `Politica de confidențialitate` (the cookie banner's link) | 17. Promoted to brief 33. |
| `frontend/src/app/modules/legal/pages/TermeniPage.tsx:9` | `Termeni și Condiții` | `Termeni și condiții` | 17. Promoted to brief 33. |
| `frontend/src/app/modules/legal/pages/ConfidentialitatePage.tsx:9` | `Politică de Confidențialitate` | `Politică de confidențialitate` | 17. Promoted to brief 33. |
| `frontend/src/app/modules/legal/pages/CookiesPage.tsx:9` | `Politică de Cookies` | `Politică de cookies` | 17. Promoted to brief 33. |
| `frontend/index.html:8` | `Mercatus — Anunțuri din toată România` | `Mercatus · anunțuri din toată România` (the tab title; `frontend/e2e/rename.spec.ts:5` matches `/^Mercatus/`, so it stays green) | 13 |

### Listing detail and the seller

| File:line | Today | Proposed | Pattern |
|---|---|---|---|
| `frontend/public/locales/ro/common.json:40` | `Descarcă Asset` | `Descarcă asset` | 17. Promoted to brief 33. |
| `frontend/public/locales/ro/common.json:41` | `Contactează Autorul` | `Contactează autorul` (the seller card already writes it so, `frontend/src/app/modules/listings/components/SellerCard.tsx:67`; `frontend/e2e/overlays.spec.ts:33` asserts the old form) | 17, 11. Promoted to brief 33. |
| `frontend/public/locales/ro/common.json:351` | `Vânzător Verificat` | `Vânzător verificat` (`corpus/wiki/decisions.md:122` rules sentence case for it; en:123 `Verified Seller`) | 17. Promoted to brief 33. |
| `frontend/src/app/modules/settings/pages/SettingsPage.tsx:105` | `Vânzător Verificat` | `Vânzător verificat` | 17. Promoted to brief 34. |
| `frontend/src/app/modules/listings/pages/ListingDetailPage.tsx:279` | `Anunț Expirat` | `Anunț expirat` | 17. Promoted to brief 33. |
| `frontend/src/app/modules/listings/pages/ListingDetailPage.tsx:287` | `Anunț Inactiv` | `Anunț inactiv` | 17. Promoted to brief 33. |
| `frontend/src/app/modules/listings/components/PricingCard.tsx:116` | `Trimite Mesaj` | `Trimite mesaj` | 17 |
| `frontend/src/app/modules/listings/pages/ListingDetailPage.tsx:384` | `Raportează Anunțul` | `Raportează anunțul` | 17. Promoted to brief 33. |
| `frontend/src/app/modules/listings/components/RelatedListings.tsx:14` | `Anunțuri Similare` | `Anunțuri similare` | 17 |
| `frontend/src/app/modules/listings/components/RenewButton.tsx:99` | `Expiră astăzi — Reînnoiește` | `Expiră astăzi. Reînnoiește` | 13. Promoted to brief 34. |
| `frontend/src/app/modules/listings/components/ListingGallery.tsx:49` | `${title} — imagine ${i + 1}` | `${title}, imagine ${i + 1}` (the `alt`) | 13. Promoted to brief 33. |

### Filters and sort (the board draws these words in title case; each fix is case only)

| File:line | Today | Proposed | Pattern |
|---|---|---|---|
| `frontend/src/app/modules/categories/components/ResultsBand.tsx:81` | `Tip Licență` | `Tip licență` (also `:256` and `frontend/src/app/modules/categories/components/filterModel.ts:59`; `frontend/e2e/filters.spec.ts:23` finds the group by this name) | 17 |
| `frontend/src/app/modules/categories/components/ResultsBand.tsx:89` | `Format Fișier` | `Format fișier` (also `:257` and `filterModel.ts:67`; `filters.spec.ts:10,24`) | 17 |
| `frontend/src/app/modules/categories/components/ResultsBand.tsx:97` | `Data Publicării` | `Data publicării` (also `:259` and `filterModel.ts:75`) | 17 |
| `frontend/src/app/modules/categories/components/ResultsBand.tsx:214` | `Resetează Filtre` | `Resetează filtre` (also `:305`; case only, the word stays as drawn) | 17 |
| `frontend/src/app/modules/categories/components/ListingGrid.tsx:58` | `Resetează Filtrele` | `Resetează filtrele` (case only; whether this button and the band's `Resetează Filtre` should read the same is Owner call 9) | 17 |
| `frontend/src/app/modules/categories/components/ResultsBand.tsx:292` | `Autor Verificat` | `Autor verificat` (also `:132`; case only) | 17 |
| `frontend/src/app/modules/categories/components/filterModel.ts:14` | `Preț: Mic la Mare` | `Preț: mic la mare` | 17 |
| `frontend/src/app/modules/categories/components/filterModel.ts:15` | `Preț: Mare la Mic` | `Preț: mare la mic` | 17 |

### Dashes and a blank that is a dash

| File:line | Today | Proposed | Pattern |
|---|---|---|---|
| `frontend/public/locales/ro/common.json:283` | `Previzualizare — exact cum vor vedea` | `Previzualizare, exact cum vor vedea` (en:225) | 13. Promoted to brief 34. |
| `frontend/public/locales/ro/common.json:525` | `Cumpără — {{price}} RON` | `Cumpără pentru {{price}} RON` (en:349 `Buy — {{price}} RON` to `Buy for {{price}} RON`) | 13. Promoted to brief 33. |
| `frontend/public/locales/ro/common.json:527` | `Achiziționat — poți descărca` | `Achiziționat. Poți descărca` (en:351) | 13. Promoted to brief 33. |
| `frontend/src/app/modules/legal/pages/DesprePage.tsx:18` | `România — designeri` | `România (designeri` | 13 |
| `frontend/src/app/modules/legal/pages/DesprePage.tsx:19` | `scriitori — care` | `scriitori) care` | 13 |
| `frontend/src/app/modules/legal/pages/TermeniPage.tsx:90` | `</strong> — Autoritatea` | `</strong>: Autoritatea` | 13. Promoted to brief 33. |
| `frontend/src/app/modules/legal/pages/TermeniPage.tsx:94` | `</strong> — Soluționarea` | `</strong>: Soluționarea` | 13. Promoted to brief 33. |
| `frontend/src/app/modules/create-listing/steps/AssetUploadStep.tsx:92` | `importantă parte - anunțurile` | `importantă parte, iar anunțurile` (a hyphen used as a dash) | 13. Promoted to brief 34. |
| `frontend/src/app/modules/create-listing/steps/ReviewStep.tsx:49` | `"—"` | `"fără categorie"` (a blank shown as a dash) | 13. Promoted to brief 34. |
| `frontend/src/app/modules/create-listing/steps/ReviewStep.tsx:87` | `?? "—"` | `?? "fără licență"` | 13. Promoted to brief 34. |
| `frontend/src/app/modules/create-listing/steps/ReviewStep.tsx:98` | `: "—"` | `: "fără fișiere"` | 13. Promoted to brief 34. |
| `frontend/src/app/modules/settings/pages/SettingsPage.tsx:35` | `"—"` | `"nesetat"` (the display-name fallback, after the email prefix) | 13. Promoted to brief 34. |

### Padding, cheer and filler in messages

| File:line | Today | Proposed | Pattern |
|---|---|---|---|
| `frontend/src/app/modules/settings/components/PasswordSection.tsx:47` | `Parola a fost schimbată cu succes!` | `Parola a fost schimbată.` (`frontend/e2e/password.spec.ts:43` asserts the old text and moves with it) | 23, 20. Promoted to brief 34. |
| `frontend/src/app/modules/auth/pages/EmailVerifyPage.tsx:78` | `title="Email verificat!"` | `title="Email verificat"` | 20. Promoted to brief 33. |
| `frontend/src/app/modules/auth/pages/EmailVerifyPage.tsx:83` | `Emailul tău a fost verificat cu succes!` | `Emailul tău a fost verificat.` | 23, 20. Promoted to brief 33. |
| `frontend/public/locales/ro/common.json:131` | `Telefon verificat cu succes!` | `Telefon verificat.` (phoneVerify.success; the en key is missing) | 23, 20. Promoted to brief 34. |
| `frontend/public/locales/ro/common.json:57` | `Anunț actualizat cu succes` | `Anunț actualizat` | 23. Promoted to brief 34. |
| `frontend/src/app/modules/create-listing/components/CreateListingWizard.tsx:67` | `Anunțul tău a fost publicat!` | `Anunțul a fost publicat.` | 20. Promoted to brief 34. |
| `frontend/public/locales/ro/common.json:552` | `Plată confirmată!` | `Plată confirmată` (en:376) | 20. Promoted to brief 34. |
| `frontend/public/locales/ro/common.json:553` | `Mulțumim! Poți descărca activul digital acum.` | `Poți descărca activul digital.` (en:377) | 20. Promoted to brief 34. |
| `frontend/public/locales/ro/common.json:496` | `Fii primul care lasă o recenzie!` | `Lasă prima recenzie.` (en:320) | 20. Promoted to brief 33. |
| `frontend/public/locales/ro/common.json:249` | `Inspiră-te și postează primul tău anunț chiar acum!` | `Postează un anunț ca să apară aici.` | 20, 27. Promoted to brief 34. |
| `frontend/public/locales/ro/common.json:192` | `Iată ce se întâmplă cu contul tău astăzi.` | `Rezumatul contului tău.` | 27. Promoted to brief 34. |
| `frontend/src/app/modules/auth/pages/LoginPage.tsx:58` | `Te rugăm să încerci din nou.` | `Încearcă din nou.` | 23. Promoted to brief 33. |
| `frontend/public/locales/ro/common.json:132` | `Te rugăm să aștepți 10 minute.` | `Așteaptă 10 minute.` | 23. Promoted to brief 34. |
| `frontend/public/locales/ro/common.json:506` | `Te rugăm să selectezi o notă.` | `Selectează o notă.` (en:330) | 23. Promoted to brief 33. |
| `frontend/src/app/modules/auth/pages/EmailVerifyPage.tsx:63` | `Te rugăm să soliciți un nou email de verificare` | `Solicită un nou email de verificare` | 23. Promoted to brief 33. |
| `frontend/src/app/modules/settings/components/PasswordSection.tsx:17` | `A apărut o eroare la schimbarea parolei. Încearcă din nou.` | `Nu am putut schimba parola. Încearcă din nou.` (names the action, as the house form `Nu am putut ...` does) | 25. Promoted to brief 34. |
| `frontend/src/app/modules/listings/components/RenewButton.tsx:69` | `A apărut o eroare. Încearcă din nou.` | `Nu am putut reînnoi anunțul. Încearcă din nou.` (the key `errors.generic` is missing from the locale, so this default is what shows) | 25. Promoted to brief 34. |
| `frontend/src/app/modules/legal/pages/ContactPage.tsx:10` | `Suntem aici pentru a te ajuta. Alege canalul potrivit nevoii tale.` | `Alege canalul potrivit.` | 20, 27. Promoted to brief 33. |
| `frontend/src/app/modules/legal/pages/ContactPage.tsx:77` | `Ne străduim să răspundem la toate solicitările în termen de` | `Răspundem la toate solicitările în cel mult` (the page's `2 zile lucrătoare` stays) | 22. Promoted to brief 33. |

### One thing, two names or a wrong name

| File:line | Today | Proposed | Pattern |
|---|---|---|---|
| `frontend/src/app/modules/dashboard/pages/MyListingsPage.tsx:205` | `"Preț negociabil"` | `"Gratuit"` (a listing with no price is free, `corpus/wiki/business-rules.md`; every other screen says `Gratuit`) | 11. Promoted to brief 34. |
| `frontend/src/app/modules/create-listing/steps/PriceStep.tsx:40` | `Cât costă produsul tău?` | `Cât costă produsul tău digital?` (the edit page's step, `frontend/src/app/modules/create-listing/steps/LocationPriceStep.tsx:46`, asks it this way) | 11. Promoted to brief 34. |
| `frontend/src/app/modules/settings/pages/SettingsPage.tsx:28` | `Informații Profil` | `Informații profil` | 17. Promoted to brief 34. |
| `frontend/src/app/modules/settings/pages/SettingsPage.tsx:69` | `Verificare Telefon` | `Verificare telefon` | 17. Promoted to brief 34. |
| `frontend/src/app/modules/settings/pages/SettingsPage.tsx:118` | `Contactează Echipa` | `Contactează echipa` | 17. Promoted to brief 34. |
| `frontend/src/app/modules/settings/components/ProfileSection.tsx:121` | `✓ Verificat` | `Verificat` (the other `Verificat` badges draw a check icon, never a typed glyph) | 18. Promoted to brief 34. |

### Emails (backend)

| File:line | Today | Proposed | Pattern |
|---|---|---|---|
| `backend/app/src/features/auth/routes.ts:172` | `Verify your email` | `Confirmă adresa de email` (the only English email; no test asserts it) | 20 |
| `backend/app/src/features/auth/routes.ts:173` | `Click <a href="${verificationLink}">here</a> to verify your email.` | `<a href="${verificationLink}">Confirmă adresa de email</a>.` ("Click here" and English in a Romanian product) | 20 |
| `backend/app/src/features/auth/routes.ts:174` | `Verify your email: ${verificationLink}` | `Confirmă adresa de email: ${verificationLink}` (the plain-text body) | 20 |
| `backend/app/src/lib/email.ts:98` | `Mercatus — piața activelor digitale` | `Mercatus, piața activelor digitale` | 13 |
| `backend/app/src/lib/email.ts:141` | `&ldquo;${listingTitle}&rdquo;` | `&bdquo;${listingTitle}&rdquo;` (English-style “…” in Romanian text; also `:204`, `:249`, `:251`) | 19 |
| `backend/app/src/lib/email.ts:194` | `Anunțul „${listingTitle}" expiră astăzi` | `Anunțul „${listingTitle}” expiră astăzi` (the closing mark is straight; same at `:269` in the subject `Cineva a descărcat „${listingTitle}"`) | 19 |

## The look

### Dashboard, settings and the undrawn pages (the board draws Home, Category and Detail only)

| File:line | Today | Fix | Rule |
|---|---|---|---|
| `frontend/src/app/modules/dashboard/components/StatCard.tsx:26` | `flex h-12 w-12 items-center justify-center rounded-xl` | Drop the 48 px icon tile above each of the four stats; the number and label already name the stat | Icon tile over a heading |
| `frontend/src/app/modules/settings/pages/SettingsPage.tsx:23` | `flex h-10 w-10 items-center justify-center rounded-full bg-primary/10` | Drop the round icon badge before the section title; same at `:64`, `frontend/src/app/modules/settings/components/PasswordSection.tsx:61` and `frontend/src/app/modules/settings/components/WardSection.tsx:49` | Icon tile beside a heading |
| `frontend/src/app/modules/settings/pages/SettingsPage.tsx:100` | `rounded-xl border border-primary/10 bg-primary/5 p-4` | A tinted box inside a card: set the sentence as plain text with its icon, no box | Cards in cards |
| `frontend/src/app/modules/settings/components/ProfileSection.tsx:87` | `rounded-xl border border-outline-variant bg-surface-container-lowest p-6 shadow-sm` | The other settings sections sit on `bg-surface-container-low` with a header row; use one section style for the page | One control styled two ways |
| `frontend/src/app/modules/settings/pages/SettingsPage.tsx:21` | `shadow-sm` | `shadow-card`, the identity's porphyry-tinted shadow (default Tailwind grey shadows are not in the tokens); also `:62`, `:114`, `PasswordSection.tsx:59`, `ProfileSection.tsx:87`, `frontend/src/app/modules/public-profile/pages/PublicProfilePage.tsx:57`, `frontend/src/app/modules/dashboard/pages/MyListingsPage.tsx:180` (`hover:shadow-md`), `frontend/src/app/modules/create-listing/steps/CategoryStep.tsx:39` (`shadow-md`) | Border and soft shadow, off-token |
| `frontend/src/app/modules/public-profile/pages/PublicProfilePage.tsx:31` | `rounded-3xl` | `rounded-2xl` (this repo maps it to the 6 px radius, `frontend/src/index.css:113`); same at `:57` | Radius drift from the identity |
| `frontend/src/app/modules/legal/pages/ContactPage.tsx:102` | `block text-gold-ink` | Drop the icon stacked over each of the four contact titles | Icon tile over a heading |
| `frontend/src/app/modules/legal/pages/DesprePage.tsx:71` | `mt-0.5 text-gold-ink` | Drop the icons in the four "De ce Mercatus?" rows and in the six "Ce vindem" tiles (`:35`), which repeat the category list | Icon-led feature list. Removed with brief 35: both sections are gone |
| `backend/app/src/lib/email.ts:100` | `style="color:#0056D2"` | The emails still use the retired blue `#0056D2` and Inter (`:100`, `:138`, `:142`, `:148`, `:201`, `:209`, `:249`, `:252`, `:257`; Inter at `:137`, `:200`, `:248`); set them to the identity's values: link and button `#9a2617`, heading `#2d1026`, ground `#f1ece2`, a serif or system stack. The quote's left border (`:142`) stays as a quote mark, in the new colour | Palette drift from the approved identity |
