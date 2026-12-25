/**
 * usePlan — review entitlements derived from the server-owned users
 * columns. Mirrors D4 exactly:
 *
 *   canReview = (hasReviewAddon && hasActiveTerm) || reviewCredits > 0
 *
 * The add-on alone unlocks nothing without an active term; credits
 * stand alone and never expire. The supabase client is module-mocked
 * (the data/__tests__/posters.test.ts convention) — no network.
 */
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { AuthRetryableFetchError, AuthSessionMissingError } from '@supabase/supabase-js';

let fakeUser: { id: string; is_anonymous?: boolean } | null = { id: 'user-1' };
let nextRow: Record<string, unknown> | null = null;
let authError: Error | null = null;
let rowError: { message: string } | null = null;
let authChanged = (_event: string) => {};

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: vi.fn(async () => ({ data: { user: authError ? null : fakeUser }, error: authError })),
      onAuthStateChange: vi.fn((listener: (event: string) => void) => {
        authChanged = listener;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      }),
    },
    from: vi.fn(() => ({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn(async () => ({ data: rowError ? null : nextRow, error: rowError })),
    })),
  },
}));

import { noteCheckout, notePayment } from '@/data/purchase';
import { supabase } from '@/lib/supabase';
import { usePlan } from '../usePlan';

function row(overrides: Record<string, unknown>): Record<string, unknown> {
  return {
    plan: null,
    plan_expires_at: null,
    export_credits: 0,
    subscription_status: null,
    review_credits: 0,
    review_addon: false,
    ...overrides,
  };
}

beforeEach(() => {
  localStorage.clear();
  fakeUser = { id: 'user-1' };
  nextRow = null;
  authError = null;
  rowError = null;
});

describe('usePlan — review entitlements', () => {
  it('review credits alone unlock canReview (no term, no add-on)', async () => {
    nextRow = row({ review_credits: 2 });
    const { result } = renderHook(() => usePlan());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.reviewCredits).toBe(2);
    expect(result.current.hasReviewAddon).toBe(false);
    expect(result.current.canReview).toBe(true);
  });

  it('the add-on alone is NOT enough — the term must be active (D4)', async () => {
    nextRow = row({ review_addon: true });
    const { result } = renderHook(() => usePlan());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.hasReviewAddon).toBe(true);
    expect(result.current.hasActiveTerm).toBe(false);
    expect(result.current.canReview).toBe(false);
  });

  it('add-on + active term unlocks canReview with zero credits', async () => {
    nextRow = row({
      plan: 'term',
      plan_expires_at: new Date(Date.now() + 86_400_000).toISOString(),
      subscription_status: 'active',
      review_addon: true,
    });
    const { result } = renderHook(() => usePlan());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.reviewCredits).toBe(0);
    expect(result.current.canReview).toBe(true);
  });

  it('no credits and no add-on means no review', async () => {
    nextRow = row({});
    const { result } = renderHook(() => usePlan());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.reviewCredits).toBe(0);
    expect(result.current.hasReviewAddon).toBe(false);
    expect(result.current.canReview).toBe(false);
  });

  it('an expired term with the add-on falls back to credits only', async () => {
    nextRow = row({
      plan: 'term',
      plan_expires_at: new Date(Date.now() - 86_400_000).toISOString(),
      subscription_status: 'canceled',
      review_addon: true,
      review_credits: 1,
    });
    const { result } = renderHook(() => usePlan());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.hasActiveTerm).toBe(false);
    expect(result.current.canReview).toBe(true); // via the credit, not the add-on
  });

  it('no session at all is a guest who cannot review', async () => {
    fakeUser = null;
    const { result } = renderHook(() => usePlan());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.isGuest).toBe(true);
    expect(result.current.canReview).toBe(false);
  });
});

/**
 * H-8 — the Export tab must not keep a stale credit balance after a
 * credit is spent. `applyCredits` folds the server's returned balance
 * into plan state (re-deriving canExport) and `refresh` re-reads the
 * row on demand.
 */
describe('usePlan — refresh and applyCredits (H-8)', () => {
  it('applyCredits lowers the balance and flips canExport off at zero', async () => {
    nextRow = row({ export_credits: 1 });
    const { result } = renderHook(() => usePlan());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.credits).toBe(1);
    expect(result.current.canExport).toBe(true);

    act(() => result.current.applyCredits(0));

    expect(result.current.credits).toBe(0);
    expect(result.current.canExport).toBe(false);
  });

  it('applyCredits never goes negative and keeps canExport for a term holder', async () => {
    nextRow = row({
      plan: 'term',
      plan_expires_at: new Date(Date.now() + 86_400_000).toISOString(),
      subscription_status: 'active',
    });
    const { result } = renderHook(() => usePlan());
    await waitFor(() => expect(result.current.loading).toBe(false));

    act(() => result.current.applyCredits(-3));

    expect(result.current.credits).toBe(0);
    expect(result.current.hasActiveTerm).toBe(true);
    expect(result.current.canExport).toBe(true);
  });

  it('a credit that is spent in one place on the page is gone in every other one', async () => {
    nextRow = row({ export_credits: 3 });
    const exportTab = renderHook(() => usePlan());
    const saveWindow = renderHook(() => usePlan());
    await waitFor(() => expect([exportTab, saveWindow].map(({ result }) => result.current.credits)).toEqual([3, 3]));

    act(() => saveWindow.result.current.applyCredits(0));

    expect(exportTab.result.current).toMatchObject({ credits: 0, canExport: false });
    expect(saveWindow.result.current).toMatchObject({ credits: 0, canExport: false });
  });

  it('refresh re-reads the billing row', async () => {
    nextRow = row({ export_credits: 3 });
    const { result } = renderHook(() => usePlan());
    await waitFor(() => expect(result.current.credits).toBe(3));

    nextRow = row({ export_credits: 2 });
    let snapshot: Awaited<ReturnType<typeof result.current.refresh>> | undefined;
    await act(async () => {
      snapshot = await result.current.refresh();
    });

    expect(result.current.credits).toBe(2);
    expect(result.current.canExport).toBe(true);
    // Resolves with the fresh data too, so a handler holding a stale
    // `plan` in its closure can decide on the new state immediately.
    expect(snapshot).toMatchObject({ credits: 2, canExport: true, loading: false });
  });

  it('refresh and applyCredits are stable across renders', async () => {
    nextRow = row({ export_credits: 1 });
    const { result, rerender } = renderHook(() => usePlan());
    await waitFor(() => expect(result.current.loading).toBe(false));
    const { refresh, applyCredits } = result.current;

    rerender();

    expect(result.current.refresh).toBe(refresh);
    expect(result.current.applyCredits).toBe(applyCredits);
  });
});

/** The Glow up save window must not sell to somebody whose plan it could not read (docs/features/2026-12-24-glow-up.md). */
describe('usePlan — a read that gets lost', () => {
  const RUNNING_TERM = { plan: 'term', plan_expires_at: '2999-01-01T00:00:00Z', subscription_status: 'active' };
  const noConnection = () => new AuthRetryableFetchError('Failed to fetch', 0);

  it.each([
    ['who is signed in', () => (authError = noConnection())],
    ['the billing row', () => (rowError = { message: 'made-up lost connection' })],
  ])('says so when it is about %s, and the next read says what the person has', async (_what, getsLost) => {
    nextRow = row(RUNNING_TERM);
    getsLost();
    const { result } = renderHook(() => usePlan());
    await waitFor(() => expect(result.current.hasFailed).toBe(true));
    expect(result.current.hasActiveTerm).toBe(false);
    authError = null;
    rowError = null;
    await act(async () => void (await result.current.refresh()));
    expect(result.current).toMatchObject({ hasFailed: false, hasActiveTerm: true, loading: false });
  });

  it('leaves what an earlier read said', async () => {
    nextRow = row({ ...RUNNING_TERM, export_credits: 2 });
    const { result } = renderHook(() => usePlan());
    await waitFor(() => expect(result.current.hasActiveTerm).toBe(true));
    authError = noConnection();
    await act(async () => authChanged('TOKEN_REFRESHED'));
    await waitFor(() => expect(result.current.hasFailed).toBe(true));
    expect(result.current).toMatchObject({ hasActiveTerm: true, credits: 2, isGuest: false });
  });

  it('says so when another tab holds the session, and throws only at somebody who asked', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    const taken = new Error('made-up lock taken by another tab');
    vi.mocked(supabase.auth.getUser).mockRejectedValueOnce(taken).mockRejectedValueOnce(taken);
    const { result } = renderHook(() => usePlan());
    await waitFor(() => expect(result.current.hasFailed).toBe(true));
    expect(logged).toHaveBeenCalledWith('[plan] could not be read', taken);
    await act(async () => expect(result.current.refresh()).rejects.toBe(taken));
    logged.mockRestore();
  });

  it('takes somebody who signed out for a guest, which is no failure', async () => {
    nextRow = row(RUNNING_TERM);
    const { result } = renderHook(() => usePlan());
    await waitFor(() => expect(result.current.hasActiveTerm).toBe(true));
    authError = new AuthSessionMissingError();
    await act(async () => authChanged('SIGNED_OUT'));
    await waitFor(() => expect(result.current.isGuest).toBe(true));
    expect(result.current).toMatchObject({ hasFailed: false, hasActiveTerm: false });
  });
});

describe('usePlan — how often it asks', () => {
  it('asks once at the start, and again when somebody signs in', async () => {
    nextRow = row({});
    vi.mocked(supabase.auth.getUser).mockClear();
    const { result } = renderHook(() => usePlan());
    await act(async () => authChanged('INITIAL_SESSION'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(supabase.auth.getUser).toHaveBeenCalledTimes(1);
    nextRow = row({ export_credits: 3 });
    await act(async () => authChanged('SIGNED_IN'));
    await waitFor(() => expect(result.current.credits).toBe(3));
    expect(supabase.auth.getUser).toHaveBeenCalledTimes(2);
  });
});

/** The whole way of a purchase, from the price to the place that shows it: src/__tests__/purchaseOnItsWay.test.tsx. */
describe('usePlan — a purchase on its way', () => {
  const NOTHING = { hasActiveTerm: false, credits: 0 };
  const paid = () => {
    noteCheckout(NOTHING);
    notePayment();
  };
  /** A plan on the page, with everything it ever said once it was read. */
  const planOnPage = () => {
    const said: { credits: number; purchaseOnItsWay: boolean }[] = [];
    const { result } = renderHook(() => {
      const plan = usePlan();
      if (!plan.loading) said.push({ credits: plan.credits, purchaseOnItsWay: plan.purchaseOnItsWay });
      return plan;
    });
    return { result, said };
  };

  it('at every moment, every place on the page has either the purchase or the word that it is on its way', async () => {
    paid();
    nextRow = row({});
    const pages = [planOnPage(), planOnPage(), planOnPage()];
    // Before the first read is back, nobody knows whether it is there already.
    expect(pages[0]!.result.current).toMatchObject({ loading: true, purchaseOnItsWay: false });
    await waitFor(() => expect(pages.map(({ result }) => result.current.purchaseOnItsWay)).toEqual([true, true, true]));

    nextRow = row({ export_credits: 3 });
    await act(async () => void (await pages[1]!.result.current.refresh()));

    expect(pages.map(({ result }) => result.current.credits)).toEqual([3, 3, 3]);
    const everySaying = pages.flatMap(({ said }) => said);
    expect(everySaying.filter(({ credits, purchaseOnItsWay }) => credits > 0 === purchaseOnItsWay)).toEqual([]);
  });

  it('leaves the note of a checkout that was opened since then', async () => {
    paid();
    nextRow = row({});
    const { result } = renderHook(() => usePlan());
    await waitFor(() => expect(result.current.purchaseOnItsWay).toBe(true));
    // Another tab found the first pack, and its buyer is at the checkout for a second one.
    nextRow = row({ export_credits: 3 });
    noteCheckout({ hasActiveTerm: false, credits: 3 });
    await waitFor(() => expect(result.current.credits).toBe(3));
    notePayment();
    await waitFor(() => expect(result.current).toMatchObject({ credits: 3, purchaseOnItsWay: true }));
  });

  it('is nothing to somebody who signed out', async () => {
    paid();
    fakeUser = null;
    const { result } = renderHook(() => usePlan());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.purchaseOnItsWay).toBe(false);
  });
});
