# Task 61: A phone number can be verified

**Depends on:** none.

**Builder:** Sonnet: the store, a log line and a hint.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by an improvements sweep over the estate's repos. The code was read again before filing. Line numbers
are from that day.

## Context

A seller asks for a code and types it in to verify a phone number. No SMS provider is connected, so the code is read
from the server's log.

`backend/app/src/features/auth/store.ts:141-157` makes a random code and stores its hash.
`backend/app/src/features/auth/routes.ts:186-199` then logs the fixed code 123456, and the page's hint says to use
that one. It never matches, so nobody can verify a number or get the badge. Wrong guesses are never counted either:
the column `attempts` exists and nothing raises it. The code is looked up by its hash (`store.ts:159-177`), so a wrong
one finds no row that could count it. The log line also prints the whole phone number.

## Decisions

All settled. None is open.

- **The store returns the code and the route logs that one.** The log line says it stands in for an SMS.
- **The hint says the code is in the server's log**, in every language file. 123456 goes from the code and the texts.
- **Five wrong guesses end the code.** After that a new one must be asked for. The answer is the one an expired code
  gets. The guess is compared with the person's newest open code, and a wrong one counts on that row.
- **A new code ends the older ones.**
- **The log line shows only the last three digits of the number.**
- **The hash stays in the database**, never the code.

## Files you OWN

- `backend/app/src/features/auth/store.ts`, `backend/app/src/features/auth/routes.ts`,
  `backend/app/src/features/auth/routes.test.ts`, `PhoneVerifyModal.tsx`, the language files

## Files you must NOT touch

- The e-mail verification

## What to do

1. Test: ask, read the code from the log, verify. Then five wrong guesses and the right one.
2. Repair the store, the log line and the hint.

## Acceptance

- The first test verifies the number. In the second the right code is refused.
- After a second request the first code is refused.
- `grep -rn 123456` finds nothing in the sources.
- `npm run check` exits 0. Deploy step: `all`, the owner's.

## Outcome (2026-12-22)

- `storePhoneVerificationCode` ends the person's open codes and returns the new one; the route logs it with the last
  three digits of the number, as a line standing in for the SMS.
- `verifyPhoneCode` compares with the newest open code. The statement that reads the hash also counts the guess, and
  takes a code only while it has had fewer than five. A sixth guess gets the answer of an expired code.
- The hint says the code is in the server's log (Romanian, the one locale with these texts). The code field's
  placeholder is `000000`.
- The `grep` of the acceptance still finds three sample values that contain those digits and are not the code: the
  company number on the contact page, and phone numbers in `seed-dev-mock.ts` and `listings/routes.test.ts`.
- Checks: the auth tests and `check:fast`.
- Deploy, the owner's: from vps-deploy, `node cli.ts piataro all`.
