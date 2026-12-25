/**
 * Asks Stripe for a refund while the buyer's paid exports wait.
 *
 * A term or a pack goes back only while nothing was exported with it (Terms,
 * section 7.2), and Stripe takes a moment to answer. So exports are put on
 * hold first, in the same statement that checks that nothing was used: an
 * export and a refund of one buyer meet at the buyer's row, and one of them
 * comes first. The hold ends with the refund on record (`record_refund`),
 * with Stripe's no, or by itself.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type Stripe from 'stripe';

/** Ends a hold that nothing else ended. Longer than Stripe's slowest answer, with its retries. */
const HOLD_MS = 10 * 60 * 1000;

/** What "nothing was used" means for the thing that goes back. */
export type Unused =
  | { creditsLeft: number }
  | { noExportSince: Date };

/** The refund as Stripe made it, or null when an export came first. Throws what Stripe throws. */
export async function refundUnused(
  supabase: SupabaseClient,
  userId: string,
  unused: Unused,
  askStripe: () => Promise<Stripe.Refund>,
): Promise<Stripe.Refund | null> {
  if (!(await holdExports(supabase, userId, unused))) return null;
  try {
    return await askStripe();
  } catch (err) {
    // Without a clear no, the money may be on its way: the hold stays, and
    // the next click, Stripe's event or the time ends it.
    if (isStripesNo(err)) await endHold(supabase, userId);
    throw err;
  }
}

/** Whether a refund is being asked for right now, which is why no export can be taken. */
export async function isRefundRunning(supabase: SupabaseClient, userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('users')
    .select('exports_held_until')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw new Error(`refund hold: users read: ${error.message}`);
  const until = (data as { exports_held_until?: string | null } | null)?.exports_held_until;
  return typeof until === 'string' && new Date(until).getTime() > Date.now();
}

async function holdExports(supabase: SupabaseClient, userId: string, unused: Unused): Promise<boolean> {
  const buyer = supabase
    .from('users')
    .update({ exports_held_until: new Date(Date.now() + HOLD_MS).toISOString() })
    .eq('id', userId);
  const unusedBuyer = 'creditsLeft' in unused
    ? buyer.gte('export_credits', unused.creditsLeft)
    : buyer.or(`last_paid_export_at.is.null,last_paid_export_at.lt."${unused.noExportSince.toISOString()}"`);
  const { data, error } = await unusedBuyer.select('id');
  if (error) throw new Error(`refund hold: ${error.message}`);
  return (data ?? []).length > 0;
}

async function endHold(supabase: SupabaseClient, userId: string): Promise<void> {
  const { error } = await supabase.from('users').update({ exports_held_until: null }).eq('id', userId);
  // eslint-disable-next-line no-console
  if (error) console.error('[billing] refund hold stays until it runs out:', error.message);
}

/** Stripe refused for good. 409 and 429 mean "not now", and an answer that got lost has no status. */
function isStripesNo(err: unknown): boolean {
  const status = (err as { statusCode?: number } | null)?.statusCode;
  return status !== undefined && status >= 400 && status < 500 && status !== 409 && status !== 429;
}
