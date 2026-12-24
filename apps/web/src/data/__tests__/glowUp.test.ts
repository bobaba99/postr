/**
 * Glow up's paid side in the browser: unlocking a poster, asking whether it
 * is unlocked, and a checkout that knows which poster to come back to.
 *
 * Only the network is fake. The API client and the Supabase client are the
 * real ones, so each test sees the request that leaves the browser and gives
 * back what a server would: a status and a body, or no answer at all.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// lib/apiClient.ts reads the API's address once, when it is loaded.
vi.hoisted(() => vi.stubEnv('VITE_API_BASE_URL', 'https://api.postr.test'));

vi.mock('@/lib/supabase', async () => {
  const { createClient } = await import('@supabase/supabase-js');
  const supabase = createClient('https://made-up-project.supabase.test', 'made-up-publishable-key', {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({
    data: { session: { access_token: 'made-up-token' } },
    error: null,
  } as never);
  return { supabase };
});

import { ApiError } from '@/lib/apiClient';
import { NoExportCreditError, createCheckout } from '../billing';
import { isGlowUpUnlocked, unlockGlowUp } from '../glowUp';

const POSTER = '33333333-cccc-4ccc-8ccc-333333333333';

const network = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();

const answer = (status: number, body: unknown) => async () =>
  new Response(JSON.stringify(body), { status });

const lostConnection = async () => {
  throw new TypeError('Failed to fetch');
};

/** The one request that left the browser. */
function sentRequest() {
  expect(network).toHaveBeenCalledTimes(1);
  const [url, init] = network.mock.calls[0] ?? ['', {}];
  return {
    url: String(url),
    method: init.method,
    session: new Headers(init.headers).get('Authorization'),
    body: typeof init.body === 'string' ? JSON.parse(init.body) : undefined,
  };
}

const failureOf = (asked: Promise<unknown>) => asked.then(() => null, (error: unknown) => error);

beforeEach(() => {
  network.mockReset();
  vi.stubGlobal('fetch', network);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('unlockGlowUp', () => {
  it.each([
    ['a credit was taken', 'unlocked', 2],
    ['the poster was unlocked before', 'already', 2],
    ['a term runs', 'term', 0],
  ])('returns the status and the credits left when %s', async (_situation, status, credits) => {
    network.mockImplementation(answer(200, { ok: true, status, credits }));

    await expect(unlockGlowUp(POSTER)).resolves.toEqual({ status, credits });
  });

  it('sends the poster and the session, and nothing about the person', async () => {
    network.mockImplementation(answer(200, { ok: true, status: 'unlocked', credits: 2 }));

    await unlockGlowUp(POSTER);

    expect(sentRequest()).toEqual({
      url: 'https://api.postr.test/billing/glow-up/unlock',
      method: 'POST',
      session: 'Bearer made-up-token',
      body: { poster_id: POSTER },
    });
  });

  it('throws NoExportCreditError when there is no credit to take', async () => {
    network.mockImplementation(answer(409, { error: 'no_credit', credits: 0 }));

    expect(await failureOf(unlockGlowUp(POSTER))).toBeInstanceOf(NoExportCreditError);
  });

  it.each([
    ['a guest', 403, 'permanent_account_required'],
    ["somebody else's poster", 404, 'not_found'],
    ['another conflict', 409, 'something_else'],
    ['too many tries', 429, 'rate_limited'],
    ['a failure on the server', 500, 'unlock_failed'],
  ])('passes the answer on as it came for %s', async (_situation, status, code) => {
    network.mockImplementation(answer(status, { error: code }));

    const failure = await failureOf(unlockGlowUp(POSTER));

    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ status, body: { error: code } });
  });

  it('throws when the connection is lost', async () => {
    network.mockImplementation(lostConnection);

    await expect(unlockGlowUp(POSTER)).rejects.toThrow('Failed to fetch');
  });

  it('throws when the answer is a web page in place of the API', async () => {
    network.mockImplementation(async () => new Response('<!doctype html>', { status: 200 }));

    expect(await failureOf(unlockGlowUp(POSTER))).toBeInstanceOf(Error);
  });
});

describe('isGlowUpUnlocked', () => {
  it('is true when the person has an unlock for the poster', async () => {
    network.mockImplementation(answer(200, [{ id: '44444444-dddd-4ddd-8ddd-444444444444' }]));

    await expect(isGlowUpUnlocked(POSTER)).resolves.toBe(true);
  });

  it('is false when there is none', async () => {
    network.mockImplementation(answer(200, []));

    await expect(isGlowUpUnlocked(POSTER)).resolves.toBe(false);
  });

  it('reads the unlock of this one poster, as the signed-in person', async () => {
    network.mockImplementation(answer(200, []));

    await isGlowUpUnlocked(POSTER);

    expect(sentRequest()).toEqual({
      url: `https://made-up-project.supabase.test/rest/v1/glow_up_unlocks?select=id&poster_id=eq.${POSTER}`,
      method: 'GET',
      session: 'Bearer made-up-token',
      body: undefined,
    });
  });

  it.each([
    ['refuses the read', 403, 'permission denied for table glow_up_unlocks'],
    ['has no such table yet', 404, "Could not find the table 'public.glow_up_unlocks'"],
    ['fails', 500, 'canceling statement due to statement timeout'],
  ])('throws, and never says "locked", when the database %s', async (_situation, status, message) => {
    network.mockImplementation(answer(status, { code: 'made-up', message }));

    await expect(isGlowUpUnlocked(POSTER)).rejects.toThrow(message);
  });

  it('throws when the connection stays lost', async () => {
    vi.useFakeTimers();
    network.mockImplementation(lostConnection);

    const failure = failureOf(isGlowUpUnlocked(POSTER));
    // The Supabase client reads again after 1, 2 and 4 seconds by itself.
    await vi.advanceTimersByTimeAsync(7_000);

    expect(await failure).toMatchObject({ message: expect.stringContaining('Failed to fetch') });
    expect(network).toHaveBeenCalledTimes(4);
  });
});

describe('createCheckout from a poster', () => {
  beforeEach(() => {
    network.mockImplementation(answer(200, { url: 'https://checkout.stripe.test/session' }));
  });

  it('names the poster to come back to', async () => {
    await createCheckout('pack', 'en', POSTER);

    expect(sentRequest().body).toEqual({ sku: 'pack', poster_id: POSTER });
  });

  it('names the poster beside the language on a French page', async () => {
    await createCheckout('term', 'fr', POSTER);

    expect(sentRequest().body).toEqual({ sku: 'term', lang: 'fr', poster_id: POSTER });
  });

  it.each([
    ['no poster', undefined],
    ['an empty poster id', ''],
  ])('sends the plan alone with %s', async (_situation, posterId) => {
    await createCheckout('pack', 'en', posterId);

    expect(sentRequest().body).toEqual({ sku: 'pack' });
  });
});
