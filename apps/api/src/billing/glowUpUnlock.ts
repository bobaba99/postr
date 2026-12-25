/**
 * Unlocks Glow up on one poster: reads the poster id a request names, asks
 * the database function `unlock_glow_up`, and says what the route answers
 * (POST /billing/glow-up/unlock in billing.ts).
 *
 * The database decides everything in one transaction that holds the
 * buyer's row: whether the poster is theirs, whether it is unlocked
 * already, whether a term runs, whether there is a credit to take, whether
 * a refund is being asked for. So two clicks, two tabs, or a second try after a lost answer spend one credit.
 * This file checks what goes in and what comes out.
 */
import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';

const posterIdSchema = z.string().uuid();

/** The poster id a request names, or null when it is anything but a uuid. */
export function readPosterId(value: unknown): string | null {
  const parsed = posterIdSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** The answers `unlock_glow_up` can give; `credits` is what the buyer has left. */
const unlockAnswerSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.enum(['unlocked', 'already', 'term']),
    credits: z.number().int().nonnegative(),
  }),
  z.object({ status: z.literal('no_credit') }),
  z.object({ status: z.literal('refund_running') }),
  z.object({ status: z.literal('not_found') }),
]);

type UnlockAnswer = z.infer<typeof unlockAnswerSchema>;

/** What the route sends back, as it is. */
export interface HttpAnswer {
  status: number;
  body: Record<string, unknown>;
}

/**
 * Unlock Glow up on the poster for the signed-in user. A failure is logged
 * and answered 500: the person tries again, and the database finds an
 * unlock that was stored the first time and takes nothing more.
 */
export async function answerGlowUpUnlock(
  supabase: SupabaseClient,
  userId: string,
  posterId: string,
): Promise<HttpAnswer> {
  try {
    return toHttpAnswer(await askDatabase(supabase, userId, posterId));
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unlock_failed';
    // eslint-disable-next-line no-console
    console.error('[billing] glow-up unlock failed:', message);
    return { status: 500, body: { error: 'unlock_failed' } };
  }
}

function toHttpAnswer(answer: UnlockAnswer): HttpAnswer {
  if (answer.status === 'no_credit') {
    return { status: 409, body: { error: 'no_credit', credits: 0 } };
  }
  if (answer.status === 'refund_running') {
    return { status: 409, body: { error: 'refund_running' } };
  }
  // Somebody else's poster and an unknown one get the same answer, so the
  // route never tells whether a poster exists.
  if (answer.status === 'not_found') {
    return { status: 404, body: { error: 'not_found' } };
  }
  return { status: 200, body: { ok: true, status: answer.status, credits: answer.credits } };
}

/** Call `unlock_glow_up` and check its answer; throws on an error or an unknown shape. */
async function askDatabase(
  supabase: SupabaseClient,
  userId: string,
  posterId: string,
): Promise<UnlockAnswer> {
  const { data, error } = await supabase.rpc(
    'unlock_glow_up' as never,
    { p_user_id: userId, p_poster_id: posterId } as never,
  );
  if (error) throw new Error(`unlock_glow_up rpc: ${error.message}`);
  const answer = unlockAnswerSchema.safeParse(data);
  if (answer.success) return answer.data;
  const problems = answer.error.issues.map((issue) => `${issue.path.join('.')} ${issue.message}`);
  throw new Error(`unlock_glow_up answered in an unknown shape: ${problems.join('; ')}`);
}
