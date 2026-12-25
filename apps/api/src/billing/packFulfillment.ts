/**
 * Gives a paid pack its credits, once per checkout.
 *
 * Stripe may send the same event twice at the same moment, so looking,
 * granting and writing down are one transaction in the database, in the
 * function `fulfill_pack` (docs/bugs/2026-12-24-one-pack-gives-six-credits.md).
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { PACK_EXPORT_CREDITS, REVIEW_PACK_CREDITS } from './constants.js';

/** The products that are paid once and give credits. */
export type PackSku = 'pack' | 'review_pack';

const CREDITS: Record<PackSku, number> = {
  pack: PACK_EXPORT_CREDITS,
  review_pack: REVIEW_PACK_CREDITS,
};

interface PaidPack {
  sessionId: string;
  userId: string;
  sku: PackSku;
  customerId: string | null;
}

/**
 * Grant the credits of a paid checkout; a session that was fulfilled before
 * changes nothing. Throws when the database refuses: nothing was granted
 * then, the webhook answers 500, and Stripe sends the event again.
 */
export async function fulfillPack(
  supabase: SupabaseClient,
  { sessionId, userId, sku, customerId }: PaidPack,
): Promise<void> {
  const { error } = await supabase.rpc(
    'fulfill_pack' as never,
    {
      p_session_id: sessionId,
      p_user_id: userId,
      p_sku: sku,
      p_credits: CREDITS[sku],
      p_customer_id: customerId,
    } as never,
  );
  if (error) throw new Error(`${sku} fulfilment: ${error.message}`);
}
