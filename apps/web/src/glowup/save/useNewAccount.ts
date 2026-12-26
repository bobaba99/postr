/** Reads the plan of an account that a guest has just made. Until it is here, a click on a price would ask for an account once more. */
import { useState } from 'react';
import type { PlanState } from '@/hooks/usePlan';

export function useNewAccount(plan: PlanState): { isReading: boolean; read: () => void } {
  const [isReading, setIsReading] = useState(false);
  const read = () => {
    setIsReading(true);
    plan
      .refresh()
      .catch((error: unknown) => console.error('[glow up] the plan was not read', error))
      .finally(() => setIsReading(false));
  };
  return { isReading, read };
}
