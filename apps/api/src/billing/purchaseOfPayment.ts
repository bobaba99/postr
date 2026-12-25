/**
 * Tells what a Stripe payment bought: the buyer's term, or one of their
 * packs. A refund made at Stripe (refundReconcile.ts) and a disputed payment
 * (disputes.ts) both start from a payment and ask this.
 *
 * Modern (Basil) payloads have no `Charge.invoice`. So the payment's invoice
 * comes from the InvoicePayment resource, and the payment is the term's when
 * that invoice belongs to the subscription on the buyer's row. A pack has no
 * invoice: its Checkout Session is on record in billing_fulfilled_sessions.
 *
 * A payment that fits neither is answered with the reason and what was found
 * on the way. The caller logs that for the operator and changes nothing. A
 * failure of Stripe or the database throws.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type Stripe from 'stripe';
import { findInvoiceForPaymentIntent, idOf, subscriptionIdFromInvoice } from './invoicePayments.js';

export interface TermPurchase {
  kind: 'term';
  userId: string;
  subscriptionId: string;
}

export interface PackPurchase {
  kind: 'pack';
  userId: string;
  sessionId: string;
}

export interface NoPurchase {
  kind: 'none';
  /** For the operator's log: `reason`, and the ids found on the way. */
  detail: { reason: string; [found: string]: unknown };
}

export interface Payment {
  charge: Stripe.Charge | null;
  paymentIntentId: string | null;
  /** What this is about, for an error message: "refund re_1". */
  label: string;
}

interface UserBillingRow {
  id: string;
  stripe_subscription_id: string | null;
}

const none = (reason: string, found: Record<string, unknown>): NoPurchase => ({
  kind: 'none',
  detail: { reason, ...found },
});

/** The buyer is the account that holds the charge's Stripe customer. */
export async function findPurchase(
  supabase: SupabaseClient,
  stripe: Stripe,
  { charge, paymentIntentId, label }: Payment,
): Promise<(TermPurchase & { invoice: Stripe.Invoice }) | PackPurchase | NoPurchase> {
  const customerId = idOf(charge?.customer);
  if (!customerId) return none('no_customer', { chargeId: charge?.id ?? null });
  const user = await findUserOfCustomer(supabase, customerId, label);
  if (!user) return none('no_user_for_customer', { customerId });
  if (!paymentIntentId) return none('no_payment_intent', { userId: user.id });

  const invoice = await findInvoiceForPaymentIntent(stripe, paymentIntentId);
  const subscriptionId = subscriptionIdFromInvoice(invoice);
  if (invoice && subscriptionId) {
    return subscriptionId === user.stripe_subscription_id
      ? { kind: 'term', userId: user.id, subscriptionId, invoice }
      : none('subscription_mismatch', {
          userId: user.id,
          invoiceSubscriptionId: subscriptionId,
          storedSubscriptionId: user.stripe_subscription_id,
        });
  }

  const pack = await findPack(supabase, stripe, paymentIntentId);
  return pack?.userId === user.id
    ? pack
    : none('no_invoice_no_pack_session', { userId: user.id, paymentIntentId });
}

async function findUserOfCustomer(
  supabase: SupabaseClient,
  customerId: string,
  label: string,
): Promise<UserBillingRow | null> {
  const { data, error } = await supabase
    .from('users')
    .select('id, stripe_subscription_id')
    .eq('stripe_customer_id', customerId)
    .maybeSingle();
  // More than one users row for this customer id (maybeSingle → PGRST116) is
  // a data fault: refuse loudly rather than pick whichever row came back
  // (→ 500 → Stripe redelivers once fixed).
  if (error) throw new Error(`ambiguous customer ${customerId} for ${label}: ${error.message}`);
  return (data as UserBillingRow | null) ?? null;
}

/**
 * The fulfilled pack that `paymentIntentId` paid for, with the buyer our own
 * record names. Null for everything else: a review pack grants no export
 * credits (credits_granted 0) and is handled by hand.
 */
export async function findPack(
  supabase: SupabaseClient,
  stripe: Stripe,
  paymentIntentId: string,
): Promise<PackPurchase | null> {
  const { data: sessions } = await stripe.checkout.sessions.list({
    payment_intent: paymentIntentId,
    limit: 10,
  });
  for (const session of sessions) {
    const { data, error } = await supabase
      .from('billing_fulfilled_sessions')
      .select('user_id')
      .eq('session_id', session.id)
      .gt('credits_granted', 0)
      .maybeSingle();
    if (error) throw new Error(`pack session ${session.id}: ${error.message}`);
    const userId = (data as { user_id?: string } | null)?.user_id;
    if (userId) return { kind: 'pack', userId, sessionId: session.id };
  }
  return null;
}
