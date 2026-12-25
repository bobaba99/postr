/**
 * Asks whether Glow up is unlocked on a poster, and unlocks it.
 *
 * Unlocking spends a credit, so it goes through the API, which calls the
 * database function `unlock_glow_up` (apps/api/src/billing/glowUpUnlock.ts).
 * Asking reads the person's own rows of `glow_up_unlocks`, which the browser
 * can read and has no way to write.
 */
import { ApiError, postJson } from '@/lib/apiClient';
import { supabase } from '@/lib/supabase';
import { NoExportCreditError, apiErrorCode } from '@/data/billing';

export interface GlowUpUnlock {
  /**
   * `unlocked`: a credit was taken now. `already`: the poster was unlocked
   * before, nothing was taken. `term`: a term runs, nothing was taken.
   */
  status: 'unlocked' | 'already' | 'term';
  /** The export credits left, for `usePlan().applyCredits`. */
  credits: number;
}

/**
 * Unlock Glow up on one poster for the signed-in person. Throws
 * NoExportCreditError when there is no credit to take, and any other failure
 * as it came. Safe to try again after a lost connection: an unlock that was
 * stored the first time answers `already`.
 */
export async function unlockGlowUp(posterId: string): Promise<GlowUpUnlock> {
  try {
    const { status, credits } = await postJson<GlowUpUnlock>(
      '/billing/glow-up/unlock',
      { poster_id: posterId },
      { auth: true },
    );
    return { status, credits };
  } catch (err) {
    if (err instanceof ApiError && err.status === 409 && apiErrorCode(err) === 'no_credit') {
      throw new NoExportCreditError();
    }
    throw err;
  }
}

/**
 * Whether the signed-in person has unlocked Glow up on this poster. A failed
 * read throws: "locked" would offer to spend a credit on a guess.
 */
export async function isGlowUpUnlocked(posterId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('glow_up_unlocks')
    .select('id')
    .eq('poster_id', posterId)
    .maybeSingle();
  if (error) throw new Error(`Failed to read the Glow up unlock: ${error.message}`);
  return data !== null;
}
