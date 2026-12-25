/**
 * A disputed payment pauses what it bought, and a won dispute gives it back.
 *
 * Enters at POST /billing/webhook with the events Stripe sends, over the
 * played database and Stripe of billingFakes.ts. What exactly is taken and
 * given back (credits, posters, the days of a term) is decided in the
 * database and tested in supabase/tests/disputed_payments_test.sql. Here: the
 * payment finds its purchase, the subscription is cancelled, every order of
 * events ends the same way, and a failure is answered 500 so Stripe asks again.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import request from 'supertest';
import { serve } from './localServer.js';
import {
  DAY, NOW_SEC, basilInvoice, billingApp, memorySupabase, packSession, packUser, stripeFake, termUser, webhookApp,
  type Row, type StripeFakeOpts,
} from './billingFakes.js';

const DAY_SEC = DAY / 1000;
const RUNNING_PERIOD = { lines: { data: [{ period: { end: NOW_SEC + 100 * DAY_SEC } }] } };
const PERIOD_THAT_IS_OVER = { lines: { data: [{ period: { end: NOW_SEC - DAY_SEC } }] } };

/** Jane, what she bought with the payment pi_1, and the events that Stripe can send about it. */
async function jane(
  bought: 'term' | 'pack' | 'nothing',
  { user = {}, sessions, stripe: stripeOver = {} }: { user?: Row; sessions?: Row[]; stripe?: StripeFakeOpts } = {},
) {
  vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_test');
  const db = memorySupabase({
    users: [bought === 'pack' ? packUser(user) : termUser(user)],
    billing_fulfilled_sessions: sessions ?? (bought === 'pack' ? [packSession('cs_1', '2026-09-01T00:00:00Z')] : []),
  });
  const stripe = stripeFake({
    invoiceForPaymentIntent: bought === 'term' ? { pi_1: basilInvoice(RUNNING_PERIOD) } : {},
    sessionsForPaymentIntent: bought === 'pack' ? { pi_1: [{ id: 'cs_1' }] } : {},
    ...stripeOver,
  });
  const app = await serve(webhookApp(db, stripe.stripe));
  const tell = async (type: string, object: Row) => {
    const { status } = await request(app)
      .post('/billing/webhook')
      .set('stripe-signature', 'sig')
      .set('content-type', 'application/json')
      .send(JSON.stringify({ type, data: { object } }));
    return status;
  };
  return {
    db,
    stripe,
    row: db.tables.users![0]!,
    disputes: db.tables.billing_disputes!,
    cancelled: () => stripe.find('subscriptions.cancel').map(({ args }) => args[0]),
    tell,
    /** One event of the dispute dp_1, whose name follows its status as at Stripe. */
    dispute: (status: string, over: Row = {}) =>
      tell(
        { needs_response: 'charge.dispute.created', won: 'charge.dispute.closed', lost: 'charge.dispute.closed' }[status] ?? 'charge.dispute.updated',
        { id: 'dp_1', object: 'dispute', charge: 'ch_1', payment_intent: 'pi_1', amount: 1899, status, ...over },
      ),
    subscriptionEnded: (id = 'sub_1') =>
      tell('customer.subscription.deleted', { id, status: 'canceled', customer: 'cus_1', metadata: { user_id: 'user-1' } }),
  };
}

let said: ReturnType<typeof vi.spyOn>;
beforeEach(() => { said = vi.spyOn(console, 'error').mockImplementation(() => undefined); });
afterEach(() => {
  said.mockRestore();
  vi.unstubAllEnvs();
});
const operatorReads = (reason: string) =>
  expect(said).toHaveBeenCalledWith(expect.stringMatching(/disputed payment dp_1/), expect.objectContaining({ reason }));

describe('a dispute about a term', () => {
  it('pauses the term and cancels its subscription, so nobody is charged again', async () => {
    const person = await jane('term');

    expect(await person.dispute('needs_response')).toBe(200);

    expect(person.row).toMatchObject({ plan: 'free', subscription_status: 'canceled', stripe_subscription_id: 'sub_1' });
    expect(person.cancelled()).toEqual(['sub_1']);
    expect(person.db.rpcs).toEqual([
      {
        fn: 'record_dispute',
        args: {
          p_dispute_id: 'dp_1', p_status: 'needs_response', p_user_id: 'user-1', p_payment_intent_id: 'pi_1',
          p_kind: 'term', p_subscription_id: 'sub_1', p_session_id: null,
        },
      },
    ]);
  });

  it('gives it back when the dispute is won, and the subscription stays cancelled', async () => {
    const person = await jane('term');
    const end = person.row.plan_expires_at;
    await person.dispute('needs_response');

    expect(await person.dispute('won')).toBe(200);

    expect(person.row).toMatchObject({ plan: 'term', plan_expires_at: end, subscription_status: 'canceled' });
    expect(person.stripe.subState.status).toBe('canceled');
  });

  it.each([
    ['opened, then lost', 'free', ['needs_response', 'lost']],
    ['lost at the opening', 'free', ['lost']],
    ['lost, and won in the end', 'term', ['needs_response', 'lost', 'won']],
    ['every event twice', 'term', ['needs_response', 'needs_response', 'won', 'won']],
    ['the loss before the opening', 'free', ['lost', 'needs_response']],
  ])('%s: the plan is %s', async (_story, plan, statuses) => {
    const person = await jane('term');
    for (const status of statuses) expect(await person.dispute(status)).toBe(200);
    expect(person.row.plan).toBe(plan);
    expect(person.disputes).toHaveLength(1);
    expect(person.stripe.subState.status).toBe('canceled');
  });

  it('runs on when the win comes alone or before the opening: nothing is cancelled', async () => {
    const person = await jane('term');

    expect([await person.dispute('won'), await person.dispute('needs_response')]).toEqual([200, 200]);

    expect(person.row).toMatchObject({ plan: 'term', subscription_status: 'active' });
    expect(person.cancelled()).toEqual([]);
  });

  it('stays given back when Stripe tells late that the subscription has ended', async () => {
    const person = await jane('term');
    const end = person.row.plan_expires_at;
    await person.dispute('needs_response');
    expect(await person.subscriptionEnded()).toBe(200);
    expect(person.row.plan).toBe('free');

    await person.dispute('won');
    expect(person.row).toMatchObject({ plan: 'term', plan_expires_at: end });
    expect(await person.subscriptionEnded()).toBe(200);

    expect(person.row).toMatchObject({ plan: 'term', plan_expires_at: end, subscription_status: 'canceled' });
  });

  it('stays paused when an earlier event of the subscription arrives late', async () => {
    const person = await jane('term');
    await person.dispute('needs_response');

    const late = { id: 'sub_1', status: 'active', customer: 'cus_1', metadata: { user_id: 'user-1' }, items: { data: [{ current_period_end: NOW_SEC + 100 * DAY_SEC }] } };
    expect(await person.tell('customer.subscription.updated', late)).toBe(200);
    expect(await person.tell('invoice.paid', basilInvoice() as unknown as Row)).toBe(200);

    expect(person.row).toMatchObject({ plan: 'free', subscription_status: 'canceled' });
  });

  it('is about the old subscription only, when a new term was bought meanwhile', async () => {
    const person = await jane('term');
    const end = person.row.plan_expires_at as string;
    await person.dispute('needs_response');
    const newEnd = new Date(Date.parse(end) - 10 * DAY).toISOString();
    Object.assign(person.row, { plan: 'term', plan_expires_at: newEnd, stripe_subscription_id: 'sub_2', subscription_status: 'active' });

    expect(await person.dispute('under_review')).toBe(200);
    expect(person.row).toMatchObject({ plan: 'term', plan_expires_at: newEnd, stripe_subscription_id: 'sub_2', subscription_status: 'active' });
    expect(person.cancelled()).not.toContain('sub_2');

    expect(await person.dispute('won')).toBe(200);
    expect(person.row).toMatchObject({ plan: 'term', plan_expires_at: end, stripe_subscription_id: 'sub_2', subscription_status: 'active' });

    expect(await person.subscriptionEnded('sub_2')).toBe(200);
    expect(person.row).toMatchObject({ plan: 'term', plan_expires_at: end, subscription_status: 'canceled' });
  });

  it('leaves the running term when the payment is for a period that is over', async () => {
    const person = await jane('term', { stripe: { invoiceForPaymentIntent: { pi_1: basilInvoice(PERIOD_THAT_IS_OVER) } } });

    expect(await person.dispute('needs_response')).toBe(200);

    expect(person.row).toMatchObject({ plan: 'term', subscription_status: 'active' });
    expect(person.cancelled()).toEqual([]);
    expect(person.disputes).toEqual([]);
    operatorReads('period_is_over');
  });

  it('leaves the running term when the payment is for a former subscription', async () => {
    const person = await jane('term', { user: { stripe_subscription_id: 'sub_current' } });

    expect(await person.dispute('needs_response')).toBe(200);

    expect(person.row).toMatchObject({ plan: 'term', subscription_status: 'active' });
    expect(person.cancelled()).toEqual([]);
    operatorReads('subscription_mismatch');
  });

  it('is on record before the subscription is cancelled, and the next try cancels it when Stripe was down', async () => {
    const person = await jane('term', { stripe: { cancelThrows: true, statusAfterCancelError: 'active' } });
    const end = person.row.plan_expires_at;

    expect(await person.dispute('needs_response')).toBe(500);
    expect(person.disputes[0]).toMatchObject({ term_end: end, status: 'needs_response' });

    const cancel = vi.fn(async () => ({ status: 'canceled' }));
    person.stripe.stripe.subscriptions.cancel = cancel as never;
    expect(await person.dispute('needs_response')).toBe(200);
    expect(cancel).toHaveBeenCalledWith('sub_1', expect.anything());
    expect(person.disputes).toHaveLength(1);
    expect(person.disputes[0]).toMatchObject({ term_end: end });
  });
});

describe('a dispute about a term and a refund of the same payment', () => {
  const refund = { id: 're_1', object: 'refund', amount: 1899, status: 'succeeded', charge: 'ch_1', payment_intent: 'pi_1' };
  const cancelledAlready = { cancelThrows: true, statusAfterCancelError: 'canceled' };

  it('refunded first: the dispute is recorded, and a win gives nothing back', async () => {
    const person = await jane('term', { stripe: cancelledAlready });
    expect(await person.tell('refund.created', refund)).toBe(200);

    expect([await person.dispute('needs_response'), await person.dispute('won')]).toEqual([200, 200]);

    expect(person.row.plan).toBe('free');
  });

  it('disputed first: the refund is recorded too', async () => {
    const person = await jane('term', { stripe: cancelledAlready });
    await person.dispute('needs_response');

    expect(await person.tell('refund.created', refund)).toBe(200);

    expect(person.db.tables.billing_refunds).toEqual([expect.objectContaining({ stripe_refund_id: 're_1', kind: 'term' })]);
    expect(person.row.plan).toBe('free');
  });
});

describe('a dispute about a pack', () => {
  it('pauses the pack, and gives it back when it is won; there is no subscription to cancel', async () => {
    const person = await jane('pack', { user: { export_credits: 2 } });

    expect(await person.dispute('needs_response')).toBe(200);
    expect(person.row.export_credits).toBe(0);
    expect(person.db.rpcs[0]!.args).toMatchObject({ p_kind: 'pack', p_session_id: 'cs_1', p_subscription_id: null, p_user_id: 'user-1' });

    expect(await person.dispute('won')).toBe(200);
    expect(person.row.export_credits).toBe(2);
    expect(person.cancelled()).toEqual([]);
  });

  it.each([
    ['has no customer at Stripe', { charge: { customer: null } }, {}],
    ['has a customer that no account knows', { charge: { customer: 'cus_guest' } }, {}],
    ['paid with the customer of another account', {}, { user_id: 'user-2' }],
  ])('finds the buyer by the pack\'s checkout when the buyer %s', async (_case, stripe, session) => {
    const buyer = (session as Row).user_id ?? 'user-1';
    const person = await jane('pack', {
      sessions: [packSession('cs_1', '2026-09-01T00:00:00Z', session)],
      stripe: { sessionsForPaymentIntent: { pi_1: [{ id: 'cs_1' }] }, ...stripe },
    });
    person.db.tables.users!.push(packUser({ id: 'user-2', stripe_customer_id: null }));

    expect(await person.dispute('needs_response')).toBe(200);

    expect(person.db.rpcs.map(({ args }) => args.p_user_id)).toEqual([buyer]);
    expect(person.db.tables.users!.find(({ id }) => id === buyer)!.export_credits).toBe(0);
  });

  it('leaves a second pack that can still be refunded on its own', async () => {
    const person = await jane('pack', {
      user: { export_credits: 6 },
      sessions: [packSession('cs_1', '2026-09-01T00:00:00Z'), packSession('cs_2', '2026-08-01T00:00:00Z')],
      stripe: { sessionsForPaymentIntent: { pi_1: [{ id: 'cs_1' }] }, refundAmount: 999, paymentIntentBySession: { cs_2: 'pi_2' } },
    });
    await person.dispute('needs_response');

    const answer = await request(await serve(billingApp(person.db, person.stripe.stripe)))
      .post('/billing/refund').set('Authorization', 'Bearer token').send({ kind: 'pack' });

    expect(answer.status).toBe(200);
    expect(person.stripe.find('refunds.create').map(({ args }) => args[0])).toEqual([{ payment_intent: 'pi_2' }]);
    expect(person.db.tables.billing_refunds).toEqual([expect.objectContaining({ session_id: 'cs_2' })]);
  });

  it.each([
    ['is refunded again once the dispute is won', ['needs_response', 'won'], { amount_cents: 999 }],
    ['is refunded when the win came alone', ['won'], { amount_cents: 999 }],
    ['is not refunded as well while the dispute runs', ['needs_response'], { error: 'no_pack_purchase' }],
  ])('%s', async (_story, statuses, answer) => {
    const person = await jane('pack', { stripe: { sessionsForPaymentIntent: { pi_1: [{ id: 'cs_1' }] }, refundAmount: 999 } });
    for (const status of statuses) await person.dispute(status);

    const { body } = await request(await serve(billingApp(person.db, person.stripe.stripe)))
      .post('/billing/refund').set('Authorization', 'Bearer token').send({ kind: 'pack' });

    expect(body).toMatchObject(answer);
  });
});

describe('events that change nothing', () => {
  it.each(['warning_needs_response', 'warning_under_review', 'warning_closed'])('an inquiry (%s) takes no money, so everything stays', async (status) => {
    const person = await jane('term');

    expect(await person.dispute(status)).toBe(200);

    expect(person.row.plan).toBe('term');
    expect(person.db.rpcs).toEqual([]);
    expect(person.stripe.calls).toEqual([]);
    expect(said).not.toHaveBeenCalled();
  });

  it('an inquiry that becomes a dispute pauses the purchase then', async () => {
    const person = await jane('term');
    await person.dispute('warning_needs_response');
    await person.dispute('needs_response');
    expect(person.row.plan).toBe('free');
  });

  it('a status this code does not know is left to the operator', async () => {
    const person = await jane('term');
    expect(await person.dispute('prevented')).toBe(200);
    expect(person.row.plan).toBe('term');
    operatorReads('unknown_status');
  });

  it.each([
    ['a payment that bought nothing here', 'nothing', {}, 'no_invoice_no_pack_session'],
    ['a review pack, which is handled by hand', 'review pack', {}, 'no_invoice_no_pack_session'],
    ['a buyer that no account knows', 'term', { charge: { customer: 'cus_unknown' } }, 'no_user_for_customer'],
    ['a charge without a customer', 'nothing', { charge: { customer: null } }, 'no_customer'],
    ['a charge without a payment intent', 'nothing', { charge: { payment_intent: null } }, 'no_payment_intent'],
  ] as const)('%s is left to the operator', async (_case, bought, stripe, reason) => {
    const invoiceForPaymentIntent: StripeFakeOpts['invoiceForPaymentIntent'] = bought === 'term' ? { pi_1: basilInvoice(RUNNING_PERIOD) } : {};
    const person = await jane('nothing', {
      sessions: bought === 'review pack' ? [packSession('cs_1', '2026-09-01T00:00:00Z', { credits_granted: 0 })] : [],
      stripe: { invoiceForPaymentIntent, sessionsForPaymentIntent: { pi_1: [{ id: 'cs_1' }] }, ...stripe },
    });

    expect(await person.dispute('needs_response', reason === 'no_payment_intent' ? { payment_intent: null } : {})).toBe(200);

    expect(person.row).toMatchObject({ plan: 'term', export_credits: 3 });
    expect(person.db.rpcs).toEqual([]);
    expect(person.cancelled()).toEqual([]);
    operatorReads(reason);
  });

  it('an account that was deleted while its dispute ran is answered, and nothing is cancelled again', async () => {
    const person = await jane('term');
    await person.dispute('needs_response');
    const before = person.cancelled().length;
    person.db.tables.users!.length = 0;

    expect(await person.dispute('lost')).toBe(200);

    expect(person.cancelled()).toHaveLength(before);
  });
});

describe('the payment is told in other ways', () => {
  it('reads the payment from the charge when the dispute does not name it', async () => {
    const person = await jane('term');
    expect(await person.dispute('needs_response', { payment_intent: null })).toBe(200);
    expect(person.db.rpcs[0]!.args.p_payment_intent_id).toBe('pi_1');
  });

  it('takes the charge and the payment as whole objects too', async () => {
    const person = await jane('term');
    const charge = { id: 'ch_1', customer: 'cus_1', payment_intent: 'pi_1' };
    expect(await person.dispute('needs_response', { charge, payment_intent: { id: 'pi_1' } })).toBe(200);
    expect(person.row.plan).toBe('free');
    expect(person.stripe.find('charges.retrieve')).toEqual([]);
  });

  it('treats an invoice without periods as the running one', async () => {
    const person = await jane('term', { stripe: { invoiceForPaymentIntent: { pi_1: basilInvoice() } } });
    await person.dispute('needs_response');
    expect(person.row.plan).toBe('free');
  });
});

describe('a failure is answered 500, so that Stripe sends the event again', () => {
  const broken = { data: null, error: { message: 'the database is busy' } };
  /** Reading `table` fails from now on; everything else goes on as before. */
  function cannotRead(client: SupabaseClient, table: string) {
    const from = client.from.bind(client);
    const query: Row = {
      maybeSingle: async () => broken,
      then: (resolve: (answer: unknown) => void) => resolve(broken),
    };
    for (const each of ['select', 'eq', 'gt', 'limit', 'not', 'is']) query[each] = () => query;
    client.from = ((name: string) => (name === table ? query : from(name))) as never;
  }

  it('when the database refuses the dispute: nothing is cancelled', async () => {
    const person = await jane('term');
    person.db.client.rpc = (async () => broken) as never;
    expect(await person.dispute('needs_response')).toBe(500);
    expect(person.cancelled()).toEqual([]);
  });

  it.each(['billing_disputes', 'users', 'billing_fulfilled_sessions'])('when %s cannot be read', async (table) => {
    const person = await jane('pack');
    cannotRead(person.db.client, table);
    expect(await person.dispute('needs_response')).toBe(500);
    expect(person.row.export_credits).toBe(3);
  });

  it('and so is a refund, when the disputes cannot be read: Stripe is asked for nothing', async () => {
    const person = await jane('pack');
    const app = billingApp(person.db, person.stripe.stripe);
    cannotRead(person.db.client, 'billing_disputes');

    const { status } = await request(await serve(app)).post('/billing/refund').set('Authorization', 'Bearer token').send({ kind: 'pack' });

    expect(status).toBe(500);
    expect(person.stripe.find('refunds.create')).toEqual([]);
  });

  it.each(['charges', 'invoicePayments'] as const)('when Stripe\'s %s do not answer', async (resource) => {
    const person = await jane('term');
    Object.assign(person.stripe.stripe[resource], { retrieve: async () => { throw new Error('made up'); }, list: async () => { throw new Error('made up'); } });
    expect(await person.dispute('needs_response')).toBe(500);
    expect(person.row.plan).toBe('term');
  });

  it('when the end of a subscription cannot be written: time given back stays meanwhile, and after the next try', async () => {
    const person = await jane('term');
    await person.dispute('needs_response');
    await person.dispute('won');
    const givenBack = { plan: 'term', plan_expires_at: person.row.plan_expires_at };
    const { rpc } = person.db.client;
    person.db.client.rpc = (async () => broken) as never;
    expect(await person.subscriptionEnded()).toBe(500);
    expect(person.row).toMatchObject(givenBack);

    person.db.client.rpc = rpc;
    expect(await person.subscriptionEnded()).toBe(200);
    expect(person.row).toMatchObject(givenBack);
  });
});
