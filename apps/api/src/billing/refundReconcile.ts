/**
 * Reconcile an EXTERNAL refund (Link / Stripe dashboard — Managed
 * Payments makes Stripe the merchant of record, so a customer can be
 * refunded without our button) into our DB (H-11).
 *
 * Works on modern (Basil) payloads:
 *   - `charge.refunded` no longer embeds `charge.refunds` → list them
 *     with `stripe.refunds.list({ charge })`.
 *   - `refund.created` / `refund.updated` carry the Refund itself.
 *   - `Charge.invoice` is gone → purchaseOfPayment.ts tells term from pack
 *     by the payment.
 *
 * Conservative by construction: a refund that cannot be attributed to
 * the user's term OR to one of their fulfilled pack sessions is logged
 * for the operator and revokes NOTHING. A substantially FULL term refund
 * cancels the subscription exactly as the self-serve path does (P0-1); a
 * PARTIAL one (a goodwill CA$5 issued from the Stripe dashboard or by
 * Link — Stripe is the merchant of record and can refund any amount
 * without our button) is logged and leaves the term untouched: Stripe
 * cancellation is irreversible, and the customer is still in credit.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type Stripe from 'stripe';
import { finiteCents, isSubstantiallyFullRefund, packCreditsForRefundAmount } from './constants.js';
import { idOf } from './invoicePayments.js';
import { findPurchase } from './purchaseOfPayment.js';
import { recordRefundAndRevoke } from './refundLedger.js';
import { cancelSubscriptionImmediately } from './termCancel.js';

function logUnattributable(refundId: string, detail: Record<string, unknown>): void {
  // eslint-disable-next-line no-console
  console.error(
    `[billing] unattributable external refund ${refundId} — nothing revoked; reconcile manually`,
    detail,
  );
}

/**
 * `charge.refunded` — reconcile every refund on the charge. The payload's
 * `refunds` list is used when present (legacy endpoint versions); on a
 * modern endpoint it is absent and we list them. The ledger dedups, so
 * processing all of them (not just the newest) is safe and also catches
 * an earlier refund a previous delivery missed.
 */
export async function handleChargeRefunded(
  supabase: SupabaseClient,
  stripe: Stripe,
  charge: Stripe.Charge,
): Promise<void> {
  const embedded = charge.refunds?.data;
  const refunds = embedded && embedded.length > 0
    ? embedded
    : (await stripe.refunds.list({ charge: charge.id, limit: 100 })).data;
  for (const refund of refunds) {
    await reconcileExternalRefund(supabase, stripe, refund, charge);
  }
}

/**
 * Reconcile one Refund object (from `refund.created` / `refund.updated`,
 * or from handleChargeRefunded). Acts only on a SUCCEEDED refund — a
 * pending one may still fail (`refund.failed`), and `refund.updated`
 * delivers the succeeded transition later.
 */
export async function reconcileExternalRefund(
  supabase: SupabaseClient,
  stripe: Stripe,
  refund: Stripe.Refund,
  chargeHint?: Stripe.Charge,
): Promise<void> {
  if (refund.status && refund.status !== 'succeeded') return;

  // Already in the ledger (our button, or an earlier delivery)? Done.
  const { data: existing } = await supabase
    .from('billing_refunds')
    .select('stripe_refund_id')
    .eq('stripe_refund_id', refund.id)
    .maybeSingle();
  if (existing) return;

  // The charge gives us the customer (a Refund carries none).
  const chargeId = idOf(refund.charge);
  const charge =
    chargeHint && (!chargeId || chargeHint.id === chargeId)
      ? chargeHint
      : chargeId
        ? await stripe.charges.retrieve(chargeId)
        : null;
  const purchase = await findPurchase(supabase, stripe, {
    charge,
    paymentIntentId: idOf(refund.payment_intent) ?? idOf(charge?.payment_intent),
    label: `refund ${refund.id}`,
  });
  if (purchase.kind === 'none') {
    logUnattributable(refund.id, purchase.detail);
    return;
  }
  const amountCents = finiteCents(refund.amount);

  if (purchase.kind === 'term') {
    // A partial refund of the term invoice revokes nothing and is NOT
    // ledgered, so a later corrective full refund still applies.
    const invoiceAmountPaid = finiteCents(purchase.invoice.amount_paid);
    if (!isSubstantiallyFullRefund(amountCents, invoiceAmountPaid)) {
      logUnattributable(refund.id, {
        reason: 'partial_term_refund',
        userId: purchase.userId,
        amountCents,
        invoiceAmountPaid,
        subscriptionId: purchase.subscriptionId,
      });
      return;
    }
    // Cancel BEFORE the ledger write: if the cancel fails we throw (→ 500
    // → retry) without having recorded the refund, so the retry cancels.
    await cancelSubscriptionImmediately(stripe, purchase.subscriptionId);
    await recordRefundAndRevoke(supabase, {
      userId: purchase.userId,
      kind: 'term',
      refundId: refund.id,
      amountCents,
      creditsRevoked: 0,
      sessionId: null,
    });
    return;
  }

  await recordRefundAndRevoke(supabase, {
    userId: purchase.userId,
    kind: 'pack',
    refundId: refund.id,
    amountCents,
    creditsRevoked: packCreditsForRefundAmount(amountCents),
    sessionId: purchase.sessionId,
  });
}
