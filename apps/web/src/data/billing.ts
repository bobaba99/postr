/**
 * Billing client — thin wrappers over the authed API billing routes.
 *
 * Checkout runs through Stripe Managed Payments (an MoR); the server
 * creates the session and returns its hosted URL. Credit consumption is
 * server-side because export_credits is server-owned (a browser cannot
 * touch it). See apps/api/src/billing.ts and
 * docs/plans/2026-07-28-payment-and-paywall.md.
 */
import { ApiError, postJson } from '@/lib/apiClient';
import type { Lang } from '@/i18n/lang';

export type BillingSku = 'term' | 'pack' | 'review_pack' | 'review_addon';

/**
 * The machine-readable code the API puts in `{ error }` on a failure —
 * null when the error isn't an ApiError or carries no code.
 */
export function apiErrorCode(err: unknown): string | null {
  if (!(err instanceof ApiError)) return null;
  const body = err.body as { error?: unknown } | null | undefined;
  return typeof body?.error === 'string' ? body.error : null;
}

/**
 * The caller already holds an active term — create-checkout refused a
 * second subscription (409 already_subscribed, P0-2). Surfaces as "You
 * already have an active term" on every checkout entry point.
 */
export class AlreadySubscribedError extends Error {
  constructor() {
    super('already_subscribed');
    this.name = 'AlreadySubscribedError';
  }
}

export function isAlreadySubscribedError(err: unknown): err is AlreadySubscribedError {
  return err instanceof AlreadySubscribedError;
}

/**
 * The credit balance was already zero when something tried to spend one
 * (409 no_credit, H-8). The caller zeroes its local balance, which raises the
 * paywall, and hands nothing out: a PowerPoint file and a Glow up print both
 * ask before the person gets them.
 */
export class NoExportCreditError extends Error {
  constructor() {
    super('no_credit');
    this.name = 'NoExportCreditError';
  }
}

/**
 * A refund is being asked for, so nothing that is paid can be taken until it
 * is settled (409 refund_running). The balance stays as it is: when the
 * refund falls through, the credits and the term go on.
 */
export class RefundRunningError extends Error {
  constructor() {
    super('refund_running');
    this.name = 'RefundRunningError';
  }
}

/** The server's clear no to a paid export as an error of its kind; anything else as it came. */
function exportRefusal(err: unknown): unknown {
  if (!(err instanceof ApiError) || err.status !== 409) return err;
  if (apiErrorCode(err) === 'no_credit') return new NoExportCreditError();
  if (apiErrorCode(err) === 'refund_running') return new RefundRunningError();
  return err;
}

/**
 * Create a checkout session and return its hosted Stripe URL. From a French
 * page (`lang` 'fr') the API opens Stripe in Canadian French and returns to
 * the French result pages (apps/api/src/billing.ts create-checkout, fix
 * 26); an English page sends `{ sku }` only, as before. With a `posterId`
 * the result pages lead back to that poster (pages/BillingResult.tsx).
 */
export async function createCheckout(
  sku: BillingSku,
  lang: Lang = 'en',
  posterId?: string,
): Promise<string> {
  let url: string | null;
  try {
    const order = withPoster(
      lang === 'fr' ? { sku, lang } : { sku },
      posterId,
    );
    ({ url } = await postJson<{ url: string | null }>(
      '/billing/create-checkout',
      order,
      { auth: true },
    ));
  } catch (err) {
    if (err instanceof ApiError && err.status === 409 && apiErrorCode(err) === 'already_subscribed') {
      throw new AlreadySubscribedError();
    }
    throw err;
  }
  if (!url) throw new Error('checkout session returned no url');
  return url;
}

/** The checkout order, naming the poster to come back to when there is one. */
function withPoster(order: { sku: BillingSku; lang?: Lang }, posterId: string | undefined) {
  return posterId ? { ...order, poster_id: posterId } : order;
}

/**
 * Spend one export credit for a PowerPoint file that is built and not yet
 * handed over (Glow up takes its credit for a poster, in data/glowUp.ts).
 * Returns the remaining balance so the caller can apply it to plan state
 * (usePlan.applyCredits). Throws NoExportCreditError when there is none, and
 * RefundRunningError while a refund is being asked for; any other failure is
 * the caller's to log (poster/sidebar/payForExport.ts).
 */
export async function consumeExportCredit(): Promise<number | null> {
  try {
    const { credits } = await postJson<{ ok: boolean; credits: number }>(
      '/billing/consume-credit',
      {},
      { auth: true },
    );
    return credits;
  } catch (err) {
    throw exportRefusal(err);
  }
}

/**
 * Mark that a term holder takes a paid export, a PowerPoint file or a PDF
 * with Glow up (stamps last_paid_export_at server-side, used by the refund
 * eligibility check). Throws RefundRunningError while a refund is being
 * asked for; any other failure is the caller's to log.
 */
export async function markPaidExport(): Promise<void> {
  try {
    await postJson('/billing/mark-export', {}, { auth: true });
  } catch (err) {
    throw exportRefusal(err);
  }
}

export interface RefundResult {
  /** What Stripe returned to the card, in cents. */
  amountCents: number;
  /**
   * True when the refund ended the term: the server cancelled the Stripe
   * subscription immediately and dropped the row to the free plan (P0-1),
   * so PowerPoint/LaTeX export and Glow up are locked again, but for the
   * posters a credit unlocked. Always false for a pack.
   */
  subscriptionCancelled: boolean;
}

/**
 * Request a self-serve refund. `kind` is 'term' (within 14 days of the
 * charge, no paid export since) or 'pack' (the most recent pack in full,
 * only while no credit has been used — a single export voids it). The
 * server computes eligibility; on success it
 * returns the refunded amount and whether the subscription was cancelled
 * with it. Throws on an ineligible/failed request so the caller can show
 * why. The caller must `plan.refresh()` afterwards — the server changed
 * the billing row.
 */
export async function requestRefund(kind: 'term' | 'pack'): Promise<RefundResult> {
  const { amount_cents, subscription_cancelled } = await postJson<{
    ok: boolean;
    amount_cents: number;
    subscription_cancelled?: boolean;
  }>('/billing/refund', { kind }, { auth: true });
  return {
    amountCents: amount_cents,
    subscriptionCancelled: subscription_cancelled === true,
  };
}

/** Where a user manages their subscription when the portal isn't available. */
export const LINK_MANAGE_URL = 'https://link.com';

/**
 * Open the subscription-management surface for the signed-in user.
 *
 * Prefers a Stripe Billing customer-portal session (deep-links straight to
 * THEIR subscription — cancel, update card, receipts). Under Managed
 * Payments the portal may be unavailable (Link is the merchant of record),
 * so on any failure this falls back to the generic link.com — never a dead
 * end. Returns the URL it navigated to (or null if it couldn't).
 */
export async function openBillingPortal(): Promise<string> {
  try {
    const { url } = await postJson<{ url: string | null }>(
      '/billing/portal',
      {},
      { auth: true },
    );
    if (url) return url;
  } catch {
    // Portal unavailable/unconfigured under MoR, or no customer — fall
    // through to the Link homepage where the user can still find their
    // Postr subscription.
  }
  return LINK_MANAGE_URL;
}
