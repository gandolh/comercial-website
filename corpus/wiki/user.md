---
summary: The User entity: one account type that both buys and sells, its columns, auth fields, seller profile and email opt-outs.
updated: 2026-05-28
---

# User

An account on the platform. Seller and buyer are the same account type — a user can both list and purchase assets.

## DB columns (SQLite — `users` table)

| Column | Type | Notes |
|---|---|---|
| `id` | TEXT PK | hex(randomblob(16)) |
| `email` | TEXT UNIQUE | |
| `password_hash` | TEXT | Argon2; plaintext never stored |
| `display_name` | TEXT | nullable |
| `avatar_url` | TEXT | nullable; storage key |
| `phone` | TEXT | nullable |
| `phone_verified` | INTEGER | 0 or 1 |
| `email_verified` | INTEGER | 0 or 1 |
| `created_at` | TEXT | ISO 8601 |
| `updated_at` | TEXT | ISO 8601 |

## Auth flow

1. `POST /auth/register` — hashes password with Argon2, stores `password_hash`
2. `POST /auth/login` — verifies hash, issues JWT
3. Protected endpoints: `Authorization: Bearer <token>`; `user_id` extracted by JWT middleware in `core/auth/`

## Verification

- **Email:** token sent via `email_verification_tokens` table; 24h expiry; marks `email_verified=1`
- **Phone:** OTP via `phone_verification_codes` table; 10-min expiry; stub provider logs code to console in dev

## Constraints

- Free tier: 5 listings per 7-day rolling window — see [business-rules](business-rules.md)
- No separate buyer/seller roles yet

## Open questions

- Seller verification / trust badge (verified_seller flag)?
- Premium subscription tier (higher listing quota)?

> Resolved: seller profile now has `bio`, `website`, and social columns
> (`social_twitter/instagram/github`); password-reset UI is wired end-to-end; users have an
> `email_notifications` opt-out. See [accounts-and-profiles](accounts-and-profiles.md) and [notifications](notifications.md).

## See also

- [listing](listing.md) — listings owned by this user
- [business-rules](business-rules.md) — per-user rate limits
- [stack](stack.md) — JWT + Argon2 details
- [accounts-and-profiles](accounts-and-profiles.md) — password reset, seller profile fields, uploads
- [notifications](notifications.md) — `email_notifications` opt-out preference
- [invoicing](invoicing.md) — per-user invoice issuer profile (removed 2026-12-02)
