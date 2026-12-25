/**
 * A disputed payment pauses what it bought: the term or the pack is taken
 * when the buyer's bank opens the dispute, stays taken when it is lost, and
 * comes back when it is won (Stripe's `charge.dispute.*` events).
 *
 * The database function `record_dispute` does the taking and the giving back
 * in one transaction, and puts events that repeat or come in another order
 * right. This file finds the purchase behind the payment, and cancels the
 * subscription of a disputed term, so nobody is charged again while they
 * dispute. A term that comes back therefore does not renew.
 *
 * A dispute is about the whole purchase, also when its amount is a part.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type Stripe from 'stripe';
import { idOf } from './invoicePayments.js';
import { findPack, findPurchase, type PackPurchase, type TermPurchase } from './purchaseOfPayment.js';
import { cancelSubscriptionImmediately } from './termCancel.js';

type DisputedPurchase = TermPurchase | PackPurchase;

/** The bank asks a question and takes no money, so everything stays as it is. */
const INQUIRY_STATUSES: ReadonlySet<string> = new Set([
  'warning_needs_response',
  'warning_under_review',
  'warning_closed',
]);

const DISPUTE_STATUSES: ReadonlySet<string> = new Set([
  'needs_response',
  'under_review',
  'lost',
  'won',
]);

function logForOperator(disputeId: string, detail: Record<string, unknown>): void {
  // eslint-disable-next-line no-console
  console.error(`[billing] disputed payment ${disputeId} — nothing paused; check it by hand`, detail);
}

/**
 * Handle one event of a dispute. Its status decides, whatever the event is
 * called: an inquiry can turn into a dispute with an update, and money that
 * comes back is not always a win. Throws when Stripe or the database fails
 * (→ 500 → Stripe sends the event again).
 */
export async function handleDispute(
  supabase: SupabaseClient,
  stripe: Stripe,
  dispute: Stripe.Dispute,
): Promise<void> {
  if (INQUIRY_STATUSES.has(dispute.status)) return;
  if (!DISPUTE_STATUSES.has(dispute.status)) {
    logForOperator(dispute.id, { reason: 'unknown_status', status: dispute.status });
    return;
  }

  const charge =
    typeof dispute.charge === 'string' ? await stripe.charges.retrieve(dispute.charge) : dispute.charge;
  const paymentIntentId = idOf(dispute.payment_intent) ?? idOf(charge?.payment_intent);
  if (!paymentIntentId) {
    logForOperator(dispute.id, { reason: 'no_payment_intent', chargeId: charge?.id ?? null });
    return;
  }
  const purchase =
    (await readRecordedPurchase(supabase, paymentIntentId)) ??
    (await findDisputedPurchase(supabase, stripe, dispute.id, charge, paymentIntentId));
  if (!purchase) return;

  // On record first: our cancel makes Stripe report the end of the
  // subscription, and that event ends the term as well. By then the time it
  // had left is written down.
  const isPaused = await recordDispute(supabase, dispute, paymentIntentId, purchase);
  if (isPaused && purchase.kind === 'term') {
    await cancelSubscriptionImmediately(stripe, purchase.subscriptionId);
  }
}

/**
 * The purchase an earlier event of this payment was matched with. The later
 * events keep to it: by then the buyer may have a new subscription, and the
 * payment would look like one of a former term.
 */
async function readRecordedPurchase(
  supabase: SupabaseClient,
  paymentIntentId: string,
): Promise<DisputedPurchase | null> {
  const { data, error } = await supabase
    .from('billing_disputes')
    .select('user_id, subscription_id, session_id')
    .eq('payment_intent_id', paymentIntentId)
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`disputes of ${paymentIntentId}: ${error.message}`);
  const row = data as { user_id: string; subscription_id: string | null; session_id: string | null } | null;
  if (row?.subscription_id) return { kind: 'term', userId: row.user_id, subscriptionId: row.subscription_id };
  if (row?.session_id) return { kind: 'pack', userId: row.user_id, sessionId: row.session_id };
  return null;
}

/** The purchase behind a payment that is disputed for the first time, or null, which is logged. */
async function findDisputedPurchase(
  supabase: SupabaseClient,
  stripe: Stripe,
  disputeId: string,
  charge: Stripe.Charge | null,
  paymentIntentId: string,
): Promise<DisputedPurchase | null> {
  const match = await findPurchase(supabase, stripe, { charge, paymentIntentId, label: `dispute ${disputeId}` });
  if (match.kind === 'pack') return match;
  if (match.kind === 'term') {
    if (!isPeriodOver(match.invoice)) return match;
    logForOperator(disputeId, { reason: 'period_is_over', userId: match.userId, invoiceId: match.invoice.id });
    return null;
  }

  // Somebody whose only purchase is a pack may have no customer at Stripe.
  // Our record of the checkout names the buyer.
  const pack = await findPack(supabase, stripe, paymentIntentId);
  if (!pack) logForOperator(disputeId, match.detail);
  return pack;
}

/**
 * True when the time an invoice paid for is over. A term renews every four
 * months, and the period that runs now was paid with another payment.
 */
function isPeriodOver(invoice: Stripe.Invoice): boolean {
  const ends = (invoice.lines?.data ?? []).flatMap((line) => line.period?.end ?? []);
  return ends.length > 0 && Math.max(...ends) * 1000 <= Date.now();
}

/** Returns true while the purchase is paused, false once it is given back or the account is gone. */
async function recordDispute(
  supabase: SupabaseClient,
  dispute: Stripe.Dispute,
  paymentIntentId: string,
  purchase: DisputedPurchase,
): Promise<boolean> {
  const { data, error } = await supabase.rpc(
    'record_dispute' as never,
    {
      p_dispute_id: dispute.id,
      p_status: dispute.status,
      p_user_id: purchase.userId,
      p_payment_intent_id: paymentIntentId,
      p_kind: purchase.kind,
      p_subscription_id: purchase.kind === 'term' ? purchase.subscriptionId : null,
      p_session_id: purchase.kind === 'pack' ? purchase.sessionId : null,
    } as never,
  );
  if (error) throw new Error(`dispute ${dispute.id}: ${error.message}`);
  return data === true;
}
