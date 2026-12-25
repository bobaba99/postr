/**
 * A paid pack, from the event Stripe sends to the credits in the account
 * (docs/bugs/2026-12-24-one-pack-gives-six-credits.md). Stripe may send the
 * same event twice, also at the same moment, and sends it again after a try
 * that failed. Each of these gives the credits once.
 *
 * Enters at POST /billing/webhook, over a small database in memory in which
 * every request takes a moment, as with the real one. What the database
 * function does by itself: supabase/tests/fulfill_pack_test.sql.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type Stripe from 'stripe';
import { createBillingWebhookRouter } from '../billing.js';
import { serve } from './localServer.js';

type Row = Record<string, unknown>;
const aMoment = () => new Promise((resolve) => setTimeout(resolve, 5));

/** One account, the sessions on record, and `refusals`: how many times the database refuses to write a session down. */
function packDatabase({ refusals = 0 } = {}) {
  const account = { export_credits: 0, review_credits: 0, stripe_customer_id: null as string | null };
  const sessions = new Map<string, number>();
  let refusalsLeft = refusals;
  const refused = { data: null, error: { message: 'connection lost' } };
  const takesAMoment = async (work: () => unknown) => {
    await aMoment();
    const answer = work();
    await aMoment();
    return answer;
  };

  const writeDown = (id: string, credits: number) => {
    if (refusalsLeft > 0) {
      refusalsLeft -= 1;
      return refused;
    }
    if (sessions.has(id)) return { data: null, error: { message: 'duplicate key value violates unique constraint' } };
    sessions.set(id, credits);
    return { data: null, error: null };
  };
  const grant = (kind: 'export_credits' | 'review_credits', amount: number) => {
    account[kind] += amount;
    return { data: account[kind], error: null };
  };
  const functions: Record<string, (args: Row) => unknown> = {
    grant_export_credits: ({ p_amount }) => grant('export_credits', p_amount as number),
    grant_review_credits: ({ p_amount }) => grant('review_credits', p_amount as number),
    fulfill_pack: ({ p_session_id, p_sku, p_credits, p_customer_id }) => {
      if (sessions.has(p_session_id as string)) return { data: false, error: null };
      const isExport = p_sku === 'pack';
      const written = writeDown(p_session_id as string, isExport ? (p_credits as number) : 0);
      if (written.error) return written;
      grant(isExport ? 'export_credits' : 'review_credits', p_credits as number);
      account.stripe_customer_id = p_customer_id as string;
      return { data: true, error: null };
    },
  };
  const client = {
    rpc: (name: string, args: Row) => takesAMoment(() => functions[name]!(args)),
    from: () => ({
      select: () => ({
        eq: (_column: string, id: string) => ({
          maybeSingle: () => takesAMoment(() => ({ data: sessions.has(id) ? { session_id: id } : null, error: null })),
        }),
      }),
      insert: (row: Row) => takesAMoment(() => writeDown(row.session_id as string, row.credits_granted as number)),
      update: (row: Row) => ({ eq: () => takesAMoment(() => ({ data: Object.assign(account, row), error: null })) }),
    }),
  } as unknown as SupabaseClient;
  return { client, account, sessions };
}

async function stripeSends(database: ReturnType<typeof packDatabase>) {
  const stripe = { webhooks: { constructEvent: (body: Buffer) => JSON.parse(body.toString()) } } as unknown as Stripe;
  const app = express();
  app.use(createBillingWebhookRouter({ getStripe: () => stripe, getSupabaseAdmin: () => database.client }));
  const server = await serve(app);
  return async (event: object) => {
    const answer = await request(server)
      .post('/billing/webhook')
      .set('stripe-signature', 'made-up')
      .set('content-type', 'application/json')
      .send(JSON.stringify(event));
    return answer.status;
  };
}

function paid(sku: string, session: Row = {}) {
  return {
    id: 'evt_1',
    type: 'checkout.session.completed',
    data: {
      object: {
        id: 'cs_1', client_reference_id: 'user-1', mode: 'payment', status: 'complete', payment_status: 'paid',
        customer: 'cus_1', metadata: { user_id: 'user-1', sku }, ...session,
      },
    },
  };
}

beforeEach(() => vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_made_up'));
afterEach(() => vi.unstubAllEnvs());

describe.each([
  { sku: 'pack', credits: 'export_credits', other: 'review_credits', onRecord: 3 },
  // 0 on record: the refund picks its pack by these, and a review pack is refunded by hand.
  { sku: 'review_pack', credits: 'review_credits', other: 'export_credits', onRecord: 0 },
] as const)('a paid $sku', ({ sku, credits, other, onRecord }) => {
  it('gives 3 credits, writes the session down and keeps the customer', async () => {
    const database = packDatabase();
    expect(await (await stripeSends(database))(paid(sku))).toBe(200);
    expect(database.account).toEqual({ [credits]: 3, [other]: 0, stripe_customer_id: 'cus_1' });
    expect([...database.sessions]).toEqual([['cs_1', onRecord]]);
  });

  it('gives 3 credits when its event comes twice at the same moment', async () => {
    const database = packDatabase();
    const send = await stripeSends(database);
    expect(await Promise.all([send(paid(sku)), send(paid(sku))])).toEqual([200, 200]);
    expect(database.account[credits]).toBe(3);
  });

  it('gives 3 credits when its event comes again later', async () => {
    const database = packDatabase();
    const send = await stripeSends(database);
    expect([await send(paid(sku)), await send(paid(sku))]).toEqual([200, 200]);
    expect(database.account[credits]).toBe(3);
  });

  it('gives 3 credits when the database fails once and Stripe sends the event again', async () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const database = packDatabase({ refusals: 1 });
    const send = await stripeSends(database);
    expect([await send(paid(sku)), await send(paid(sku))]).toEqual([500, 200]);
    expect(database.account[credits]).toBe(3);
    said.mockRestore();
  });

  it('gives 3 credits for each of two checkouts', async () => {
    const database = packDatabase();
    const send = await stripeSends(database);
    await Promise.all([send(paid(sku)), send(paid(sku, { id: 'cs_2' }))]);
    expect(database.account[credits]).toBe(6);
  });

  it('gives nothing before it is paid', async () => {
    const database = packDatabase();
    expect(await (await stripeSends(database))(paid(sku, { payment_status: 'unpaid' }))).toBe(200);
    expect(database.account[credits]).toBe(0);
    expect(database.sessions.size).toBe(0);
  });
});
