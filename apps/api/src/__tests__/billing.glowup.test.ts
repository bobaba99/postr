/**
 * Glow up on the server: the route that unlocks one poster, and the way back
 * to that poster after paying.
 *
 * Entered where the browser enters: POST /billing/glow-up/unlock and POST
 * /billing/create-checkout, through the router's sign-in check and rate
 * limit, with a fake Supabase that records what it is asked and a fake
 * Stripe that records the session. What the database function itself does
 * (one credit, one owner, one transaction) is tested in supabase/tests.
 */
import { createServer, type Server } from 'node:http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type Stripe from 'stripe';
import { createBillingRouter } from '../billing.js';

const BUYER = '11111111-aaaa-4aaa-8aaa-111111111111';
const SOMEONE_ELSE = '22222222-bbbb-4bbb-8bbb-222222222222';
const POSTER = '33333333-cccc-4ccc-8ccc-333333333333';

const UNLOCK = '/billing/glow-up/unlock';

type RpcAnswer = { data: unknown; error: { message: string } | null };
type RpcCall = { name: string; args: unknown };

interface World {
  /** Who the session belongs to; null is a token Supabase does not know. */
  user: { id: string; email: string; is_anonymous: boolean } | null;
  /** What `unlock_glow_up` answers; a thrown error is a lost connection. */
  unlock: () => RpcAnswer;
}

const buyer = { id: BUYER, email: 'jane.doe@example.com', is_anonymous: false };

const answers = (data: unknown) => (): RpcAnswer => ({ data, error: null });

function fakeSupabase(world: World, rpcCalls: RpcCall[]): SupabaseClient {
  const freeAccount = {
    plan: 'free',
    plan_expires_at: null,
    subscription_status: null,
    stripe_customer_id: null,
  };
  return {
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: async () => ({ data: freeAccount, error: null }) }),
      }),
    }),
    rpc: async (name: string, args: unknown): Promise<RpcAnswer> => {
      rpcCalls.push({ name, args });
      return name === 'unlock_glow_up' ? world.unlock() : { data: 2, error: null };
    },
    auth: {
      getUser: async () =>
        world.user
          ? { data: { user: world.user }, error: null }
          : { data: { user: null }, error: { message: 'invalid JWT' } },
    },
  } as unknown as SupabaseClient;
}

/** The servers a test opened, closed after it. */
const openServers: Server[] = [];

/**
 * Serve the app on 127.0.0.1 alone. Given the bare app, supertest listens on
 * every address, where macOS hands out a port that another program already
 * holds on 127.0.0.1; that program then answered in place of the app (a
 * stranger's 404 in 2 of 25 runs on 2026-12-24).
 */
async function serve(app: express.Express): Promise<Server> {
  const server = createServer(app);
  openServers.push(server);
  await new Promise<void>((listening) => server.listen(0, '127.0.0.1', listening));
  return server;
}

async function openApi(changes: Partial<World> = {}) {
  const world: World = {
    user: buyer,
    unlock: answers({ status: 'unlocked', credits: 2 }),
    ...changes,
  };
  const rpcCalls: RpcCall[] = [];
  const sessions: Stripe.Checkout.SessionCreateParams[] = [];
  const stripe = {
    checkout: {
      sessions: {
        create: async (params: Stripe.Checkout.SessionCreateParams) => {
          sessions.push(params);
          return { url: 'https://checkout.stripe.test/session' };
        },
      },
    },
  } as unknown as Stripe;
  const supabase = fakeSupabase(world, rpcCalls);
  const app = express();
  app.use(express.json());
  app.use(createBillingRouter({ getStripe: () => stripe, getSupabaseAdmin: () => supabase }));
  return { api: await serve(app), rpcCalls, sessions };
}

function post(api: Server, path: string, body: Record<string, unknown>) {
  return request(api).post(path).set('Authorization', 'Bearer made-up-token').send(body);
}

/** Values a request may hold where the poster id belongs, none of them a uuid. */
const NOT_A_POSTER_ID: ReadonlyArray<readonly [string, unknown]> = [
  ['an empty text', ''],
  ['the address of a new poster', 'new'],
  ['a number', 7],
  ['null', null],
  ['a list holding a uuid', [POSTER]],
  ['an object', { id: POSTER }],
  ['a uuid without its dashes', POSTER.replaceAll('-', '')],
  ['a uuid with a space behind it', `${POSTER} `],
  ['a uuid with a line break behind it', `${POSTER}\n`],
  ['a uuid and a path', `${POSTER}/../../profile`],
  ['a uuid and another parameter', `${POSTER}&next=https://evil.example`],
  ['another site', 'https://evil.example'],
];

let logged: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  logged = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  await Promise.all(openServers.splice(0).map((server) => new Promise((closed) => server.close(closed))));
});

describe('POST /billing/glow-up/unlock: the answers', () => {
  it.each([
    ['a credit was taken', 'unlocked', 2],
    ['the last credit was taken', 'unlocked', 0],
    ['the poster was unlocked before', 'already', 2],
    ['a term runs', 'term', 0],
  ])('says so when %s', async (_situation, status, credits) => {
    const { api } = await openApi({ unlock: answers({ status, credits }) });

    const res = await post(api, UNLOCK, { poster_id: POSTER });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, status, credits });
    expect(logged).not.toHaveBeenCalled();
  });

  it('answers 409 no_credit when there is no credit to take', async () => {
    const { api } = await openApi({ unlock: answers({ status: 'no_credit', credits: 0 }) });

    const res = await post(api, UNLOCK, { poster_id: POSTER });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'no_credit', credits: 0 });
  });

  it.each([
    ['without a count', { status: 'not_found' }],
    ['with an empty count', { status: 'not_found', credits: null }],
  ])("answers 404 for somebody else's poster or an unknown one, %s", async (_shape, answer) => {
    const { api } = await openApi({ unlock: answers(answer) });

    const res = await post(api, UNLOCK, { poster_id: POSTER });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: 'not_found' });
  });
});

describe('POST /billing/glow-up/unlock: when the database fails', () => {
  it('answers 500 for a database error, and keeps the original in the log', async () => {
    const { api } = await openApi({
      unlock: () => ({ data: null, error: { message: 'deadlock detected' } }),
    });

    const res = await post(api, UNLOCK, { poster_id: POSTER });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'unlock_failed' });
    expect(logged).toHaveBeenCalledTimes(1);
    expect(logged.mock.calls[0]?.join(' ')).toContain('deadlock detected');
  });

  it('answers 500 when the connection to the database is lost', async () => {
    const { api } = await openApi({
      unlock: () => {
        throw new TypeError('fetch failed');
      },
    });

    const res = await post(api, UNLOCK, { poster_id: POSTER });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'unlock_failed' });
    expect(logged.mock.calls[0]?.join(' ')).toContain('fetch failed');
  });

  it.each([
    ['nothing', null],
    ['a bare word', 'unlocked'],
    ['a list of rows', [{ status: 'unlocked', credits: 2 }]],
    ['a status nobody knows', { status: 'gift', credits: 2 }],
    ['no status', { credits: 2 }],
    ['an unlock without a count', { status: 'unlocked' }],
    ['a count written as text', { status: 'already', credits: '2' }],
    ['a count below zero', { status: 'unlocked', credits: -1 }],
    ['a broken count', { status: 'term', credits: 1.5 }],
  ])('answers 500 when the database answers %s', async (_shape, answer) => {
    const { api } = await openApi({ unlock: answers(answer) });

    const res = await post(api, UNLOCK, { poster_id: POSTER });

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'unlock_failed' });
    expect(logged.mock.calls[0]?.join(' ')).toContain('unknown shape');
  });
});

describe('POST /billing/glow-up/unlock: who may ask, and for what', () => {
  it('asks the database once, for the signed-in user and the poster', async () => {
    const { api, rpcCalls } = await openApi();

    await post(api, UNLOCK, { poster_id: POSTER });

    expect(rpcCalls).toEqual([
      { name: 'unlock_glow_up', args: { p_user_id: BUYER, p_poster_id: POSTER } },
    ]);
  });

  it('ignores a user named in the body', async () => {
    const { api, rpcCalls } = await openApi();

    await post(api, UNLOCK, {
      poster_id: POSTER,
      user_id: SOMEONE_ELSE,
      p_user_id: SOMEONE_ELSE,
      user: { id: SOMEONE_ELSE },
    });

    expect(rpcCalls).toEqual([
      { name: 'unlock_glow_up', args: { p_user_id: BUYER, p_poster_id: POSTER } },
    ]);
  });

  it('answers 401 to a visitor who is signed out, and asks nothing', async () => {
    const { api, rpcCalls } = await openApi();

    const res = await request(api).post(UNLOCK).send({ poster_id: POSTER });

    expect(res.status).toBe(401);
    expect(rpcCalls).toEqual([]);
  });

  it('answers 401 to a session that ended, and asks nothing', async () => {
    const { api, rpcCalls } = await openApi({ user: null });

    const res = await post(api, UNLOCK, { poster_id: POSTER });

    expect(res.status).toBe(401);
    expect(rpcCalls).toEqual([]);
  });

  it('answers 403 to a guest, and asks nothing', async () => {
    const { api, rpcCalls } = await openApi({ user: { ...buyer, is_anonymous: true } });

    const res = await post(api, UNLOCK, { poster_id: POSTER });

    expect(res.status).toBe(403);
    expect(res.body).toEqual({ error: 'permanent_account_required' });
    expect(rpcCalls).toEqual([]);
  });

  it.each([['no poster id', undefined] as const, ...NOT_A_POSTER_ID])(
    'answers 400 to %s, and asks nothing',
    async (_label, posterId) => {
      const { api, rpcCalls } = await openApi();

      const res = await post(api, UNLOCK, { poster_id: posterId });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'invalid_poster_id' });
      expect(rpcCalls).toEqual([]);
    },
  );

  it('counts against the same limit as spending an export credit (30 a minute)', async () => {
    const { api, rpcCalls } = await openApi();
    for (let i = 0; i < 30; i += 1) {
      const spent = await post(api, '/billing/consume-credit', {});
      expect(spent.status).toBe(200);
    }

    const res = await post(api, UNLOCK, { poster_id: POSTER });

    expect(res.status).toBe(429);
    expect(rpcCalls.filter((call) => call.name === 'unlock_glow_up')).toEqual([]);
  });
});

describe('POST /billing/create-checkout: the way back to the poster', () => {
  const PAGES = 'https://www.postr.sh/billing';

  beforeEach(() => {
    vi.stubEnv('APP_ORIGIN', 'https://www.postr.sh');
    vi.stubEnv('STRIPE_PRICE_TERM', 'price_term');
    vi.stubEnv('STRIPE_PRICE_PACK', 'price_pack');
  });

  async function returnAddresses(body: Record<string, unknown>) {
    const { api, sessions } = await openApi();
    const res = await post(api, '/billing/create-checkout', body);
    expect(res.status).toBe(200);
    expect(sessions).toHaveLength(1);
    return { success: sessions[0]?.success_url, cancel: sessions[0]?.cancel_url };
  }

  it.each(['term', 'pack'])('names the poster in both return addresses of a %s checkout', async (sku) => {
    expect(await returnAddresses({ sku, poster_id: POSTER })).toEqual({
      success: `${PAGES}/success?poster=${POSTER}`,
      cancel: `${PAGES}/cancel?poster=${POSTER}`,
    });
  });

  it('names the poster behind the French addresses too', async () => {
    expect(await returnAddresses({ sku: 'pack', lang: 'fr', poster_id: POSTER })).toEqual({
      success: `${PAGES}/success/fr?poster=${POSTER}`,
      cancel: `${PAGES}/cancel/fr?poster=${POSTER}`,
    });
  });

  it('keeps the plain addresses without a poster id', async () => {
    expect(await returnAddresses({ sku: 'pack' })).toEqual({
      success: `${PAGES}/success`,
      cancel: `${PAGES}/cancel`,
    });
  });

  it.each(NOT_A_POSTER_ID)('keeps the plain addresses, and sells, for %s', async (_label, posterId) => {
    expect(await returnAddresses({ sku: 'pack', poster_id: posterId })).toEqual({
      success: `${PAGES}/success`,
      cancel: `${PAGES}/cancel`,
    });
  });

  it.each(['term', 'pack'])('tells Stripe about the poster nowhere else in a %s checkout', async (sku) => {
    const { api, sessions } = await openApi();

    await post(api, '/billing/create-checkout', { sku, poster_id: POSTER });

    const { success_url: _success, cancel_url: _cancel, ...rest } = sessions[0] ?? {};
    expect(rest.metadata).toEqual({ user_id: BUYER, sku });
    expect(JSON.stringify(rest)).not.toContain(POSTER);
  });
});
