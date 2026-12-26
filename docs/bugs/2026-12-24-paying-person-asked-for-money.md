---
summary: A person with a running term sees the PowerPoint price box when the read of their plan gets lost.
status: open
---

# A person with a running term is asked to pay when the read of their plan gets lost

## What happens

A person with a running term opens the Export tab while the connection drops for a moment. The tab shows "Keep editing
in PowerPoint" with both prices. They expect their PowerPoint button, or a line that says the read failed
and a way to try again. A refused second term protects them from paying for the term twice
(`create-checkout`, `already_subscribed`); the 3-credit pack would go through.

**To see it:** sign in with a running term, block requests to `/rest/v1/users` in the browser's developer tools, open
the Export tab. The price box appears.

TESTED 2026-12-24 with a scratch test of `EditableExportButtons` (one term holder, two reads of the plan): a read that
arrives gives the export buttons, a read that gets lost gives the price box.

## Attempts

### Attempt 1

- **Hypothesis:** `usePlan` turns a failed read into the answer for "no plan": `derive(null)` gives `hasActiveTerm:
  false`, `credits: 0`, and `loading` becomes `false`.
- **Method:** the scratch test above, with the row's error set and with it empty.
- **Result:** confirmed: `lost: asks for money`, `read: exports`.
- **Fixed:** still open for the PowerPoint price box. Glow up's save window and price line read the new field
  `usePlan().hasFailed` and offer to try again.

**One way there on a good connection:** a sign-in server that needs more than 5 seconds for an answer. Supabase's
sign-in library then takes its lock away from the request that is waiting, and the read of the plan ends with an error.
MEASURED 2026-12-24 on `8d4531b` in Chromium with `/auth/v1/user` answered after 7 seconds: 5 locks taken away and 4
errors thrown within 16 seconds of opening the editor; with an answer at once: 0 and 0.

## Cause

`apps/web/src/hooks/usePlan.ts`: until 2026-12-24 a failed read looked like the answer "free plan", so every screen
took the person for one on the free plan.

**Same cause elsewhere:** `grep -rn "usePlan()" apps/web/src` on 2026-12-24. The Export tab
(`poster/sidebar/EditableExportButtons.tsx`) offers both products. The pricing page (`components/PricingSection.tsx`)
leaves out "your term is running". The profile (`profile/SubscriptionPanel.tsx`) shows the free plan. The page for
leaving the editor (`hooks/useLeaveGuard.ts`) takes a signed-in person for a guest when the read of the session itself
fails.

## Fix

Waits for a yes from the owner. The field is there: where `plan.hasFailed` is true and earlier reads leave the plan open,
show "Something went wrong" with "Try again" (`plan.refresh`) in place of the prices.

## Still open

The four screens above.

## Lesson

A failed read is its own answer: a screen that sells something needs to tell "you have no plan" from "your plan could
not be read".
