---
summary: Right after a payment the prices could show again and a second purchase went through; now every place says the purchase is on its way until it is in the account.
status: fixed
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

| Bought | The save window says, before | after | Checkouts opened, before | after | In the account at the end, before | after |
| --- | --- | --- | --- | --- | --- | --- |
| the pack | both prices | on its way | 2 | 1 | 6 credits, two packs paid | 3 credits |
| the term | both prices | on its way | 2 | 1 | a term, two payments | a term, one payment |

## Attempts

### Attempt 1

- **Hypothesis:** the browser learns of a purchase from the billing columns alone, and nothing remembers that somebody
  has just come back from a successful checkout.
- **Method:** the "before" columns above, and reading every place that sells (INSPECTED).
- **Result:** confirmed. Five places sell: the save window, the PowerPoint box in the Export tab, the pricing page in
  English and French, and `/auth?plan=…`, which goes straight on to a checkout.
- **Fixed:** still open.

### Attempt 2

- **Hypothesis:** a note of what was in the account when somebody left for Stripe is enough to tell "on its way" from
  "arrived", in every tab and for both products.
- **Method:** leaving for Stripe notes the term and the credits; the page after the purchase marks the note as paid;
  every place that sells asks for it. Then the "after" columns, once with the pack and once with the term.
- **Result:** confirmed, MEASURED: 19 checks held for each product. Within 3.4 seconds of the payment the page after
  the purchase, the pricing page in a second tab, `/auth?plan=pack`, the Export tab and the save window all said the
  line and left it at one checkout. The open save window offered the save by itself 3.0 seconds after the pack was in
  the account, and 2.9 seconds after the term. Four older walks around it (a late purchase, one that arrives while the
  window is open, buying twice, turning back at Stripe) held their 43 checks.
- **Fixed:** yes.

## Cause

`apps/web/src/hooks/usePlan.ts` knew the billing columns and nothing else, so for as long as Stripe's message was out,
somebody who had paid looked the same as somebody who had bought nothing.

**Same cause elsewhere:** all five places read their answer from `usePlan`, so the repair sits there. The hidden features
that sell reviews keep their own flow. For the term, the API refuses a second one as soon as the first is known
(`already_subscribed`).

## Fix

- `apps/web/src/data/purchase.ts` keeps one note in `localStorage`, `postr.purchase`: what was in the account before the
  checkout, and when the payment went through. It counts for one hour. Turning back at Stripe removes it.
- `apps/web/src/hooks/purchaseFollower.ts` reads the account while a paid note is there: one reader per page, every 3
  seconds at first, more rarely with time, and only while the tab is in front. The purchase has arrived when the account
  holds more credits than before, or a term that was missing before.
- `usePlan` has the answer as `purchaseOnItsWay`, and the five places show "Your purchase is on its way. It shows here as
  soon as Stripe confirms the payment." in place of the prices.
- Each checkout now reads the account right before it opens, the PowerPoint box and `/auth?plan=…` included.
- Both cookies pages list the note.

**Guarded by:** `the save window says so, sells nothing, and offers the save by itself once it is there` and the 33 other
tests of `apps/web/src/__tests__/purchaseOnItsWay.test.tsx`. They enter at a price's button and come back through the
page after the purchase. 24 of them fail on the code before this change; the other ten make sure that everything stays
for sale when nothing is on its way. Also `apps/web/src/hooks/__tests__/usePlan.test.ts` and
`apps/web/src/glowup/__tests__/GlowUpPanel.test.tsx`. Each of 39 planted breaks is noticed by a test. All 1,621 tests
around the change pass.

## Still open

- A browser that stores nothing shows the prices as before, with the older safeguards: one more look at the account
  after 2.5 seconds, and one right before each checkout.
- Somebody with credits who spends as many as a pack holds while the pack is on its way reads the line for up to an
  hour (INSPECTED).
- The note belongs to the browser: somebody who signs in to another account before the purchase has arrived reads the
  line there too, for an hour at most (INSPECTED).
- Stripe can hand the page after the purchase the number of its checkout session. With it, the API could add the
  purchase to the account at once.

## Lesson

A payment has three states: open, paid and on its way, and arrived. An app that knows only the last one sells twice.
