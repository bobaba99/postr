/** Reads what the signed-in person has for a save with Glow up, so that the answer is there before the click on Save PDF. */
import type { GlowUpUnlock } from '@/data/glowUp';
import { usePlan } from '@/hooks/usePlan';
import type { PlanSnapshot, PlanState } from '@/hooks/usePlan';
import { useUnlock } from './useUnlock';
import type { Unlock } from './useUnlock';

/** What pays for a save: a running term covers every poster, an unlock covers this one. */
export type PaidBy = 'term' | 'unlock';

export interface PaidAccess {
  plan: PlanState;
  /** Null for nothing yet, and until one of the two answers is here. */
  paidBy: PaidBy | null;
  isChecking: boolean;
  /** What the person has could not be read, so nothing can be offered. */
  hasFailed: boolean;
  /** Forgets both answers and reads them again: it is `isChecking` until they are here. */
  startOver: () => Promise<void>;
  /** Reads both once more while the window keeps what it shows. `isForSale`: nothing is there yet that pays for a save. */
  readBeforeSale: () => Promise<{ plan: PlanSnapshot; isForSale: boolean }>;
  /** The server let a save through: with a credit, with an unlock from before, or with a term that this page knew nothing of. */
  markPaid: (answer: GlowUpUnlock) => void;
  /** The server had no credit to take: this poster is locked, and the balance is 0. */
  markNoCredits: () => void;
}

export function usePaidAccess(posterId: string): PaidAccess {
  const plan = usePlan();
  const { unlock, ask, set } = useUnlock(posterId, plan.loading ? null : plan.credits);

  const paidBy = payingFor(plan, unlock);
  // After a first read that broke off, `loading` stays as it was.
  const isPlanOnItsWay = plan.loading && !plan.hasFailed;
  const isChecking = !paidBy && (isPlanOnItsWay || unlock === 'checking');
  // Credits from an earlier read still count when a later one got lost: the server decides whether one is there.
  const hasFailed = !paidBy && !isChecking && (unlock === 'failed' || (plan.hasFailed && plan.credits < 1));

  const readPlan = () =>
    plan.refresh().catch((error: unknown) => {
      console.error('[glow up] the plan was not read', error);
      return null;
    });

  // The unlock is always asked after the plan. The other way round, the last credit could go between the two answers,
  // and somebody whose poster it unlocked would look like somebody with nothing.
  const startOver = async () => {
    set('checking', null);
    const read = await readPlan();
    await ask(read?.credits ?? null);
  };
  const readBeforeSale = async () => {
    const read = await plan.refresh();
    const hasOrMayHaveMore = read.hasActiveTerm || read.credits > 0 || read.hasFailed;
    return { plan: read, isForSale: !hasOrMayHaveMore && (await ask(read.credits)) === 'locked' };
  };

  const markPaid = ({ status, credits }: GlowUpUnlock) => {
    plan.applyCredits(credits);
    // A term unlocks nothing. It pays for as long as it runs, and that is in the plan.
    if (status === 'term') void readPlan();
    else set('unlocked', credits);
  };
  const markNoCredits = () => {
    plan.applyCredits(0);
    set('locked', 0);
  };

  return { plan, paidBy, isChecking, hasFailed, startOver, readBeforeSale, markPaid, markNoCredits };
}

/**
 * Each of the two pays without the other, so an unlocked poster waits for no plan. The unlock comes first: a save on the
 * term is a use of the term, which ends its refund, and here a credit has paid already.
 */
function payingFor(plan: PlanState, unlock: Unlock): PaidBy | null {
  if (unlock === 'unlocked') return 'unlock';
  return plan.hasActiveTerm ? 'term' : null;
}
