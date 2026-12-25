/** Knows whether this poster is unlocked, and asks the server again once that answer may be out of date. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { isGlowUpUnlocked } from '@/data/glowUp';

/** `failed` is an answer of its own: taken for `locked`, it would ask for money on a guess. */
export type Unlock = 'checking' | 'failed' | 'locked' | 'unlocked';

interface Answer {
  unlock: Unlock;
  /** The balance when it was asked. Null for the first question, which leaves together with the first read of the plan. */
  credits: number | null;
}

export interface UnlockState {
  unlock: Unlock;
  /** Asks the server. Until it answers, `unlock` stays what it was. */
  ask: (credits: number | null) => Promise<Unlock>;
  /** Takes over what is known from elsewhere. An answer that is still on its way is older, and is dropped. */
  set: (unlock: Unlock, credits: number | null) => void;
}

/** `credits` is the balance now, and null until it was read. */
export function useUnlock(posterId: string, credits: number | null): UnlockState {
  const [answer, setAnswer] = useState<Answer>({ unlock: 'checking', credits: null });
  const newestQuestion = useRef(0);
  const firstCredits = useRef<number | null>(null);
  firstCredits.current ??= credits;

  const set = useCallback((unlock: Unlock, withCredits: number | null) => {
    newestQuestion.current += 1;
    setAnswer({ unlock, credits: withCredits });
  }, []);

  const ask = useCallback(async (withCredits: number | null) => {
    newestQuestion.current += 1;
    const thisQuestion = newestQuestion.current;
    const unlock = await askServer(posterId);
    if (thisQuestion === newestQuestion.current) setAnswer({ unlock, credits: withCredits });
    return unlock;
  }, [posterId]);

  useEffect(() => {
    void ask(null);
  }, [ask]);

  // Credits that are gone may have unlocked this poster in another tab. Without this, the last one would end in an offer to buy.
  const askedWith = answer.credits ?? firstCredits.current;
  const isOutdated = answer.unlock === 'locked' && credits !== null && credits !== askedWith;
  useEffect(() => {
    if (isOutdated) void ask(credits);
  }, [isOutdated, credits, ask]);

  return { unlock: isOutdated ? 'checking' : answer.unlock, ask, set };
}

async function askServer(posterId: string): Promise<Unlock> {
  try {
    return (await isGlowUpUnlocked(posterId)) ? 'unlocked' : 'locked';
  } catch (error) {
    console.error('[glow up] the unlock was not read', error);
    return 'failed';
  }
}
