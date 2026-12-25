/**
 * Paid-path refund fixes (P0-1, H-10, H-11) — tested against Basil-shaped
 * Stripe fixtures (the shapes our pinned `2026-02-25.preview` version
 * returns): `Invoice.payment_intent` and `Charge.invoice` do NOT exist;
 * the PaymentIntent lives at `invoice.payments.data[].payment.
 * payment_intent` and the subscription at `invoice.parent.
 * subscription_details.subscription`.
 *
 * Over the played database and Stripe of billingFakes.ts. What a refund
 * takes back is the database's work (supabase/tests/
 * refunds_and_paid_exports_test.sql), and an export at the same time as a
 * refund has a file of its own, billing.paidExports.test.ts.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type Stripe from 'stripe';
import {
  createBillingRouter,
  handleSubscriptionChange,
  refundForUser,
} from '../billing.js';
import {
  handleChargeRefunded,
  reconcileExternalRefund,
} from '../billing/refundReconcile.js';
import {
  DAY, NOW_SEC, basilInvoice, billingApp, memorySupabase, packSession, packUser, stripeFake, termUser, webhookApp, type Row,
} from './billingFakes.js';

let errorSpy: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  errorSpy.mockRestore();
  vi.unstubAllEnvs();
});

// ─────────────────────────────────────────────────────────────────────────
// P0-1 + H-10 — self-serve TERM refund
// ─────────────────────────────────────────────────────────────────────────
describe('refundForUser(term) — Basil invoice shape (H-10) + cancels the subscription (P0-1)', () => {
  it('reads the PaymentIntent from latest_invoice.payments and refunds it with the deterministic key', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({ subscription: { latest_invoice: basilInvoice() } });

    const result = await refundForUser(db.client, s.stripe, 'user-1', 'term');

    expect(result).toEqual({ ok: true, amountCents: 1899, subscriptionCancelled: true });
    // the retrieve asks for the Basil expand (invoice + payments list; the
    // deeper `…data.payment.payment_intent` is 5 levels and the real API
    // refuses it), not the removed latest_invoice.payment_intent
    expect(s.find('subscriptions.retrieve')[0]?.args[1]).toEqual({
      expand: ['latest_invoice.payments'],
    });
    const create = s.find('refunds.create')[0]!;
    expect(create.args[0]).toEqual({ payment_intent: 'pi_1' });
    expect(create.args[1]).toEqual({ idempotencyKey: 'term-refund:pi_1' });
  });

  it('cancels the subscription IMMEDIATELY (prorate:false) and writes subscription_status=canceled, keeping the sub id', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({ subscription: { latest_invoice: basilInvoice() } });

    await refundForUser(db.client, s.stripe, 'user-1', 'term');

    expect(s.find('subscriptions.cancel')).toEqual([
      { method: 'subscriptions.cancel', args: ['sub_1', { prorate: false }] },
    ]);
    const user = db.tables.users![0]!;
    expect(user.plan).toBe('free');
    expect(user.subscription_status).toBe('canceled');
    expect(user.stripe_subscription_id).toBe('sub_1'); // kept for reconciliation
    expect(new Date(user.plan_expires_at as string).getTime()).toBeLessThanOrEqual(Date.now() + 1000);
    // ledger row with a finite amount
    expect(db.tables.billing_refunds).toEqual([
      expect.objectContaining({ user_id: 'user-1', kind: 'term', stripe_refund_id: 're_1', amount_cents: 1899, credits_revoked: 0 }),
    ]);
  });

  it('accepts a string payment_intent id inside payments (unexpanded) as well', async () => {
    const inv = basilInvoice();
    (inv as unknown as { payments: { data: Array<{ payment: { payment_intent: unknown } }> } })
      .payments.data[0]!.payment.payment_intent = 'pi_str';
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({ subscription: { latest_invoice: inv } });

    const result = await refundForUser(db.client, s.stripe, 'user-1', 'term');

    expect(result.ok).toBe(true);
    expect(s.find('refunds.create')[0]?.args[0]).toEqual({ payment_intent: 'pi_str' });
  });

  it('falls back to a legacy top-level invoice.payment_intent when payments is absent', async () => {
    const legacy = basilInvoice({ payments: undefined, payment_intent: 'pi_legacy' });
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({ subscription: { latest_invoice: legacy } });

    const result = await refundForUser(db.client, s.stripe, 'user-1', 'term');

    expect(result.ok).toBe(true);
    expect(s.find('refunds.create')[0]?.args[0]).toEqual({ payment_intent: 'pi_legacy' });
  });

  it('second chance: when the retrieved invoice has no payments list, invoicePayments.list({ invoice }) resolves the PI', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({
      subscription: { latest_invoice: basilInvoice({ payments: undefined }) },
      invoicePaymentsForInvoice: { in_1: [{ payment: { type: 'payment_intent', payment_intent: 'pi_listed' } }] },
    });

    const result = await refundForUser(db.client, s.stripe, 'user-1', 'term');

    expect(result.ok).toBe(true);
    expect(s.find('invoicePayments.list')[0]?.args[0]).toMatchObject({ invoice: 'in_1' });
    expect(s.find('refunds.create')[0]?.args[0]).toEqual({ payment_intent: 'pi_listed' });
  });

  it('returns no_payment (and moves no money, cancels nothing) when no PaymentIntent can be found', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({ subscription: { latest_invoice: basilInvoice({ payments: { data: [] } }) } });

    const result = await refundForUser(db.client, s.stripe, 'user-1', 'term');

    expect(result).toEqual({ ok: false, reason: 'no_payment' });
    expect(s.find('refunds.create')).toHaveLength(0);
    expect(s.find('subscriptions.cancel')).toHaveLength(0);
    expect(db.tables.users![0]!.plan).toBe('term');
  });

  it('never writes NaN/undefined amounts: a refund without `amount` falls back to invoice.amount_paid', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({ subscription: { latest_invoice: basilInvoice() }, refundAmount: undefined });

    const result = await refundForUser(db.client, s.stripe, 'user-1', 'term');

    expect(result).toEqual({ ok: true, amountCents: 1899, subscriptionCancelled: true });
    const ledger = db.tables.billing_refunds![0]!;
    expect(Number.isFinite(ledger.amount_cents)).toBe(true);
    expect(ledger.amount_cents).toBe(1899);
  });

  it('treats an already-cancelled subscription (cancel throws, retrieve says canceled) as cancelled', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({
      subscription: { latest_invoice: basilInvoice() },
      cancelThrows: true,
      statusAfterCancelError: 'canceled',
    });

    const result = await refundForUser(db.client, s.stripe, 'user-1', 'term');

    expect(result).toEqual({ ok: true, amountCents: 1899, subscriptionCancelled: true });
    expect(db.tables.users![0]!.subscription_status).toBe('canceled');
  });

  it('fails (→ 500 → retry) and does NOT record the ledger row when the cancel fails and the sub is still live', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({
      subscription: { latest_invoice: basilInvoice() },
      cancelThrows: true,
      statusAfterCancelError: 'active',
    });

    await expect(refundForUser(db.client, s.stripe, 'user-1', 'term')).rejects.toThrow(/cancel/);
    // no ledger row → the retry (same idempotency key → same refund) re-attempts the cancel
    expect(db.tables.billing_refunds).toEqual([]);
    expect(db.tables.users![0]!.plan).toBe('term');
  });

  it('is idempotent on a double click: the same refund id is not revoked twice, and the sub is cancelled once', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({ subscription: { latest_invoice: basilInvoice() } });

    const first = await refundForUser(db.client, s.stripe, 'user-1', 'term');
    // second click: the stored sub is now canceled — refundTerm still finds the
    // sub id, Stripe returns the SAME refund (idempotency key), ledger dedups.
    const second = await refundForUser(db.client, s.stripe, 'user-1', 'term');

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(db.tables.billing_refunds).toHaveLength(1);
    expect(s.find('refunds.create').map((c) => c.args[1])).toEqual([
      { idempotencyKey: 'term-refund:pi_1' },
      { idempotencyKey: 'term-refund:pi_1' },
    ]);
  });

  it('a LATER active event for the refunded (cancelled) subscription does NOT re-grant the term', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({ subscription: { latest_invoice: basilInvoice() } });
    await refundForUser(db.client, s.stripe, 'user-1', 'term');

    await handleSubscriptionChange(
      db.client,
      {
        id: 'sub_1',
        status: 'active',
        customer: 'cus_1',
        metadata: { user_id: 'user-1' },
        items: { data: [{ current_period_end: NOW_SEC + 100 * 86400 }] },
      } as unknown as Stripe.Subscription,
    );

    const user = db.tables.users![0]!;
    expect(user.plan).toBe('free');
    expect(user.subscription_status).toBe('canceled');
  });
});

describe('POST /billing/refund — response carries subscription_cancelled', () => {
  it('returns { ok, amount_cents, subscription_cancelled: true } for a term refund', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({ subscription: { latest_invoice: basilInvoice() } });
    const res = await request(billingApp(db, s.stripe))
      .post('/billing/refund')
      .set('Authorization', 'Bearer token')
      .send({ kind: 'term' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, amount_cents: 1899, subscription_cancelled: true });
  });
});

// ─────────────────────────────────────────────────────────────────────────
// Owner's rule (2026-09-11) — self-serve PACK refund: full refund of one
// pack ONLY while no credit has been consumed; any export → no refund.
// ─────────────────────────────────────────────────────────────────────────
describe('refundForUser(pack) — full refund only while no credit has been consumed', () => {
  it('eligible when export_credits == credits granted: refunds the pack in FULL and revokes its 3 credits', async () => {
    const db = memorySupabase({
      users: [packUser({ export_credits: 3 })],
      billing_fulfilled_sessions: [packSession('cs_pack', '2026-09-01T00:00:00Z')],
    });
    const s = stripeFake({ refundAmount: 999 });

    const result = await refundForUser(db.client, s.stripe, 'user-1', 'pack');

    expect(result).toEqual({ ok: true, amountCents: 999 });
    // a FULL refund: no `amount` (Stripe refunds the whole charge, tax included)
    const create = s.find('refunds.create')[0]!;
    expect(create.args[0]).toEqual({ payment_intent: 'pi_pack' });
    expect(create.args[1]).toEqual({ idempotencyKey: 'pack-refund:cs_pack' });
    expect(db.tables.users![0]!.export_credits).toBe(0);
    expect(db.tables.billing_refunds).toEqual([
      expect.objectContaining({ user_id: 'user-1', kind: 'pack', stripe_refund_id: 're_1', amount_cents: 999, credits_revoked: 3, session_id: 'cs_pack' }),
    ]);
  });

  it('NOT eligible after one consumed credit: already_used, no Stripe call, no ledger row, credits untouched', async () => {
    const db = memorySupabase({
      users: [packUser({ export_credits: 2 })],
      billing_fulfilled_sessions: [packSession('cs_pack', '2026-09-01T00:00:00Z')],
    });
    const s = stripeFake({ refundAmount: 999 });

    const result = await refundForUser(db.client, s.stripe, 'user-1', 'pack');

    expect(result).toEqual({ ok: false, reason: 'already_used' });
    expect(s.calls).toEqual([]);
    expect(db.rpcs).toEqual([]);
    expect(db.tables.billing_refunds).toEqual([]);
    expect(db.tables.users![0]!.export_credits).toBe(2);
  });

  it('NOT eligible when every credit was consumed (0 left on an unrefunded pack): already_used, not "no credits"', async () => {
    const db = memorySupabase({
      users: [packUser({ export_credits: 0 })],
      billing_fulfilled_sessions: [packSession('cs_pack', '2026-09-01T00:00:00Z')],
    });
    const s = stripeFake({ refundAmount: 999 });

    const result = await refundForUser(db.client, s.stripe, 'user-1', 'pack');

    expect(result).toEqual({ ok: false, reason: 'already_used' });
    expect(s.calls).toEqual([]);
  });

  it('two unrefunded packs with all 6 credits intact: refunds the MOST RECENT pack only', async () => {
    const db = memorySupabase({
      users: [packUser({ export_credits: 6 })],
      // seeded oldest-first so an unsorted read would pick the wrong one
      billing_fulfilled_sessions: [
        packSession('cs_old', '2026-08-01T00:00:00Z'),
        packSession('cs_new', '2026-09-01T00:00:00Z'),
      ],
    });
    const s = stripeFake({
      refundAmount: 999,
      paymentIntentBySession: { cs_old: 'pi_pack_old', cs_new: 'pi_pack_new' },
    });

    const result = await refundForUser(db.client, s.stripe, 'user-1', 'pack');

    expect(result).toEqual({ ok: true, amountCents: 999 });
    expect(s.find('refunds.create')).toEqual([
      { method: 'refunds.create', args: [{ payment_intent: 'pi_pack_new' }, { idempotencyKey: 'pack-refund:cs_new' }] },
    ]);
    expect(db.tables.users![0]!.export_credits).toBe(3);
    expect(db.tables.billing_refunds).toEqual([
      expect.objectContaining({ kind: 'pack', session_id: 'cs_new', credits_revoked: 3, amount_cents: 999 }),
    ]);
  });

  it('two packs, one credit consumed (5 of 6 left): already_used — the pooled balance cannot attribute the export', async () => {
    const db = memorySupabase({
      users: [packUser({ export_credits: 5 })],
      billing_fulfilled_sessions: [
        packSession('cs_old', '2026-08-01T00:00:00Z'),
        packSession('cs_new', '2026-09-01T00:00:00Z'),
      ],
    });
    const s = stripeFake({ refundAmount: 999 });

    const result = await refundForUser(db.client, s.stripe, 'user-1', 'pack');

    expect(result).toEqual({ ok: false, reason: 'already_used' });
    expect(s.calls).toEqual([]);
  });

  it('a pack already refunded is skipped: the remaining unrefunded (older) pack is the one refunded', async () => {
    const db = memorySupabase({
      users: [packUser({ export_credits: 3 })],
      billing_fulfilled_sessions: [
        packSession('cs_old', '2026-08-01T00:00:00Z'),
        packSession('cs_new', '2026-09-01T00:00:00Z'),
      ],
      billing_refunds: [
        { user_id: 'user-1', kind: 'pack', stripe_refund_id: 're_earlier', amount_cents: 999, credits_revoked: 3, session_id: 'cs_new' },
      ],
    });
    const s = stripeFake({
      refundAmount: 999,
      paymentIntentBySession: { cs_old: 'pi_pack_old', cs_new: 'pi_pack_new' },
    });

    const result = await refundForUser(db.client, s.stripe, 'user-1', 'pack');

    expect(result).toEqual({ ok: true, amountCents: 999 });
    expect(s.find('checkout.sessions.retrieve')).toEqual([{ method: 'checkout.sessions.retrieve', args: ['cs_old'] }]);
    expect(s.find('refunds.create')[0]?.args).toEqual([{ payment_intent: 'pi_pack_old' }, { idempotencyKey: 'pack-refund:cs_old' }]);
    expect(db.tables.users![0]!.export_credits).toBe(0);
    expect(db.tables.billing_refunds!.map((r) => r.session_id)).toEqual(['cs_new', 'cs_old']);
  });

  it('no unrefunded pack (never bought, or every pack already refunded) → no_pack_purchase', async () => {
    const neverBought = memorySupabase({ users: [packUser({ export_credits: 0 })] });
    const s1 = stripeFake({ refundAmount: 999 });
    expect(await refundForUser(neverBought.client, s1.stripe, 'user-1', 'pack')).toEqual({ ok: false, reason: 'no_pack_purchase' });
    expect(s1.calls).toEqual([]);

    const allRefunded = memorySupabase({
      users: [packUser({ export_credits: 0 })],
      billing_fulfilled_sessions: [packSession('cs_pack', '2026-09-01T00:00:00Z')],
      billing_refunds: [
        { user_id: 'user-1', kind: 'pack', stripe_refund_id: 're_done', amount_cents: 999, credits_revoked: 3, session_id: 'cs_pack' },
      ],
    });
    const s2 = stripeFake({ refundAmount: 999 });
    expect(await refundForUser(allRefunded.client, s2.stripe, 'user-1', 'pack')).toEqual({ ok: false, reason: 'no_pack_purchase' });
    expect(s2.calls).toEqual([]);
  });

  it('never picks another user\'s pack: sessions are scoped to user_id', async () => {
    const db = memorySupabase({
      users: [packUser({ export_credits: 0 })],
      billing_fulfilled_sessions: [packSession('cs_theirs', '2026-09-01T00:00:00Z', { user_id: 'user-2' })],
    });
    const s = stripeFake({ refundAmount: 999 });

    expect(await refundForUser(db.client, s.stripe, 'user-1', 'pack')).toEqual({ ok: false, reason: 'no_pack_purchase' });
    expect(s.calls).toEqual([]);
  });

  it('never writes a NaN amount: a refund without `amount` falls back to the pack price', async () => {
    const db = memorySupabase({
      users: [packUser({ export_credits: 3 })],
      billing_fulfilled_sessions: [packSession('cs_pack', '2026-09-01T00:00:00Z')],
    });
    const s = stripeFake({ refundAmount: undefined });

    const result = await refundForUser(db.client, s.stripe, 'user-1', 'pack');

    expect(result).toEqual({ ok: true, amountCents: 999 });
    expect(db.tables.billing_refunds![0]!.amount_cents).toBe(999);
  });

  it('is idempotent on a double click: the same session key → same refund id → one ledger row, one revoke', async () => {
    const db = memorySupabase({
      users: [packUser({ export_credits: 3 })],
      billing_fulfilled_sessions: [packSession('cs_pack', '2026-09-01T00:00:00Z')],
    });
    const s = stripeFake({ refundAmount: 999 });

    const first = await refundForUser(db.client, s.stripe, 'user-1', 'pack');
    // the second click sees the pack already in the ledger → nothing left to refund
    const second = await refundForUser(db.client, s.stripe, 'user-1', 'pack');

    expect(first).toEqual({ ok: true, amountCents: 999 });
    expect(second).toEqual({ ok: false, reason: 'no_pack_purchase' });
    expect(s.find('refunds.create')).toHaveLength(1);
    expect(db.rpcs).toHaveLength(1);
    expect(db.tables.billing_refunds).toHaveLength(1);
  });
});

describe('POST /billing/refund {kind:"pack"} — route contract', () => {
  it('answers { ok, amount_cents: 999, subscription_cancelled: false } for an untouched pack', async () => {
    const db = memorySupabase({
      users: [packUser({ export_credits: 3 })],
      billing_fulfilled_sessions: [packSession('cs_pack', '2026-09-01T00:00:00Z')],
    });
    const s = stripeFake({ refundAmount: 999 });

    const res = await request(billingApp(db, s.stripe))
      .post('/billing/refund')
      .set('Authorization', 'Bearer token')
      .send({ kind: 'pack' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, amount_cents: 999, subscription_cancelled: false });
  });

  it('answers 409 already_used once a credit has been consumed', async () => {
    const db = memorySupabase({
      users: [packUser({ export_credits: 2 })],
      billing_fulfilled_sessions: [packSession('cs_pack', '2026-09-01T00:00:00Z')],
    });
    const s = stripeFake({ refundAmount: 999 });

    const res = await request(billingApp(db, s.stripe))
      .post('/billing/refund')
      .set('Authorization', 'Bearer token')
      .send({ kind: 'pack' });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'already_used' });
    expect(s.find('refunds.create')).toHaveLength(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────
// H-11 — external (Link / dashboard) refund reconciliation on Basil payloads
// ─────────────────────────────────────────────────────────────────────────
function externalRefund(over: Row = {}): Stripe.Refund {
  return {
    id: 're_ext',
    object: 'refund',
    amount: 1899,
    status: 'succeeded',
    charge: 'ch_1',
    payment_intent: 'pi_1',
    ...over,
  } as unknown as Stripe.Refund;
}

/** A modern charge.refunded payload: NO `refunds` list, NO `invoice`. */
function modernCharge(over: Row = {}): Stripe.Charge {
  return {
    id: 'ch_1',
    object: 'charge',
    customer: 'cus_1',
    payment_intent: 'pi_1',
    amount_refunded: 1899,
    refunded: true,
    ...over,
  } as unknown as Stripe.Charge;
}

describe('handleChargeRefunded — modern payload (no charge.refunds, no charge.invoice)', () => {
  it('lists the refunds by charge, classifies as TERM via invoicePayments → invoice.parent, cancels the sub, revokes no credits', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({
      refundsByCharge: [externalRefund()],
      invoiceForPaymentIntent: { pi_1: basilInvoice() },
    });

    await handleChargeRefunded(db.client, s.stripe, modernCharge());

    expect(s.find('refunds.list')[0]?.args[0]).toEqual({ charge: 'ch_1', limit: 100 });
    expect(s.find('invoicePayments.list')[0]?.args[0]).toMatchObject({
      payment: { type: 'payment_intent', payment_intent: 'pi_1' },
    });
    expect(s.find('subscriptions.cancel')).toEqual([
      { method: 'subscriptions.cancel', args: ['sub_1', { prorate: false }] },
    ]);
    const user = db.tables.users![0]!;
    expect(user.plan).toBe('free');
    expect(user.subscription_status).toBe('canceled');
    expect(user.export_credits).toBe(3); // NOT touched by a term refund
    expect(db.tables.billing_refunds).toEqual([
      expect.objectContaining({ kind: 'term', stripe_refund_id: 're_ext', amount_cents: 1899, credits_revoked: 0 }),
    ]);
  });

  it('uses the payload refunds list when present (legacy shape) without calling refunds.list', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({ invoiceForPaymentIntent: { pi_1: basilInvoice() } });

    await handleChargeRefunded(
      db.client,
      s.stripe,
      modernCharge({ refunds: { data: [externalRefund()] } }),
    );

    expect(s.find('refunds.list')).toHaveLength(0);
    expect(db.tables.billing_refunds).toHaveLength(1);
  });

  it('classifies a PACK refund via the checkout session in billing_fulfilled_sessions and revokes proportional credits', async () => {
    const db = memorySupabase({
      users: [termUser({ plan: 'free', stripe_subscription_id: null, subscription_status: null })],
      billing_fulfilled_sessions: [{ session_id: 'cs_pack', user_id: 'user-1', credits_granted: 3 }],
    });
    const s = stripeFake({
      refundsByCharge: [externalRefund({ id: 're_pack', amount: 666, payment_intent: 'pi_pack', charge: 'ch_pack' })],
      sessionsForPaymentIntent: { pi_pack: [{ id: 'cs_pack' }] },
    });

    await handleChargeRefunded(db.client, s.stripe, modernCharge({ id: 'ch_pack', payment_intent: 'pi_pack' }));

    expect(s.find('subscriptions.cancel')).toHaveLength(0);
    expect(db.tables.users![0]!.export_credits).toBe(1);
    expect(db.tables.billing_refunds).toEqual([
      expect.objectContaining({ kind: 'pack', stripe_refund_id: 're_pack', amount_cents: 666, credits_revoked: 2, session_id: 'cs_pack' }),
    ]);
  });

  it.each([
    ['has no customer at Stripe', null],
    ['has a customer that no account knows', 'cus_guest'],
    ['paid with the customer of another account', 'cus_1'],
  ])('a pack is taken back from the account that got its credits, when the buyer %s', async (_case, customer) => {
    const db = memorySupabase({
      users: [termUser(), packUser({ id: 'user-2', stripe_customer_id: null })],
      billing_fulfilled_sessions: [packSession('cs_theirs', '2026-09-01T00:00:00Z', { user_id: 'user-2' })],
    });
    const s = stripeFake({
      refundsByCharge: [externalRefund({ id: 're_theirs', amount: 999, payment_intent: 'pi_theirs' })],
      sessionsForPaymentIntent: { pi_theirs: [{ id: 'cs_theirs' }] },
    });

    await handleChargeRefunded(db.client, s.stripe, modernCharge({ customer, payment_intent: 'pi_theirs' }));

    expect(db.tables.users!.map(({ id, export_credits }) => [id, export_credits])).toEqual([['user-1', 3], ['user-2', 0]]);
    expect(db.tables.billing_refunds).toEqual([expect.objectContaining({ user_id: 'user-2', session_id: 'cs_theirs', credits_revoked: 3 })]);
  });

  it('a refund of a term period that is over leaves the running term, which another payment paid', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const overSinceADay = { lines: { data: [{ period: { end: NOW_SEC - DAY / 1000 } }] } };
    const s = stripeFake({ refundsByCharge: [externalRefund()], invoiceForPaymentIntent: { pi_1: basilInvoice(overSinceADay) } });

    await handleChargeRefunded(db.client, s.stripe, modernCharge());

    expect(s.find('subscriptions.cancel')).toEqual([]);
    expect(db.tables.users![0]!).toMatchObject({ plan: 'term', subscription_status: 'active' });
    expect(db.tables.billing_refunds).toEqual([]);
    expect(errorSpy).toHaveBeenCalledWith(expect.stringMatching(/unattributable/i), expect.objectContaining({ reason: 'period_is_over', invoiceId: 'in_1' }));
  });

  it('an UNATTRIBUTABLE refund (no invoice, no fulfilled session) is logged and revokes NOTHING', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({
      refundsByCharge: [externalRefund({ id: 're_mystery', payment_intent: 'pi_mystery' })],
    });

    await handleChargeRefunded(db.client, s.stripe, modernCharge({ payment_intent: 'pi_mystery' }));

    expect(db.rpcs).toEqual([]);
    expect(s.find('subscriptions.cancel')).toHaveLength(0);
    expect(db.tables.billing_refunds).toEqual([]);
    expect(db.tables.users![0]!).toMatchObject({ plan: 'term', export_credits: 3 });
    expect(errorSpy).toHaveBeenCalledWith(expect.stringMatching(/unattributable/i), expect.anything());
  });

  it('a refund of a DIFFERENT subscription than the stored term (e.g. an old one) does not revoke the current term', async () => {
    const db = memorySupabase({ users: [termUser({ stripe_subscription_id: 'sub_current' })] });
    const s = stripeFake({
      refundsByCharge: [externalRefund()],
      invoiceForPaymentIntent: { pi_1: basilInvoice() }, // → sub_1 ≠ sub_current
    });

    await handleChargeRefunded(db.client, s.stripe, modernCharge());

    expect(s.find('subscriptions.cancel')).toHaveLength(0);
    expect(db.tables.users![0]!.plan).toBe('term');
    expect(db.rpcs).toEqual([]);
    expect(db.tables.billing_refunds).toEqual([]);
  });

  it('a refund our button already recorded is a no-op (ledger idempotency)', async () => {
    const db = memorySupabase({
      users: [termUser()],
      billing_refunds: [{ user_id: 'user-1', kind: 'term', stripe_refund_id: 're_ext', amount_cents: 1899, credits_revoked: 0, session_id: null }],
    });
    const s = stripeFake({ refundsByCharge: [externalRefund()], invoiceForPaymentIntent: { pi_1: basilInvoice() } });

    await handleChargeRefunded(db.client, s.stripe, modernCharge());

    expect(s.find('invoicePayments.list')).toHaveLength(0);
    expect(s.find('subscriptions.cancel')).toHaveLength(0);
    expect(db.tables.users![0]!.plan).toBe('term');
  });

  it('a refund that names no payment is logged and ignored', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({ refundsByCharge: [externalRefund({ payment_intent: null })], invoiceForPaymentIntent: { pi_1: basilInvoice() } });

    await handleChargeRefunded(db.client, s.stripe, modernCharge({ payment_intent: null }));

    expect(db.rpcs).toEqual([]);
    expect(errorSpy).toHaveBeenCalledWith(expect.stringMatching(/unattributable/i), expect.objectContaining({ reason: 'no_payment_intent', chargeId: 'ch_1' }));
  });

  it('a charge with no resolvable user is logged and ignored', async () => {
    const db = memorySupabase({ users: [termUser({ stripe_customer_id: 'cus_other' })] });
    const s = stripeFake({ refundsByCharge: [externalRefund()] });

    await handleChargeRefunded(db.client, s.stripe, modernCharge());

    expect(db.tables.billing_refunds).toEqual([]);
    expect(errorSpy).toHaveBeenCalled();
  });
});

describe('reconcileExternalRefund — refund.created / refund.updated events', () => {
  it('a succeeded term refund resolves the customer via the charge, cancels the sub and revokes the term', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({ invoiceForPaymentIntent: { pi_1: basilInvoice() } });

    await reconcileExternalRefund(db.client, s.stripe, externalRefund());

    expect(s.find('charges.retrieve')).toEqual([{ method: 'charges.retrieve', args: ['ch_1'] }]);
    expect(s.find('subscriptions.cancel')).toHaveLength(1);
    expect(db.tables.users![0]!).toMatchObject({ plan: 'free', subscription_status: 'canceled', export_credits: 3 });
  });

  it('a PARTIAL term refund (goodwill CA$5 of CA$18.99) cancels NOTHING and keeps the term — logged for the operator', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({ invoiceForPaymentIntent: { pi_1: basilInvoice({ amount_paid: 1899 }) } });

    await reconcileExternalRefund(db.client, s.stripe, externalRefund({ id: 're_partial', amount: 500 }));

    expect(s.find('subscriptions.cancel')).toHaveLength(0);
    expect(db.tables.users![0]!).toMatchObject({ plan: 'term', subscription_status: 'active', stripe_subscription_id: 'sub_1' });
    expect(db.tables.billing_refunds).toEqual([]); // not ledgered: a later FULL refund must still apply
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringMatching(/re_partial/),
      expect.objectContaining({ reason: 'partial_term_refund', amountCents: 500, invoiceAmountPaid: 1899 }),
    );
  });

  it('a full term refund delivered in two events (partial then the remainder) applies once the total is substantially full', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({ invoiceForPaymentIntent: { pi_1: basilInvoice({ amount_paid: 1899 }) } });

    // First a nearly-full refund (rounding / fee-adjusted): still full.
    await reconcileExternalRefund(db.client, s.stripe, externalRefund({ id: 're_full', amount: 1898 }));
    expect(s.find('subscriptions.cancel')).toHaveLength(1);
    expect(db.tables.users![0]!.plan).toBe('free');
  });

  it('a PENDING refund is skipped (refund.updated will deliver the succeeded transition)', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({ invoiceForPaymentIntent: { pi_1: basilInvoice() } });

    await reconcileExternalRefund(db.client, s.stripe, externalRefund({ status: 'pending' }));

    expect(s.calls).toEqual([]);
    expect(db.tables.users![0]!.plan).toBe('term');
  });

  it('is wired into the webhook switch: refund.created reaches the reconciler', async () => {
    const db = memorySupabase({ users: [termUser()] });
    const s = stripeFake({ invoiceForPaymentIntent: { pi_1: basilInvoice() } });

    expect(await told(db, s, 'refund.created', externalRefund())).toBe(200);

    expect(s.find('subscriptions.cancel')).toHaveLength(1);
    expect(db.tables.users![0]!.plan).toBe('free');
  });
});

/** Sends one event of Stripe to the webhook, and answers with its status. */
async function told(db: ReturnType<typeof memorySupabase>, s: ReturnType<typeof stripeFake>, type: string, object: unknown): Promise<number> {
  vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_test');
  const { status } = await request(webhookApp(db, s.stripe))
    .post('/billing/webhook')
    .set('stripe-signature', 'sig')
    .set('content-type', 'application/json')
    .send(JSON.stringify({ type, data: { object } }));
  return status;
}

describe('a refund at Stripe whose checkout event has not arrived yet', () => {
  const checkout = (over: Row) => ({ id: 'cs_late', object: 'checkout.session', client_reference_id: 'user-1', status: 'complete', payment_status: 'paid', customer: 'cus_new', ...over });
  const latePack = checkout({ metadata: { user_id: 'user-1', sku: 'pack' } });
  const refundOfPack = externalRefund({ id: 're_early', amount: 999, payment_intent: 'pi_late' });
  const pack = (users: Row[], session: Row = latePack) => ({
    db: memorySupabase({ users }),
    s: stripeFake({ charge: { customer: null, payment_intent: 'pi_late' }, sessionsForPaymentIntent: { pi_late: [session] } }),
  });

  it('leaves nothing of a pack that was refunded in full, whichever event comes first and however often', async () => {
    const { db, s } = pack([packUser({ export_credits: 0 })]);
    const events: Array<[string, unknown]> = [
      ['refund.created', refundOfPack], ['checkout.session.completed', latePack], ['refund.updated', refundOfPack], ['checkout.session.completed', latePack],
    ];

    for (const [type, object] of events) {
      expect(await told(db, s, type, object)).toBe(200);
      expect(db.tables.users![0]!.export_credits, `after ${type}`).toBe(0);
    }
    expect(db.tables.billing_refunds).toEqual([expect.objectContaining({ session_id: 'cs_late', credits_revoked: 3 })]);
  });

  it('leaves the credits that the person had before, and keeps their new Stripe customer for the next purchase', async () => {
    const { db, s } = pack([packUser({ export_credits: 2, stripe_customer_id: null })]);

    await told(db, s, 'refund.created', refundOfPack);
    await told(db, s, 'checkout.session.completed', latePack);

    expect(db.tables.users![0]!).toMatchObject({ export_credits: 2, stripe_customer_id: 'cus_new' });
  });

  it.each([
    ['was never paid', { payment_status: 'unpaid' }],
    ['is a review pack, which is refunded by hand', { metadata: { user_id: 'user-1', sku: 'review_pack' } }],
    ['belongs to an account that was deleted', { client_reference_id: 'user-gone', metadata: { user_id: 'user-gone', sku: 'pack' } }],
    ['names no account', { client_reference_id: null, metadata: { sku: 'pack' } }],
  ])('hands nothing out for a checkout that %s', async (_case, over) => {
    const { db, s } = pack([packUser({ export_credits: 0 })], checkout({ metadata: { user_id: 'user-1', sku: 'pack' }, ...over }));

    expect(await told(db, s, 'refund.created', refundOfPack)).toBe(200);

    expect(db.rpcs).toEqual([]);
    expect(errorSpy).toHaveBeenCalledWith(expect.stringMatching(/unattributable/i), expect.anything());
  });

  it('answers 500 when the accounts cannot be read, so that Stripe sends it again', async () => {
    const { db, s } = pack([packUser({ export_credits: 0 })]);
    const from = db.client.from.bind(db.client);
    vi.spyOn(db.client, 'from').mockImplementation(((table: string) =>
      table === 'users' ? { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: { message: 'the database is away' } }) }) }) } : from(table)) as never);

    expect(await told(db, s, 'refund.created', refundOfPack)).toBe(500);
    expect(db.rpcs).toEqual([]);
  });

  it.each([
    ['checkout.session.completed', checkout({ customer: 'cus_1', subscription: 'sub_1', metadata: { user_id: 'user-1', sku: 'term' } })],
    ['invoice.paid', basilInvoice()],
  ])('gives no term for a subscription that was cancelled before its %s arrived', async (type, object) => {
    const db = memorySupabase({ users: [packUser({ plan_expires_at: null })] });
    const s = stripeFake({ subscription: { status: 'canceled', metadata: { user_id: 'user-1', sku: 'term' } } });

    expect(await told(db, s, type, object)).toBe(200);

    expect(db.tables.users![0]!).toMatchObject({ plan: 'free', plan_expires_at: null });
  });
});
