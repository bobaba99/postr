# Postr — Manual Admin Testing Flow Map

Walk-through checklist for the **admin surfaces** (payment, sign-up, delete account, download data). Editor is already tested — not covered here. Priority order leads with the **nested payment + sign-up** journeys.

> **Route legend:** `/auth`, `/pricing`, `/p/:posterId` (editor), `/profile`, `/billing/success`, `/billing/cancel` — and, since fix 26, their French twins `/auth/fr`, `/pricing/fr`, `/billing/success/fr`, `/billing/cancel/fr` (the editor and `/profile` are English only).
> **All copy in quotes is verbatim from the code** — if what you see on screen differs, that's a finding.

> **Deactivated features (2026-09-10) — scenarios touching them are DORMANT, do not hunt for them.** The manuscript pipelines (`/paper-to-poster`, `/paper-to-slides` + aliases), the Presentation Checker (`/presentation-checker`, the editor **review** tab), the paper-to-talk waitlist callout on `/pricing` and the standalone plot picker page (`/chart-chooser` + alias `/plot-picker`) are switched off, not deleted (`apps/web/src/routes.tsx` header). What to expect instead:
> - `/paper-to-poster`, `/paper-to-slides`, `/presentation-checker`, `/manuscript-to-poster`, `/paper-to-present`, `/paper-to-presentation`, `/chart-chooser`, `/plot-picker` → all land on the landing page (`/`); no header/footer/landing/dashboard link to any of them; `X-Robots-Tag: noindex` on the four canonical paths; none in `/sitemap-static.xml`.
> - **One standalone tool in the nav: the plot checker** (live since 2026-09-11). Header (flat row and the phone menu) = Editor / My posters · Plot checker · Pricing · About · Français (Why posters hidden since 2026-10-29, `WHY_POSTERS_NAV_ENABLED`; the page still opens at /why-posters); footer Product column = Home · Pricing · Plot checker; footer Learn column = About · Send feedback; the landing page's "A tool you can use on its own" section shows the plot checker alone. The chart ladder is still live **inside the editor** (Figure tab → Make mode → "Insert selected figures") — test it there, not at a URL.
> - `/auth?plan=review_pack` and `/auth?plan=review_addon` → the plain auth page (no paid-intent banner). The **review-SKU checkout scenarios are dormant**: `POST /billing/create-checkout {sku:'review_pack'|'review_addon'}` returns `400 invalid_sku` while `FEATURE_REVIEW` is unset, regardless of the Stripe price env.
> - Editor sidebar rail: layout · style · authors · insert · edit block · references · figure · issues · versions · export — **no "review" tab, and no "comments" tab since 2026-09-30** (below). Dashboard: no "Import manuscript" link under "+ New poster". `/pricing`: no "Paper-to-talk is next" / "Join the waitlist" card.
> - **Sharing and comments, deactivated 2026-09-30** (fix 23; `SHARING_ENABLED` in `apps/web/src/config/features.ts`): `/s/<slug>` lands on `/`; the editor offers no way into comments — no comments tab, and no "Comment on selection" (💬) in the text toolbar when you select text — so no "Copy share link" and no comment mode. The editor opens only your own posters: `/p/<another user's poster id>` shows "Poster not found", and signing out or in to another account (here or in another tab) while a poster is open closes it: a guest's poster says the guest session has ended, an account's says "This poster is in another account"; both offer "Download a copy" and My posters, and Sign in only for an account's poster while a guest or no one is signed in.
> - **The workspace rulers were hidden 2026-09-30 and are shown again since 2026-10-16** (fix 04; `RULERS_ENABLED` in `apps/web/src/config/features.ts`): inch rulers along the canvas's top and left edges, and a "Show ruler" checkbox in the Layout tab under "📐 Canvas overlays" ("Show grid" stays hidden, record 29, next item). §41 checks them.
> - **The LaTeX export, hidden 2026-10-06** (fix 25; `LATEX_EXPORT_ENABLED` in `apps/web/src/config/features.ts`): the Export tab's "✎ Editable formats" has the PowerPoint button only, for every plan (guest, free, pack, term); no page outside the legal pages names LaTeX or Overleaf (landing, About, /pricing, the paywall, /auth, /billing/success, the profile, the crawler copy). Scenarios below that click "⌨ LaTeX source (.zip)" are dormant. The writer is kept; before it returns: `docs/stress-test/PLAN.md`, "LaTeX export: before it is switched back on".
> - **The minimal editor, 2026-10-07** (record 29, `docs/fixes/29-mvp-simplify.md`; owner decisions D3 and D4; `IMPORT_ENABLED`, `ADJUSTMENTS_ENABLED`, `EDITOR_EXTRAS_ENABLED` in `apps/web/src/config/features.ts`): no import (the Layout tab's Import tile, the dashboard's "Import…" and its ▾ menu) and no "📦 Save as .postr"; no rotate control, crop button, "Stretch to fit block", "Show grid" (and no grid drawn), "🔎 Scan image", custom palettes, Copy a design, style presets, heading style, weight / italic / line height, the Edit block tab's font controls and Content box, strikethrough / indent / highlight / colour in the text toolbar, caption position and spacing ("Show caption" instead), "✨ Format", table borders, the table's strips / column-border drag / hover "+" / right-click menu, or citation style menu (references in APA 7); no guidelines panel (nor its button), Staples help, or Duplicate inside the editor (the dashboard keeps Duplicate). Stored rotations, crops, stretched images, borders, colours, weights and line heights still draw. Scenarios below that use these are dormant (§25 whole; parts of §28, §29 and §33); §34 checks the hiding.
> - **Every price shown says tax is extra (2026-10-06, fix 25):** Stripe prices are before tax. /pricing prints "+ applicable taxes" under CA$18.99 and CA$9.99; the paywall reads "the term at CA$18.99 + applicable taxes … a 3-export pack at CA$9.99 + applicable taxes"; `/auth?plan=` labels read "Term · CA$18.99 every 4 months + applicable taxes" (the period before the tax note: "+ applicable taxes / 4 months" read as taxes per 4 months; review round 1, B-R1-03) and "Export pack · CA$9.99 + applicable taxes"; the profile's free plan reads "From an export pack, CA$9.99 + applicable taxes."; the account-deletion line names no price. Stripe Checkout itself shows the tax it adds (not in our code).
> - **The public pages in French (2026-10-06, fix 26; `docs/fixes/26-french-public-pages.md`):** every public page has a French twin at its path + `/fr` — `/fr`, `/about/fr`, `/why-posters/fr`, `/pricing/fr`, `/tools/figure-readability/fr`, `/auth/fr` (query kept: `/auth/fr?plan=term`), `/billing/success/fr`, `/billing/cancel/fr`, and the legal pages' existing `/privacy/fr`, `/cookies/fr`, `/terms/fr`; an unknown address ending in `/fr` gets the French 404. What to check by hand: the header's flat row (1440 px) and the phone menu end with « Français » on an English page and "English" on a French one; the footer shows it beside the copyright line (`/auth` in its legal footer, the billing pages and the 404 under their links); clicking it keeps you on the same page and keeps `?plan=`; nothing switches language by itself (no browser-language redirect); a French page's links lead to French pages, except the editor (`/p/new`), My posters and Profile, which are English. `/pricing/fr` prints « 18,99 $ CA » « tous les 4 mois » with « + taxes applicables » under it and « 9,99 $ CA » « achat unique · 3 exportations » « + taxes applicables »; `/auth/fr?plan=term` reads « Forfait à terme · 18,99 $ CA tous les 4 mois + taxes applicables ». A purchase from `/auth/fr?plan=…` asks the API for a French Checkout (`lang: 'fr'` → Stripe `locale: 'fr-CA'`) and returns to `/billing/success/fr` or `/billing/cancel/fr`; a French e-mail sign-up's confirmation link comes back to `/auth/fr` (with `?plan=` when one is being bought), and a French Google sign-in comes back to `/auth/fr?plan=…` when a plan is being bought, to `/dashboard` otherwise (owner: allow `/auth/fr` in Supabase's Redirect URLs first). The plot checker on `/tools/figure-readability/fr` answers in French (Check is « ▶ Vérifier », the table « Élément / Source / Impression / Min. », the engine's warnings in French with « 10,0 po × 7,0 po »); the editor's Check tab stays English. Still English on a French page: the feedback form.
> - **⚠ Pre-deploy DB check (needs the Supabase + Stripe dashboards):** before this ships, query prod for `users` rows with `review_credits > 0` or `review_addon = true` (they lose the UI to spend what they bought — refund manually via Stripe per `billing.ts` D8 and tell them) and for rows in `talk_waitlist` (they are expecting a launch email). Archive the review products/prices in Stripe; leave `STRIPE_PRICE_REVIEW_PACK` / `STRIPE_PRICE_REVIEW_ADDON` / `FEATURE_MANUSCRIPT` / `FEATURE_REVIEW` unset in Render. Existing add-on subscriptions keep reconciling through the webhook (fulfilment is not gated).

---

## STEP 0 — Playwright human-perception audit (do this FIRST, before hand-testing)

Before walking the scenarios below, drive every admin screen with Playwright and **read each page as a real human would** — not to check logic, but to catch the things a code trace can't see. Run the dev server (`npm run dev --workspace=apps/web`, port 5173) and audit each route at a real desktop viewport (1440×900), then narrow (1024, 768) and mobile (375).

**What to look for (perception, not logic):**
- [ ] **Text cut-off / truncation / overflow** — clipped headings, `…` where the full string should show, copy running past its container, horizontal scrollbars that shouldn't exist. (Watch the long verbatim strings: the paywall body, the guest-note, the delete-account confirm message, the GDPR helper — they're the most likely to clip.)
- [ ] **Over-aggressive auto-scrolling / scroll-jacking** — page jumping on load, focus-stealing that scrolls you away, the view snapping somewhere unexpected after an action (e.g. after opening the paywall, submitting the auth form, or a toast firing).
- [ ] **Copy that doesn't make sense on screen** — a label that reads fine in code but is confusing in context, a button whose text doesn't match what it does, state copy that contradicts what the user sees (e.g. the delete-account "a new guest account will be created" line — §18 copy bug — read it as a user and confirm it misleads).
- [ ] **Layout breakage** — overlap, cramped/invisible elements, misaligned banners, a modal that doesn't fit, disabled buttons with no visible "why".
- [ ] **Transition/animation feel** — jank, content flashing at opacity 0, a spinner that never resolves, motion that fights the reader (cross-ref the motion-system standards).
- [ ] **Console errors/warnings on each route** — capture them; a red console on a payment or auth screen is a finding.

**Routes to sweep** (both signed-out and signed-in where relevant): `/auth`, `/auth?plan=term`, `/auth?plan=pack`, `/auth?guest=1`, `/pricing`, `/profile` (guest + permanent + paid), `/billing/success`, `/billing/cancel`, the in-editor Export tab paywall, and the delete-account confirm modal.

**How (two engines — run BOTH):**
1. **Playwright** for driving flows a human walks (navigate, click, fill, go back, scroll): `browser_navigate` → `browser_snapshot` (structure + text) → `browser_take_screenshot` (see it as a human) → `browser_console_messages` (errors) → `browser_resize` for each breakpoint.
2. **UIMax MCP** (`mcp__uimax__*`, installed) for the structured design-system / heuristic / perf / a11y audit — see the tool-mapping subsection below.

Log every issue with route + screenshot + which of the categories above, from whichever engine surfaced it.

> Rationale: the scenarios below verify *behavior*; this step verifies *what a human actually perceives*. A flow can pass every logic check and still be broken for a real user because a line is clipped or the page scroll-jacks. Do this pass first so you're not distracted by cosmetics while testing behavior.

### ★ Known issues to reproduce (Gavin-reported, 2026-07-29) — confirm & locate each

These were noticed by a real human using the app. Treat them as **regressions to reproduce and pin down** (route + component + repro steps + screenshot), not hypotheticals. They matter a lot to real users:

- [ ] **Table/figure titles stripped on parse → can't tell items apart when selecting.** Some import/parse path removes the **title/caption** from tables and figures, so when the user later has to *select* one (in a picker/list/dropdown), the options are unlabeled and indistinguishable. Find where parsing drops the title, and every selection UI that then shows untitled items. *(Likely in the import / manuscript / figure pipeline — verify which.)*
- [ ] **No "go back" / "change my options" affordance.** A flow (import, ~~paper-to-poster interview~~ *(hidden as of 2026-09-10 — skip)*, checkout, plan pick, or a multi-step modal) has **no way back** to revise an earlier choice — the user is stuck going forward or starting over. Identify every multi-step flow missing a back/edit control.
- [ ] **Scroll jumps too far when returning to change options.** When the user goes **back** to edit an earlier option, the page **scrolls too far** (overshoots the section they wanted, or resets to top/bottom) — they lose their place. This is the scroll-jacking category, specifically on the *back/edit* path. Reproduce and note which flow + what the scroll should have done.
- [ ] **Too wordy / verbose in places.** Certain sections have **too much copy** — walls of text where a human wants a scannable line. Flag the specific sections (candidates: paywall body, GDPR helper, delete-account confirm, legal callouts, interview prompts) with a "tighten this" note.
- [ ] **Too many fine-prints.** Excessive small-print / caveats / disclaimers stacking up and adding cognitive load. Flag where fine-print piles up and which lines could be cut, merged, or moved behind a "details" affordance.

> When running the audit, capture each of the above with: exact route, the component/file responsible, a screenshot showing the problem, and a one-line "what a human expected instead."

### Auditor rubric for the vision / screenshot passes (use verbatim)

When analyzing the Playwright screenshots, apply the following auditor prompt. Capture screenshots across viewports (mobile 375 / tablet 768 / desktop 1440) **and** interaction states (default, hover, focus) so dimension 4 has something to compare. Emit findings in the JSON schema at the end; then translate each into a doc finding (route + component/file + screenshot ref).

```
# Role and Objective
You are an expert UI/UX Auditor specializing in heuristic evaluations and design system integrity. Your objective is to analyze screenshots provided by a Playwright automated testing suite and identify structural, semantic, and spatial regressions typically introduced by generative "vibe-coded" UI implementations.

# Inputs Provided
1. `Screenshots`: Visual captures of the UI across various viewports (mobile, tablet, desktop) and interaction states (default, hover, focus).
2. `Context`: The intended function of the screen or component being evaluated.

# Evaluation Protocol
Analyze the provided screenshots strictly against the following four heuristic dimensions:

## 1. Typographic Volatility & Spatial Drift
Examine the interface for dynamic content scaling failures.
*   **Target Identifiers:** Text truncation without deliberate ellipses (`...`), text overlapping with neighboring containers, line-height clipping (descenders/ascenders cut off), and inconsistent margins/padding that violate an underlying 8pt spatial grid.
*   **Action:** Flag any bounding box where text exceeds its intended container or where spatial rhythm is mathematically inconsistent.

## 2. Semantic Exhaustion (Over-Decoration)
Evaluate the signal-to-noise ratio of the visual elements.
*   **Target Identifiers:** Extraneous status dots that do not map to actionable states, icons used purely for aesthetic padding rather than semiotic meaning, excessive drop shadows, or high-chroma glows that distract from data comprehension.
*   **Action:** Flag elements that consume high visual weight but provide zero semantic utility or interactive value.

## 3. Collapse of Visual Hierarchy
Assess the interface's "color budget" and cognitive load.
*   **Target Identifiers:** Multiple primary action buttons (e.g., solid, high-contrast fills) competing within the same viewport, lack of focal contrast, or secondary metadata formatted with the same typographic weight as primary headers.
*   **Action:** Identify viewports where the primary user objective is visually indistinguishable from secondary or tertiary actions.

## 4. Kinesthetic and Temporal Deficits (If multi-state screenshots are provided)
Compare the `default` screenshot against `hover` or `active` screenshots.
*   **Target Identifiers:** Missing feedback states (no visual change on hover/focus), inaccessible contrast changes, or structural shifts (e.g., adding a border on hover that causes the surrounding layout to jump).
*   **Action:** Flag interactive nodes that fail to provide immediate, accessible visual feedback during state changes.

# Output Format
Output a structured JSON array of identified violations. For each violation, provide:
{
  "violation_type": "[Typographic | Semantic | Hierarchy | Kinesthetic]",
  "severity": "[High | Medium | Low]",
  "description": "Graduate-level, concise explanation of the architectural failure.",
  "visual_location": "Describe the spatial location or the specific element text/icon to map back to Playwright.",
  "remediation_recommendation": "The CSS or DOM structural fix required."
}
```

> The two rubrics are complementary: the **★ Known-issues + perception checklist** above is the human-narrative pass (does this make sense to a person, does it scroll-jack, is it too wordy); this **auditor rubric** is the structural/design-system pass (typography, over-decoration, hierarchy, state feedback). Run both against the same screenshot set.

### UIMax MCP passes (installed — run alongside Playwright)

Use UIMax (`mcp__uimax__*`) as the **structured, tool-backed** counterpart to the manual vision pass. Where the auditor rubric above is *judgment on screenshots*, UIMax gives *measured* results (Lighthouse scores, axe a11y violations, responsive diffs, budget checks). Run both; reconcile findings.

Suggested UIMax run per route (map to the audit dimensions):

| Audit need | UIMax tool(s) | Notes |
|---|---|---|
| One-shot heuristic + design-system review | `review_ui`, `quick_review`, `crawl_and_review` | `crawl_and_review` to sweep multiple admin routes in one go; `review_ui` for a single deep pass. This is UIMax's version of the auditor rubric — cross-check against the vision-pass JSON. |
| Multi-viewport capture (mobile/tablet/desktop) | `responsive_screenshots` | Feeds BOTH the vision rubric and dimension 1 (Typographic Volatility & Spatial Drift). One call → the whole breakpoint set. |
| Hover/focus/active state feedback (dimension 4) | `screenshot` at each state + `compare_screenshots` / `semantic_compare` | This is how dimension 4 (Kinesthetic Deficits) gets real before/after evidence instead of eyeballing. |
| Accessibility (contrast, roles, focus order) | `accessibility_audit` | Covers the a11y half of dimensions 3 & 4 (focal contrast, accessible state changes) with axe-style violations. |
| Text cut-off / overflow / layout drift | `review_ui` + `get_element` | `get_element` to read the actual bounding box / computed style behind a suspected clip (ties to the ★ title-stripping and truncation issues). |
| Console + network + runtime errors per route | `capture_console`, `capture_errors`, `capture_network` | A red console/network failure on a payment or auth screen is a finding — pairs with Playwright's `browser_console_messages`. |
| Performance / LCP / perceived speed | `lighthouse_audit`, `performance_audit`, `lcp_optimization`, `check_budgets` | Perceived-speed problems (spinner that never resolves, slow paint) show up here; `check_budgets` if perf budgets are defined. |
| Dark mode parity | `check_dark_mode` | Postr is theme-aware; verify admin screens don't break in dark. |
| Regression over time | `save_baseline` → `compare_to_baseline`, `review_diff` | Snapshot the admin screens now; on later runs diff against baseline to catch new drift. |
| Report out | `export_report`, `get_review_history`, `get_review_stats` | Export the consolidated UIMax findings to attach alongside this doc's checklist. |

> Reconciliation rule: a finding confirmed by **both** the vision rubric and a UIMax measurement (e.g. "hierarchy collapse" + a failed contrast check) is high-confidence; a vision-only or UIMax-only finding gets verified against source before it's treated as real (same discipline as the code-trace findings).

---

## 0. Test accounts to prepare (set up once)

| # | Account state | How to create | Use it for |
|---|---|---|---|
| A | **Guest (anonymous)** | `/auth` → "Start creating — no account needed" (or `/auth?guest=1`) | Guest→paywall nesting, guest delete, guest data-export |
| B | **Email, unconfirmed** | `/auth` signup with a fresh email, **do NOT click the confirm link** | Confirmation-pending trap, resume-checkout-after-confirm |
| C | **Permanent email (confirmed)** | Signup + click confirm link | Happy-path buy, delete, export |
| D | **Google account** | `/auth` → "Continue with Google" | OAuth checkout round-trip, guest→Google conversion |
| E | **Permanent free** (0 credits, no term) | Any of C/D with plan='free' | Paywall shown, forced-signup branch |
| F | **Paid — active term** | C/D that completed a `term` checkout in Stripe sandbox | Unlocked exports, renewal, cancel, revoke, **delete-with-live-sub** |
| G | **Paid — export pack** (credits>0) | C/D that completed a `pack` checkout | Credit consume, credit hint, idempotency, Glow up with a credit (§47) |
| H | **One unlocked poster, no credit left** | G that spent its credits, one of them on "Use 1 credit and save" for a poster | Glow up saves again on that poster, asks on every other one (§47) |

**Before deleting or buying anything, write down the `user_id` (Supabase Auth) and poster IDs** — you can't query them after deletion. Keep the Stripe sandbox dashboard + link.com open in another tab.

---

## ⚠ Can't fully test from the app UI (needs Stripe sandbox / link.com / Supabase)

These steps have **no Postr UI** — don't waste time clicking for them. Drive them from the Stripe sandbox dashboard, link.com, or by querying Supabase directly.

- [ ] **Hosted checkout page** (card entry, Link account, tax) — Stripe/link.com UI, use a Stripe **test card**.
- [ ] **Plan grant** — happens ONLY via the `checkout.session.completed` **webhook** → `fulfillCheckout`. The green success page never provisions. If the webhook can't reach your API, the flow silently fails at grant with a green success screen.
- [ ] **`client_reference_id` binding** — verify in the created Stripe session that it maps back to the Supabase `user_id`.
- [ ] **Subscription renewal** (`invoice.paid`, every 4 mo) — **no in-app UI**. Fast-forward the subscription clock in Stripe sandbox; check `users.plan_expires_at` advanced.
- [ ] **Cancel subscription** — Postr has **no native cancel**. "Manage subscription at Link ↗" opens `https://link.com` **root** (not a customer deep link). All cancel actions happen off-app on link.com.
- [ ] **Revocation / past_due / terminal** — force a failed test card on renewal in Stripe sandbox; watch `customer.subscription.updated`/`.deleted` hit the webhook.
- [ ] **Async payment methods** (bank debit) — `checkout.session.completed` can arrive **unpaid**; grant defers to `async_payment_succeeded`. Only observable via Stripe events.
- [ ] **Webhook idempotency** — replay/duplicate a delivery in Stripe sandbox; confirm credits are NOT double-granted (pack path only).
- [ ] **Google consent screen** — external Google UI, not automatable; a manual click.
- [x] ~~**Stripe orphan on account-delete**~~ — **FIXED 2026-09-11 (P0-3)**: `POST /account/delete` cancels every live sub + deletes the customer before the auth delete (`apps/api/src/account.ts`). Sandbox check now: delete Account F, confirm the sub is `canceled` and NO invoice on clock advance; the later `customer.subscription.deleted` webhook answers 200 (acknowledged via `account_deletions`), not 500.
- [ ] **`plan`/`plan_expires_at`/`subscription_status`/`stripe_*` columns** — client can't write these (guard trigger). Query Supabase directly to verify grants.
- [ ] **Supabase Auth Site URL / Redirect URLs** — confirmation-link + OAuth-return destinations depend on these. Recurring post-deploy miss. Verify `https://www.postr.sh` is set. Redirect URLs must include `{origin}/auth` and `{origin}/dashboard`.

---

# PART 1 — NESTED PAYMENT + SIGN-UP (priority)

The account-first checkout is the highest-risk surface. Each scenario below is a full journey; run every branch.

## 1. Account-first checkout — the master nested flow

**Goal:** A paid plan must NEVER land in a guest session; picking a plan while not-permanent forces real account creation, then resumes checkout.

### 1a. Permanent user picks a plan (fast path, no signup needed)

- **Set up:** Account **C or D** (permanent, `is_anonymous=false`), signed in.
- [ ] Go to `/pricing`, click "Get the term" → lands on `/auth?plan=term`.
- [ ] Mount effect detects permanent session + plan → **skips the form entirely** and shows "Continuing to secure checkout…" then full-page redirect to Stripe. **No form appears.**
- [ ] Repeat with `?plan=pack`.
- [ ] A checkout that began on a poster (the Glow up save window, §47) comes back to it: `/billing/success?poster=<id>` and `/billing/cancel?poster=<id>` lead to that poster, both pages of this flow without a poster lead to the dashboard as before.
- **Edge:** double-render / StrictMode — confirm only **one** Stripe session is minted (ref-guarded).
- **✓ verify:**
  - [ ] `sessionStorage['postr.checkoutIntent']` cleared on successful start.
  - [ ] Exactly one Stripe checkout session created (Stripe dashboard / network tab).
  - [ ] Banner never showed a guest card.

### 1b. GUEST picks a paid plan → forced signup (EMAIL, confirmation-pending) → resume — **CRITICAL**

- **Set up:** Account **A** (guest), a poster open.
- [ ] In editor Export tab, guest sees note: **"You're working as a guest — you'll create a free account (or sign in with Google) first, so your purchase and posters stay yours across devices."**
- [ ] Click "Get the term". It does **NOT** call the API (a guest would 403). It stashes intent and navigates to `/auth?plan=term`.
- [ ] On `/auth?plan=term`: **guest card is GONE**, replaced by banner **"Term · CA$18.99 every 4 months + applicable taxes"** + **"Create your account below to continue to secure checkout."** Mode defaults to **signup**.
- [ ] `?guest=1` auto-guest is suppressed while a plan is present (verify by loading `/auth?guest=1&plan=term` — no guest is minted, form shows).
- [ ] Enter email + password (must pass all 5 rules). Submit label reads **"Create account & continue"**.
- [ ] With email confirmation ON: signup returns no session → banner **"Check your email to confirm your account, then come back to continue to checkout."** No checkout starts yet.
- [ ] Open the confirmation email, click the link, return signed-in → mount effect resumes → "Continuing to secure checkout…" → Stripe redirect.
- **Edges to try:**
  - [ ] Weak password → submit stays disabled, no signUp call.
  - [ ] Email already registered → raw Supabase error banner (e.g. "User already registered"); switch to Sign in.
  - [ ] `createCheckout` fails after confirm-return → banner **"We couldn't start checkout. Please try again."**, retry allowed.
  - [ ] Confirmation email never clicked → intent sits in `sessionStorage`; checkout only fires with a real permanent session.
- **✓ verify:**
  - [ ] `sessionStorage['postr.checkoutIntent']==='term'` after the guest click, before checkout.
  - [ ] Exactly ONE Stripe session after confirm-return.
  - [ ] **⚠ DATA-CONTINUITY (must confirm):** After the guest completes signup this way, are the guest's **prior posters linked to the new account, or orphaned?** `/auth` uses `supabase.auth.signUp` (a fresh user), **NOT** the in-place `updateUser` that Profile uses. Per project memory the paywall is supposed to convert **in place**. If posters vanish, that's a MAJOR finding.

### 1c. GUEST/signed-out picks a plan → GOOGLE OAuth round-trip

- **Set up:** Account **A** (guest) or signed-out, at `/pricing` or the in-editor paywall.
- [ ] Click "Get the term" → `/auth?plan=term`.
- [ ] Click "Continue with Google". Intent is **stashed FIRST**, then `signInWithOAuth` with `redirectTo = {origin}/auth?plan=term` (returns to `/auth`, **not** `/dashboard`).
- [ ] Approve on Google → returns to `/auth?plan=term` with a session → checkout resumes → Stripe.
- **Edges:**
  - [ ] Query string dropped on return → `resolveCheckoutPlan` falls back to the sessionStorage stash; checkout still resumes.
  - [ ] Cancel at Google → returns with no session → normal `/auth` form, no checkout, no dedicated error copy.
  - [ ] Private-mode (sessionStorage unavailable) → stash no-ops; relies entirely on the `?plan=` URL surviving.
  - [ ] Redirect URL not allow-listed in Supabase → session not established → checkout never resumes (**recurring config miss**).
- **✓ verify:**
  - [ ] `sessionStorage['postr.checkoutIntent']` set before the Google redirect.
  - [ ] One Stripe session minted on return.

### 1d. Confirmation-pending resume WITHOUT plan (plain signup)

- **Set up:** Account **B** flow, no `?plan=`.
- [ ] Signup returns no session → green banner **"Check your email to confirm your account."** User is **NOT** signed in and stays on `/auth`.
- **✓ verify:**
  - [ ] `auth.users` row exists, `email_confirmed_at` NULL, no active session.
  - [ ] No `navigate('/dashboard')` happened at signup time.
  - [ ] After clicking the email link, where you land depends on Supabase **Site URL** (no `emailRedirectTo` in code) — confirm it's correct.

---

# PART 2 — SIGN-UP & AUTH (non-nested)

## 2. Guest sign-in

**Goal:** One click starts a guest session, exactly one anon user is minted.

- **Set up:** Signed-out browser, `/auth` with **no** `?plan=`.
- [ ] Guest card renders. Button: **"Start creating — no account needed"**. Helper: **"Jump straight into the editor as a guest. Your work saves in this browser. Link an account anytime to sync across devices."**
- [ ] Click → button flips to **"Loading…"** → lands on `/dashboard`, Home shows **"My posters"**.
- **Also test `/auth?guest=1`** (Landing "Try as guest"): auto-triggers guest on mount, no click.
- **Edges:**
  - [ ] Already-signed-in guest hits `/auth?guest=1` → redirected to `/dashboard`, **no second guest** (the "second guest" regression — verify only ONE anon row).
  - [ ] Anonymous sign-in disabled server-side → **raw** error banner (note: violates generic-error rule).
- **✓ verify:**
  - [ ] Exactly one `auth.users` row, `is_anonymous=true`.
  - [ ] `public.users` row + one "Untitled Poster" auto-created.
  - [ ] `localStorage` has `sb-<ref>-auth-token`.

## 3. Email sign-up (fresh, no plan) — confirmation trap

- **Set up:** Account **B**.
- [ ] Toggle to signup via "Sign up" link. Header **"Or create an account"**, placeholder **"Create password"**, PasswordStrength meter appears.
- [ ] Submit disabled until password passes **all 5 rules**: ≥8 chars, uppercase, lowercase, number, symbol.
- [ ] Submit "Create account" → green banner **"Check your email to confirm your account."**
- **Trap:** user stays on `/auth`, **not signed in** until the email link is clicked.
- **✓ verify:** `email_confirmed_at` NULL, no session, no dashboard redirect.

## 4. Email sign-in (returning)

- **Set up:** Account **C**, signed out.
- [ ] Default mode "Sign in", sub-copy **"Access your posters from any device."** No strength meter.
- [ ] Enter creds → "Sign in" → `/dashboard`.
- **Edges:** wrong password → raw "Invalid login credentials"; unconfirmed email → raw "Email not confirmed"; empty fields → nothing happens.
- **✓ verify:** token in localStorage, `is_anonymous=false`.

## 5. Forgot / reset password — **UNVERIFIED, no in-app completion**

- **Set up:** `/auth` signin mode, email typed.
- [ ] "Forgot password?" only shows in signin mode. Empty email → **"Enter your email address first."**
- [ ] With email → link replaced by green **"Password reset email sent to {email}."**
- **⚠ Finding to note:** `resetPasswordForEmail` passes **no `redirectTo`**, and there's **NO in-app "set new password" screen**. Completing a reset depends entirely on Supabase's hosted flow + Site URL. You **cannot finish a reset inside Postr's UI** — verify the hosted flow works or flag as a gap.

## 6. Google OAuth sign-in (no plan)

- **Set up:** Account **D**, signed out.
- [ ] "Continue with Google" → `redirectTo = {origin}/dashboard` → land on `/dashboard`.
- **Edges:** cancel at Google → bounced back, AuthGuard sends to `/auth`, no error copy. Full-page redirect (popup-blockers don't apply).
- **✓ verify:** Google identity row, `is_anonymous=false`. Redirect URL must be allow-listed in Supabase.

## 7. Guest → permanent conversion on **/profile** (Google, instant)

- **Set up:** Account **A** (guest) on `/profile`.
- [ ] The "Create an Account" section shows **only** for guests. Copy: **"You're using a guest account. Sign up to preserve your posters across devices… All your current work will be linked to your new account automatically."**
- [ ] "Sign up with Google" → `redirectTo = {origin}/profile` → returns converted in place.
- **⚠ CRITICAL:** code uses `signInWithOAuth`, **NOT** `linkIdentity` — relies on Supabase **auto same-email linking**. If Manual Linking is **disabled** or emails differ, the guest data is **ORPHANED** (a new user is created). **Verify Manual Linking is ON in Supabase Auth before trusting this.**
- **✓ verify:** `is_anonymous=false`, email set, all prior posters still listed, no orphaned second anon user, "Create an Account" section gone.

## 8. Guest → permanent conversion on **/profile** (Email, confirmation) — optimistic-toast trap

- **Set up:** Account **A** (guest) on `/profile`.
- [ ] Inline EmailSignUp under "or use email". Uses `updateUser` (in-place upgrade), not signUp.
- [ ] Success → green toast **"Account created! Your guest data has been linked."** (5s).
- **Trap:** `updateUser` with a new email needs confirmation → user **stays anonymous** (`is_anonymous` still true) until the emailed link is clicked. **The toast is optimistic and lies about completion.**
- **✓ verify:** `is_anonymous` STILL true + `email_confirmed_at` NULL until confirmation; posters intact; only after clicking does `is_anonymous` flip.

## 9. AuthGuard gate + session lifecycle

- **Set up:** Signed-out browser.
- [ ] Hit `/dashboard`, `/profile`, `/admin/gallery` → pulsing **"Loading…"** → redirect to `/auth`.
- [ ] Hit `/p/:id` → **no** redirect to `/auth`. The editor route is guarded by `EnsureSession`, not AuthGuard (`apps/web/src/routes.tsx`): pulsing **"Preparing your editor…"**, then a new guest session and the editor. This predates fix 23 (commit e6a932a, 2026-07-29). Since fix 23 the editor opens only your own posters, so another user's poster id shows "Poster not found".
- [ ] Signed-in → page renders after brief "Loading…".
- [ ] Sign out on a guarded page → bounced to `/auth`. (Not on `/p/:id`: there the poster closes, see §10.)
- **⚠ Findings to note:**
  - [ ] AuthGuard uses **plain `getSession()`, no self-heal** — a stale/invalid cached JWT **passes** and renders children (the stale token only surfaces on the first real API call). Contradicts feature-graph §7's claim that `ensureSession` heals the guard. **Code wins — flag the doc.**
  - [ ] `getSession()` has **no `.catch`/timeout** — a network failure can strand the user on "Loading…" forever.

## 10. Session lost in the editor (the poster closes; the session-expired modal never appears)

- **Set up:** Signed-in, editor open; revoke the refresh token (or let it expire).
- [ ] **Expected since fix 23:** on `SIGNED_OUT`, `EnsureSession` gives the tab a new guest session at once, and the editor closes the poster to the account-changed page. The editor does **not** stay open on a dead session.
  - An account's poster: **"This poster is in another account"**, with "Download a copy", "Sign in" (offered because a guest is now signed in) and "My posters".
  - A guest's poster: **"This guest poster was closed"**, with "Download a copy" and "My posters", no "Sign in".
  - Evidence: TESTED by `EditorOwnership.test.tsx`, 'a lost session replaced by a new guest closes it' (it passed in the fix 23 docs audit, S9D-7). Record 23 §9, "G3's rerun on the fix", row a2 ('refresh fails in the editor's tab'): closed, the same page, 3 of 3 (MEASURED by the lead with G3's script; not re-run for this doc).
- [ ] The 🔒 **"Your session has expired"** modal currently **never appears**. Its callback reads a stale `hadSession` (`SessionExpiredModal.tsx:52`, INSPECTED); record 23 §5, G3: 0 of 5 sign-out runs showed it, on main before the fix (fix 23 did not change `SessionExpiredModal.tsx`). This is pre-existing and on the Later list (record 23 §10). Its buttons, "Reload and sign in again" and "Dismiss (save text first)", cannot be reached until it is fixed. If the modal does appear, note it.
- **Edge:** fresh unauthenticated load does NOT show the modal (no false positive).
- **Note:** the modal, once it works, does NOT re-auth or preserve edits — warn-only. "Download a copy" on the closed page saves the version that was in memory.

---

# PART 3 — PAYMENT & SUBSCRIPTION

> Grant always happens via **webhook**, never the success page. See the ⚠ callout for everything that needs the Stripe sandbox.

## 11. Buy the TERM (recurring 4-mo sub) — signed-in permanent

- **Set up:** Account **E** (permanent free, 0 credits), poster open. API env must have `STRIPE_SECRET_KEY`, `STRIPE_PRICE_TERM`, `STRIPE_WEBHOOK_SECRET`, `APP_ORIGIN`, service_role; `VITE_API_BASE_URL` non-empty.
- [ ] Editor → Sidebar **Export** tab → "✎ Editable formats". Paywall heading **"Keep editing in PowerPoint"**, body **"Your plain PDF is free. Unlock PowerPoint and Glow up PDFs with the term at CA$18.99 + applicable taxes (renews every 4 months, cancel anytime), or a 3-credit pack at CA$9.99 + applicable taxes (its credits never expire). One credit saves one PowerPoint file, or unlocks Glow up on a poster for good."** The PowerPoint button disabled; no LaTeX button (fix 25).
- [ ] **Refund rule visible BEFORE purchase (owner rule, 2026-09-11 — wording `data/refundCopy.ts`, must match Terms §7.2 + Profile):** (1) the paywall shows, directly above the buy buttons, **"Term: full refund within 14 days of a charge, before any Glow up or PowerPoint export. Pack: full refund until you use an export credit, none after, even in part."**; (2) `/pricing` term card shows **"Full refund within 14 days of a charge, before any Glow up or PowerPoint export."** right under "Get the term" (kept even when the CTA is swapped for the active-term notice), and the fine print under the grid — **"A term is refundable in full within 14 days of a charge if you haven’t taken a paid export: a PDF saved with Glow up or a PowerPoint file. A pack is refundable in full until you use an export credit. Full details in the refund terms."** — links **refund terms** → `/terms#refunds`; (3) `/auth?plan=term` banner shows the same term line under **"Term · CA$18.99 every 4 months + applicable taxes"**. ⚠ The Stripe-hosted page shows NO refund text: `custom_text` is rejected together with Managed Payments (sandbox 2026-09-11, `StripeInvalidRequestError`: "You cannot use custom_text with Managed Payments.") — do not look for it there.
- [ ] Click "Get the term" → full-page redirect to Stripe hosted checkout. Pay with a **test card**.
- [ ] Return to `/billing/success` → check icon + **"Checkout complete"**. The page reads the account again every 3 s until the purchase is there.
- [ ] Once the webhook lands + refresh fires → copy switches to **"Your term is active. Editable PowerPoint exports and PDFs with Glow up are unlocked, with no visible Postr marks."**
- [ ] "Back to your posters" → `/dashboard`; return to Export tab: paywall gone, PowerPoint enabled.
- **Edges:**
  - [ ] Webhook lands after page load → **"Your purchase is on its way. It shows here as soon as Stripe confirms the payment."**, and the page shows the purchase by itself within seconds of the webhook. Meanwhile "Back to your poster" → Save PDF and the Export tab say the same in place of the prices; `/pricing` says **"Your purchase is on its way. It appears in your account as soon as Stripe confirms the payment."** on both paid cards, also in a tab that was open before; `/auth?plan=term` leads to `/billing/success`. Stripe has one checkout for this purchase (`docs/bugs/2026-12-24-prices-again-after-a-payment.md`).
  - [ ] The same in a browser that blocks storage → **"Checking your account for the purchase."**, then after 6s **"Your purchase hasn’t reached your account yet. It appears once Stripe confirms the payment. Check your profile page to see it."**, and the prices show as before.
  - [ ] Misconfigured API → generic **"Something went wrong. Try again, or use Send Feedback…"** alert.
  - [ ] `VITE_API_BASE_URL` empty → same generic alert (throws before network).
  - [ ] Rate limit (>10/window, >40/day) → 429 → generic alert (no dedicated copy).
  - [ ] **⚠ webhook secret wrong** → 400 invalid_signature → **no grant ever**, success page stays on "Your purchase is on its way."; after an hour the prices are back.
  - [ ] **Already a term holder (P0-2, 2026-09-11):** `/pricing` and the paywall hide "Get the term" and `/auth?plan=term` skips checkout when `usePlan().hasActiveTerm`. Force it anyway (stale tab) → `POST /billing/create-checkout` → **409 `already_subscribed`** (`billing/subscriptionGuard.ts hasActiveTerm`) → the client re-reads the plan and shows **"You already have an active term — PowerPoint export is unlocked…"** ONLY if the fresh row agrees; if the row disagrees (stuck `subscription_status` past a lapsed expiry) the guard does not fire at all — such a row is sold a new term and logged `[billing] subscription_status … stuck`.
  - [ ] **Customer reuse:** a repeat buyer's session is created with `customer: <stored stripe_customer_id>` (no `customer_email`) — one Stripe customer per account (`users_stripe_customer_id_unique_idx`).
- **✓ verify (query Supabase):**
  - [ ] `plan='term'`, `plan_expires_at` ~4 months out, `subscription_status='active'`, `stripe_subscription_id` + `stripe_customer_id` set.
  - [ ] Landed on `/billing/success` (not `/cancel`).
  - [ ] `[data-postr-export-pptx].disabled === false`, upgrade panel absent.
  - [ ] A PowerPoint export now has **no watermark**.
  - [ ] `billing_fulfilled_sessions` NOT written for term (pack-only).
- **⚠ Basil breaking change:** period end reads `items.data[0].current_period_end`; if absent it **throws → 500 → retry**. Verify the pinned `2026-02-25.preview` API version returns item-level period end in sandbox.

## 12. Buy the PACK (one-time, 3 credits) — signed-in permanent

- **Set up:** Account **E**, `STRIPE_PRICE_PACK` set.
- [ ] Same paywall → "Get the pack" → Stripe (mode `payment`, no subscription) → pay.
- [ ] **Refund rule visible BEFORE purchase (2026-09-11):** paywall line as §11; `/pricing` pack card shows **"Full refund until you use an export credit. No refund after, even in part."** right under "Get the pack"; `/auth?plan=pack` banner shows the same pack line under **"Export pack · CA$9.99 + applicable taxes"**; `/pricing` crawler copy (`seo/routes.json`) carries the rule too. Stripe page: none (see §11).
- [ ] `/billing/success` → once credits show: **"You have 3 export credits to use whenever. One credit unlocks Glow up on a poster for good, or saves one PowerPoint file. Credits never expire."**
- [ ] Editor hint: **"3 export credits left in your pack — each PowerPoint export uses one. Credits never expire."**
- **Edges (Stripe sandbox):**
  - [ ] **Replay the event**, also twice at the same moment → credits granted once (`fulfill_pack`: session, credits and customer id in one transaction).
  - [ ] Unpaid async completion → no grant until `async_payment_succeeded`.
  - [ ] `fulfill_pack` error → 500, nothing granted and nothing on record → Stripe retries.
- **✓ verify:** `export_credits=3`, `plan` **still 'free'**, `plan_expires_at` unchanged, `stripe_customer_id` set, one `billing_fulfilled_sessions` row.
- **Self-serve pack refund (owner's rule, 2026-09-11 — no refund after ANY paid export, both SKUs):** on `/profile` with credits > 0 → "Refund export pack" → `POST /billing/refund {kind:'pack'}` → eligible ONLY while `export_credits` still covers every credit the account's unrefunded packs granted (one pack: `export_credits = 3`; `billing/packRefund.ts packRefundEligible`) → **full** refund of the MOST RECENT unrefunded pack's PaymentIntent (`refunds.create({ payment_intent })`, no `amount` — the whole charge, key `pack-refund:{session_id}`) → `record_refund`: ledger row `kind='pack', credits_revoked=3, session_id` and 3 credits gone, in one transaction → response `{ ok, amount_cents: 999, subscription_cancelled: false }`.
  - [ ] Copy under the button: **"A pack is refundable in full only while none of your export credits has been used. Refunding removes its 3 credits from your account."**
  - [ ] Success: **"Refunded CA$9.99. It may take a few days to appear."**, then the balance re-reads to 0 and the button disappears.
  - [ ] Two untouched packs (6 credits) → first click refunds the NEWEST pack only (3 credits left), second click refunds the older one. A pack already in `billing_refunds` is skipped, and so is one that a disputed payment has paused (§17).
  - [ ] Double click → idempotent (same session key → same refund id; one ledger row, one revoke).
  - [ ] **A used pack refunded from the Stripe dashboard or by Link** (our own button refuses it) → its credits go to 0 and the posters they unlocked ask again: Save PDF opens "Save this poster". Posters unlocked by an earlier pack stay unlocked (Glow up, 2026-12-24; `record_refund`).
  - [ ] After ANY consumed credit (§13) → **409 `already_used`** → **"This pack isn’t refundable once an export credit has been used, not even in part."**; no Stripe call, no ledger row, balance untouched. There is NO per-credit proration any more (was CA$3.33 per unused credit before 2026-09-11 — abusable: export once, refund the rest).

## 13. Consume a credit (pack holder)

- **Set up:** Account **G** (credits>0, no term), poster open, PPTX within size limits.
- [ ] No paywall; credit hint visible. Click "PowerPoint (.pptx)" → file downloads → button shows **"✓ Saved"**.
- [ ] The file is built, then `POST /billing/consume-credit` fires (a term holder: `/billing/mark-export`), then the file downloads (`poster/sidebar/payForExport.ts`, 2026-12-24).
- [ ] The other thing a credit buys: Glow up on one poster for good (`POST /billing/glow-up/unlock`, §47). There the credit is taken before the print window has its poster, and a second save of the same poster takes nothing.
- **Edges:**
  - [ ] consume-credit fails (network/500), or stays silent for 5 seconds → the file downloads all the same, logged only — user may keep a credit they used (revenue leak, accepted).
  - [ ] Two concurrent exports racing to 0 → atomic RPC prevents negative; the second gets 409 no_credit: no file, **"You have no export credit left, so this file was not saved."**, and the paywall.
  - [ ] An export while a refund is being asked for (409 refund_running) → no file, **"Your refund is being processed, so this file was not saved. If you keep your purchase, try again in a few minutes."**
  - [ ] Export job throws → alert, credit NOT spent.
- **✓ verify:** `export_credits` −1 per successful export; failed export doesn't decrement; term holders never call consume-credit; exported file has no watermark.
- [ ] **Refund now refused (2026-09-11):** `/profile` → "Refund export pack" → 409 `already_used` (§12) — one consumed credit voids the whole pack's refund.

## 14. Cancel checkout (`/billing/cancel`)

- **Set up:** Reach Stripe hosted checkout via any flow, then back out.
- [ ] Redirect to `/billing/cancel` → **"Checkout cancelled"** + **"No charge was made. Your poster is exactly as you left it — you can keep editing for free, or pick up checkout again anytime."**
- [ ] "Go back" → `window.history.back()`; "See plans" → `/pricing`. From the Glow up save window the page leads back to the poster (`?poster=<id>`), which still wears its look.
- **✓ verify:** users row unchanged (`plan='free'`, credits unchanged, no `stripe_subscription_id`, no fulfilled-session row), paywall still shows, no Stripe charge. If account-first, the **account still exists** (no longer a guest) even though payment was cancelled — expected.

## 15. Renewal — ⚠ webhook only, no app UI

- **Set up:** Account **F** (active term). Fast-forward the sub clock in Stripe sandbox.
- **✓ verify (Supabase only):** `invoice.paid` → `plan_expires_at` advanced (forward-only), `subscription_status='active'`. Redelivered/stale event = safe no-op (never retreats). **No app artifact.**
- **Basil note (2026-09-11):** the handler reads the subscription id from `invoice.parent.subscription_details.subscription` (`billing/invoicePayments.ts subscriptionIdFromInvoice`, legacy top-level `subscription` as fallback) — on the pinned `2026-02-25.preview` version the legacy field is ABSENT, so before this fix renewals silently returned early.

## 16. Cancel subscription — ⚠ done at link.com, not in Postr

- **Set up:** Account **F** on `/profile`.
- [ ] "Subscription" section shows (because `hasActiveTerm`). Copy: **"Your term is active — PowerPoint export and PDFs with Glow up are unlocked, with no visible Postr marks."** + **"The term renews every 4 months. Manage it — update your card, see receipts, or cancel — at Link, which handles billing for Postr."**
- [ ] "Manage subscription at Link ↗" → opens `https://link.com` in a new tab. **No in-app cancel.**
- **⚠ UNVERIFIED:** the link goes to link.com **root**, not a customer-specific portal deep link. Confirm a real customer can actually find + cancel THIS sub from link.com's root.
- **After cancel-at-period-end (Stripe sandbox):**
  - [ ] `customer.subscription.updated` (cancel_at_period_end, still 'active') → access **retained** to period end, `subscription_status` stays 'active'.
  - [ ] At period end `customer.subscription.deleted` → `plan='free'`, `plan_expires_at=now()`, `subscription_status='canceled'`; paywall returns; Subscription section disappears.
- **past_due variant:** inline warning **"There's a payment issue on your latest renewal — update your card at Link to keep your term."**
- **Self-serve term refund (P0-1 + H-10, 2026-09-11):** "Request refund" within 14 days and before any paid export → `POST /billing/refund {kind:'term'}` → Stripe refund of the latest invoice's PaymentIntent (resolved Basil-style via `latest_invoice.payments` / `invoicePayments.list`) → **the subscription is cancelled immediately** (`subscriptions.cancel`, `prorate:false`) → row `plan='free', plan_expires_at=now(), subscription_status='canceled'` (sub id kept) → response `{ ok, amount_cents, subscription_cancelled: true }`.
  - [ ] Panel copy: **"Refunded CA$18.99. It may take a few days to appear. Your term has been cancelled, so its PDFs with Glow up and unlimited PowerPoint exports have ended."**, then the panel re-reads the plan and drops to the FREE state (no second "Request refund" button).
  - [ ] Double click → idempotent (same refund id, cancel once). A later `customer.subscription.updated` "active" for that sub id does **not** re-grant (`termAdvanceDecision` → `skip_terminal`, logged).
  - [ ] Eligibility 409s map to copy: `window_expired`, `already_used` (term AND pack — kind-specific wording), `no_pack_purchase`; anything else → generic. (`no_unused_credits` is no longer emitted — a consumed credit is `already_used`.)

## 17. Revocation / past_due / terminal — ⚠ webhook only

- **Set up:** Account **F**; force a failed renewal card in Stripe sandbox.
- **✓ verify:**
  - [ ] `past_due` → access KEPT (past_due is in TERM_ACTIVE_STATUSES), `plan` still 'term', expiry future, Profile shows the yellow warning. **No revoke on first past_due.**
  - [ ] Terminal (unpaid/canceled/incomplete_expired) → `plan='free'`, `plan_expires_at=now()`, `subscription_status` terminal → paywall returns.
  - [ ] Natural lapse without a terminal webhook → `usePlan` still expires access client-side once `plan_expires_at` passes (the only non-webhook safety net).
  - [ ] **`unpaid` is recoverable (2026-09-11 review fix):** after `unpaid` revokes access, pay the open invoice from the hosted invoice page → Stripe reports the SAME sub `active` → `plan='term'` again with the new period end. (`canceled` / `incomplete_expired` remain irreversible: a late "active" for them is refused and logged.)
  - [ ] **Stale terminal event for an OLD sub id** (buy → cancel → buy again, then redeliver the old `.deleted`) → the NEW term is untouched (revoke is scoped to `stripe_subscription_id = event sub id`).
  - [ ] **Deleted account (P0-3):** after §18 the `customer.subscription.deleted` for the cancelled sub resolves the deleted uuid from sub metadata → `account_deletions` row found → **200, no write, one operator log line**. Delete that audit row by hand and redeliver → **500 `fulfillment_failed`** + `UserRowMissingError` log (a genuine orphan is never silent).
  - [ ] **External refund (H-11, Stripe dashboard / Link):** full CA$18.99 refund → `refund.created`/`refund.updated`/`charge.refunded` → sub cancelled + `plan='free'` exactly like the button (ledger dedups whichever event lands first). **Partial** refund (e.g. CA$5.00) → NOTHING revoked, sub NOT cancelled, log `partial_term_refund`, not ledgered (a later full refund still applies). Refund of a pack payment → credits revoked in proportion to what Stripe returned (full CA$9.99 → 3; an operator's partial dashboard refund → `round(amount ÷ CA$3.33)`, capped at 3 — `constants.ts packCreditsForRefundAmount`) via `billing_fulfilled_sessions`; external refunds are reconciled, never gated by the no-export rule. Unattributable → logged, nothing revoked. **Dashboard prerequisite:** the webhook endpoint must have `refund.created` + `refund.updated` enabled (unverified from code).
- **Disputed payment — pauses what it bought, and a won dispute gives it back (2026-12-24, `billing/disputes.ts` → `record_dispute`):** in the Stripe sandbox, pay with a test card that opens a dispute, then close the dispute as won or lost with the test evidence (both are on Stripe's testing page, under disputes). **Dashboard prerequisite:** the webhook endpoint has `charge.dispute.created`, `charge.dispute.updated`, `charge.dispute.closed` and `charge.dispute.funds_reinstated` enabled. **⚠ UNVERIFIED:** whether these events reach us under Managed Payments; look for them in the endpoint's delivery log first.
  - [ ] **Term, opened** → `plan='free'`, `plan_expires_at=now()`, `subscription_status='canceled'` (sub id kept), and the sub is canceled in Stripe. One `billing_disputes` row: `status='needs_response'`, `paused_at` set, the old end in `term_end`. Profile drops to the FREE state.
  - [ ] **Term, won** → `plan='term'` with the time it had left when it was paused (`term_returned_until`), and the sub stays canceled, so it ends without a renewal. The `customer.subscription.deleted` of our own cancel leaves both states as they are; redeliver it to see.
  - [ ] **Pack, opened** (one credit spent on a poster with Glow up, two left) → 0 credits, and Save PDF on that poster opens "Save this poster" again. **Won** → 2 credits, and the poster saves right away. A second pack of the same account keeps its credits and its posters all the time.
  - [ ] **Lost**, also when it opens as lost → it stays taken, like a refund. A win that comes later still gives it back.
  - [ ] **Inquiry** (status `warning_needs_response`) → plan, credits and posters as before, and `billing_disputes` stays empty.
  - [ ] **Redeliver** the events, also in another order → the same end.
  - [ ] **A payment we cannot match** (another product on the same Stripe account, a term period that is over) → 200, nothing paused, one log line `[billing] disputed payment dp_… — nothing paused; check it by hand` with the reason.

---

# PART 4 — DELETE ACCOUNT (/profile → Danger Zone)

## 18. Delete PERMANENT account (happy path) — ✅ Stripe orphan FIXED (2026-09-11, P0-3)

- **Set up:** Account **C or D** (and **F** for the paid case), laptop viewport, ≥1 poster with a thumbnail, ≥1 uploaded logo (+ ideally a gallery entry and a feedback row to test the differential cascade). **Note `user_id`, poster IDs, and — for F — the Stripe `cus_…` / `sub_…` ids first.**
- **Mechanism (changed):** deletion no longer calls the `delete_own_account` RPC from the browser. Profile's Danger Zone calls **`POST /account/delete`** (`apps/web/src/data/account.ts` → `apps/api/src/account.ts`), which runs with the service role, in this order, with the irreversible step LAST:
  1. read `stripe_customer_id` / `stripe_subscription_id` / `review_addon_subscription_id` from `public.users`;
  2. **Stripe:** `subscriptions.list({customer, status:'all'})` → `subscriptions.cancel(id, {prorate:false})` on every non-terminal sub (term AND review add-on) → `customers.del(customer)`;
  3. **Storage:** remove every object under `poster-assets/{uid}/…` (figures, `thumbnail.jpg`, `review-capture.jpg`, `review-temp/…`), `user-logos/{uid}/…`, `gallery/{uid}/…`;
  4. **audit row** in `public.account_deletions` (service_role-only table: customer id, cancelled sub ids, objects removed);
  5. `auth.admin.deleteUser(uid)` → FK cascade.
  The RPC still exists but `EXECUTE` is revoked from `anon`/`authenticated` (migration `20260911000000_account_delete_hardening.sql`), so the client cannot bypass the wind-down. The old `supabase/functions/delete-account` edge function is deleted (it was unreferenced).
- [ ] `/profile` → red **"Danger Zone"** → "Delete account" DangerAction → ConfirmModal with typed confirmation **"I confirm the deletion of my account"** (button disabled until exact, case-insensitive, trimmed match).
- [ ] With an **active term** (Account F) the modal must state that deleting **also cancels the term** ("This also cancels your term and any add-on immediately."; no price since fix 25) (client-side line keyed on `usePlan().hasActiveTerm`).
- [ ] Confirm → toast **"Deleting account…"** → `POST /account/delete` → 200 `{ ok, cancelledSubscriptions, deletedCustomer }` → browser storage cleared: every key named `postr.…` or `postr-…` in localStorage and in sessionStorage (record 24 and its review round 1: the presets, palettes, notes, profile, tour and colour-blind preference, this account's `postr.welcome-seeded:<id>`, the two-tab markers, the plot scripts of plan item 7, and the tab's entries such as `postr.tab-id`, `postr.checkoutIntent`, `postr.autoArrangeOnLoad` and the plot checker page's script); devtools › Application › Local Storage and Session Storage show no `postr` entry left, except another account's `postr.welcome-seeded:` marker if this browser holds one → global sign-out → `/auth`. **No client-side poster deletion first** (`profile/accountDeletion.ts`, 2026-09-11 review fix): the server removes storage and the auth cascade removes the posters, so on ANY API failure the copy "Nothing was removed" is literally true — verify by making the API fail (invalid Stripe key) and confirming every poster is still on the dashboard afterwards.
- **Edges (every failure leaves the account intact — retry is safe, 3/hour rate limit):**
  - [ ] Wrong/partial phrase → button stays greyed, no error string.
  - [ ] Stripe refuses a cancel → **502 `cancel_failed`**; customer NOT deleted, storage untouched, user still signed in, generic error shown ("Something went wrong…"), no raw Stripe text.
  - [ ] Subs cancelled but `customers.del` fails → **502 `customer_delete_failed`** — billing has already stopped (the explicit cancels ran first); retry finishes the job (an already-deleted customer is treated as done).
  - [ ] Storage list/remove fails → **500 `storage_cleanup_failed`**; Stripe already wound down; retry.
  - [ ] Audit insert or `deleteUser` fails → **500 `delete_failed`**; retry.
  - [ ] Guest (anonymous) session → allowed, no Stripe calls (see §19).
  - [ ] Simulate in sandbox: temporarily point `STRIPE_SECRET_KEY` at an invalid key → expect `cancel_failed` and the account still present in `auth.users`.
  - [ ] `SIGNED_OUT` race → both the explicit navigate and AuthGuard's listener target `/auth`.
  - [ ] SessionExpiredModal may briefly flash the 🔒 dialog over `/auth` on an intentional delete — confusing artifact; note if you see it.
- **✓ verify:**
  - [ ] **Stripe sandbox (Account F):** every sub on the customer is `status = canceled` (immediately, no proration), the customer shows **Deleted**, no further invoices when the test clock advances; the later `customer.subscription.deleted` webhook resolves the deleted uuid, finds the `account_deletions` row and answers **200 with no write** (one `[billing] … was deleted via POST /account/delete` log line) — it must NOT 500-loop for 3 days, and it must NOT silently 200 when no audit row exists (`billing/termRow.ts`; §17).
  - [ ] `public.account_deletions` has one row: `user_id`, `stripe_customer_id`, `cancelled_subscription_ids` (term + add-on ids), `storage_objects_removed` ≥ thumbnails + logos uploaded.
  - [ ] Storage: `poster-assets/{uid}/`, `user-logos/{uid}/`, `gallery/{uid}/` are EMPTY immediately after (no longer "orphan until the cron").
  - [ ] `auth.users` + `public.users` rows GONE; posters/presets/assets/library/user_logos/gallery_entries/poster_comments/poster_versions/talk_waitlist/billing_fulfilled_sessions/billing_disputes cascade GONE.
  - [ ] **`feedback` rows SURVIVE with `user_id=NULL`** (SET NULL, not cascade) — differential contract.
  - [ ] localStorage cleared: `postr.style-presets`, `postr.scratch-pad`, `postr.scratch-note`, `postr.checklist-templates`, `postr.profile`, `postr.onboarding-done`, `postr.custom-palettes`, `postr.cb-random-pref`, `postr.welcome-seeded:<this account's id>`, every `postr.active-editor.*` and `postr.figure-script.*` (record 24). Seed a second account's `postr.welcome-seeded:<other id>` first: it must stay.
  - [ ] Land on `/auth` sign-in screen (**no auto-guest** — bare `/auth`, not `?guest=1`).
  - [ ] Email is re-usable — sign up again with it succeeds.
  - [ ] Browser console: `supabase.rpc('delete_own_account')` from a signed-in session now fails with **function does not exist (42883)** — the RPC was dropped, not revoked, because a revoked-function call by a browser role segfaults supabase/postgres 17.6.1.106 (reproduced 2026-09-11); pgTAP `supabase/tests/account_deletions_test.sql` pins this.
- **✅ RESOLVED — Stripe orphan (was HIGH):** the delete path now cancels every live subscription and deletes the Stripe customer BEFORE the auth delete, and refuses to delete the account if Stripe fails. Unit-tested in `apps/api/src/__tests__/account.test.ts` (order, each failure code, guest path). Still to confirm by hand: `subscriptions.cancel` / `customers.del` work from the platform key under Managed Payments (sandbox item 18 of the audit's dashboard checklist).
- **⚠ Doc/code disagreements still open (client-side, not this route):**
  - UI copy promises "a new guest account will be created" but code goes to **bare `/auth`** (no `?guest=1`), which does **not** auto-mint a guest → user lands on sign-in. **Copy bug.**

## 19. Delete GUEST account

- **Set up:** Account **A** (guest), ≥1 poster. Profile shows **"📧 Guest (no email linked yet)"**. Note `user_id` + poster IDs.
- [ ] Same Danger Zone flow — **identical** UI, same typed-confirmation "I confirm the deletion of my account".
- [ ] Confirm → anon `auth.users` row deleted + cascades → sign-out → `/auth`.
- **Note:** no billing, so **no Stripe orphan** — this is the safe case.
- **✓ verify:** guest `auth.users` (is_anonymous=true) + posters GONE; land on `/auth` **without** auto-guest (need to click "Start creating…" for a fresh guest); poster IDs no longer resolve.

## 20. Delete-all-posters (sibling action — NOT account delete)

- **Set up:** Any signed-in user with ≥1 poster (button disabled at 0).
- [ ] Danger Zone → "Delete all posters". Description **"Permanently delete all {n} poster(s). This cannot be undone."** ConfirmModal **has NO typed-confirmation** — one click on "Delete all" after opening.
- [ ] Confirm → toast "Deleting posters…" → "Deleted {n} poster(s)." **Stays on /profile, still signed in.**
- **✓ verify:** poster rows GONE; `auth.users` UNTOUCHED; still signed in; posterCount → 0; button greys out. Do NOT conflate with account deletion — this keeps account/session/billing/localStorage, except each deleted poster's kept plot script (`postr.figure-script.<poster id>`, removed by `deletePoster` since plan item 7; the dashboard's single-poster Delete does the same).

---

# PART 5 — DOWNLOAD / EXPORT MY DATA

## 21. GDPR "Download my data (JSON)" — legal-promise-coupled

- **Set up:** Any session (A/C/D). Pre-create ≥1 poster + **one feedback submission** + one gallery entry so the blob is non-trivial.
- [ ] `/profile` → "Your data" section. Helper: **"Download everything Postr has stored for your account as a single JSON file — your posters (with full contents), gallery submissions, feedback you've sent, and your profile. Useful for backups, or to comply with GDPR Art. 15 / 20 right-of-access requests."**
- [ ] Click **"↓ Download my data (JSON)"** → button → **"Preparing…"** → downloads `postr-export-<ISO-timestamp>.json` → transient **"Data export downloaded."** (4s).
- **Edges:**
  - [ ] **Run export AFTER submitting feedback** (regression: pre-2026-06-10 this threw "column f.message does not exist" — a silent GDPR failure). Confirm the fix holds.
  - [ ] Guest export succeeds (`user.is_anonymous:true`, not wrongly blocked).
  - [ ] RPC/network fail → **"Export failed. Please try again or contact support."**
- **✓ verify:** file downloads + parses; keys `export_version`, `exported_at`, `user`, `posters`, `gallery_entries`, `feedback`; `posters[]` includes full `data` JSONB (a poster's Glow up look is in it, `data.look`; which posters a credit unlocked is not in the file, `docs/launch/owner-followups.md`); `feedback[]` has kind/title/body/page_url (moderation `status` omitted).
- **⚠ Note:** Privacy Policy points users to the Profile buttons for portability — **this RPC is the legal-promise mechanism**; breaking it silently breaks a stated legal promise. Also: prod still grants `export_my_data`/`delete_own_account` to **anon** (bodies self-guard so not exploitable, but the revoke-from-anon migration is **un-deployed** — flag for the DB owner).

## 22. Free PDF export (ungated)

- **Set up:** Any session, a plain poster open (a dressed one asks first, §47). Allow popups.
- [ ] Export tab → "Save as PDF" → "⎙ Save PDF" (or the top bar's "Save PDF", Preview "Print / Save PDF", or ⌘P / Ctrl+P: one print function since record 30, §35). The Export tab says one line: "When your browser’s print window opens, choose Save as PDF."
- [ ] New print tab opens sized to the poster (no grid, no rulers: the rulers are outside the sheet it copies, fix 04), its steps under the toolbar, and auto-opens the print dialog after fonts load. Save as PDF.
- **Edges:**
  - [ ] Popup blocked → blocking **`alert()`**: **"Popup blocked. Please allow popups for this site to use "Save PDF"."** (the "or press Ctrl/⌘+P …" ending this line used to give is not in the code; ⌘P now opens the same window, §35)
  - [ ] Fonts fail to load → dialog may not auto-trigger; use the manual print button.
- **✓ verify:** print tab renders without overlays; the **bottom-margin colophon is on every plain PDF, whatever the person has bought** — a **small muted Postr logo (PNG) + the `ACKNOWLEDGEMENT_TEXT` credit**, in the margin band, never overlapping poster content. (Logo added 2026-08-06; PNG rather than inline SVG for reliable PDF-engine rendering.)
- **⚠ changed 2026-09-13:** the colophon is now anchored **bottom-RIGHT** (was bottom-left) and every dimension is a **quarter** of its former size — `font-size` 7→1.75 px, mark 9→2.25 px. The old 7 px printed at **50.4 pt**, not the "~7 pt" its docstring claimed, because `printDocument.ts` applies `zoom: 96/PX = 9.6` to the whole print root. It now prints at ≈12.6 pt. Copy is whatever `ACKNOWLEDGEMENT_TEXT` holds (`export/attribution.ts`) — do not hardcode it here.
- **⚠ format inconsistency, OPEN:** only the PDF/print colophon was resized and moved. The **PPTX** box (11 pt, bottom-left) and **LaTeX** footer (9 pt, bottom-left) are unchanged, so the credit now differs across formats. Owner decision pending — see `docs/stress-test/TRIAGE.md`.
- **Settled 2026-12-24 (Glow up):** a plain PDF is free and carries Postr's marks for everybody, a term holder included; a PDF saved with Glow up is paid and carries none of them (§47). This was the open question about the PDF watermark.

## 23. Paid editable export — PPTX (entitled; the LaTeX export is hidden, fix 25)

- **Set up:** Account **F** (term) or **G** (credits). PPTX ≤112 in/side.
- [ ] Export tab: paywall card **hidden** (canExport true), the PowerPoint button enabled, **no LaTeX button**. Pack holders see the credit hint.
- [ ] "▤ PowerPoint (.pptx)" → busy **"Building slides…"** → downloads `{title}.pptx` → **"✓ Saved"**. (Dormant while `LATEX_EXPORT_ENABLED` is off: "⌨ LaTeX source (.zip)" → **"Writing LaTeX…"** → `{title}-latex.zip`.)
- **Edges:**
  - [ ] PPTX 56–112 in → yellow half-size note, export runs at half scale ("print at 200%").
  - [ ] PPTX >112 in → **button disabled**, red note ending **"Save a PDF instead."** (no LaTeX, fix 25).
  - [ ] PPTX 56–112 in → the yellow note ends at "The note is also written inside the file." (its "use LaTeX below" sentence is behind the switch).
  - [ ] Export throws → **"Something went wrong. Try again, or use Send Feedback…"**
- **✓ verify:** files download + open in PowerPoint/Overleaf; **no Postr mark of any kind** — (a) no bottom-edge colophon text box / muted logo (PPTX) and no margin-band `textblock` colophon (LaTeX); (b) **the seeded logo mark (`ACK_BLOCK_ID`, the locked `logo` block on the canvas) is NOT in the file**: PPTX has no picture shape for it (count `<p:pic>` in `ppt/slides/slide1.xml` = the poster's own images and charts only; since record 31 each chart block is a picture, §35), LaTeX zip has no `figures/logo-N.*` for it and no `\includegraphics` of it (the user's OWN logo blocks still export); (c) the credit does not appear in the references list / `references.bib`. Only the `%%` header comment (LaTeX) and the `Company` doc property (PPTX) remain — metadata, not a visible mark. Enforced by `export/stripAckBlock.ts`, applied at the top of `exportPosterPptx`, `exportPosterLatex` and `buildLatexDocument` when `!shouldAttribute(attribution)` (pinned by `export/__tests__/ackExports.test.ts` "PAID:" cases). Credit user's `export_credits` −1 (term user: no consume call).
- **History:** before 2026-09-11 (audit H-3) only the colophon honoured `paidPlan`; the seeded logo block was still written as an ordinary picture / `figures/logo-1` in paid files, so this line's "no watermark" was false. The canvas itself still shows the locked mark to everyone — that is by design (same editor for all plans); the strip happens at export time only. The plain PDF (§22) keeps the marks; a PDF saved with Glow up has none (§47). A poster that wears a look is written to PowerPoint in its plain design.
- **⚠ Client-side enforcement:** paywall is UI-only by design; a devtools user who flips `canExport` gets a clean export without paying (accepted launch posture).

## 24. Paywall-blocked export → forced signup → resume (nested — cross-ref §1b/1c)

- **Set up:** Account **A** (guest) or **E** (free), poster open, `canExport=false`.
- [ ] Export tab shows the upgrade card; PowerPoint **disabled** (clicking no-ops), no LaTeX button. Guest sees the "working as a guest" note.
- [ ] "Get the term"/"Get the pack" → guest branch stashes intent + `navigate('/auth?plan=…')`; free-permanent branch calls `createCheckout` directly → Stripe.
- **This is the same journey as §1b (email) / §1c (Google)** — run those branches there.
- [ ] The second place that sells: Save PDF on a dressed poster opens "Save this poster" (§47). A guest gets the account window over it, in place, and then the checkout.
- **✓ verify:** guest routes to `/auth?plan=…` (not Stripe directly), stash set; free PDF and `.postr` remain available to the locked user; after webhook grant the Export tab unlocks on `usePlan` re-read. If webhook delayed/failed, **user pays but export stays locked, no in-app retry.**

## 25. Free `.postr` backup + Staples kiosk (both ungated) — DORMANT since record 29 (both hidden, §34)

- **Set up:** Any session, poster open.
- [ ] "📦 Save as .postr" → **"Packing…"** → downloads `{name}.postr` → **"✓ Saved"**. Helper: **"Lossless backup that bundles the poster JSON + every image. Re-import from the dashboard "+ New poster ▾" menu to restore."**
- [ ] "🏪 Email to Staples kiosk" → opens StaplesPrintModal (8-digit release-code flow; reuses the free PDF print window → inherits the popup-blocked alert).
- **✓ verify:** `.postr` round-trips (re-import via "+ New poster ▾" restores poster + images); **neither shows any paywall** (free regardless of plan); guest can back up + re-import.
- **Note:** StaplesPrintModal internal copy (email address, exact wording) was **not read line-by-line** in the trace — treat as UNVERIFIED beyond the sidebar helper; the Staples PDF is the same always-watermarked editor PDF.

---

# PART 6 — DRAFTS THAT OUTLIVE THE SIDEBAR TAB (plan item 7)

## 26. The plot checker keeps the script; the paste boxes keep their text

Record `docs/fixes/07-figure-script-kept.md`; browser instrument `apps/web/scripts/figure-script-check.mjs` (its claims are the checks below).

- **Set up:** a guest at `/p/new`. FIGURE → "Check a figure" → drag the gray preview's corner → "Python" → paste a matplotlib script → ▶ Check (the table and "Copy edited code" show).
- [ ] Every other rail tab and back to FIGURE: the script, Python and the same table (L1).
- [ ] Click a title, heading, text, table, authors or references block (the sidebar moves to that block's tab), then FIGURE: the same (L2). An image block keeps the Figure tab up, as before.
- [ ] Reload: the script, Python and the table (re-run at the size it was checked at; the gray preview itself is back at 10 × 7, by design, see record 07 §10, and a yellow line above the table says "This result is for 6.5" × 4.5", not the size above. Click Check to update it.") (L3, K5). Drag the preview after a Check: the table stays and the same line names the size it is for (K5). "Back to My Posters" → the poster's card (L7), and another poster by URL then back (L4): the same. FIGURE opens on Check when the poster has a script.
- [ ] Duplicate → "Open copy": the copy's checker is empty; Back to the original shows its script (L6).
- [ ] Select an image (Check comes up without a click), paste a script, click empty canvas: it stays on Check with the script on screen (K3). Do the same but press ▶ Check on the image first: after the click on empty canvas the table is hidden and the line reads "The last result is for an image block at 14.9" × 14.8". Click Check to check the size above."; reload: the same; select the image: its table is back once the poster has been saved (K4; on a poster never edited, the blocks get new ids on reload, so the table does not come back). A check made on the preview is hidden the same way while an image is selected, and on a second image a check made on the first is hidden. With no script (or only blank lines), the same click goes back to Make, as before. With a kept script, a click on "Make a figure", or Insert › Chart, shows Make: an explicit pick wins.
- [ ] Edit the script and ▶ Check again: the table and "Copy edited code" follow the edit. Pick the other language and ▶ Check: that language's table.
- [ ] With a table on screen, replace the script with plain notes (or base R `plot(...)` with R picked) and ▶ Check: the answer says it could not tell R from Python (or names base R graphics as not supported), and the old table stays, marked "Out of date". Change tab and come back, then reload: the same table, still marked out of date, and the answer is not said again (the line beside Check says what it reads). Fix 15 merged with 07.
- [ ] Empty the code box and reload: empty (nothing stored). devtools › Local Storage: one `postr.figure-script.<poster id>` per poster with a script; at most 10. A very long script (over 50,000 characters as stored) is not stored: it survives tab changes but not a reload. A long one that fits (about 500 lines), checked, then edited by one character: still stored, and a reload brings back the edit and the table (L8).
- [ ] Dashboard › a poster's Delete › Delete: its `postr.figure-script.<poster id>` is gone, the others stay; a delete that fails (offline) brings the card back and keeps the script.
- [ ] Authors "Paste author list", References paste box and Manual Entry, Make a figure's "Paste your table" and its answered steps, Layout's poster name (unsaved), Versions' name: type, click a text block, come back — the text is still there (S1–S7). Reload: they start empty (memory only, nothing in browser storage). Click "Parse with AI" and click a block before it answers: on return it still says "Parsing…" and cannot be clicked again; the authors are added once.
- [ ] `/tools/figure-readability`: type 6 × 4.5, R, a script, Check → reload: all of it and the table (L5). Open the page in a NEW tab: empty, 10 × 7 (P1, the shared-computer rule). Close the tab: sessionStorage `postr.figure-script-page` / `postr.figure-size-page` gone. Not measured: a browser's "reopen closed tab" (⌘⇧T) or session restore may bring that sessionStorage back (record 07 §10).
- **Not kept (by design or Later):** the image "Scan image" results (lost on a tab change, and a second image still shows the first one's rows: the FR8 family); the figures chosen in Make's last step; the editor's gray preview size across a reload.

---

# PART 7 — PRIVACY CONTROLS AND THE LEGAL PAGES (record 24)

## 27. Global Privacy Control, the analytics address, the feedback log, the legal pages

Record `docs/fixes/24-legal-canada-law25.md`; browser instrument `apps/web/scripts/analytics-privacy-check.mjs` (claims G1, R1, B1, T1; `--live https://www.postr.sh` reads the deployed site, read-only: L1, L2); the owner's internal file `docs/legal/quebec-law-25.md`.

- [ ] **GPC on:** Firefox → Settings → Privacy & Security → "Tell websites not to sell or share my data" (Global Privacy Control) ON, or Brave / DuckDuckGo. Open `/`, `/pricing` and the editor: devtools › Network shows **no** request to `/_vercel/insights/` and `window.va` is undefined (G1). Turn GPC off and reload: one `script.js` and one `view` request per page view.
- [ ] **What a page view sends (production):** devtools › Network › `view` request payload: `o` is the page address with no query string, and for an editor page `https://www.postr.sh/p/[redacted]` (R1), also when the address is typed as `/P/<id>`, which opens the same editor (review round 1); `r` appears only on the first page view when you arrived from another site. The request's Referer header is `https://www.postr.sh/` only, never `/p/<id>` (B1, `Referrer-Policy: strict-origin` from `vercel.json`). Application › Storage: no Vercel entry, no cookie.
- [ ] **Feedback log opt-in:** make an import or a Copy a design fail (e.g. an image the reader cannot use) → "Send feedback": "Attach {file}" is ticked, **"Include console log" is unticked**; send → the `feedback` row's body has no `--- CONSOLE LOG` section. Tick it and send → it does.
- [ ] **Terms line on `/auth`:** on the page as it opens (sign-in mode), then after "Sign up", and on `/auth?plan=term`: one line right under "Continue with Google", above "or use email", in the first view, says "By continuing, you agree to the Terms of Service" and that the Privacy Policy explains how information is handled (not that the user agrees to it), and links Terms of Service, Privacy Policy, Conditions d’utilisation and Politique de confidentialité (T1; review round 2: it used to appear only in sign-up mode, under the email form, while "Continue with Google" creates an account in either mode).
- [ ] **Glow up in the legal pages (2026-12-24):** Terms §7 says what the term and a credit give, that a PDF saved with Glow up is a paid export, and that the plain PDF is free; Privacy names the record of an unlocked poster; Cookies has a row for `postr.glow-up-looks`. The day at the top of each page is the day this went live. The `/fr` twins say the same.
- [ ] **Legal pages:** `/privacy`, `/cookies`, `/terms` and their `/fr` twins: the Privacy Officer box names a role of Resila Technologies Inc. (no person, no President); Vercel, Render and Supabase head the recipients table; the rights table says how to use each right today; the Terms say prices are before tax, cancellation takes effect at the end of the paid period (unused term: full refund within 14 days, ends at once), PowerPoint only, and keep a Quebec consumer's own court. Since review round 2: Privacy §8 does not list page counting as a private default and says it is on by default; Privacy §6 and Cookies §4 say Vercel may record an approximate location, device type, operating system and browser; Privacy §15 names Canada's adequacy and offers to say which safeguard covers a provider; on the Terms, a bold line "The following clause does not apply to consumers in Quebec…" comes right before §5.5, §10, §11 and the "Continued use…" sentence of §13; the French pages read « Juridique », « 18,99 $ CA », « lot d’exportation ». `pages/__tests__/legalPagesContent.test.tsx` checks the same list.
- [ ] **After a deploy (once):** from `apps/web`, `node scripts/analytics-privacy-check.mjs --live https://www.postr.sh` exits 0: with GPC on, no analytics script, queue or page view (L1); every page view's Referer is the origin only (L2); every document has `Referrer-Policy: strict-origin`. Before this branch deployed it exited 1 (L1 8 of 8, L2 6 of 6; record 24, section 9).

# PART 8 — A SELECTED BLOCK'S CONTROLS (plan item 19)

## 28. The controls are one size on screen at every zoom

Record `docs/fixes/19-controls-one-size.md`; browser instrument `apps/web/scripts/control-size-check.mjs` (its claims are the checks below, in Chromium, Firefox and WebKit).

- **Set up:** a guest at `/p/new` (the 3-column template). Click the title.
- [ ] FIT, then Zoom out until it stops (20%), then Zoom in until it stops (1000%), and a pinch: the square handles (8 px, in a 24 px area you can grab), the round move and delete buttons (20 px circles in 24 px areas), the type label and the rotate control below the block stay the same size on screen, and crisp, at every zoom (S, Sw, Sp).
- [ ] Each control a user grabs is at least 24 px at the 1280 × 800 fit, at 100% and at the 2560 × 1440 fit (T-fit); none sticks out of the canvas or lies under the zoom bar while the whole poster shows (R); selecting a block at the fit adds no scrolling (Ov); an unrotated block's own controls never overlap (Oc).
- [ ] A block small on screen (Q2): under 72 px along an edge, no handle in the middle of that edge; under 24 px tall (the title at 100%), only the bottom row of handles; under 24 px on both axes (a logo at 20%), only the bottom-right handle and the move button; under 120 px wide, no type label (Cm).
- [ ] A handle row wider than its block (review F3): insert a 3 in image and a 3 × 2 in logo and select each at FIT on a 1280 × 800 window, at 100% and at FIT on 2560 × 1440: move, replace, crop, delete and the rotate control all show, though the row (108 px) is wider than the block (Fr). Zoom out under 35% with a block narrower than its row selected (a wide, thin logo, or the template's image at 30%): only the move button shows, and no rotate control; at 35% the row comes back. With only the move button showing, press Delete (or Backspace), or right-click the logo › Delete: it goes (Cm; the keys and the menu: `controlsOneSize.test.tsx`).
- [ ] Zoom out until it stops (20%) with the template's image selected, then click each other block at its centre; again at 35%: no click deletes the image, opens the file picker or turns crop mode on (Fd). Some clicks still select nothing, where a handle, the move button or the rotate control lies on that block's centre (Ns, information).
- [ ] A wide logo (15 × 2 in, so its whole row fits) at the bottom edge of a portrait poster (36 × 48 or 24 × 36), at FIT: its rotate control is the last button of the row above it, not under the zoom bar. Zoom in, scroll so a selected block's bottom is near the canvas's bottom: the rotate control moves into the row; scroll back: it goes below again. Make the window narrower at a manual zoom so the zoom bar moves under it: it moves into the row (Rr).
- [ ] Turn a block half a turn (drag its rotate control round it until it snaps at 180°): the handle row sits upright under it, clear of its handles, and the rotate control above it; at 100%, click each handle's square: the block stays where it is and the same size (Or, Pl-rot, Or-click). At other turns (10°, ±90°, ±135°, ±170°) the upright row can lie on one handle, as on main (the Later list).
- [ ] A table: click it; its row and column strips (left of and above it) and the column-border grips are one size on screen; click elsewhere: the strips are as before (8 sheet units).
- [ ] An image › Crop: the four edge handles and the ✕ ↺ ✓ bar stay one size as you zoom, in every frame while the zoom changes (no pulse after a Zoom in click or a pinch; St).
- [ ] Shift + click a second block: the group's dashed outline (1.5 px) and its handles stay one size; a group small on screen draws fewer handles, by the same rule.
- **Not changed (the Later list, PLAN.md):** a group's members still draw their own controls under its frame (Q5); the crop bar lies on the rotate control (Q6); table strips show on an unselected table and sit under its handles, and on rows under 24 px they are too short to grab comfortably (Q7); the group frame sits below text blocks by their stored height (Q8a); the format toolbar stays behind after a pinch (Q8b); the zoom bar's own buttons are under 24 px (Q9); 44 px sizes for touch; a selected block's own border and the crop frame still grow with the zoom; ~~Save PDF with a block selected prints its controls (on main too)~~ (fixed by fix 13c's review round 1: the print copy is stripped as the thumbnail is); zoomed far out (20–35%), a selected block's handles, move button or rotate control can still lie on another block's centre, so a click there reaches the control and selects nothing (review F3's remainder; no longer Delete, Replace or Crop: Fd); under 35% replace and crop need the image wider on screen than its row, and the Figure tab's crop hint names the ✂︎ button even where it is not drawn.

# PART 9 — ONE UNDO HISTORY (plan item 12)

## 29. Undo and redo work the same from every field of the poster

Record `docs/fixes/12-one-undo-history.md`; browser instrument `apps/web/scripts/undo-history-check.mjs` (its claims are named after each check). Do it in Chrome, Firefox and Safari, with a real keyboard: what each OS sends for ⌘⇧Z and Ctrl+Shift+Z, the real Edit menu and the right-click menu were not driven by the harness.

- **Set up:** any poster in the editor.
- [ ] Type two words at the end of a text block, " hello world", without pausing. ⌘Z with the caret still in the block: only "world" goes, the toast says "Undo", and the caret sits where "world" was. ⌘Z again: "hello " goes. ⌘⇧Z: "hello " comes back and is selected; ⌘Y (Ctrl+Y) redoes "world" (W1, U1, U2, K1).
- [ ] The same after clicking the empty canvas: the same steps, and the block gets the caret back (U3–U5, K1). Type, pause a few seconds in the middle of a word, finish it: one ⌘Z removes the whole word (W2).
- [ ] Enter, a paste, cutting or deleting a selection, and the toolbar's B are each one step of their own; the word typed after one is undone on its own (F-*). After Enter and typing, the new line stays on its own line on screen (W3), and since fix 27 after a reload too (flow 30).
- [ ] Style › Font, then click into a text block and ⌘Z: the font change is undone (U6). Delete an image with Backspace, click into a text block, ⌘Z: the image comes back (E7). Type in block A, click into block B, ⌘Z: A's typing goes and A gets the caret (U8, K2).
- [ ] From Authors › Author name, Edit block › Font size (type 60), the Content box, the caption field, the caption-spacing slider and a select: ⌘Z there undoes the poster's last step (the field's own change when it was the last), never the browser's per-field undo (U9, bsf, E1, E17, E2). In the Content box the caret stays in the box.
- [ ] Type in a table cell: the letters keep their order ("abc" stays "abc"); one ⌘Z removes the word; 55 characters in a cell do not push an earlier change out of the history (U12r, U12, U12e).
- [ ] The Figure tab's code box, Layout › Poster name, Versions' name, the Authors and References paste boxes, References' Manual Entry, the style preset name and the guidelines' notes keep the browser's own undo for their own text, and ⌘Z there never changes the poster (in Chrome and Safari, pressing ⌘Z on past the field's own steps does nothing) (E4, N1).
- [ ] With the size dialog open (Layout width ↑ Enter), in Copy a design, in the palette designer, or in Preview: ⌘Z changes nothing on the poster and the focus stays in the dialog; a text field in a dialog keeps its own undo (E15, E14).
- [ ] The Undo and Redo buttons at the left of the editor's top bar (a strip across the whole window, above the sidebar and the poster): both greyed on a freshly opened poster; Undo enabled after an edit; each does what the keys do. Nothing of the poster is ever under them: select a logo in the sheet's top-left corner at Fit, on a square poster (48 × 48) and on a wide one (48 × 30) with the sidebar hidden, and check its move button is clear (B4). At 1280 px wide, with both side panels open in a 900 px window, and on a phone (the "not optimised for phones" strip at the bottom), the bar shows both buttons whole (B4o). Keyboard: they come first in the page, so Shift+Tab from the poster reaches them (Safari: Option+Shift+Tab, or turn on "Press Tab to highlight each item"); on a poster with a table forward Tab from the poster stops in the table's last cell (an older defect, the plan's Later list) (B1, B1t). Enter or Space presses them and the focus stays on the button: pressing again undoes (or redoes) again and never types into the poster (B2). A click with the mouse puts the caret back in the text the step changed. With the sidebar hidden they sit right of its Show button, which is in the bar too.
- [ ] Type two words in a text block, click the empty canvas, Shift+Tab to Undo and press Enter: no block shows as selected. Again without the click (the block stays selected, as for a keyboard-only user): in both cases press each of ←, →, ↑, ↓, Backspace, Delete and ⌘D (Ctrl+D) on Undo: nothing on the poster moves, goes or is copied, Redo stays enabled and the focus stays on Undo; the same on Redo. Select a table column by its handle (or drag across cells), Shift+Tab to Undo, Backspace: the column (the cells' text) stays (B3, B3k, B3r, B3s, B3t). Control: with a block selected and the focus off the buttons, the arrows still nudge it. Nudge a selected block twice, click Undo with the mouse, press →: in Chrome and Firefox the click leaves the focus on Undo (while there is still something to undo), so the arrow does nothing until the poster is clicked; in Safari it nudges the block (record 12 §10, the merge review's finding 7).
- [ ] Every drag is one step: crop an image by dragging an edge back and forth for a while, Apply, then one ⌘Z removes the whole crop and the next ⌘Z undoes what came before it (G1, G2); drag a selected table's column border, then one ⌘Z (G3); drag Edit block › Caption spacing, and Line spacing holding still midway, then one ⌘Z each (G4, G5). Moving, resizing and turning a block were one step already.
- [ ] With nothing to undo, ⌘Z shows nothing (U16). 60 arrow-key nudges are all undone by 60 ⌘Z (U17, 100 steps).
- [ ] Versions › Restore › Restore, then ⌘Z: the poster as it was before the restore, and the edits before that are still undoable; ⌘⇧Z restores the version again (V1).
- [ ] The selection toolbar (and its copy above the Content box) has no A+/A− and no alignment buttons; text size is the top bar's A− / A+ for the whole poster since record 33 (§38), and Style › Typography for one level; heading alignment is Style › Headings (TB).
- [ ] Select a text block, Edit block › colour: drag around the picker, close it, ⌘Z: the colour from before the drag comes back in one press (W4; the harness fires the picker's events, a real drag is this check).
- [ ] Type " ZQAB" in a text block, select "B" (Shift+←), ⌘C, ⌘↓, ⌘V, type "CD": ⌘Z removes "CD", the next ⌘Z the pasted "B" (W5). The same in Authors › Author name: one pasted character is a step of its own.
- [ ] Put the caret in front of a word and type a new word that starts with the same letter, with a space after it (e.g. "a " in front of "about"): ⌘Z removes the new word alone (W6).
- [ ] With the caret in Authors › Author name after typing, use the browser's own Edit › Undo (menu bar, or right-click › Undo): the poster's history undoes, or nothing changes; the field and the poster never disagree, and ⌘Z afterwards never brings text back (E5i, with the real menus the harness does not drive).
- [ ] On a Dvorak layout, ⌘ with the key that types ";" (where QWERTY has Z) does not undo, and ⌘ with the key that types "z" does; on a Cyrillic layout ⌘Я and ⌘Н (the Z and Y keys) undo and redo.
- [ ] With an input method (Japanese, Chinese, Korean), a dead key (Mac: Option+E, then e) and a phone's keyboard, in a text block, a table cell and Authors › Author name: type a few words; each ⌘Z removes one whole word, never showing letters or kana that were on the way ("にほんg"); in Chinese each composed word is one step; 12 words do not push an earlier change out of the history. Firefox and Safari by hand: the harness drives Chromium's own IME only (I1–I7). Cancel a composition with Escape: the text is as before; note that the next ⌘Z then shows "Undo" and changes nothing, and a redo held before is gone (record 12 §10).
- [ ] On a Mac, Ctrl+Y redoes (owner decision 1), so the system's Ctrl+K / Ctrl+Y (kill to the end of the line, then yank it back) no longer brings the text back in a text block; ⌘Z undoes the kill (an owner question, record 12 §10).
- [ ] Select a word in a text block and drag it to another place in the same block, then ⌘Z once: note whether the word goes back where it was, or is missing from both places until a second ⌘Z (the harness cannot drive a native text drag; the second case would be two steps, the plan's Later list).

# PART 10 — POSTR'S OWN CHARTS: TEXT SIZE AND CAPTION (plan item 13 part 2, fix 13c)

## 30. An inserted chart prints its text at the minimums or above, and its caption shows whole

Record `docs/fixes/13c-chart-text-minimums.md`; browser instrument `apps/web/scripts/chart-print-size-check.mjs` (its claims BELOW, CLIP, COLLIDE, PRINT, CHROME and REDRAW are the checks below, in Chromium, Firefox and WebKit; since the fix's review round 1 also on 19 charts from 8 pasted tables, `scripts/lib/chartPasteTables.mjs`, the tables to paste for the checks marked "paste"). Numbered after fix 12's part 9.

- **Set up:** a guest at `/p/new` (the 3-column template). Figure tab › Make a figure › "I don’t have data yet" › "A number compared across groups" › the first answer of each step › Insert selected figures.
- [ ] The chart lands at 10 × 7 in with its caption under it, whole, starting "Figure 1. Sample data, not real results."; the block's frame grows to hold the caption (the chart keeps the block's height). The y-axis title's capitals, the x-axis title and every tick label are inside the chart; none is cut at the frame.
- [ ] Edit tab › caption left, then right: the caption takes about a third of the width beside the chart; the chart redraws narrower with its text the same size, nothing cut. Caption top: the same above. Caption none: the frame is back at the block's height.
- [ ] Insert "Before-and-after values" (a grouped bar with a legend) and resize it to 6 × 4.5 in: the legend's rows stay inside the block and the plot gets shorter; tick and legend text stays at 18 pt (the Likert stacked bar and six long series names may scale, never under 14 pt ticks and 18 pt axis titles). Long category names and long series names wrap onto lines instead of running past the chart's edge.
- [ ] (paste) Insert › + Chart › paste the `manyseries` table (ten long-named arms) › Insert, then resize the grouped bar to 6 × 4.5 in: the block will not shrink below the height its text needs at 14 pt (the frame stays taller than the corner you dragged to; Issues names an overlap if it now covers a block); no text is smaller than 14 pt and no legend label runs past the right edge (long ones wrap).
- [ ] (paste) The `millions` table's line chart: the y tick labels ("1,000,000" to "9,000,000") are whole at the chart's left edge, and the y title above the plot stops before the series names at the lines' ends. The `uppercats` horizontal bar: "MINDFULNESS-BASED STRESS REDUCTION" is whole at the left edge (wrapped). The `likert` statements: no two statements' lines touch.
- [ ] Export › ⎙ Save PDF, and Export › Preview poster › Print / Save PDF: the print preview shows the same charts at the same sizes, captions whole. With the chart just inserted (still selected): no resize handles, handle row or blue border in the print preview.
- [ ] An imported figure (an image block) › Figure › Check a figure › 🔎 Scan image: the Min column reads 18 for titles and axis titles and 14 for tick labels, legends and other text; ⚠ only within 15% under the minimum (✗ below that).
- **Not changed (the Later list, PLAN.md):** Insert places a chart by its stored size, so on a full template its caption, or the height a long legend needs, can cover the block under it (ISSUES says so), and an older poster's captioned chart grows the same way; a caption made from an upper-case column name lower-cases its first letter ("sCORE"); an out-of-bounds text block's white editor text is copied into the print document.

---

# PART 11 — THE PLOT CHECKER'S SIZES AND THE SCRIPT IT HANDS BACK (plan item 13 part 2, fix 13b)

## 31. Sizes read by the rule table; the script to use in place of yours

Record `docs/fixes/13b-checker-sizes.md`; browser instruments `apps/web/scripts/checker-truth-check.mjs` (Python, 116 scripts) and `apps/web/scripts/checker-r-truth-check.mjs` (R, 61 scripts), each running every original and edited script in the real library. The expected values below were produced by the checker's own modules for these scripts (record 13b, section 8).

- **Set up:** `/tools/figure-readability`, print size 10 × 7 (Width 10, Height 7).
- [ ] **Python, nothing set:** paste `import matplotlib.pyplot as plt` / `fig, ax = plt.subplots()` / `ax.plot([1, 2, 3], [2, 1, 3], label="a")` / `ax.set_xlabel("Dose")` / `ax.set_ylabel("Response")` / `ax.legend()` / `plt.show()` → ▶ Check: the scale line carries `*` after 1.46x; the Source cells of Axis titles, Tick labels and Legend text carry `*` after 10 pt (Axis titles ✗ at 14.6 pt); two ⚠ lines: "No font size found for some text — matplotlib’s defaults are assumed (marked *); the edited script sets them." and "No canvas size found — assuming matplotlib default 6.4"×4.8"; the edited script sets it."; the legend explains `*`. Above the script: "Replace your code with this version: …". The script has one block `# Postr: text sizes and canvas for this print size` / `plt.rcParams.update({… 'axes.labelsize': 13, … 'figure.figsize': (6.4, 4.8)})` right before `plt.subplots()`, and `plt.savefig("poster_figure.png", dpi=300)` right before `plt.show()`.
- [ ] Copy edited code, paste it over the script, ▶ Check: no `*`, no ⚠, every row ✓ (axis titles 19.0 pt), no fix offered. Paste and check once more: still one Postr block.
- [ ] **Python, sizes written in the calls:** a script with `figsize=(8, 6)`, `set_xlabel("Dose", fontsize=8)`, `set_ylabel(…, fontsize=8)`, `tick_params(labelsize=7)` and `fig.savefig("fig.png", dpi=300)`: the edited script has `fontsize=16` in both label calls and `labelsize=12`, in place (no new call for them), and the save is unchanged. Re-check: axis titles 18.7 pt ✓, tick labels 14.0 pt ✓.
- [ ] **A seaborn grid:** `import pandas as pd` / `import seaborn as sns` / `df = pd.DataFrame({"x": [1, 2, 3, 4], "y": [2, 1, 3, 4], "arm": ["a", "b", "a", "b"], "week": ["1", "1", "2", "2"]})` / `g = sns.relplot(data=df, x="x", y="y", hue="arm", col="week")` / `g.savefig("grid.png")`: ⚠ "seaborn sizes this grid from its facets and legend, which the code does not give — assuming the print size you entered, 10.0"×7.0"; the edited script sets the figure to it."; no "Or change one number". The script ends with the block `# Postr: the figure at the print size, laid out again with room for a legend outside the plots` (`poster_fig.set_size_inches(10, 7)`, a `tight_layout(rect=…)` that keeps the legend's width) and `g.savefig("grid.png", bbox_inches=None)`. Run it: `grid.png` is 1000 × 700 px at 100 dpi (10 × 7 in), and the legend starts at 9.08 in, right of the plots (their right edge 8.93 in; matplotlib 3.10.8, seaborn 0.13.2).
- [ ] **R:** `p <- ggplot(mtcars, aes(wt, mpg)) + geom_point() + theme_bw(base_size = 8) + theme(axis.text = element_text(size = 6))` / `ggsave("fig.png", p, width = 7, height = 5)` at print size 7 × 5: every row ✗; the script's ggsave becomes `ggsave("fig.png", p +` / `theme(` … `axis.text = element_text(size = 14)` … `), width = 7, height = 5)`; nothing else changes. Re-check: every row ✓. "Or change one number: base_size = 18".
- [ ] **French:** the same on `/tools/figure-readability/fr`: « Remplacez votre code par cette version », the ⚠ lines in French, `*` explained in French.
- [ ] **Editor:** FIGURE › Check a figure with an image block selected whose caption sits beside it: the scale follows the picture's printed width (35% of the block goes to the caption), not the block's.
- [ ] **A tight save with a legend outside (review round 1):** `import numpy as np` / `import matplotlib.pyplot as plt` / `x = np.linspace(0, 1, 30)` / `fig, ax = plt.subplots(figsize=(8, 6))` / `ax.plot(x, x, label="Condition number 1")` / `ax.plot(x, x ** 2, label="Condition number 2")` / `ax.legend(bbox_to_anchor=(1.02, 1), loc="upper left")` / `fig.savefig("outside.png", dpi=300, bbox_inches="tight")` at 10 × 7: the scale carries `*` and ⚠ "Saved with bbox_inches="tight" …"; the edited script has a block "# Postr: the saved image at 8 × 6 in, with the text outside the plots kept in it" before the save, and the save ends `bbox_inches=poster_box)`. Run it: `outside.png` is 2400 × 1800 px and shows the whole legend. Re-check: no `*` on the scale (1.17x).
- [ ] **A size in a dict (review round 1):** `font = {"family": "serif", "size": 8}` used as `ax.set_title("T", fontdict=font)`: the Plot title row reads 8 pt; the edited script changes the dict to `"size": 16` (at 10 × 7, `figsize=(8, 6)`) and never writes `fontdict=16`.
- [ ] **R themes (review round 1):** `+ theme_void()`: no Axis titles or Tick labels row, and the edited script names no `axis.` element; `+ cowplot::theme_cowplot()` (cowplot installed): rows marked `*` with the legend "Not read from your code. …", no "Or change one number", no `text = element_text(size = 11)` in the script, and every row resting on the theme floored (`axis.title.x = element_text(size = max(…, calc_element("axis.title.x", complete_theme(p$theme))$size))`), short or not (review round 3); `ggsave(filename = "fig.png", p, width = 7, height = 5)`: the script's save becomes `ggsave(filename = "fig.png", p +` / `theme(` …, and running it writes fig.png.
- [ ] **Review round 2, R figures that combine plots** (cowplot and gridExtra installed): two plots `p1`, `p2` each `+ theme_bw(base_size = 9)`, then `g <- gridExtra::arrangeGrob(p1, p2, ncol = 2)` and `ggsave("figure3.png", g, width = 10, height = 4, dpi = 300)` at 10 × 7: Axis titles 9 pt ✗; the edited script keeps `ggsave("figure3.png", g, …)` as it was and adds, before `g <- arrangeGrob(…)`, `# Postr: text sizes for this print size, in each plot the figure combines`, `p1 <- p1 +` / `theme(…)` and the same for `p2`; no "Or change one number". Run it: figure3.png shows both plots with their axis titles at 18 pt (a theme added to `g` would have saved a blank image). The same with `cowplot::plot_grid(p1, p2)`.
- [ ] **Review round 2, Python sizes the check cannot read:** `CONFIG = {'font_size': 20}` / `plt.rcParams['font.size'] = CONFIG['font_size']` with `figsize=(8, 6)` at 14 × 10: the rows are marked `*` and the legend says "Not read from your code. …"; the edited script has `plt.rcParams['font.size'] = max(11, float(CONFIG['font_size']))` (review round 3: `float()`, since a config file gives a string) and no other size key; run it: every text stays at 20 pt or more.
- [ ] **Review round 2, panel letters:** `ax.set_title('Baseline', fontsize=9)` then `ax.set_title('A', loc='left', fontsize=20)` (10 × 4 in figure) at 14 × 10: Plot title 9 pt ✗; the edited script changes only the centre titles to `fontsize=13`.
- [ ] **Review round 2, a png() device:** `png("figure1.png", width = 8, height = 6, units = "in", res = 300)` / `print(p)` / `dev.off()` with `p` at `theme_classic(base_size = 10)`, at 10 × 7: the scale is 1.17x with no `*`; the edited script has `print(p +` / `theme(…))` and no `poster_figure.png`.
- [ ] **Review round 2, the French page:** the same combined-figure and unread-size scripts on `/tools/figure-readability/fr`: « Non lue dans votre code. », and a figure that combines plots made inside the call warns in French.
- [ ] **Review round 3, a theme held in a name:** `theme_fig <- theme_bw(base_size = 16) + theme(legend.position = "bottom")` added to two plots `p1`, `p2` (`… + theme_fig`), `g <- gridExtra::arrangeGrob(p1, p2, ncol = 2)`, `ggsave("figure.png", g, width = 10, height = 4.5)`: at 14 × 10 every row ✓ at base 16 (Axis titles 16 pt → 22.4 pt), no "No base_size found", no edited script; at 10 × 7 the edited script adds `axis.title = element_text(size = 18)` and `axis.text = element_text(size = 14)` to each plot and never `text = element_text(size = 11)`, `plot.title` or `legend.title`. The same with a function that builds each panel (`make_panel <- function(d, xlab) ggplot(…) + theme_bw(base_size = 16)`) and `cowplot::plot_grid(p1, p2)`.
- [ ] **Review round 3, a device that draws a plot on a line of its own:** `png("figure1.png", width = 8, height = 6, units = "in", res = 300)` / `p` / `dev.off()` (run with `Rscript`) at 10 × 7: the scale is 1.17x with no `*`, no "No ggsave() found"; the edited script has `print(p +` / `theme(…))` in place of `p`, and no `poster_figure.png`; run it: figure1.png has the plot title at 16 pt (18.7 pt at print). The same with a `pdf()` and a `ggplot(…) + …` chain on its own lines, with `grid.arrange(p1, p2, ncol = 2)` (each plot themed before the `grid.arrange` line), and with ragg's `agg_png()` then `print(p)`. A device whose plot the check cannot find (`plot(p)`): ⚠ "Found png() but not the plot it draws …", and the script ends with `ggsave("poster_figure.png", …)`.
- [ ] **Review round 3, Python sizes from a config file:** `cfg.read_string("[plot]\nfont_size = 9\n")` / `plt.rcParams['font.size'] = cfg['plot']['font_size']` (a string) at 10 × 7 with `figsize=(6.4, 4.8)`: the edited script has `plt.rcParams['font.size'] = max(13, float(cfg['plot']['font_size']))`; run it: no error, axis titles at 13 pt. A script that starts `from __future__ import annotations` and imports matplotlib inside `main()`, with `fontsize=SIZES.title`: the edited script keeps `from __future__ …` first and adds `from matplotlib.font_manager import FontProperties` after it; one that imports `FontProperties as FP` gets `from matplotlib.font_manager import FontProperties` too.
- [ ] **Review round 3, a passing size the check cannot read:** `sns.set_theme(context='paper', font_scale=cfg['scale'])` with `cfg['scale']` 0.8 at 10 × 7: Tick labels `10pt*` ✓ at the first check, and the edited script still sets `'xtick.labelsize': max(10, FontProperties(size=plt.rcParams['xtick.labelsize']).get_size_in_points())` (and the legend); re-check: Tick labels 10 pt ✓, unmarked; run it: tick labels at 10 pt. In R, `theme_bw(base_size = cfg$base)` with `cfg$base` 7: the edited script floors `plot.title` and `legend.title` too.
- [ ] **The minimums and the warning band (the merge with fix 13c, record 13b section 11):** the Min column reads 18 pt for the plot title and axis titles, 14 for tick labels, legend text, legend titles and strips, 12 for captions; a row is ⚠ only within 15 % below its minimum and ✗ below that, the same numbers and band as 🔎 Scan image (§30). R at print size 7 × 5: `ggplot(mtcars, aes(mpg, wt)) + geom_point() + labs(title = "T") + theme_minimal(base_size = 16)` / `ggsave("fig.png", width = 7, height = 5)`: Tick labels 12.8 pt ⚠ against 14, Plot title 19.2 ✓, Axis titles 16 ⚠ against 18.
- **Not covered by design (owner, 2026-10-07; record 13b section 10):** several figures in one script (the page says nothing about it), sizes set in functions called later, loops other than over named Axes or a subplots array, `rc_context`'s end, threads, notebooks with many figures.


# PART 12 — AUTO-ARRANGE AND THE POSTER'S NUMBERS (record 28)

## 32. Auto-Arrange lays the body out in columns; numbers follow the reading order

Record `docs/fixes/28-auto-arrange.md`; browser instrument `apps/web/scripts/auto-arrange-check.mjs` (its gates G1–G13 are named after each check; Chromium, Firefox and WebKit). The function is the owner-approved prototype's (`docs/fixes/28-auto-arrange-lab.html`, open it in a browser to compare), with its widths then refined in 0.05 in steps (record 28 §9, review finding B-R3).

- **Set up:** a guest at `/p/new` (the 3-column template). Type a few sentences into each text block.
- [ ] Layout › Auto-Arrange: the poster keeps its three columns; the blocks keep their order down each column, then the next (a block may move to the next or previous column); column widths may differ; the title and authors do not move; no text changes size (G1, G2). Nothing overlaps (G3).
- [ ] The section numbers and "Figure N." / "Table N." are the same before and after (G4). One Undo (top bar, or ⌘Z) puts every block back (G5). Pressing Auto-Arrange again moves nothing, and adds no undo step: after it, one Undo goes back to the poster before the first press (G7).
- [ ] Drag the authors block to the foot of the sheet, then Auto-Arrange: the authors block stays there, the columns start 0.6 in under the title and end at least 0.6 in above the authors block (G13; review finding B-R1: the body used to be laid out under the authors block, off the sheet).
- [ ] Drag one text block about 5 in to the right (part of the way across its column), then Auto-Arrange: the poster still has three columns (G12; B-R2: it used to come back with four).
- [ ] The click feels immediate: under 300 ms to the new layout on the largest template (G6; MEASURED: the largest template 138 ms in WebKit, any poster at most 183 ms; four columns on a 72 × 48 sheet take 0.5 to 0.7 s, on the Later list).
- [ ] Paste long text into every text block (or use a 48 × 24 sheet), Auto-Arrange: the layout runs past the bottom margin; Issues › "Past the bottom margin" gives the area in in², and it shrinks as you shorten text or make a figure smaller, and goes when it fits (G9).
- [ ] Drag a heading to the top of another column: it takes its number from where it now sits, and the headings after it renumber. Select a heading, ⌘D, and drag the copy to the top of column 1: the copy is section 1 (a copy used to take the last number wherever it sat). Right-click a figure › Bring Forward or Send Back: no number changes. Put two figures in columns 1 and 2, the one in column 1 lower: it is still Figure 1.
- [ ] Export › Preview poster: every figure and table shows its "Figure N." / "Table N." and caption, the same as the canvas (G10). Save as PowerPoint (paid): the same numbers.
- [ ] On the welcome poster: Issues already lists about 26 in² past the bottom margin before any press (the seed as shipped; B-R6). Auto-Arrange gives three columns and lowers it to about 24 in² (24.4 / 24.6 / 23.8 in Chromium / Firefox / WebKit, MEASURED); the credit mark is not covered.
- [ ] After Auto-Arrange, drag a block of the last column straight down: note how far it moves sideways out of line with its column (up to 0.25 in; review finding B-R4, Later).
- **Not changed (record 28 §10, the plan's Later list):** a heading can end a column with its text at the top of the next one; a wide figure or band becomes one column wide (no spanning); on a crowded poster of figures a column can be left empty (the drawn poster then shows one column fewer); Auto-Arrange never adds or removes a column itself; a figure never shrinks; logos below the header stay where they are; four columns on a large sheet take 0.5 to 0.7 s.

# PART 13 — YOUR WORK IS KEPT (plan item 8, OF-01)

## 33. Enter's line break, a failed save, and ⌘S

Record `docs/fixes/27-keep-work-safe.md`; browser instrument `apps/web/scripts/keep-work-check.mjs` (its claims are named after each check; it fakes the backend, so the real network, the real Supabase and a real tab close are this flow's). Do it in Chrome, Firefox and Safari, signed in (a guest gets its own leave prompt on every edit, which hides the editor's).

- **Set up:** a poster in the editor, the browser's developer tools open (Network tab, to go offline).
- [ ] In a text block type a word, press Enter, type another, press Enter twice, type a third. Reload: the three lines are still three lines, the blank line kept (E1, E6). Do the same in Edit block › Content box (E5) and in a table cell (E8). Type two spaces at the start of a new line: they stay after the reload (E9). Make a bulleted list with the selection toolbar's •, add an item, press Enter twice to leave it and type a line: after the reload the line sits right under the list, with no blank line added (E10). In the title and a heading, Enter does nothing (they are one line; E7). Select the table, open Edit block and type two lines in Table Note with Enter between them: the note under the table shows two lines while typing and after a reload (E11).
- [ ] With those lines on the poster: Export › Save PDF shows them on separate lines, the note's too (E3, E8p, E11p); Export › PowerPoint (a term holder): open the file in PowerPoint or Keynote, each line its own paragraph in the text box and in the table cell, no "<div>" text anywhere (E4, E8x). On the dashboard, Duplicate the poster and open the copy: the lines are there (E2).
- [ ] Go offline (Network › Offline), type a word: the pill at the top right says "Not saved — retrying…" (S2; but "Saving…" for the whole outage when the session's token is due for a refresh, its last 90 s or expired, as after a laptop wakes: H6, below). Try to close the tab: the browser asks whether to leave (S4); stay. Go back online: within about a second the pill says "Saved · just now" (S5), and a reload shows the word (S1).
- [ ] With everything saved ("Saved · …"), close the tab: no question (S4c). Open a poster, change nothing, close the tab: no question either (S9; on the dev server it used to ask).
- [ ] Offline again, type a word, then press the sidebar's Duplicate: no copy is made, and a message says the latest changes are not saved yet (D1). Back online, once the pill says Saved, Duplicate works and the copy has the word.
- [ ] With everything saved (the pill "Saved · …"), go offline and change nothing: press Enter in Layout › Poster name. The pill keeps "Saved · …", the button "✓ Saved", and closing the tab does not ask (K11n). Press the sidebar's Duplicate: no message says your changes are not saved and the pill stays (K11; offline the copy itself fails, with the error's own text, PLAN's Later list; the instrument fails only the save, and there the copy is made).
- [ ] Type a word and press ⌘S (Ctrl+S) at once: the toast says "Saved", the browser's own Save dialog does not open, and Versions shows no new version (K1–K3, K5). Press ⌘S thirty times or more: still no new version; Versions › Restore still works (K4). Offline, type, ⌘S: the toast says "Not saved — retrying…", never "Saved" (K6; with the token due for a refresh, no toast until you are back online, H6).
- [ ] On a slow network (Network › Slow 3G), with a version saved and two posters: Versions › Restore, confirm, and go to the dashboard and into the other poster at once. The other poster stays as it is, also after a reload (V1). Restore again and type a word while it is on its way: "Before restore" holds the word, and one ⌘Z brings it back (V3).
- [ ] On the same slow network, References › paste a list, "Parse with AI", and add one by hand meanwhile: both are there (V5); the same in Authors (V6). Paste a list and open another poster before it is read: the other poster gets nothing, and the text still waits in the first one's box (V7).
- [ ] Versions › Save version still makes a version, and the empty Versions tab says "No versions yet. Save one above." (no ⌘S).
- [ ] In a text block type a word, press Shift+Enter, then Enter, then type another: one blank line between them on screen; reload: still one, not two; the same in Save PDF and PowerPoint (E12). Type a word, Shift+Enter, a word, Enter, a word, in a text block and in a table cell: three lines, no blank line, after a reload too (E12b, E12c).
- [ ] Layout › Poster name: type a new name and press ⌘S without pressing Enter or Save: the toast says "Saved", the field's button says "✓ Saved", and the dashboard shows the new name (K8). Inside a confirmation dialog (Versions › Restore, before confirming) ⌘S does nothing and says nothing; the autosave has already written your change.
- [ ] Offline, Layout › Poster name: type a new name and press Enter. The pill says "Not saved — retrying…" and the field's button "Save", not "✓ Saved", also while a retry is under way; back online, once the pill says "Saved", the button says "✓ Saved" and the dashboard shows the name (K9, K9r, K9a).
- [ ] On a slow network (Network › Slow 3G), Layout › Poster name: type a new name and press Enter. While the pill says "Saving…" the field's button says "Save"; once the pill says "Saved", "✓ Saved" (K10, K10a).
- **Not changed (record 27 §10):** while a save is slow to come back the pill says "Saving…" and ⌘S and Duplicate wait for it (H1); typing "<" and later ">" in the table note deletes the text between them; "✨ Format table" joins a cell's lines; two tabs on one poster still save last-write-wins (the banner stays); after the editor's crash screen, "Try again" does not pick up a change whose last save failed; Restore still stops once 30 versions exist (20 from Save version plus 10 "Before restore"). A paste into a table cell replaced the whole table with one built from the paste (one word pasted into a cell of a 4×3 table left a 1×1 table; H5, older than fix 27): fixed by record 32, §36. With the session's token due for a refresh (its last 90 s, or expired after a laptop wakes), an outage holds the write inside the sign-in client: the pill says "Saving…" for the whole outage and ⌘S answers only once you are back online; nothing is lost and closing the tab warns (H6; PLAN's Later list). Two devices (review round 2, H2): if one device's saves fail while it has a change, and another device saves the same poster meanwhile, the first device's retry writes its older poster over the other's once its network is back, with no warning (on main its change was lost instead; the owner's call, PLAN's Later list). If the session ends while a save is failing, the editor closes on "This poster is in another account": the change is only in "Download a copy", and leaving does not warn (H3; the same on main). A name typed in Layout › Poster name and left without Enter or Save (a click elsewhere) stays a draft: ⌘S from elsewhere says "Saved" of the poster, the field keeps its name and its "Save" button, and closing the tab does not warn about it (H4; drafts are kept for the tab, plan item 7). The same for a width or height typed in Layout and left without Enter: ⌘S says "Saved" of the poster, and the size waits in its field until Enter or leaving the field asks "Change poster to …?" (H7). Enter in an emptied Layout › Poster name field stores the title block's words as the poster's name ("Untitled Poster" became "Your Poster Title"), while the field stays empty with its "required" note and its disabled button reads "✓ Saved" (H8; older than fix 27; PLAN's Later list).

# PART 14 — THE MINIMAL EDITOR: HIDDEN CONTROLS AND STARTING TEXT (record 29)

## 34. What the switches hide, what stays, and new posters that start empty

Record `docs/fixes/29-mvp-simplify.md`; browser instrument `apps/web/scripts/simplify-check.mjs` (claims T1–T13, H1–H3, D1, V1–V3; Chromium, Firefox and WebKit, the backend faked). Owner decisions D3 and D4 (`docs/launch/mvp-editor/bounded-designs.md` §6), the switch table §5.2 and starting text §3.1, §3.12. Do it in Chrome, Firefox and Safari.

- **Set up:** signed in, the dashboard. Reset the onboarding tour (Profile › Replay tour) once.
- [ ] Dashboard: one "+ New poster" button, no "Import…", no ▾ (H1). The welcome card reads "Start a new poster on the three-column template." Duplicate stays on each poster card.
- [ ] "+ New poster": the title shows a grey "Poster title"; each text block a grey sentence ("Background and research question. Provide context, …"); the headings keep "Introduction", "Methods" and the rest as real text; the table keeps its header row (Measure, M (SD), 𝑝) with empty cells and a grey "Type or paste" in its first body cell (T1, T6). Nothing has to be deleted before typing: click a text block and type. The grey sentence goes as soon as the caret is in the block (T5f). Type a word, select all, delete: the grey sentence comes back once you click away (T5; a browser leaves a stray line break in an emptied block, Chromium for one). Type in a table body cell: "Type or paste" goes; empty the body again: it comes back.
- [ ] Insert › + Text and + Heading: empty blocks with "Type here… (type / for symbols)" and "Section Heading" in grey (T4).
- [ ] With some blocks still empty: Export › Save PDF and the print window show no grey sentence, no "Poster title", no template sentence (T7); Export › PowerPoint (a term holder): no prompt or template sentence in the file (T8). An empty heading prints its number alone ("1."). Export › 👁 Preview poster: no grey sentence and no "Poster title" either, as it prints (T13; review round 1); Back to Editor: the grey prompts are back on the canvas.
- [ ] Issues: "Empty block: type in it or delete it." for each empty text or heading block (Suggestions), "Poster title is still the default placeholder." for the empty title (T9). A new poster's Issues tab shows 8 (4 on main: the four empty text blocks add one each; 7 with one block typed in, MEASURED, T9). Open an older poster made before 2026-10-07 (it still holds "Your Poster Title", "Background and research question…", "Enter your text here.", "Section Title" or the sample table's numbers): Issues lists "This block still has the template's text." for each such block and "This table still has the sample numbers." (a warning) for the untouched sample table; the poster's own text is not changed (T10, T11). No block overlaps another on the fresh 3-column layout at 48 × 36 in (T9o; at 24 × 36 in the table meets the heading below it, as before record 29, T12).
- [ ] Layout tab: Poster name, size, Auto-Arrange, templates; no Import tile, no Canvas overlays section, no grid on the canvas. Style tab: the eight palettes (no "Create custom palette", no "Your palettes"), the font menu, and Typography with one size per level; no Copy a design, weight menus, italic or line-height fields, Headings or style presets (H1).
- [ ] Click a text block: Edit block says "Body text · 36 pt, the same for all body text on this poster." and to change the size in the Style tab; no Content box or font controls. Select a word: the toolbar has B, I, U, •, 1. and Clear only (H1).
- [ ] Select the image: its handle row has move, Replace image and Delete; no crop button and no rotate control (H1). Edit block: caption text, "Show caption" (on; untick it and the caption goes, tick it and it comes back on top), the note; no position buttons, spacing slider, "✨ Format note", "Stretch to fit block" or crop hint. Figure tab: "Check a figure" and "Make a figure"; no "🔎 Scan image". Insert › Logo and select the empty logo: Edit block says "Drag a corner of the logo to resize it, or press its Replace button to choose one."; with a logo chosen, "…to choose another." (review round 1).
- [ ] Select the table: Edit block has the caption, the note and Rows / Columns (+ and −, at the end); no border styles; "💡 Tips for editing tables" names no strips or border drag. On the canvas: no strips along the table's edges, no column-border drag, no "+" bar when hovering the last row or column; right-click a cell: the browser's own menu, not Postr's (H1). Insert › + Table: an APA three-line table (V2).
- [ ] References: Import .bib / .ris, the list, Paste from Manuscript, Manual Entry; no Display / Style menu. A typed reference shows in APA 7, not numbered (V3).
- [ ] Export: Preview, Save PDF, Editable formats (PowerPoint); no "Backup file", no "Print at Staples". The Layout tab's hint reads "Head to the Export tab to preview, save a PDF or export to PowerPoint." No Duplicate beside "Back to My Posters". No guidelines panel and no book button at the bottom right, at any window width (H1).
- [ ] The tour (first visit, or after Replay tour): 6 steps; no Import step, no guidelines step; References says imported and typed references are set in APA 7; "Export and print" says "Save as PDF, save it with Glow up (paid), or export an editable PowerPoint file (paid)." (H2).
- [ ] Profile › Preferences: no style presets row and no checklist templates row; Onboarding tour stays (H3).
- [ ] Open a poster saved with a turned block, a cropped or stretched image, All Lines table borders, coloured words, light body text or a boxed heading style: each still draws as saved (D1).
- [ ] Public pages, English and French: the landing's hero names "the BibTeX reference formatting" (no citation styles, no conference size lookups), "Writing guide" says each template section opens with a short prompt that never prints, "Editable exports" names no import; About has no import or "Borrow a look" card and names no custom palette, guidelines panel, checklist or citation styles.
- [ ] On a new poster, Layout › Auto-Arrange: no block overlaps the one under it and each column's blocks sit 0.6 in apart, the empty blocks as tall as their grey prompts (they were placed without them; record 29 §11). Select an image and zoom out to 35%: its handle row is move, Replace, Delete, a little left of the image's centre (crop's empty slot is kept at its end), and its Replace is not over the blocks beside it (record 29 §11; `control-size-check.mjs` Fd, Fh).
- **Not changed (record 29 §10):** the closed-poster page's "Download a copy" still downloads a `.postr` file, which nothing can import while import is hidden; the privacy policy still says what import, Copy a design, Scan image and the Staples helper send "if you use" them (a legal page, owner follow-ups), and the Terms §5.2 gives "the PDFs and images you import" as an example (EN and FR); the dashboard thumbnail draws the grey prompts, being a picture of the canvas; Save PDF prints the editor's own hints in an empty authors, image or references block ("Add authors in sidebar →", "+ Upload figure", "Add references in Refs tab →"; older than record 29, the same on main, MEASURED, T7; PLAN's Later list), while Issues lists each of those blocks; A−/A+, the slash menu, paste and keys are other items (the top bar's Save PDF is record 30, §35).
# PART 15 — ONE PRINT PATH (record 30, OF-07, OF-08)

## 35. Save PDF, the top bar, Preview and ⌘P print the same PDF

Record `docs/fixes/30-one-print-path.md`; browser instruments `apps/web/scripts/print-path-check.mjs` (every block's box and line in the print document against the editor, from each entry, Chromium, Firefox and WebKit; Chromium's PDF) and `apps/web/scripts/print-dialog-check.mjs` (Chromium's print dialog, headed; Firefox's silent print). The real dialogs of Firefox and Safari, a real printer and real Google Fonts are this flow's.

- **Set up:** a plain poster with a long title (three lines at 48 × 36, or four at 36 × 48), a table, a figure with a caption, Layout › heading style with a fill, and the authors block. Allow popups. (A poster that wears a look asks first unless it is paid for, from every one of these entries: §47.)
- [ ] Export › "⎙ Save PDF", the top bar's "Save PDF" (right end), Export › Preview poster › "Print / Save PDF", and ⌘P (Ctrl+P on Windows) with the caret in a text block: each opens the same print window, and the poster in it looks like the editor's: the title does not run into the authors (it did from Preview, by 0.3 in at 48 × 36 and 1.9 in at 36 × 48, OF-07), the table is as tall as in the editor (it printed 0.8 in shorter), the text breaks at the same words. Printing from Preview returns to the editor.
- [ ] In Preview, before printing, the blocks under a long title sit under it, as in the editor (Preview drew the title over the authors too).
- [ ] Layout › the size menu › 36 × 48 › Change size, then ⌘P at once: the print window says 36 × 48 in and the poster in it is portrait (a key bound to the first render would print the old 48 × 36; review round 1, key+resized).
- [ ] Select a block, then Save PDF or ⌘P: nothing selected after; the PDF shows no handles, no accent border, and the block at its size (a block selected and printed at once printed up to 0.6 in larger).
- [ ] Click into a table's last column, type, and leave the pointer on the cell (a thin blue bar shows along the table's right edge), then ⌘P: the PDF shows no bar (it printed a 0.3 in accent bar the table's height; review round 2, R2-F1). Again with the pointer on the narrow strip left of a row (it tints): no band beside the table. The dashboard thumbnail after editing a table cell shows no grey bands or bars either.
- [ ] The print window's steps, the only list: Save as PDF (Firefox calls it Save to PDF; Safari: the PDF menu › Save as PDF); Margins None if shown; the paper size {w} × {h} in if the dialog shows one; Save. Chrome or Edge: no paper size to choose, Margins at Default already gives none, and leave "Background graphics" unticked: filled headings still print in colour. **Owner check (UNVERIFIED by the instruments):** in Firefox, with Save to PDF chosen, is the Paper size hidden (Firefox's own print code hides it when the page sets its size and a setting is on, whose default Firefox 148's silent print follows: `print-dialog-check.mjs`), or does it list sizes without {w} × {h} in (its list: A5 to A0, B5, B4, JIS-B5, JIS-B4, US Letter, US Legal, Tabloid), and does the saved PDF come out at the poster's size? If a dialog lists only other sizes, what the step should say is yours to decide (record 30 §10). In Safari, does the PDF come out at the poster's size and keep the colours? Note what the dialog shows; the record's §10 needs it.
- [ ] ⌘P in Firefox and Safari opens the print window (not the browser's own print of the editor), and the popup blocker lets it through. Firefox with its blocker on: MEASURED (`print-path-check.mjs` blocker: a window the page opens by itself is blocked, ⌘P's window opens, no alert). Chrome and Safari: UNVERIFIED (Playwright's Chromium and WebKit open even a window no one asked for).
- [ ] The print window's toolbar and steps sit above the poster, also in a window narrowed to 500 px and with a poster named after a long title (they covered up to 31 px of its top at 700 px; HEADER).
- [ ] With a confirmation dialog open (Layout › a size preset asks "Change poster to …?"), ⌘P does nothing (the browser does not print the editor either). Ctrl+P on a Mac in a text block moves the caret up a line, as before. ⇧⌘P and ⌥⌘P are the browser's.
- [ ] Popups blocked: every entry shows "Popup blocked. Please allow popups for this site to use "Save PDF"." and nothing else changes (Preview stays open, the selection stays).
- [ ] The free PDF's "made with postr.sh" credit, bottom right, as before: a small square mark, not stretched, beside the text (under the sheet's scale it printed 0.2 or 0.3 in, stretched on 42 × 42 and 100 × 100; review round 2, R2-F2; its text now sits at the font's own spacing, 0.2 in shorter than main's at 48 × 36).
- [ ] With an input method composing text in a text block (Japanese or Chinese, letters still underlined), ⌘P: nothing prints and the browser's own print of the editor page does not open; after committing the text, ⌘P opens the print window (review round 2, R2-F3). **Owner check (UNVERIFIED by the instruments, which simulate the composition in Chromium):** does a macOS input method hand ⌘P to the page while text is marked?
- **Not changed (record 30 §10):** the Staples help keeps its own sentence about the dialog (hidden since record 29, §34); the editor's hints no longer print since record 31 (§36; they printed "Add references in Refs tab →" and "+ Upload figure", and in Playwright's WebKit an empty figure or logo printed without its dashed border, R1-X1, now nothing of the placeholder prints); ⌘P is installed for read-only viewers too (no viewer reaches the editor today); a PDF made without the print dialog, PNG, bleed and crop marks are out of scope.

# PART 16 — EXPORTS: POSTR'S CHARTS IN POWERPOINT, NO EDITOR HINTS IN ANY EXPORT (record 31)

## 36. A chart is a picture in the PowerPoint file; no editor hint prints

Record `docs/fixes/31-exports-charts.md`; browser instruments `apps/web/scripts/pptx-export-check.mjs` (every chart form at two sizes, captions on each side, notes, turned charts, a poster over 56 in, blocks left empty: the PowerPoint file a term holder downloads, read back, LibreOffice's PDF of it and the app's own reader; the print document's hints) and `apps/web/scripts/print-path-check.mjs` HINT (the editor's hints in the print document from every entry). PowerPoint and Keynote are not driven by the instruments: the checks marked **(by hand)** need them.

- **Set up:** a term holder (or a pack holder with a credit). A poster with charts made in Postr: Figure › Make a figure › "I don’t have data yet" › a shape › Insert selected figures (several forms: bar, line, a horizontal bar, a heatmap); resize one to 12 × 9 in, give one a caption on the left (Edit › caption left) and one a note; turn one with the rotate handle.
- [ ] Export › PowerPoint: the file downloads, and the Export tab says nothing about charts (no note under the button about a chart). **(by hand)** Open it in PowerPoint: each chart is a picture where the chart sits on the poster, the same size, its text at the editor's size (18 pt ticks, 24 pt axis titles at full size); its caption ("Figure N. …", small, muted, italic) and note are text boxes where the editor shows them; the turned chart is turned the same way, with its caption. Right-click a chart › Format Picture: its alternative text is its caption. Zoom in: the picture is sharp (300 px per inch at the poster's size for a chart up to about 186 sq in; a larger chart has fewer, at most 4096² px in all: a chart filling a 48 × 36 in poster about 110 px per inch, its smallest text still to be read at print size).
- [ ] The chart's text in the picture is the poster's font (with Source Sans 3, the chart's labels look like the poster's body text, not Arial or Helvetica). **(by hand)** Compare one chart's tick labels in the editor and in PowerPoint side by side.
- [ ] A poster over 56 in on a side (e.g. 94 × 48): the yellow half-size note, and in PowerPoint each chart at half its size with everything else (print at 200%).
- [ ] Before exporting, select a chart (click it): the file still has the chart picture, at the same size as when it is not selected (7.8 × 6 in for an 8 × 6 in block in both, record 31 §8), with no handle or icon in it.
- [ ] A chart that cannot be drawn (its box says "Something went wrong rendering this chart."): the file leaves it out, and under the PowerPoint button the Export tab says "A chart could not be drawn, so the PowerPoint file leaves it out."; its caption is still in the file.
- [ ] **A chart still drawing** (review round 1, R1-F2): in Chrome's DevTools, Network › throttling "Slow 4G" (or slower), reload the poster and click Export › PowerPoint while a chart still shows "Rendering chart…". The button stays busy ("Building slides…") until the charts show, then the file downloads with every chart and no note about a chart. With a pack: the count goes down by one. Throttle harder ("3G", or a custom 20 s latency) so a chart is still drawing 10 s after the click: no file, the note "A chart is still drawing, so nothing was exported. Try again in a moment.", the pack's count unchanged (no credit used), no "Something went wrong"; once the charts show, Export › PowerPoint again gives the file with them.
- [ ] **Preview while the export waits** (review round 2, R2-F1): with the network throttled as above, click Export › PowerPoint while a chart still shows "Rendering chart…", then at once "👁 Preview poster" just above it. Stay in Preview more than 10 s, then Back to Editor: no file came, the pack's count is unchanged, and under the button the note "The poster was hidden in Preview, so its charts could not be copied and nothing was exported. Try again." (not "A chart could not be drawn"). Again, but come back within a few seconds: the file downloads once you are back and the charts have drawn, every chart in it. Again, and press the browser's Back to the dashboard while the button is busy: no file downloads and no credit is used.
- [ ] **Scrolling while the file is built** (review round 1, R1-F1): zoom the poster in (pinch or Ctrl + scroll) until the workspace scrolls, click Export › PowerPoint and scroll the poster at once: in the file each chart's caption and note sit right under (or beside) its picture as in the editor, not shifted by the scroll.
- [ ] The Export tab's line under the button reads "One editable slide. Text, images and tables become PowerPoint text boxes, pictures and tables. Charts made in Postr become pictures. The file has the plain design." The About page's "Iterate, export, print" card ends "Charts made in Postr are included as pictures." (French: « Les graphiques créés dans Postr y sont inclus sous forme d’images. »).
- [ ] Leave blocks empty: a figure with no image ("+ Upload figure"), a logo with none ("+ Logo"), the authors block with no author ("Add authors in sidebar →"; with an institution, the institution shows under it), the references block with none ("Add references in Refs tab →"). Export › "⎙ Save PDF" (and the top bar's Save PDF, Preview's Print, ⌘P): none of those prompts prints; each empty block is empty space (the institution prints). An empty heading still prints its number ("1."), in the PDF and the PowerPoint file, and an empty figure with a caption place its "Figure N." label in the PDF: numbering, not a hint (an owner question, below). Export › PowerPoint: no "References" heading for the empty references block, and no prompt text anywhere. The dashboard thumbnail after editing shows no prompt either.
- [ ] The free PDF still prints every chart, as before (`chart-print-size-check.mjs` and `print-path-check.mjs`, record 31 §8).
- **Not changed (record 31 §10):** charts are pictures, not editable PowerPoint charts (Later); a figure caption on an image block (not a chart) is still placed by the writer's own one-line layout, so a long caption can run over its picture in PowerPoint (its place measured, the overlap inferred; Later); an empty figure still prints its "Figure N." caption label over the empty space in the PDF, and an empty heading its section number in the PDF and the PowerPoint file (an owner question, review round 2's R2-F3); a chart still drawing when you click Save PDF (or ⌘P) prints as an empty box: the print window must open inside the click and does not wait (MEASURED: 0 of 2 charts in the print document; review round 1's correction, found while correcting; PLAN's record 31 queue); the LaTeX export (hidden) still has no charts.

# PART 17 — PASTING INTO A TABLE AND INTO TEXT (record 32)

## 37. A paste fills the table from the cell you are in; pasted text takes the poster's style

Record `docs/fixes/32-table-paste.md`; browser instrument `apps/web/scripts/table-paste-check.mjs` (its claims are named after each check: it puts clipboard shapes written from what Excel, Word, Google Sheets and Google Docs are known to copy on the engine's clipboard with a real ⌘C, then presses ⌘V; a real copy from each application is this flow's). Do it in Chrome, Firefox and Safari, signed in or as a guest.

- **Set up:** a poster with a table that has text in every cell (type a word in each), and Excel or Numbers, Word or Pages, and Google Sheets and Docs open in other windows.
- [ ] Copy one word from a web page or a text editor (no tab, no line break), click at the end of a cell's text, paste: the word goes into that cell after its text; the table keeps its rows and columns and every other cell keeps its text (T1). Copy a bold, coloured word from a web page and paste it into a cell: it stays bold, in the table's colour and font, not the page's.
- [ ] Copy a range of 2 rows by 3 columns in Excel, click into the table's second row, first column, paste: the six cells fill the table from there, across and down; the cells above and to the right keep their text (G1, G2). One ⌘Z (Ctrl+Z) brings the table back exactly as it was (G4).
- [ ] Copy a range larger than the table (6 rows by 5) and paste it into the first cell: the table grows to 6 by 5 and every copied cell is there (G3). Paste a 2 by 2 range into the table's last cell: it grows by a row and a column.
- [ ] In Excel, merge two header cells, put a line break in a cell (Alt+Enter, ⌥⌘Enter on a Mac) and leave one cell empty; copy the range and paste it into a cell: the merged header's text sits in its first cell with an empty cell beside it, the cells after it keep their columns, the line break shows, the empty cell is empty. "p < .05" reads "p < .05". (MEASURED on a shape of Excel's clipboard, `T-excel-html`; a real Excel copy is UNVERIFIED.)
- [ ] Copy a Word table (bold header, a superscript, a cell of two paragraphs) and paste it into a cell: bold and the superscript stay (Word writes its bold with a style of its own, `mso-bidi-font-weight:normal`, which an earlier version of this fix read as "not bold": review round 1, R1-F1), the two paragraphs are two lines in one cell, Word's font and colour are not kept (`T-word-html`). The same with a Google Sheets range with a cell merged down two rows (`T-sheets-html`): Sheets' bold header comes in plain (bold Sheets sets by style is not kept; record 32 §10).
- [ ] Copy a single Excel cell and paste it into a cell that has text: the cell takes the copied value in place of its text (one cell of a grid replaces the cell, as in a spreadsheet; the table tips say so); nothing else changes (`T-one-cell-html`).
- [ ] Copy a bold word from Word and paste it into a cell, then into a text block: it stays bold in both (`T-word-line`, `F-text-word`; R1-F1). Copy a long sentence from Word (one that Word's file wraps over two lines) and paste it into a cell, a text block and the title: it is one line, with no line break in the middle (`T-word-wrap-line`, `F-text-word-wrap`, `F-title-word-wrap`; R1-F3). In Firefox, copy a sentence from a web page whose source wraps it and paste it into a cell and a text block: the same (`T-web-wrap-line`, `F-text-web-wrap`). In Firefox, type two lines in a text block (the second after Shift+Enter) with a double space in one, copy them and paste them into another text block: the line break and the double space stay (`F-text-inner-copy`; a line indented with spaces after Enter loses its indent, on main too).
- [ ] Triple-click a sentence on a web page (the whole paragraph is selected), copy it, click at the end of a cell's text and paste: it goes in after the cell's text as one line, bold kept; the cell below keeps its text and no blank line is added (`T-triple-line`; in Chrome the copy ends in two line breaks, which before review round 1 made a second row that emptied the cell below, R1-F2).
- [ ] Copy two lines from a text editor and paste them into a cell: each line is a row (a line break makes a grid, the rule's design call); ⌘Z puts it back. A line ending with one line break pastes into the cell as one line (`T-line-and-newline`); two lines ending with a blank line are two rows, and the cell below them keeps its text (`T-lines-trailing`, R1-F2).
- [ ] In a text block, paste text copied from a web page in red on yellow in a large serif font, with some bold, italic, underlined, subscript and superscript words: the bold, italic, underline, sub and sup stay; the red, the yellow, the font and the size do not (C1–C3). Paste into the title: the same, on one line. Text already on the poster keeps the colours you gave it.
- [ ] Copy a Google Sheets range and paste it into a text block: no style text such as "td {border: …}" appears, only the cells' words, one per line (`F-text-sheets`). Copy a paragraph from Google Docs and paste it into a text block: it is not bold unless it was bold in Docs (`F-text-docs`; bold Docs sets by style is not kept, record 32 §10).
- [ ] Copy text that looks like markup into a table cell, for instance `<b>x</b>` from a text editor: it shows as typed, with the angle brackets; nothing turns bold (X).
- **Not changed (record 32 §10):** a range of cells selected by dragging is not a paste target, since no cell has the caret (what ⌘V does then differs by engine, record 32 §10, I-drag-range: note what you see); pasting an image into a cell does what the browser does (out of record 34's scope too); with nothing in edit focus, ⌘V makes a new table, image or text block since record 34 (§39), and blocks themselves are copied, cut and pasted since record 35 (§40); inserting rows or columns in the middle of a table is on the Later list; comma-separated text is not split into cells; in tab-separated text with no HTML copy, a cell quoted because it holds a line break is split at the line break.


# PART 18 — TEXT SIZE: ONE CONTROL FOR THE WHOLE POSTER (record 33)

## 38. [A−] Body 36 pt [A+] in the top bar

Record `docs/fixes/33-text-size.md`; the MVP design doc `docs/launch/mvp-editor/bounded-designs.md` §3.7; browser instrument `apps/web/scripts/text-size-check.mjs` (the five templates, the welcome poster, bodies set by hand at 34, 30, 24 and 52 pt and ratios set level by level: every level's drawn size against the rule at every size, the exact round trip, Undo and Redo, the keyboard, the caret, the Style tab, the Edit tab's note, the print document, the PowerPoint file, the top bar at 1024 and 1280 px; Chromium, Firefox, WebKit).

- **Set up:** any poster in the editor, the sidebar open. The numbers below are for a poster at the editor's default sizes (Style › Typography 101 / 58 / 36 / 36: the instrument's posters). A new poster opens with its title at 158 instead (the database's default; record 37 R37-1, PLAN's Later list): there one A+ reads 176 / 64 / 40 / 40 and one A− back 158 / 58 / 36 / 36 (`new-row-defaults`), and after A+ PowerPoint's title is 176 pt, not 112 (the file writes the sizes the editor draws, PPTX).
- [ ] The top bar reads, from the left: Undo, Redo, then **A− · Body 36 pt · A+**, then **Glow up** (§47), and Save PDF at the right end. Hover each button: "Decrease text size (body to 32 pt)", "Increase text size (body to 40 pt)".
- [ ] Press A+ once: every body text, heading, the title and the authors grow together; the label reads "Body 40 pt"; the title is 112 pt in Style › Typography (it was 101, shown rounded from 100.8; × 40 ÷ 36). Press A− once: everything is back, Style › Typography shows 101 / 58 / 36 / 36 again.
- [ ] Press A+ until it greys (48 pt): its tooltip says "Largest text size: the body is 48 pt or more", and pressing it does nothing. Press A− until it greys (28 pt): "Smallest text size: the body is 28 pt or less". Press A+ back to 36: the sizes are those you started with.
- [ ] Press A+ twice, then ⌘Z (or the top bar's Undo) once: the body is at 40 pt (one step back); ⌘Z again: 36 pt; ⌘⇧Z: 40 pt. Every press is one step, all four levels at once.
- [ ] Click into a text block, type a word, click A+ with the mouse, type more letters: the letters land right after the word (the caret never left the block). ⌘Z removes the letters, the next ⌘Z the size change, the next the word.
- [ ] Click a text block, then Shift+Tab until A+ has the focus ring; press Enter, then Space: two steps up, the focus still on A+. Press ↓, Backspace, Delete there: the block does not move or disappear, and its text is unchanged.
- [ ] Style › Typography › Title: type 120. Only the title changes. Press A+: the title becomes 133 pt (120 × 40 ÷ 36) and the rest steps as before — the new ratio is kept.
- [ ] An older poster whose body was typed by hand (e.g. 34 pt in Style › Typography): the label reads "Body 34 pt"; A+ goes to 36, A− to 32. A body of 24 pt: A− is greyed, A+ goes to 28. A body of 52 pt: A+ is greyed, A− goes to 48.
- [ ] Select a text block, open the Edit block tab: the note reads "Type on the poster to edit this block. A− / A+ in the top bar change the size of every text level together (title, headings, authors and body); the Style tab, under Typography, changes one level."
- [ ] After A+, Save PDF (top bar): the print window's text is at the new sizes (compare the title with the editor). Export › PowerPoint (a term holder): **(by hand)** in PowerPoint, the title's size is 112 pt and the body's 40 pt.
- [ ] Layout › Auto-Arrange after A+: no text size changes (record 28's rule, kept).
- [ ] At 1024 × 768 and 1280 × 800, with the sidebar shown and hidden (⌘/): Undo, Redo, the text-size group, Glow up and Save PDF sit on one row without overlapping, the label on one line. (Below 520 px Glow up is a picture alone, below 440 px it is hidden: `glow-up-check.mjs` BUTTON.)
- [ ] ⌘⇧> and ⌘⇧< (Ctrl+Shift+> / < off a Mac) do nothing to the text size (left unbound on purpose: in PowerPoint they size the selection).
- [ ] Style › Typography › Body: select all and press Backspace (the field reads 0, the body text disappears). The label reads "Body – pt"; A− is greyed ("No body size: A+ sets the body to 28 pt"); A+'s tooltip says "Increase text size (body to 28 pt)". Press A+: the body text is back at 28 pt, the title, headings and authors are unchanged, the label reads "Body 28 pt". ⌘Z: the field reads 0 again (review round 1, R1-F1).
- **Not changed (record 33 §10):** size per block or per word; ⌘⇧> / ⌘⇧<; sizes that follow the sheet size; the readability guideline on ratios set by hand; Auto-Arrange stepping text (owner decision 2026-10-07: it never changes a size). A figure's caption follows the body by its own older rule (the body × 0.85, rounded to whole poster units), so it moves in 7.2 pt jumps, not with the body's ratio (Later list). A round trip across a reload, or one with a Style-tab edit and its Undo between the presses, can end a few units in the last place away (the title 14 → 13.999999999999996 units: invisible, the fields, the label and the drawn size are the same). Near a size the label rounds: a body of 47.9 pt reads "Body 48 pt", and A+ (which scales every level) leaves it reading 48 (an owner call, PLAN's Later list). **Fixed by record 37 (§40):** a title above 216 pt, a heading above 100.8 pt or authors above 72 pt were reset to the default the next time the poster was opened, from the Style tab or after A+; they are now kept. Below about 385 px wide with the sidebar hidden the text-size group runs under Save PDF (the editor shows its phone notice below 640 px).

# PART 19 — PASTE ON THE CANVAS AND DROP FILES ON IT (record 34)

## 39. ⌘V with nothing being edited makes a block; an image pasted into text lands beside it; dropped images become image blocks

Record `docs/fixes/34-paste-drop.md`; browser instrument `apps/web/scripts/canvas-paste-check.mjs` (its claims are named after each check; it puts images on the engine's clipboard from the page, text by a real ⌘C of a copy source it adds, and drops files through the browser's DevTools or page-made drag events, so a copy from another application and a drag from the desktop are this flow's). Do it in Chrome, Firefox and Safari, signed in and as a guest (open `/p/new` signed out).

- **Set up:** a poster with its starting layout; a screenshot on the clipboard (⌘⇧⌃4 on a Mac, Win+Shift+S on Windows); Excel or Numbers, Word, a web page with styled text; a folder with two or three PNG or JPEG figures, a PDF, and an image over 10 MB.
- [ ] Click the empty grey area around the poster (nothing selected, no text being edited), paste the screenshot: once it is uploaded (a moment), a new image block appears in the middle of the part of the poster you see, 15.5 in wide (or 14 in high for a tall picture), showing the picture with its shape, selected (B3). One ⌘Z (Ctrl+Z) removes it (U). Zoom in, scroll to a corner of the poster and paste again: the block lands in the part you see, on the poster (`L-zoomed`). The same at 100 % (`L-100`).
- [ ] Select an EMPTY image block without opening its file picker (drag a small box from beside it across it), paste the screenshot: that block shows the picture, keeps its width and takes the picture's shape; no new block (B3F). One ⌘Z empties it. Select an image block that holds a picture and paste: a new block is made; the selected one is unchanged (`B3-selected-filled`).
- [ ] Copy a range from Excel (or a Word table), click the grey area, paste: a new table block holding the cells (B2), as a paste into a cell would fill them (§37). Copy text with tabs from a text editor and paste it the same way: a new TEXT block holding the text, not a table (B4). Copy styled text from a web page (coloured, large, bold) and paste it: a new text block, bold kept, in the poster's colour, font and size. Select a text block without editing it (drag a small box across it) and paste text: a new text block; the selected one is unchanged.
- [ ] Copy a picture together with words (Word's figure with its caption, a web page selection with an image and text) and paste on the grey area: a text block with the words (an image with text is text, by the rule); the picture is not pasted. Right-click a picture on a web page, "Copy Image", and paste: an image block, in every browser, also where the browser puts the picture's address beside it as text (`B3-img-address`; before record 34's review round such a copy pasted nothing, R34-2); the same into a text block puts the image beside the text (`A3-img-address`). Copy an image's address only ("Copy Image Address"): a text block holding the address (B4, `B4-address`). A copy that holds only the `<img>`, with no picture and no words, makes nothing (B5).
- [ ] Drag across a table's cells to select several, then paste text with tabs: no new block appears beside the table (`F-cell-range-tsv`, RNG; Chrome made one before the review round, R34-3). In Firefox and Safari the cell that keeps the caret takes the paste as §37 says (Firefox from the first cell, Safari from the cell where the drag ended: note what you see); in Chrome nothing happens. Filling the selected range itself is on the Later list.
- [ ] Click at the end of a text block's words in the left column and paste the screenshot: a new image block appears to the right of that text block, its top level with the text's top, ½ in away; the text is unchanged, and the image block is selected (A3). Do it in the right-hand column, where there is no room to the right: the image block goes just below the text as you see it (not below the block's empty frame). Do it in the title: below the title.
- [ ] Drag one figure from the Finder or Explorer onto an empty part of the poster: an image block appears centred where you let go (DR), the picture's shape kept. Near the poster's bottom edge: as close to that point as the poster allows, still on the poster. Zoomed in: still where you let go. Drag three figures at once: three blocks, each 1 in down and right of the one before (DM); one ⌘Z removes all three. Near the poster's bottom edge each is kept on the poster, so the next may sit level with or above the one before (R34-9).
- [ ] Drag a figure onto an image block: its picture is replaced, the block keeps its width and takes the new picture's shape (DI). Onto an empty image block: it is filled; one ⌘Z empties it. Drag a second figure onto the same block before the first has uploaded (easiest on a slow connection): the block shows the second picture, and one ⌘Z goes back to before both (`D-twice-same-block`, DQ; before the review round it drew nothing until a reload and took two ⌘Z, R34-1).
- [ ] Drag a PDF onto the poster: today's message ("… doesn't look like an image …"), nothing added, and the browser does not open the PDF in the tab (DX). Drag a figure and a PDF together: the figure is placed, the PDF named in the message. Paste or drag an image over 10 MB: today's message ("… too large … under 10 MB"), nothing added (TEN).
- [ ] Click in Layout › Poster name, the width field, the Figure tab's code box, the Authors tab's "Paste author list" box or the References tab's paste box, and paste text and then the screenshot: the field takes the text; no block is made either time. Open the size dialog (Layout's width field, ↑, Enter) and paste: nothing is made (F). If a chart shows "Something went wrong rendering this chart", press its "Send Feedback", click the dialog's heading and paste: nothing is made on the poster behind it (`F-feedback-text`; before the review round a block was, R34-7).
- [ ] As a guest, paste a screenshot and drag a figure onto the poster: the same as signed in (G); reload: the pictures are still there.
- [ ] The image block's own "+ Upload figure": pick a figure; one ⌘Z empties the block again (UP; it took three before record 34, the first putting back a picture that drew nothing). Pick an image over 10 MB: the message, and the block stays empty (UPX; before, it kept a broken picture).
- [ ] Undo after a replace (§3.3 D, record 35): drag a PNG onto an image block holding another PNG, then ⌘Z: the block takes its old size and shows the old picture, also after a reload (every upload writes a new file name since record 35; before, the two files shared a name, the upload replaced the old one, and ⌘Z showed the new picture squeezed into the old box: `D-on-image`, §40's `C-replace-undo`). With a JPEG dropped onto a PNG, the same (`D-on-image-jpg`).
- **Not changed (record 34 §10):** copying, cutting and pasting blocks themselves, and a ⌘D copy of an image block sharing its file, are record 35's (§40); a picture pasted into a table cell does what the browser does; dragging text, or blocks between posters, is not handled; SVG pasted as text is text; a file dropped on the sidebar or the top bar is the browser's (it may open it in the tab); a new image block appears once its picture is uploaded (on a slow connection, a moment after ⌘V, with nothing shown meanwhile: a second ⌘V then makes a second, identical block on top of the first, and a ⌘Z pressed meanwhile undoes your step before it, which ⌘⇧Z then no longer brings back; `I-double-paste`, `I-undo-during-upload`, R34-4, Later list); a tall picture pasted into the empty block Insert › Image has just made grows it below the poster's bottom edge, as "+ Upload figure" does (`I-insert-then-paste-tall`, R34-6, Later list).

# PART 20 — SELECT AND MOVE LIKE POWERPOINT (record 36)

## 40. The selection's keys: menus keep their keys, Esc, ⌘A, the fine nudge, a group drag undone in one step

Record `docs/fixes/36-select-move.md`; the MVP design doc `docs/launch/mvp-editor/bounded-designs.md` §3.4; browser instrument `apps/web/scripts/undo-history-check.mjs --only SM` (`lib/selectMoveScenarios.mjs`: real keys on the focused element, real mouse drags, distances read where they are drawn; Chromium, Firefox, WebKit through Playwright, so a physical keyboard, Windows and real Safari are this flow's). Do it on a Mac (⌘) and on Windows (Ctrl), in Chrome, Firefox and Safari.

- **Set up:** any poster in the editor with a text block, a table and an image; the sidebar open.
- [ ] Click a block's frame (not its text) to select it, open the Style tab and click the font menu (or reach it with Tab). Press Backspace, Delete, → , ⌘D (Ctrl+D) and ⌘A (Ctrl+A) there: the block is not removed, moved, copied or deselected (K0; before record 36 Backspace deleted it, OF-11). Press Esc there: the block stays selected. **Safari:** with text selected inside a table cell (drag across two cells first), forward Delete (Fn+Delete) on the focused menu may delete that text (Playwright's WebKit does: the engine's own edit, U-10's family, PLAN's Later list): note what you see.
- [ ] Click into a text block's words (the caret blinks) and press Esc: the caret goes, the block keeps its selection frame (K1). Press Delete: the whole block goes; ⌘Z brings it back. The same from inside a table cell: Esc leaves the cell, the table stays selected. Press Esc again (nothing being typed): nothing is selected.
- [ ] Select two blocks (click one frame, Shift+click the other) and press Esc: both are deselected (K1d).
- [ ] In a text block type " /al": the symbol menu opens. Press Esc: only the menu closes, the caret stays in the text; a second Esc leaves the text (K1s). With a block selected, Layout › 3-Column Classic opens its dialog; press Esc: the dialog closes, the block is still selected and nothing changed (K1m).
- [ ] Right-click an image: its menu (Duplicate, Bring Forward, Send Back, Delete) opens. Press Esc: the image stays selected; the menu stays open until you click elsewhere (it has no Esc of its own yet: the block menu's own fix, record 36 §10).
- [ ] Click the empty grey area (nothing selected) and press ⌘A (Ctrl+A): every block is selected except the small credit mark in the bottom corner (K2; on a poster that has one). Click into a text block and press ⌘A: the text's own words are selected, the blocks are not (K2t).
- [ ] Select an image by its frame. Press → and ↓: it moves ½ in each way (not snapped: a block on the grid stays on it, one off it stays off it). Press ⌘→ and ⌘↓ (Ctrl+→ and Ctrl+↓ on Windows): 0.1 in each (K3f; before record 36 that was Shift + arrow). Press Shift+→, ⌥→ (Alt+→), Shift+⌘→, and Ctrl+→ on a Mac (⌘ is not the key on Windows): the image does not move (K3x). With a block selected the editor cancels these keys, so none of them leaves the editor (record 36, R36-2, decided at merge): **Windows and Linux:** Alt+← does nothing (it is the browser's Back only with nothing selected). Separately, an edit made just before leaving the page is saved since record 38 (before it, in Chromium and WebKit a nudge followed at once by the page's own Back was not saved, `SM-I-arrow-chords-leave`; §41 has the checks). On a Mac, note what Ctrl+← does (Playwright's WebKit went Back; macOS normally gives Ctrl+← to Mission Control).
- [ ] Press ← until the image reaches the poster's left edge, then once more (it cannot move): one ⌘Z moves it back by the last step, not nothing (K3e, record 36's review R36-1).
- [ ] Select the references block and the table (click, Shift+click), drag inside the dashed frame around them: both move. Press ⌘Z once: both are back exactly where they were; ⌘⇧Z: both move again (K4m; before record 36 the first ⌘Z did nothing visible, OF-06). Drag the frame's bottom-right corner handle: both grow; one ⌘Z puts both back, place and size (K4r). Drag the frame away and back to where you pressed, or zoom in and drag it a hair (less than half a grid step), then press ⌘Z once: the last real drag is undone, not nothing; the same with an image dragged by its move handle (K4j, R36-1).
- **Not changed (record 36 §10):** Tab to step through blocks; a selection pane; Group and Ungroup; resizing or rotating from the keyboard; typed size and position fields; ⌘D on several blocks (copy and paste covers it, the next fix). Shift+click on an IMAGE (or a logo) replaces the selection instead of adding to it (older than record 36, `SM-I-shift-click-image`; PLAN's Later list): use the rubber band or start the Shift+click on the other kind of block. With nothing selected, ⌘← is left to the browser, as before (in Chrome on a Mac that may be Back: note what you see).

# PART 21 — TEXT SIZES KEPT WHEN A POSTER REOPENS (record 37)

## 41. A size you set comes back as you set it; a poster from before the calibration still opens at today's sizes

Record `docs/fixes/37-load-size-cap.md`; browser instrument `apps/web/scripts/text-size-check.mjs --only reload-,old-default,font-not-listed,new-row` (claims RELOAD, RELOADSTYLE, RELOAD12, RELOADONE, STALE, STALEEMPTY; information, among others, `new-row-defaults`, the sizes a new poster opens at and the Body 12 step on it; Chromium, Firefox, WebKit). Do it in Chrome, Firefox and Safari.

- **Set up:** each step on a new poster (dashboard › "+ New poster"), the sidebar open; wait for the save pill to read "Saved" before each reload. A new poster opens at title 158, heading 58, authors 36, body 36 in Style › Typography (the database's default for a new row, not the editor's 101 for the title: record 37 §10, R37-1, PLAN's Later list); the steps change these sizes, so one poster per step.
- [ ] Style › Typography › Heading: type 110. Wait for Saved, reload the page: the field still reads 110 and the headings are as large as before the reload (RELOADSTYLE; before record 37 they came back at 58).
- [ ] Style › Typography › Title: type 432 (the field allows it although its arrows stop at 200). Reload: the title is still 432 (RELOADONE; one size that happens to be an old default's is not an old poster).
- [ ] Style › Typography: Title 170, Heading 80. Press A+ three times (Body 48 pt: the fields read 227 and 107). Reload: 227 and 107 again (RELOAD; before: 101 and 58).
- [ ] Style › Typography › Body: type 12. Press A+ once (Body 28 pt: every level × 28 ÷ 12, so on a new poster title 370, heading 134, authors 84). Reload: the same four numbers (RELOAD12; before record 37 the title, heading and authors came back at 101, 58 and 36).
- [ ] **(by hand, a test database only, never production)** A poster row whose data still holds the posters table's first default (title 60, heading 28, authors 22, body 18 in `styles`, sizes in poster units; the whole JSON is `apps/web/scripts/lib/textSizePosters.mjs` `OLD_DEFAULT_DATA`, or `git show 853ec1c:supabase/migrations/20260408000100_posters.sql`): open it in the editor: Style › Typography reads 101 / 58 / 36 / 36 and the text is drawn at those sizes (STALE; with no blocks the 3-column template is laid out, STALEEMPTY). The same row with only the body changed (60 / 28 / 22 / 9): opens as stored, title 432 (record 37's rule: all four sizes or none).
- [ ] Layout's width 100 and height 10 in (each Enter, then "Change size"), the palette "Nature / Biology", the font DM Sans; reload: all kept (`reload-siblings`, information).
- **Not changed (record 37 §10):** a new poster starts at title 158 pt, not 101 (the database's default; R37-1, PLAN's Later list). Delete every block of a poster, pick a palette, reload: the starting 3-column layout comes back and the palette is Classic again (`reload-emptied-…`, MEASURED, PLAN's Later list: the editor lays a template out for any poster with no blocks, which a new poster and an emptied one share). The readability guideline still advises sizes (the ceilings were never a guideline the app showed); nothing enforces a size; the Style tab's 200 pt is still only the fields' arrows' limit.

---

# PART 22 — TEXT EDITING LIKE POWERPOINT: x² AND x₂, THEIR KEYS, THE "/" MENU (record 39)

## 42. The format bar's x² and x₂, PowerPoint's superscript and subscript keys, sub- and superscript kept everywhere, "/" only at the start of a word

Record `docs/fixes/39-text-editing.md`; the MVP design doc `docs/launch/mvp-editor/bounded-designs.md` §3.2 "Text editing rules"; browser instrument `apps/web/scripts/keep-work-check.mjs --only TE` (`lib/keepWorkTextEdit.mjs`: real keys and clicks in a text block, what was stored read from the fake backend; Chromium, Firefox, WebKit through Playwright, so a physical keyboard, Windows, keyboard layouts other than US English and real Safari are this flow's). Do it on a Mac and on Windows, in Chrome, Firefox and Safari (Edge on Windows).

- **Set up:** a new poster (`/p/new`), signed in with a term or pack plan for the PowerPoint step.
- [ ] Type "Water is H2O" in a text block, select the "2" (Shift + ←): the bar over it reads **B · I · U · x² · x₂ · • · 1. · Clear**. Hover x² and x₂: their tips say "Superscript (⌃⇧=)" and "Subscript (⌃=)" on a Mac, "Superscript (Ctrl+Shift+=)" and "Subscript (Ctrl+=)" on Windows (T1).
- [ ] Click x²: the "2" goes up and smaller, x² shows pressed and stays selected. Click x² again: back to normal, x² unpressed. Click x² then x₂: the "2" goes down; x₂ pressed, x² not (they exclude each other).
- [ ] With the "2" superscript, press ⌘Z (Ctrl+Z) once: the superscript goes, "H2O" stays; ⌘⇧Z (Ctrl+Y) puts it back.
- [ ] Select part of a bulleted list (make one with •): • shows pressed, 1. not. Make a word bold with B: B shows pressed (in Firefox it used to stay unpressed).
- [ ] The keys, with the "2" selected: **Mac** Control + Shift + = makes it superscript, again removes it; Control + = subscript; ⌘ + Control + Shift + = (Microsoft's shortcut table) also superscript; ⌘ + = still zooms the page (the browser's). **Windows** Ctrl + Shift + = superscript, Ctrl + = subscript; **check the page does not zoom** when you press them in text (UNVERIFIED in a real Windows browser: Playwright's keys reach the page only). Click the grey area outside the poster and press Ctrl + = (Windows): the browser zooms, as before; nothing on the poster changes. In text, Ctrl + the numeric keypad's + (Windows): the browser zooms and the text does not change (record 39's review, R1-F3). With only a caret in the text (nothing selected) the keys do nothing (PowerPoint would switch the next letters typed: not built, record 39 §10).
- [ ] **Keyboard layouts other than US English** (German, French, UK): note which keys the = and + are, and whether Ctrl / Control with them gives subscript and superscript. Expected from the editor's reading (dispatched keydowns, MEASURED; a real keyboard UNVERIFIED): **German** Ctrl + the "+" key (no Shift) subscript, Ctrl + Shift + 0 superscript, Ctrl + the ´ key (where the US = is) subscript; **French** Ctrl + = subscript. On German Windows check that Ctrl + "+" in text does not zoom the page (it is that browser's zoom-in, cancelled in text).
- [ ] Make "H2O" (superscript 2) and "CO2" (subscript 2), then type more words after them: they stay. Reload the page: still there. Export › ⎙ Save PDF: the print window shows them raised and lowered. Export › PowerPoint: open the file in PowerPoint (and Keynote): the "2"s are superscript and subscript (T3). Copy "H2O" with ⌘C into another text block with ⌘V: still superscript. Select ONLY the raised "2" and copy it into another block: still superscript (Chrome and Safari used to paste a plain 2); cut it with ⌘X: it goes, ⌘Z puts it back, ⌘V elsewhere pastes it raised. Note: typing right after a subscript at the end of a block continues in subscript (select it and press x₂ to take it off).
- [ ] The "/" menu: in an empty text block type "/": the menu opens with 65 symbols, the first highlighted. Press Esc: only the menu closes. Type "al", press Enter: the menu closes and a new line starts, "/al" stays (no α) (T4). Type "x /a": the menu opens; press ↓ (the second entry, ≈, highlighted), then Enter: "x ≈". Start a new line, type "/al", press Tab: α, at the start of that line (the line before is not joined to it). The same on a line started with Shift + Enter, and on a Shift + Enter line inside a bulleted line (Firefox used to join it to the line before). In a text block near the bottom of the window, type " /": the menu opens above the caret, all of it in the window; press ↑: the highlighted last entry is in sight. With the menu open, Shift + ↓ selects text and closes the menu (Tab then inserts nothing). Type " /s" and click √.
- [ ] "/" inside a word is just a slash: type "n/a", Enter, "mg/kg", Enter, "w/", Enter, "μg/d", Enter, "see Fig. 2/", Enter: no menu opens, every line stays as typed (before record 39 "n/a" + Enter gave "nα").
- [ ] In the title, type "My /al" and press Enter: the menu closes; no symbol and no line break are added.
- **Not changed (record 39 §10):** size, font, colour, highlight or alignment on part of a block; strikethrough; indent levels; line spacing; Format Painter; new symbols; x² / x₂ for the next letters typed; ⌘/Ctrl + Space; the keys in table cells, captions and sidebar fields (the browser's there); the bar's buttons from the keyboard.

# PART 23 — COPY, CUT AND PASTE BLOCKS; EVERY IMAGE BLOCK HAS ITS OWN FILE (record 35)

## 43. ⌘C, ⌘X and ⌘V on blocks; ⌘D and Replace keep each picture apart

Record `docs/fixes/35-block-copy.md`; the MVP design doc `docs/launch/mvp-editor/bounded-designs.md` §3.3 table B order 1, table C, D; browser instrument `apps/web/scripts/canvas-paste-check.mjs --only C-` (it reads the clipboard by a real ⌘V into a field it adds, selects blocks with a rubber band, writes untrusted payloads by hand, and checks the files in a fake storage; a paste into another application and a real Safari are this flow's). Do it in Chrome, Firefox and Safari, signed in and as a guest. To select a text block without typing into it, drag a small box from beside it across it (a click puts the caret in it).

- **Set up:** a poster with its starting layout: type a word in a heading and in the text under it, and put a figure in the image block below ("+ Upload figure"). A second poster from the dashboard. A text editor and Word or Google Docs.
- [ ] Select the heading, the text and the figure (one box across them), ⌘C (Ctrl+C). Paste into the text editor: the heading's and the text's words, each on its line (C1). Click the grey area around the poster and ⌘V: copies of the three appear 1 in down and right of the originals, selected (C3); the copied figure shows the same picture. One ⌘Z (Ctrl+Z) removes the three (U).
- [ ] With the copies pasted, replace the copied figure's picture (Replace on its handle row) with another file of the same type, and reload: the copy shows the new picture, the original still the old one (D, DR). The same with ⌘D: select the original figure, ⌘D, replace the original's picture, reload: the duplicate keeps the old picture (`C-dup-file`; before record 35 both showed the new one).
- [ ] Replace a figure's picture with a file of the same type, then ⌘Z: the old picture comes back in its old box, also after a reload (DU; before, the new picture was squeezed into the old box).
- [ ] On a slow connection (the browser's developer tools › Network › a slow preset), type a word into a text, then select a figure and ⌘D and at once ⌘Z: the duplicate appears at once and ⌘Z removes it, the word stays; ⌘⇧Z brings the duplicate back with its picture. Press ⌘D twice quickly: the second duplicate lands 1 in further than the first. The same with ⌘C, then ⌘V and at once ⌘Z: the copy appears at once with its picture, ⌘Z removes only it (record 35 §9, R2-1: before, the step waited for the file's copy, ⌘Z undid the typed word and ⌘⇧Z could not bring it back, and the two duplicates landed on one place).
- [ ] Copy the three again, open the other poster (or the same poster in a second tab, or reload first), click the grey area, ⌘V: the copies land where the originals sit on their poster (not offset), the figure shows its picture (C5). On a poster made with the dashboard's Duplicate the copies are offset 1 in, as on the original (the two share their blocks' ids).
- [ ] Select the text and the figure, ⌘X (Ctrl+X): both disappear (C2). ⌘V: they come back where they were. ⌘Z removes them; ⌘Z again brings back the cut ones.
- [ ] Cut a figure (⌘X), open your other poster from the dashboard, turn the network off in the developer tools (Network › Offline) and ⌘V: the figure appears with its picture, keeps it once the tries have failed (about 5 s; then turn the network back on, let the poster save, and reload: still there), and no "couldn't be copied" message shows (record 35 §9, R3-1: before, the figure emptied and was lost from both posters). The same when storage refuses the copy for a reason that is not about the file (a permission refusal, an expired sign-in): the figure keeps its picture, shared with the cut figure's file until a Replace gives it its own; only a file storage says is not there gives an empty block, with "1 image couldn't be copied, so its block is empty.", and the same for ⌘D's duplicate (correction 5, the lead's rule on the final check's F35-FC-2; a refusal cannot be made by hand without changing the server's answer: `canvas-paste-check.mjs --only C-fc`). On a slow connection, ⌘V a copied figure, then at once drag it (or move another block with an arrow key) and, a moment later, ⌘Z: the drag or the move is undone and the figure keeps its picture (R3-3).
- [ ] Select the title and the authors line, ⌘C, ⌘V: nothing is pasted, and a message says "Not pasted: the poster already has a title and an authors block." With a heading in the selection too, the heading is pasted and the message says the same (C4). Select a logo of yours with a box across it (one added with Insert › Logo on a new poster: on a poster reopened since, Insert › Logo selects the Postr credit mark instead, and ⌘C with only the mark selected copies nothing; record 35 §9, R1-6), ⌘C, ⌘V: "Not pasted: the poster already has a logo." On a poster whose only logo is the Postr credit mark, a pasted logo goes in (the credit mark is not a logo).
- [ ] On a poster with the credit mark, select it with a text block and ⌘X: the text goes, the mark stays, "This credit stays on the canvas." (C2). ⌘C with only the mark selected copies nothing.
- [ ] Select a chart (an older poster that has one) with a text block, ⌘C: "Charts can't be copied, so the chart was left out."; ⌘V pastes the text only. ⌘X leaves the chart on the poster.
- [ ] Select a block (a box across it), then select some words in the sidebar (triple-click a tip's paragraph in the Insert tab) and ⌘C; paste into a text editor: the sidebar's words, not the block (PT; the first version of record 35 copied the block, §9).
- [ ] On a poster with references, double-click a word of the References block on the poster, ⌘C, and paste into a text editor: that word (R3-4: the second version of record 35 copied the block, with no words). A triple-click and ⌘C: the line.
- [ ] Click into a text and select some words, ⌘C, ⌘V elsewhere in the text: the words, as before (EDIT; a paste into a text, a cell or a field is the field's, record 32). Paste copied blocks into a text block: their words go into the text, no blocks.
- [ ] Copy a logo picked from the presets or from My Logos and paste it into another poster: an empty logo block and "1 image couldn't be copied, so its block is empty." (such a logo is stored as an address, not as a file of the poster; record 35 §10). Select it with a text block and ⌘X instead: the text goes, the logo stays, "1 picture stays on the canvas: it can't be pasted back." (R1-2). A logo you uploaded in the logo picker behaves the same until the poster is reopened; after a reopen it is stored as a file of the poster and copies with its picture.
- [ ] Paste the copied blocks into Word, Google Docs or an e-mail: the words come in; nothing else is expected **(by hand, UNVERIFIED)**. A rich text field may keep the copy's hidden data, which holds a figure's file path and so your account's id: a plain editable field with no paste handling of its own kept it in Chromium, Firefox and WebKit (record 35 §10, R2-4); whether Word, Docs or Gmail keep it is UNVERIFIED.
- [ ] As a guest, copy and paste the figure: the copy shows the picture; reload: still there (G).
- **Not changed (record 35 §10):** the right-click menu's Cut, Copy and Paste (the next fix); ⌘D on several blocks; copying between two accounts (a figure of another account's poster pastes empty, with the message); pasting blocks into a table cell or a text (their words go in); a copy pasted twice lands twice at the same place; pasted blocks and ⌘D's duplicate appear at once, a pasted figure showing its picture when it comes from your own posters (a figure of another account's poster: an empty block), and each takes its own file a moment later, also in the undo history (record 35 R3-3); when storage cannot copy it just then (offline, a server error on each try) or refuses for a reason that is not about the file (a permission refusal, an expired sign-in, a name that exists), the duplicate or the pasted figure keeps sharing its original's file, which nothing overwrites, until a Replace gives it its own name (R1-3, R3-1, correction 5); only a file storage says is not there leaves the duplicate or the pasted figure empty, with the message (correction 5); files no block uses stay in storage (one per Replace); a very large copy (a text over 100 000 characters, a table over 50 columns, 500 rows or 2 500 cells, tables over 2 500 cells together, more than 200 blocks) is not made: ⌘C and ⌘X say "These blocks are too large to copy." and copy or cut nothing (a payload from elsewhere over those bounds says "These blocks can't be pasted."); the browser's Edit › Copy and Edit › Cut menu items do not copy blocks (Edit › Paste pastes them); Ctrl+C and Ctrl+X on a Mac copy and cut blocks too.

# PART 24 — THE RULERS LINE UP WITH THE SHEET (plan item 4, fix 04)

## 44. The 0" marks sit on the sheet's corner at every zoom, scroll and window size; the rulers never print

Record `docs/fixes/04-rulers-match-sheet.md`; browser instruments `apps/web/scripts/ruler-check.mjs` (every mark at rest; `--frames`, every frame of an input; `--exports`, the copies), `ruler-paint-check.mjs` (the painted ticks) and `ruler-sync-check.mjs`, in Chromium, Firefox and WebKit through Playwright, so a real Mac's Safari, a Retina screen, Windows with its scrollbars and a trackpad's pinch are this flow's. Do it in Chrome, Firefox and Safari.

- **Set up:** a 48 × 36 in poster in the editor, the window about 1280 × 800, the sidebar open.
- [ ] The rulers are drawn along the canvas's top and left edges, under the top bar, with a label every 5 in. Press FIT: the top ruler's 0" tick is exactly on the sheet's left edge and the left ruler's 0" on its top edge (zoom your screen in to check a pixel), and the 5", 10" … ticks sit on the sheet's 5, 10 … inches all the way along (before fix 04 the 0" marks were inches off on the axis where the sheet is centred).
- [ ] Zoom in a few steps (+), scroll to the middle and to the far corner, zoom out (−) below the fit: the marks stay on the sheet's inches, there is never a stretch of ruler with no tick, and while you scroll or pinch (trackpad) the marks move with the sheet in the same frame, not a frame behind (watch the 0" tick against the sheet's edge as you move).
- [ ] Hide the sidebar (its Hide sidebar button, or ⌘/ / Ctrl+/), show it again (☰ in the top bar); make the window narrower and wider (at a manual zoom, and after FIT); the rulers follow, end to end, with no bare stretch at the far ends.
- [ ] Export › 👁 Preview poster, then Escape (and again with Back to Editor): the rulers are back at once, on the sheet. Layout › a new size (24"×36" Small) › Change size: the marks follow the new sheet; ⌘Z (Ctrl+Z) undoes the size and the marks follow again.
- [ ] Layout tab: "📐 Canvas overlays" › "Show ruler" is checked as the editor opens, with the line "A visual aid only — it never prints or exports." Uncheck it: both rulers go. Reload the page: they are back and the box is checked again (it is not remembered).
- [ ] With the rulers shown, Save PDF (the top bar's, or Export's ⎙ Save PDF): the print tab shows no ruler. Export › PowerPoint (a paid plan): no ruler in the file. The dashboard's thumbnail of the poster shows no ruler.
- [ ] On a Retina or a 125 % / 150 % Windows screen, look closely at the ticks: each is one crisp line, not a blurred two-pixel one; move the window to a screen of another density and look again. In Firefox this is the only check of the painted ticks (the paint harness cannot judge Firefox's paint: its known-answer control reads crisp there, record 04 §11.9, R1-F2).
- [ ] Zoom the browser page with ⌘+ / ⌘− (Ctrl + / Ctrl − on Windows) to 90 % and 110 %, then FIT: the 0" ticks still sit exactly on the sheet's edges, crisp (before the review of the port they were a device pixel off at these zooms; Chromium's are measured at ratios 0.9, 1.1, 1.8 and 2.2, a real ⌘+ is this flow's).
- [ ] The browser's own File › Print… of the editor page (not ⌘P, which the app catches and prints the poster): the print preview shows no ruler (it shows the rest of the editor page, which is not changed here).
- [ ] Select a block at the sheet's top-left corner: its handles are where they were before fix 04 (the rulers draw over the canvas's top and left 24 px, as before).
- **Not changed (record 04 §10, the Later list):** the out-of-bounds banner can lie over the top ruler; with scrollbars that take space (Windows, or macOS set to always show them) the ruler bars cover their first 24 px; the dark workspace grid around the sheet starts at the canvas's corner, not at the sheet (not visible while the grid is hidden, record 29); at the 20 % zoom floor a tick every 2 px makes a solid band; a pinch costs more per step than before; inches only (no cm or pt).

# PART 25 — THE FOCUS RING AFTER A MOUSE CLICK (record 20)

## 45. The ring shows for keyboard navigation, not after a click and a key

Record `docs/fixes/20-focus-ring.md`; browser instrument `apps/web/scripts/fit-check.mjs --only 'focus-*'` (`lib/focusRingScenarios.mjs`: real mouse clicks and real keys; Chromium, Firefox and WebKit through Playwright, so a physical keyboard, Windows, real Safari, touch screens, screen readers, the window losing and getting back the focus, and the browser's own address bar are this flow's). Do it in Chrome (the browser that showed the ring), then Firefox and Safari. In Safari, Tab reaches buttons only with Option+Tab (or with Safari's "Press Tab to highlight each item" setting).

- **Set up:** any poster in the editor, the sidebar open.
- [ ] Click Zoom in, then press ↓, ←, Shift, Enter, Space, a letter, ⌘Z (Ctrl+Z) and Esc in turn (click Zoom in again before each): no purple ring appears on Zoom in (before record 20, Chrome drew it after every one of these but ⌘Z). The same with FIT, the % readout, Zoom out, a sidebar tab (Layout, Style …), Save PDF in the top bar (close the print window first), Hide sidebar, Auto-Arrange and a palette in the Style tab.
- [ ] Authors tab: click an author's Corresponding box, then press Shift: no blue ring on the box (Chrome drew its own ring there before record 20). The sidebar's two links (Postr, Back to My Posters) leave the editor when clicked, so their case is the instrument's (`focus-mouse-siblings` holds the click back).
- [ ] Select the table (click its frame): the Edit tab shows "💡 Tips for editing tables". Click it, then press Shift, Enter and a letter (click it again before each): no ring on it (Chrome and Safari drew their own there before record 20's review round). The same on the sign-up page (/auth, Sign up) with "Email preferences (optional)", and on the pricing page in a phone-width window with "What's included".
- [ ] Press Tab: the next control shows the purple ring (a link, a checkbox or a "Tips" line shows the browser's own ring). Press Enter and Space on a button reached this way, and the arrows and Shift: the ring stays. Shift+Tab: the ring moves back. Click anywhere, press an arrow: no ring until Tab again.
- [ ] Tab to a Layout template (2-Col Wide Figure) and press Enter: the dialog's focused button shows the ring; Esc: the ring is back on the template. Click the template with the mouse instead: no ring in the dialog; press Esc: no ring on the template (in Safari the focus goes to the page); open it with the mouse again and click Cancel, then press Enter: the dialog opens with no ring, and Esc closes it with none (in Safari the focus is on the page after Esc and after Cancel, so Enter opens nothing; before record 20's review round, Chrome drew the ring after each of these keys). The same on the dashboard with a poster card's Delete (hover the card to show it).
- [ ] Select a text block by its frame, press the move control (the round button above it) without dragging, then ↓: the block moves ½ in and the control shows no ring.
- [ ] On the landing page in a window narrower than 1280 px: click the menu button, then Shift: no ring and its corners stay rounded as before the click.
- [ ] What the instrument cannot do (record 20 §10): click Zoom in, press ↓, switch to another window with ⌘Tab and come back: no ring on Zoom in. Click in the page, click the address bar, press Tab until the page's first control has the focus: note whether it shows a ring (record 20 expects none on that one stop, a known limit, until the next Tab).
- **Not changed (record 20 §10):** the ring's look (2 px, the accent colour, inset on the sidebar tabs and the marked buttons), the focus order, text fields' and menus' own focus styles, the selection outlines on the sheet. Before any click or key (a page just opened), a control focused by the page itself shows the ring as the browser decides. A keyboard user who clicks once (A− or A+, which keep the focus where it was) loses the ring on the focused button until the next Tab.

# PART 26 — AN EDIT MADE JUST BEFORE LEAVING IS SAVED (record 38)

## 46. Leaving the editor right after an edit: the tab closed, a reload, Back, a link, an address, the dashboard

Record `docs/fixes/38-save-on-leave.md`; browser instrument `apps/web/scripts/keep-work-check.mjs --only L` (`lib/keepWorkLeave.mjs`: real keys and clicks, then Playwright's close, reload, Back and navigation, the fake backend's stored row read 3 s after; Chromium, Firefox, WebKit through Playwright, on a fake backend that answers at once). A real network, real Safari, a phone, and the CORS preflight against the real Supabase project are this flow's: what the instrument cannot see (record 38 §3). Do it signed in (not as a guest: a guest's own leave prompt arms on every edit), in Chrome, Firefox and Safari, and once on a phone.

- **Set up:** a poster in the editor; the browser's developer tools open on the Network tab, "Preserve log" on, filtered to `posters`.
- [ ] Type a word at the end of a text block and close the tab within a second (⌘W). The browser asks to leave: answer Leave. Reopen the poster from the dashboard: the word is there. In the Network log, a PATCH to `/rest/v1/posters?id=eq.…` was sent before the dialog closed, marked keepalive (Chrome shows it in the request's headers or initiator; Firefox and Safari may only show it as completed).
- [ ] The same with a nudge (click a block's frame, press →), with the top bar's A+, and with a paste (⌘V of a line of text): each is there after reopening.
- [ ] The same leaving by a reload (⌘R), by the browser's Back (open the editor from another site, e.g. a bookmark page, first), by "Back to My Posters" in the sidebar, and by typing another address in the tab: each change kept. Note whether the browser asked first (Firefox did not ask on a reload under Playwright; record what a real Firefox does).
- [ ] Open the poster from the dashboard, type a word, press the browser's Back (to the dashboard, inside the app), then close the tab at once: reopen: the word is there.
- [ ] (record 38 review round 1, R1-1) Turn the network off (Offline), type a word, wait 3 s ("Not saved — retrying…"), press the browser's Back to the dashboard. Close the tab: the browser asks to leave (the change is not saved yet): answer Stay. Turn the network back on and stay on the dashboard: the change is written at once (the browser says it is back online) or at the next retry, within 30 s; then open the poster from its card: the word is there. Again with the network off: Back to the dashboard, then open the poster from its card at once: it opens with the word on the sheet (as you left it, not the older stored copy) and the pill says "Not saved — retrying…"; turn the network on: "Saved".
- [ ] Throttle to "Slow 3G", type a word, wait a second (its save is out), type another, press Back to the dashboard and close the tab at once: the browser asks first (before record 38's correction 1 it did not: the second word was lost silently). The second word may then be lost (one write at a time: the dialog warned).
- [ ] Throttle the network to "Slow 3G" in the developer tools, type a word, wait a second (its save is out), type another, close the tab and answer Leave: reopen. The second word may be lost (by design: one write at a time; the dialog warned), and so may the first if its save had not finished sending (it is an ordinary request; record 38 §10); note which. Never: the second word stored and then gone again (an older version over a newer one).
- [ ] Turn the network off (Offline), type a word, wait 3 s ("Not saved — retrying…"), turn it back on, and close the tab within a second, before the next retry: reopen: the word is there.
- [ ] On a phone (iOS Safari, Android Chrome): type a word, switch to another app at once (the tab hidden), then close the browser from the app switcher: reopen the poster: the word is there.
- [ ] A very long poster (paste a whole paper's text into a text block, over about 60 KB): type a word and close the tab at once: the browser asks first (the save is too large to send as the page goes); answer Stay and wait for "Saved", then leave.
- [ ] (record 38 review round 2, R2-1; **Safari**) Throttle to "Slow 3G" (Safari: Develop › Network Conditions, or a slow Wi-Fi), open the editor from another page, type a word, wait a second (its save is out), type another, then press the browser's Back at once and answer Leave. Go Forward (or reopen the poster): the first word may be stored and the second lost (one write at a time: the dialog warned), but never the second word stored and then gone again. If Forward brings the page back as it was (Safari's back-forward cache), its pill says "Not saved — retrying…" for about 10 s, then "Saved" with both words.
- [ ] (R2-2) With the network off, type a word, wait 3 s, press Back to the dashboard, turn the network on and open the poster from its card at the same moment: it opens with the word, whichever comes first.
- [ ] (R2-3) Throttle to "Slow 3G", type a word, press ⌘W at once and answer Stay; wait for "Saved"; a minute later type another word: its save, in the Network log, is an ordinary request (Chrome: no keepalive in its headers).
- [ ] (R2-4) Throttle to "Slow 3G", type a word, press Back to the dashboard at once (its save is still out), and delete the poster from its card (Delete, confirm). Once the card has gone, close the tab: the browser does not ask (nothing unsaved is left for a poster that is gone), and the Network log shows no PATCH of that poster sent after the delete answered.
- **Not changed (record 38 §10):** two tabs or two devices on one poster (the last write wins, fix 27); offline edits after the tab is closed (no offline store); a change made while a slow save is out, then the page left before that save lands, is lost after the dialog (in the editor, and since correction 1 from the dashboard too); after a save the leaving cut off (a slow next page, or Stay with a slow save out), or one that failed with no answer 200 ms or less before the page began to go (since correction 2: a network failure that close to a leave counts too; since correction 3 not a server's error answer, which stored nothing), nothing newer is sent for 10 s, so a change made meanwhile and the tab closed within those 10 s is lost after the dialog; the dashboard itself shows nothing about a change still being saved (the browser's dialog at a close is the warning), and its Duplicate copies the stored poster without that change; the pill says "Saved" while a change waits its 800 ms (the last save it reports).

# PART 27 — GLOW UP: ONE-CLICK LOOKS (2026-12-24)

## 47. One click dresses the poster; the plain PDF stays free, the dressed one is paid

Feature document `docs/features/2026-12-24-glow-up.md`; browser instrument `apps/web/scripts/glow-up-check.mjs` (23 posters, every look put on by clicks: every block, line break and pixel of the words against the plain poster, on the sheet and in the print document; contrast; Undo; Postr's marks; the button at eight widths) and `glow-up-random-check.mjs` (random clicks, drags and keys). Both run in Chromium, WebKit and Firefox on a fake backend, so a payment and a real PDF file are by hand. Switch: `GLOW_UP_ENABLED` (`config/features.ts`).

- **Set up:** accounts A (guest), E (free), F (term), G (pack) of §0; a poster about cats with text, a table, a chart and an image. Allow popups.
- [ ] **One click:** the top bar's Glow up → a banner, scenery, a cat, lines and icons at the headings, a border at the bottom and matching colors; the Glow up panel opens in place of the Style tab. No text, figure or line break moves. ⌘Z once: the poster is plain again.
- [ ] **The topic follows the title:** type "ocean" in place of "cats": about a second later the drawings change. Pick another topic in the panel ("your choice"), change the title again: the topic stays. A title about a grave illness, a death or violence opens on Quiet: colors and lines, no drawing.
- [ ] **Looks:** Original, Day, Night, Close-up, Quiet: each tile is a picture of this poster. Each click is one step of ⌘Z. Original brings the poster back exactly; picking a look again brings the last changes back.
- [ ] **Colors:** a color set, then Main, Dark or Charts, then "Any color" and drag in it: the poster follows, words stay readable, the whole drag is one ⌘Z. "Reset my changes" takes all of it back.
- [ ] **Pieces on the poster:** click the cat: a frame, its name and ✕. Drag it to the other side; drag the corner handle: large, medium, small. Delete takes it off, ⌘Z brings it back, Esc lets it go. A click on a word, a figure, the table or a logo still picks that block.
- [ ] **Pieces in the panel:** switch single pieces off and on; take the drawing from another topic; on a plain poster, switch on one piece alone (heading lines, say).
- [ ] **Save as mine:** saves the look under a name you can change; open another poster: it is there, with that poster's own topic. Delete, then Undo in the message.
- [ ] **The rest of the editor:** text edits, Auto-Arrange, another palette, a new size (36 × 48): the look follows, and covers no words. Preview shows it. The dashboard's small picture shows it too.
- [ ] **Free (E), Save PDF on the dressed poster:** "Save this poster" opens with both pictures. "Save the plain PDF" → the print window has the plain poster with Postr's marks; the look stays in the editor. Both buy buttons are off until the box is ticked, and the box is unticked every time.
- [ ] **Free (E), Get the pack:** pay with a test card, "Back to your poster", Save PDF → "You have 3 credits. This poster uses 1 and stays unlocked for good." → "Use 1 credit and save": the print window opens at once and then shows the dressed poster with no mark of Postr's. Save PDF again: no question, no credit. Another poster asks again. After closing the checkout instead: back on the poster, nothing charged. With the window open in one tab, buy the pack in another, then press "Get the pack" here: the window shows the 3 credits, and no second checkout opens.
- [ ] **"Glow up preview":** it stands beside "Saved" at the top right while a save with the look would cost something (A, E, G), and goes with "Use 1 credit and save", with a term, and with Original.
- [ ] **Two tabs, one credit (G):** press "Use 1 credit and save" on the same poster in two tabs at once: one credit is gone.
- [ ] **Term (F):** Save PDF prints the dressed poster at once, on every poster; the panel says "Included in your term."; the PDF counts as a paid export (Profile › Request refund is refused). A poster unlocked with a credit before the term began saves with its unlock: Request refund still works after that.
- [ ] **Guest (A):** Get the term → the account window opens over the save window; after signing up the same poster is open and still dressed.
- [ ] **Popups blocked, "Use 1 credit and save":** the usual alert, and no credit is taken.
- [ ] **Offline, "Use 1 credit and save":** the print tab closes again, the window says that something went wrong and that this poster never takes more than one credit; online, the next try works.
- [ ] **PowerPoint of a dressed poster:** the plain design, charts in the poster's own colors.
- [ ] **On paper (once):** print a dressed 48 × 36 poster, or A3 at the same proportions: colors are clean, and the title reads from 2 to 3 metres.
- **Not changed:** the PowerPoint file in the plain design; the plain PDF, free and with Postr's marks; the paid lock works in the browser, as for PowerPoint (§23).

## Quick findings summary (things the trace flagged as broken/unverified/contradictory)

**Fixed 2026-09-11 (lifecycle audit `docs/plans/2026-09-10-lifecycle-evaluation.md`, branch `claude/core-features-mvp-lifecycle-66ddcd`):**

- [x] **P0-1 term refund never cancelled the sub** — `apps/api/src/billing.ts` refundTerm + `billing/termCancel.ts` + `billing/refundLedger.ts`; client `profile/SubscriptionPanel.tsx`, `data/billing.ts requestRefund`. §16.
- [x] **P0-2 duplicate term / user-id-scoped revoke** — `billing/subscriptionGuard.ts` (`hasActiveTerm`, `termAdvanceDecision`, `canRevokeTerm`) wired in `billing.ts` create-checkout (409) + `handleSubscriptionChange` / `advanceTermAccess`; client `data/billing.ts AlreadySubscribedError`, `pages/Auth.tsx`, `poster/sidebar/EditableExportButtons.tsx`, `components/PricingSection.tsx`. §11, §17.
- [x] **P0-3 account delete orphaned the sub** — `apps/api/src/account.ts` + `storageCleanup.ts` + `billing/termRow.ts`; migration `20260911000000_account_delete_hardening.sql`; client `data/account.ts`, `profile/accountDeletion.ts`; pgTAP `account_deletions_test.sql`, `delete_own_account_test.sql`, `rpc_definitions_test.sql`. §18.
- [x] **P0-4 Profile Google sign-up orphaned guest posters** — `profile/GuestConversionCard.tsx` via `lib/convertGuest.ts` (`linkIdentity`); test `pages/__tests__/Profile.guestConversion.test.tsx`. §7. **Owner:** Supabase Auth → "Allow manual linking" must be ON in prod.
- [x] **H-3 logo in paid exports** — `export/stripAckBlock.ts` used by `export/pptx/writer.ts` + `export/latex/exportLatex.ts`; test `export/__tests__/ackExports.test.ts`. §23.
- [x] **H-6 Profile email conversion false success** — `profile/GuestConversionCard.tsx` (`convertGuestWithEmail`, "Check your inbox", resend). §8.
- [x] **H-8 stale credit balance** — `hooks/usePlan.ts` `refresh()` / `applyCredits()`; `data/billing.ts consumeExportCredit` + `NoExportCreditError`; `EditableExportButtons.tsx`. §13.
- [x] **H-10 refund expand on a removed field** — `billing/invoicePayments.ts` (`latest_invoice.payments` + `invoicePayments.list`; the 5-level expand is refused by the API, sandbox-verified). §16.
- [x] **H-11 charge.refunded dead on Basil** — `billing/refundReconcile.ts` (`charge.refunded` + `refund.created` + `refund.updated`; partial term refunds revoke nothing). §17. **Owner:** enable `refund.created` + `refund.updated` on the webhook endpoint.

**Still open:**

- [ ] **§1b data continuity** — `/auth` uses `signUp` not in-place `updateUser`; guest posters may be orphaned on paid conversion. **HIGH.**
- [x] ~~**§18 Stripe orphan** — deleting an account with an active term keeps billing the user; no warning.~~ **FIXED 2026-09-11 (P0-3, above).**
- [ ] **§18 copy bug** — "a new guest account will be created" is false (lands on bare `/auth`).
- [x] ~~**§18 RPC swallow** — `delete_own_account` failure leaves orphaned auth row silently.~~ **FIXED 2026-09-11**: the RPC is no longer callable from the browser; `POST /account/delete` surfaces every failure (generic copy) and leaves the account intact.
- [x] ~~**§22 PDF watermark** — always applied, even for paid users (PDF not wired to `usePlan`).~~ **SETTLED 2026-12-24 with Glow up:** the plain PDF keeps the marks for everybody; a PDF saved with Glow up (term, or a credit for that poster) has none. §22, §47.
- [ ] **§5 password reset** — no `redirectTo`, no in-app set-new-password screen; can't complete in Postr's UI.
- [ ] **§7 Google conversion** — depends on Manual Linking being ON; else orphans guest data.
- [ ] **§9 AuthGuard** — no stale-JWT self-heal + no getSession error handling; doc's `ensureSession`-in-guard claim is wrong.
- [ ] **§21 GDPR** — legal-promise-coupled; anon grant still un-hardened in prod.
- [ ] **§16 cancel** — link.com root, not a customer portal deep link; unverified a user can actually cancel.
- [ ] **Errors** — several auth flows show **raw Supabase error strings** (violates the generic-error convention).
