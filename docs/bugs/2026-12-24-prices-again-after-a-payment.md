---
summary: Right after a payment the prices can show again, and a second purchase goes through.
status: open
---

# The prices show again while a payment is still on its way

## What happens

Somebody pays for the term or the pack and is back on their poster before Stripe's message has reached Postr. They click
Save PDF. The save window shows both prices again, and "Get the pack" opens a second checkout. They expect a line that
says their purchase is on its way. The message usually arrives within a second or two, so this takes a slow minute at
Stripe or at the API.

**To see it:** hold back the `checkout.session.completed` event for 25 seconds, pay, click "Back to your poster" on the
page after the purchase, then click Save PDF.

MEASURED 2026-12-24 in Chromium, with a local Supabase database and a pretend Stripe that sends its event after 25
seconds:

| Bought | The save window says | Checkouts opened by a second click | In the account at the end |
| --- | --- | --- | --- |
| the pack | both prices | 2 | 6 credits, two packs paid |
| the term | both prices | 2 | a term, two payments |

## Attempts

### Attempt 1

- **Hypothesis:** the browser learns of a purchase from the billing columns alone, and nothing remembers that somebody
  has just come back from a successful checkout.
- **Method:** the two rows above. Then a trial in a private copy: the page after a purchase notes the time in
  `sessionStorage`, and for two minutes the window shows a line in place of the prices and reads the plan every 3
  seconds.
- **Result:** confirmed by reading `usePlan.ts` and `BillingResult.tsx` (INSPECTED); measuring the trial is still open.
- **Fixed:** still open.

## Cause

`apps/web/src/pages/BillingResult.tsx` offers the way back at once, reads the plan once more after 2.5 seconds, and
passes nothing on. `apps/web/src/glowup/save/useCheckout.ts` reads plan and unlock right before each checkout, which
catches every purchase whose message has arrived.

**Same cause elsewhere:** the PowerPoint box in the Export tab and the pricing page (INSPECTED). Both were there before
Glow up. For the term, the API refuses a second one as soon as the first is known (`already_subscribed`).

## Fix

Proposed: the trial above, in all three places. It needs a new sentence, such as "Your purchase is on its way. It shows
here as soon as Stripe confirms the payment.", so it waits for a yes.

## Still open

The fix.
