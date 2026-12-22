# Task 73: The password tests hash cheaply

**Depends on:** none.

**Builder:** Sonnet: one test file.

**Before you start:** run `brief-board guide`.

Filed 2026-12-22 by the second, deeper improvements sweep over the estate's repos. The code was read again before
filing. Line numbers are from that day.

## Context

The test of the wrong password limit takes a fraction of the processor time it takes today, so `npm run check` is
faster and doesn't fail on a busy computer.

`backend/app/src/features/auth/attempt-limit.test.ts` sends hundreds of wrong passwords, and the server checks each
one against a hash of full strength. On a busy laptop the file took about 130 seconds, with several of its tests close
to vitest's limit of 5 seconds each. Measured on 2026-12-22 on a copy: 65 seconds and 86 seconds of processor time.
With a cheap hash for the test's person it took 33 and 10, and all 23 tests passed.

An argon2 hash carries its own cost, so the check of a cheap hash is cheap with no change to the server.

## Decisions

All settled. None is open.

- **Only the test's own hash gets cheap:** `memoryCost: 1024, timeCost: 2, parallelism: 1`, from a small helper in
  `backend/app/src/testing/`.
- **The server's `hashPassword` stays as it is**, with no setting that could weaken it by mistake.
- **No limit of the runner is raised.**

## Files you OWN

- `backend/app/src/features/auth/attempt-limit.test.ts`, one helper in `backend/app/src/testing/`

## Files you must NOT touch

- `backend/app/src/lib/tokens.ts`, the rest of the product code

## What to do

1. Time the file with `time npx vitest run`, and note the `user` line.
2. Add the helper and use it for the person the test inserts.

## Acceptance

- All 23 tests pass, and the `user` time is less than a quarter of what it was.
- `git diff` shows no product code. `npm run check` exits 0. Nothing to deploy.

## Outcome (2026-12-22)

- `backend/app/src/testing/cheap-hash.ts` hashes with `memoryCost: 1024, timeCost: 2, parallelism: 1`;
  `attempt-limit.test.ts` uses it for the person it inserts. No product code changed.
- `lib/tokens.test.ts` also checks that `hashPassword` still hashes at `m=65536,t=3,p=4`. It failed once against a
  cheaper setting.
- Processor time (`user`) of the file: 95 s before; 16 s after, with `tokens.test.ts` in the same run.
- The full `npm run check` did not exit 0 on the build day: 62 backend tests in other files passed their 5 second limit
  at a load of about 38. Run alone, all passed but one seed test, which passed with a longer limit.
- Later the same day: after a password change that works, the test puts the cheap hash back, because the change stores a
  full-strength one and one test still passed its limit on it. The file then takes 10 s of processor time, and
  `npm run check` exits 0.
