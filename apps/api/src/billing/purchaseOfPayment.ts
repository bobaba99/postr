/**
 * Tells what a Stripe payment bought: the buyer's term, or one of their
 * packs. A refund made at Stripe (refundReconcile.ts) and a disputed payment
 * (disputes.ts) both start from a payment and ask this.
 *
 * Modern (Basil) payloads have no `Charge.invoice`. So the payment's invoice
 * comes from the InvoicePayment resource, and the payment is the term's when
 * that invoice belongs to the subscription on the buyer's row and paid for
 * the time that runs now. A pack has no invoice: its Checkout Session is on
 * record in billing_fulfilled_sessions, with the account that got the credits.
 *
 * A payment that fits neither is answered with the reason and what was found
 * on the way. The caller logs that for the operator and changes nothing. A
 * failure of Stripe or the database throws.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type Stripe from 'stripe';
import { findInvoiceForPaymentIntent, idOf, subscriptionIdFromInvoice } from './invoicePayments.js';
import { fulfillPack } from './packFulfillment.js';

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

/**
 * The buyer of a term is the account that holds the charge's Stripe customer.
 * Somebody whose only purchase is a pack may have no customer at Stripe.
 */
export async function findPurchase(
  supabase: SupabaseClient,
  stripe: Stripe,
  { charge, paymentIntentId, label }: Payment,
): Promise<(TermPurchase & { invoice: Stripe.Invoice }) | PackPurchase | NoPurchase> {
  const found = { chargeId: charge?.id ?? null, paymentIntentId };
  if (!paymentIntentId) return none('no_payment_intent', found);
  const customerId = idOf(charge?.customer);
  const user = customerId ? await findUserOfCustomer(supabase, customerId, label) : null;
  if (!user) {
    const pack = await findPack(supabase, stripe, paymentIntentId);
    return pack ?? none(customerId ? 'no_user_for_customer' : 'no_customer', { ...found, customerId });
  }

  const invoice = await findInvoiceForPaymentIntent(stripe, paymentIntentId);
  const subscriptionId = subscriptionIdFromInvoice(invoice);
  if (!invoice || !subscriptionId) {
    const pack = await findPack(supabase, stripe, paymentIntentId);
    return pack ?? none('no_invoice_no_pack_session', { ...found, userId: user.id });
  }
  if (subscriptionId !== user.stripe_subscription_id) {
    return none('subscription_mismatch', {
      userId: user.id,
      invoiceSubscriptionId: subscriptionId,
      storedSubscriptionId: user.stripe_subscription_id,
    });
  }
  if (isPeriodOver(invoice)) return none('period_is_over', { userId: user.id, invoiceId: invoice.id });
  return { kind: 'term', userId: user.id, subscriptionId, invoice };
}

/**
 * True when the time an invoice paid for is over. A term renews every four
 * months, and the period that runs now was paid with another payment.
 */
function isPeriodOver(invoice: Stripe.Invoice): boolean {
  const ends = (invoice.lines?.data ?? []).flatMap((line) => line.period?.end ?? []);
  return ends.length > 0 && Math.max(...ends) * 1000 <= Date.now();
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
 * The pack that `paymentIntentId` paid for, with the account that got its
 * credits. Null for everything else: a review pack grants no export credits
 * (credits_granted 0) and is handled by hand.
 */
async function findPack(
  supabase: SupabaseClient,
  stripe: Stripe,
  paymentIntentId: string,
): Promise<PackPurchase | null> {
  const { data: sessions } = await stripe.checkout.sessions.list({
    payment_intent: paymentIntentId,
    limit: 10,
  });
  for (const session of sessions) {
    const userId = (await readBuyer(supabase, session.id)) ?? (await fulfillLatePack(supabase, session));
    if (userId) return { kind: 'pack', userId, sessionId: session.id };
  }
  return null;
}

/** The account that got the credits of a checkout, from our own record of it. */
async function readBuyer(supabase: SupabaseClient, sessionId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from('billing_fulfilled_sessions')
    .select('user_id')
    .eq('session_id', sessionId)
    .gt('credits_granted', 0)
    .maybeSingle();
  if (error) throw new Error(`pack session ${sessionId}: ${error.message}`);
  return (data as { user_id: string } | null)?.user_id ?? null;
}

/**
 * Money can go back before the event of its checkout arrives. That event
 * would hand out the credits later, for nothing. So they are handed out here,
 * which works once per checkout, and the caller has a pack to take back.
 * Null for a checkout that gives no pack, or whose account was deleted.
 */
async function fulfillLatePack(
  supabase: SupabaseClient,
  session: Stripe.Checkout.Session,
): Promise<string | null> {
  const { user_id: userId, sku } = session.metadata ?? {};
  if (!userId || sku !== 'pack' || session.payment_status !== 'paid') return null;
  const { data: account, error } = await supabase.from('users').select('id').eq('id', userId).maybeSingle();
  if (error) throw new Error(`buyer of pack session ${session.id}: ${error.message}`);
  if (!account) return null;
  await fulfillPack(supabase, { sessionId: session.id, userId, sku: 'pack', customerId: idOf(session.customer) });
  return userId;
}
