/**
 * Puts a refund on record and takes back what it paid for, exactly once.
 *
 * The database function `record_refund` does it in one transaction:
 *   TERM: the plan is free from now on and the subscription canceled (the
 *         caller has already cancelled it at Stripe, see
 *         billing/termCancel.ts).
 *   PACK: the refunded credits go. For those that were spent already, the
 *         posters they unlocked are locked again.
 * The refund's id is the gate: Stripe's event and our own button tell of the
 * same refund, and one of them gets through. Shared by billing.ts and
 * billing/packRefund.ts (our button) and billing/refundReconcile.ts (refunds
 * made at Stripe or Link).
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { RefundKind } from './constants.js';

export interface RefundRecord {
  userId: string;
  kind: RefundKind;
  refundId: string;
  amountCents: number;
  creditsRevoked: number;
  sessionId: string | null;
}

/**
 * Returns true when the refund took effect now, false when it was on record
 * already. Throws when the database refuses: nothing was written then, and
 * the next try starts from the beginning.
 */
export async function recordRefundAndRevoke(
  supabase: SupabaseClient,
  r: RefundRecord,
): Promise<boolean> {
  const { data, error } = await supabase.rpc(
    'record_refund' as never,
    {
      p_refund_id: r.refundId,
      p_user_id: r.userId,
      p_kind: r.kind,
      p_amount_cents: r.amountCents,
      p_credits: r.creditsRevoked,
      p_session_id: r.sessionId,
    } as never,
  );
  if (error) throw new Error(`${r.kind} refund ${r.refundId}: ${error.message}`);
  return data === true;
}
