---
summary: One paid export pack gave 6 credits when Stripe delivered its event twice at the same moment; the three steps are one database transaction now.
status: fixed
---

# One export pack could give 6 credits in place of 3

## What happens

Somebody buys one pack for CA$9.99. Stripe sends the event `checkout.session.completed` twice, and both copies reach the
API at the same moment. The account got 6 credits; 3 are expected. Stripe says that it may deliver an event more than
once. How often two copies meet like this in production is unknown.

**To see it:** with the API and a local database running, send the same signed `checkout.session.completed` event of a
paid pack twice at once to `POST /billing/webhook`, then read `users.export_credits`.

MEASURED 2026-12-24 on a local Supabase database with the real API and a pretend Stripe, a new account in every round:

| The same event | Before: credits in 10 rounds | After |
| --- | --- | --- |
| a pack, twice at the same moment | 6 in 10 of 10 | 3 in 10 of 10 |
| a pack, the second after the first was answered | 3 in 10 of 10 | 3 in 10 of 10 |
| a review pack, twice at the same moment | 6 in 10 of 10 | 3 in 10 of 10 |
| a review pack, one after the other | 3 in 10 of 10 | 3 in 10 of 10 |

## Attempts

### Attempt 1

- **Hypothesis:** the API looks up whether the session was fulfilled, grants the credits, and records the session as
  the last step. Two copies that look before either has recorded both grant.
- **Method:** the first two rows of the table; the second one is the control.
- **Result:** confirmed.
- **Fixed:** still open. It was found while Glow up was being built, and it was there before.

### Attempt 2

- **Hypothesis:** the three steps in one transaction, with the session's primary key as the gate, give the credits once.
  A second case has the same cause: the credits are granted, recording the session fails, Stripe tries again.
- **Method:** the table again on the changed code, and `billing.pack.test.ts` on the old and the changed code.
- **Result:** confirmed. The old code gave 6 credits in the second case too (TESTED); the changed code gives 3 in both.
- **Fixed:** yes.

## Cause

`apps/api/src/billing.ts`, `fulfillCheckout`: `sessionAlreadyFulfilled` → `grant_export_credits` →
`markSessionFulfilled` were three separate requests to the database.

**Same cause elsewhere:** `review_pack`, a product that is hidden today, took the same three steps and is fixed with it.
The term writes the same values again, so a second copy changes nothing. `unlock_glow_up` does its reading and writing in
one transaction behind a lock on the buyer's row. A refund is put on record and applied in two requests as well
(`billing/refundLedger.ts`); the database function `record_refund` does both in one since the same day.

## Fix

The database function `fulfill_pack` (`supabase/migrations/20261224200000_fulfill_pack.sql`) writes the session down,
grants the credits and stores the customer id in one transaction. The primary key of `billing_fulfilled_sessions` lets
one copy through. A step that fails takes the others back, so Stripe's next try grants. The API calls it once
(`apps/api/src/billing/packFulfillment.ts`).

The migration only adds a function, so it goes to the database before the API that calls it.

**Guarded by:** `apps/api/src/__tests__/billing.pack.test.ts`, which enters at the webhook: 4 of its 12 tests are red on
the old code (6 credits) and green now. `supabase/tests/fulfill_pack_test.sql` (17 assertions) and
`rpc_definitions_test.sql` hold the function. Each of 5 small breaks in the API and 6 in the function was noticed.

## Still open

- Two copies at the same moment against a real database are measured by hand; the database tests have one connection.
- A pack whose buyer deletes the account before Stripe's event arrives ends in an error that Stripe repeats for some
  days, as before (INSPECTED).
- Production, MEASURED 2026-12-24 with a count: every account holds at most the credits it bought.

## Lesson

A look-up, a grant and a mark that says "done" belong in one transaction; the mark goes first, behind a unique key.
