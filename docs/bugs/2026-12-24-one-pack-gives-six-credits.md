---
summary: One paid export pack gives 6 credits when Stripe delivers its event twice at the same moment.
status: open
---

# One export pack can give 6 credits in place of 3

## What happens

Somebody buys one pack for CA$9.99. Stripe sends the event `checkout.session.completed` twice, and both copies reach the
API at the same moment. The account gets 6 credits; 3 are expected. Stripe says that it may deliver an event more than
once. How often two copies meet like this in production is unknown.

**To see it:** with the API and a local database running, send the same signed `checkout.session.completed` event of a
paid pack twice at once to `POST /billing/webhook`, then read `users.export_credits`.

MEASURED 2026-12-24 on a local Supabase database with a pretend Stripe, a new account in every round:

| The same event | Credits in 10 rounds |
| --- | --- |
| twice at the same moment | 6 in 10 of 10 |
| the second after the first has been answered | 3 in 10 of 10 |

## Attempts

### Attempt 1

- **Hypothesis:** the API looks up whether the session was fulfilled, grants the credits, and records the session as
  the last step. Two copies that look before either has recorded both grant.
- **Method:** the two rows of the table above; the second one is the control.
- **Result:** confirmed.
- **Fixed:** still open. It was found while Glow up was being built, and it was there before.

## Cause

`apps/api/src/billing.ts`, `fulfillCheckout`: `sessionAlreadyFulfilled` → `grant_export_credits` →
`markSessionFulfilled` are three separate requests to the database.

**Same cause elsewhere:** `review_pack`, a product that is hidden today, takes the same three steps. The term writes the
same values again, so a second copy changes nothing. `unlock_glow_up` does its reading and writing in one transaction
behind a lock on the buyer's row.

## Fix

Proposed: one database function that inserts the session and grants the credits only when the insert was the first one.
The unique key on `billing_fulfilled_sessions.session_id` is there already. It needs a migration, so it waits for a yes.

## Still open

The fix, and a check of production for sessions that granted twice.
