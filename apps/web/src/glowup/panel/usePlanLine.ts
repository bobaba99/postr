/** What saving this poster with its look takes from the person, in one line for the panel. */
import { useEffect, useState } from 'react';
import { isGlowUpUnlocked } from '@/data/glowUp';
import { usePlan } from '@/hooks/usePlan';
import { usePosterStore } from '@/stores/posterStore';

/** All that is certain while the answer is on its way, or did not come. */
const FREE_TO_TRY = 'Try everything free.';

export function usePlanLine(): string {
  const posterId = usePosterStore((state) => state.posterId);
  const { loading, hasFailed, hasActiveTerm, credits, purchaseOnItsWay, refresh } = usePlan();
  const [visits, setVisits] = useState(0);
  const isUnlocked = useUnlocked(loading || hasActiveTerm ? null : posterId, visits);

  // The print window and the checkout take the focus away. A credit may be spent, or bought, when it comes back.
  useEffect(() => {
    const readAgain = async () => {
      setVisits((count) => count + 1);
      try {
        await refresh();
      } catch (error) {
        console.error('[glow up] the plan could not be read again', error);
      }
    };
    window.addEventListener('focus', readAgain);
    return () => window.removeEventListener('focus', readAgain);
  }, [refresh]);

  if (hasActiveTerm) return 'Included in your term.';
  if (loading || hasFailed || isUnlocked === null) return FREE_TO_TRY;
  if (isUnlocked) return `This poster’s PDF is unlocked. ${creditsLeft(credits)}.`;
  if (credits > 0) return `${FREE_TO_TRY} Saving with Glow up uses ${credits === 1 ? 'your 1 credit' : `1 of your ${credits} credits`}.`;
  if (purchaseOnItsWay) return `${FREE_TO_TRY} Your purchase is on its way.`;
  return `${FREE_TO_TRY} Saving with Glow up takes the term (CA$18.99 every 4 months + applicable taxes) or 1 of the 3 credits in a pack (CA$9.99 + applicable taxes).`;
}

function creditsLeft(credits: number): string {
  if (credits === 0) return 'No credits left';
  return credits === 1 ? '1 credit left' : `${credits} credits left`;
}

/** Null until the answer is there, and when it could not be read. `posterId: null` asks nothing. */
function useUnlocked(posterId: string | null, visits: number): boolean | null {
  const [isUnlocked, setIsUnlocked] = useState<boolean | null>(null);
  useEffect(() => {
    if (!posterId) return undefined;
    let isGone = false;
    isGlowUpUnlocked(posterId).then(
      (answer) => {
        if (!isGone) setIsUnlocked(answer);
      },
      (error: unknown) => {
        console.error('[glow up] whether this poster is unlocked could not be read', error);
        if (!isGone) setIsUnlocked(null);
      },
    );
    return () => {
      isGone = true;
    };
  }, [posterId, visits]);
  return isUnlocked;
}
