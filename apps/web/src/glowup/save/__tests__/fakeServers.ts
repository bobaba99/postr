/** Servers for the tests of saving with Glow up: they keep what a person has, take credits as the real ones do, and can be slow or fail. */
import { vi } from 'vitest';
import { supabase } from '@/lib/supabase';

/** What the servers know about the person and the poster. */
export interface Account {
  isGuest: boolean;
  hasTerm: boolean;
  /** Billing says that a term runs, and the plan does not show it. */
  hasLostTerm: boolean;
  credits: number;
  isUnlocked: boolean;
}

/** The requests a save or a PowerPoint export can make, by the end of their address. */
export type Request = 'users' | 'glow_up_unlocks' | 'glow-up/unlock' | 'consume-credit' | 'mark-export' | 'create-checkout';

const REQUESTS: readonly Request[] = ['users', 'glow_up_unlocks', 'glow-up/unlock', 'consume-credit', 'mark-export', 'create-checkout'];
const NOTHING_YET: Account = { isGuest: false, hasTerm: false, hasLostTerm: false, credits: 0, isUnlocked: false };
const NEXT_YEAR = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
/** What the auth server gives somebody who signs in. */
const SESSION = { access_token: 'made-up-token', refresh_token: 'made-up-refresh-token', token_type: 'bearer', expires_in: 3600, user: { id: 'u1' } };

export interface FakeServers {
  account: Account;
  /** Every request that left the browser, in order, with what it carried. One that no save makes stands there by its path. */
  sent: { request: string; body: unknown }[];
  countOf: (request: Request) => number;
  /** From now on this request gets an error, until `mend`. */
  breakDown: (request: Request) => void;
  mend: (request: Request) => void;
  /** The answer to this request does not arrive until the returned function is called. */
  hold: (request: Request) => () => void;
  /** How many requests still wait for their answer. */
  waiting: () => number;
  /** Nobody is signed in, until the returned function is called. */
  signOut: () => () => void;
}

export function startServers(has: Partial<Account> = {}): FakeServers {
  const account: Account = { ...NOTHING_YET, ...has };
  const sent: FakeServers['sent'] = [];
  const broken = new Set<Request>();
  const held = new Map<Request, Promise<void>>();
  let waiting = 0;

  let isAnybodyIn = true;
  const signedIn = () => (isAnybodyIn ? { id: 'u1', is_anonymous: account.isGuest } : null);
  const session = () => (isAnybodyIn ? { access_token: 'made-up-token', user: signedIn() } : null);
  vi.spyOn(supabase.auth, 'getUser').mockImplementation(async () => ({ data: { user: signedIn() }, error: null }) as never);
  vi.spyOn(supabase.auth, 'getSession').mockImplementation(async () => ({ data: { session: session() }, error: null }) as never);
  vi.stubGlobal('fetch', async (address: string | URL, { body }: RequestInit = {}) => {
    const { pathname } = new URL(address);
    const request = REQUESTS.find((name) => pathname.endsWith(`/${name}`));
    const carried: unknown = typeof body === 'string' ? JSON.parse(body) : undefined;
    sent.push({ request: request ?? pathname, body: carried });
    if (!request) return reply(200, pathname.endsWith('/token') ? SESSION : []);
    // Decided when the request arrives; only the way back can be slow.
    const answer = broken.has(request) ? reply(500, { error: 'made_up_failure', message: 'made-up failure' }) : answers[request](account, carried);
    waiting += 1;
    await held.get(request);
    waiting -= 1;
    return answer;
  });

  return {
    account,
    sent,
    countOf: (request) => sent.filter((each) => each.request === request).length,
    breakDown: (request) => broken.add(request),
    mend: (request) => broken.delete(request),
    hold: (request) => {
      let letGo = () => {};
      held.set(request, new Promise((resolve) => (letGo = resolve)));
      return () => {
        held.delete(request);
        letGo();
      };
    },
    waiting: () => waiting,
    signOut: () => {
      isAnybodyIn = false;
      return () => void (isAnybodyIn = true);
    },
  };
}

/** Puts a session into the auth client, as it has one in the page of somebody who is signed in. */
export const signIn = () => supabase.auth.signInWithPassword({ email: 'jane.doe@acme.test', password: 'made-up-password' });

const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

const answers: Record<Request, (account: Account, carried: unknown) => Response> = {
  users: ({ hasTerm, credits }) =>
    reply(200, [{ plan: hasTerm ? 'term' : 'free', plan_expires_at: hasTerm ? NEXT_YEAR : null, export_credits: credits }]),
  glow_up_unlocks: ({ isUnlocked }) => reply(200, isUnlocked ? [{ id: 'unlock-1' }] : []),
  'glow-up/unlock': unlockPoster,
  'consume-credit': takeCredit,
  'mark-export': () => reply(200, { ok: true }),
  'create-checkout': ({ hasTerm, hasLostTerm }, carried) =>
    (carried as { sku: string }).sku === 'term' && (hasTerm || hasLostTerm)
      ? reply(409, { error: 'already_subscribed' })
      : // A place on this page: jsdom can go nowhere else.
        reply(200, { url: `${window.location.origin}/#checkout` }),
};

/** As the database function `unlock_glow_up` decides it. */
function unlockPoster(account: Account): Response {
  if (account.isUnlocked) return reply(200, { ok: true, status: 'already', credits: account.credits });
  if (account.hasTerm) return reply(200, { ok: true, status: 'term', credits: account.credits });
  const answer = takeCredit(account);
  account.isUnlocked = answer.ok;
  return answer;
}

/** As `consume_export_credit`, which a PowerPoint export asks and `unlock_glow_up` uses too. */
function takeCredit(account: Account): Response {
  if (account.credits === 0) return reply(409, { error: 'no_credit', credits: 0 });
  account.credits -= 1;
  return reply(200, { ok: true, status: 'unlocked', credits: account.credits });
}
