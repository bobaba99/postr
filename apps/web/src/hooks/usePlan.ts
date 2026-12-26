/**
 * usePlan — the signed-in user's billing entitlement.
 *
 * Reads the server-owned billing columns from the user's own row (RLS
 * lets them SELECT their own row; the DB trigger prevents them WRITING
 * these columns — only the Stripe webhook does). The client trusts this
 * for the UI, but enforcement that actually matters (the paywall) is a
 * decision the export code makes; a user flipping this in devtools only
 * fools their own browser, and the exports run client-side anyway — the
 * accepted launch posture (docs/plans/2026-07-28-payment-and-paywall.md
 * §3.1: UI-gate now, server-gate only if leakage is ever observed).
 *
 * Entitlement:
 *   - `term`   active while `plan_expires_at` is in the future.
 *   - `credits` a consumable count from the $9.99 pack.
 *   - `canExport` = active term OR credits > 0 → editable exports unlock,
 *     without Postr's marks. It is about PowerPoint alone, whose files
 *     have the poster's Glow up in them: a PDF with Glow up needs the
 *     term, or a credit already spent on that poster
 *     (glowup/save/usePaidAccess.ts).
 *
 * After a checkout the row shows the purchase only once Stripe's message
 * has reached the API. Until then `purchaseOnItsWay` is true, and the plan
 * reads itself again and again (hooks/purchaseFollower.ts).
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { hasArrived } from '@/data/purchase';
import { supabase } from '@/lib/supabase';
import { followPurchase } from './purchaseFollower';

export interface PlanState {
  loading: boolean;
  /** True while a paid term is active. */
  hasActiveTerm: boolean;
  /** Remaining consumable export credits from the pack. */
  credits: number;
  /** Remaining review credits from the review pack. Never expire (§5.3). */
  reviewCredits: number;
  /** Whether the weekly review add-on rides on the user's subscription. */
  hasReviewAddon: boolean;
  /**
   * True if the user may run a review right now (mirrors D4's
   * server-side resolution): an active term WITH the review add-on
   * (weekly window), or at least one review credit. The follow-up is
   * included in the initial credit — it never needs a second one.
   */
  canReview: boolean;
  /**
   * True if the user may take a clean editable export right now — an
   * active term (unlimited) or at least one credit. Drives the export
   * button's unlock and leaves Postr's marks out of the file. Not the test
   * for a PDF with Glow up, which an unspent credit has yet to pay for.
   */
  canExport: boolean;
  /**
   * True when there is no session at all, OR the session is anonymous
   * (a guest). A guest CANNOT check out — the create-checkout route
   * requires a permanent account — so the paywall must route them to
   * account creation first, not straight to Stripe.
   */
  isGuest: boolean;
  /**
   * Mirror of the Stripe subscription status for the recurring term
   * (active | trialing | past_due | canceled | ... | null). Access is
   * gated on hasActiveTerm (which already reflects plan + expiry, forced
   * to free by the webhook when the sub goes terminal); this is exposed
   * for copy that distinguishes states (e.g. "renews soon", "payment
   * issue"). Null when the user never subscribed.
   */
  subscriptionStatus: string | null;
  /**
   * The last read got lost (no connection, or another tab held the
   * session). What an earlier read said still stands; after a first read
   * that got lost, the other fields only guess at a free guest, so nothing
   * may be sold on them.
   */
  hasFailed: boolean;
  /**
   * The person paid at Stripe's checkout, and the account does not show it
   * yet. Whatever sells says so in place of its prices.
   */
  purchaseOnItsWay: boolean;
  /**
   * Re-read the billing row on demand (after a checkout return, a
   * refund, or any time the caller knows the server changed it).
   * Resolves with the fresh snapshot so a handler that already holds a
   * stale `plan` in its closure can decide on the new state at once.
   */
  refresh: () => Promise<PlanSnapshot>;
  /**
   * Fold a server-returned credit balance into the plan without a
   * round-trip — the routes that take a credit answer with the remaining
   * count, so the Export tab can decrement immediately (H-8). It holds for
   * every `usePlan` on the page. Clamped at zero; canExport is re-derived
   * so the paywall rises at 0.
   */
  applyCredits: (credits: number) => void;
}

/** What the account says — what `refresh()` resolves with. */
export type PlanSnapshot = Omit<PlanState, 'purchaseOnItsWay' | 'refresh' | 'applyCredits'>;
type PlanData = PlanSnapshot;

const INITIAL: PlanData = {
  loading: true,
  hasActiveTerm: false,
  credits: 0,
  reviewCredits: 0,
  hasReviewAddon: false,
  canReview: false,
  canExport: false,
  isGuest: true,
  subscriptionStatus: null,
  hasFailed: false,
};

interface BillingRow {
  plan?: string | null;
  plan_expires_at?: string | null;
  export_credits?: number | null;
  review_credits?: number | null;
  review_addon?: boolean | null;
  subscription_status?: string | null;
}

/** The billing-derived slice of PlanState (everything except loading/isGuest,
 *  which come from the auth check, not the billing row). */
type BillingDerived = Pick<
  PlanState,
  | 'hasActiveTerm'
  | 'credits'
  | 'reviewCredits'
  | 'hasReviewAddon'
  | 'canReview'
  | 'canExport'
  | 'subscriptionStatus'
>;

function derive(row: BillingRow | null): BillingDerived {
  const expires = row?.plan_expires_at ? new Date(row.plan_expires_at) : null;
  const hasActiveTerm =
    row?.plan === 'term' && expires !== null && expires.getTime() > Date.now();
  const credits = row?.export_credits ?? 0;
  const reviewCredits = row?.review_credits ?? 0;
  const hasReviewAddon = row?.review_addon === true;
  return {
    hasActiveTerm,
    credits,
    reviewCredits,
    hasReviewAddon,
    // D4 client mirror: add-on path needs the term active; the pack path
    // needs a credit. The server re-resolves this authoritatively.
    canReview: (hasReviewAddon && hasActiveTerm) || reviewCredits > 0,
    canExport: hasActiveTerm || credits > 0,
    subscriptionStatus: row?.subscription_status ?? null,
  };
}

/** Read the signed-in user's billing row and derive the plan data. */
async function fetchPlan(): Promise<PlanData> {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (!auth.user) {
    // No session at all — treated as a guest for paywall routing.
    return { ...INITIAL, loading: false, isGuest: true, hasFailed: isAuthRetryableFetchError(authError) };
  }
  const isGuest = auth.user.is_anonymous === true;
  // `plan` / `plan_expires_at` / `export_credits` are newer than the
  // generated Database type in some builds; cast the projection.
  const { data, error } = await supabase
    .from('users')
    .select(
      'plan, plan_expires_at, export_credits, review_credits, review_addon, subscription_status' as never,
    )
    .eq('id', auth.user.id)
    .maybeSingle();
  return {
    loading: false,
    ...derive(data as BillingRow | null),
    isGuest,
    hasFailed: Boolean(error),
  };
}

/**
 * Every `usePlan` on the page. The Export tab and the save window of Glow up
 * each read the plan for themselves, and a credit that one of them spent, or a
 * purchase that one of them found, is news for the other too.
 */
const everyPlan = new Set<(change: (known: PlanData) => PlanData) => void>();
const tellEveryPlan = (change: (known: PlanData) => PlanData): void => everyPlan.forEach((tell) => tell(change));

/** While a purchase is on its way, one read serves the whole page. */
const purchase = followPurchase(async () => {
  const next = await fetchPlan().catch(() => null);
  if (!next || next.hasFailed) return null;
  tellEveryPlan(() => next);
  return next;
});

export function usePlan(): PlanState {
  const [data, setData] = useState<PlanData>(INITIAL);
  // Guards state writes from a fetch that resolves after unmount.
  const alive = useRef(true);

  const refresh = useCallback(async (): Promise<PlanSnapshot> => {
    try {
      const next = await fetchPlan();
      if (alive.current) setData((known) => (next.hasFailed && !known.loading ? { ...known, hasFailed: true } : next));
      return next;
    } catch (error) {
      if (alive.current) setData((known) => ({ ...known, hasFailed: true }));
      throw error;
    }
  }, []);

  const applyCredits = useCallback((credits: number) => {
    const clamped = Math.max(0, Math.floor(credits));
    tellEveryPlan((known) => ({ ...known, credits: clamped, canExport: known.hasActiveTerm || clamped > 0 }));
  }, []);

  useEffect(() => {
    everyPlan.add(setData);
    return () => void everyPlan.delete(setData);
  }, []);

  const awaited = useSyncExternalStore(purchase.watch, purchase.awaited);
  const isPurchaseHere = awaited !== null && hasArrived(awaited, data);
  // This read found it. The others learn it first: with an old plan and nothing to wait for, they would show the prices.
  useEffect(() => {
    if (!isPurchaseHere) return;
    tellEveryPlan(() => data);
    purchase.isHere();
  }, [isPurchaseHere, data]);

  useEffect(() => {
    alive.current = true;
    const read = () => {
      refresh().catch((error: unknown) => console.error('[plan] could not be read', error));
    };
    read();

    // Re-read on auth changes (sign-in after checkout, guest→permanent).
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      // Says who is signed in at the start, which `read` just asked. Every
      // read holds the session's lock for a round trip, and a request that
      // waits 5 s for the lock breaks it, so none is made twice.
      if (event !== 'INITIAL_SESSION') read();
    });
    // The browser's Back button can bring this page back as it was left, with the plan from before a purchase.
    const readOldPage = (event: PageTransitionEvent) => {
      if (event.persisted) read();
    };
    window.addEventListener('pageshow', readOldPage);

    return () => {
      alive.current = false;
      subscription.unsubscribe();
      window.removeEventListener('pageshow', readOldPage);
    };
  }, [refresh]);

  // A guest has bought nothing. Before the first read everybody counts as one, for the purchase may be there already.
  const purchaseOnItsWay = awaited !== null && !isPurchaseHere && !data.isGuest;
  return useMemo(
    () => ({ ...data, purchaseOnItsWay, refresh, applyCredits }),
    [data, purchaseOnItsWay, refresh, applyCredits],
  );
}
