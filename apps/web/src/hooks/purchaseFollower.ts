/**
 * Waits for a purchase on behalf of a whole page: from the moment Stripe
 * sends the buyer back until a read of the account shows what they bought.
 *
 * One reader for the page, however many places on it show the plan.
 */
import { forgetPurchase, hasArrived, paidPurchase, watchPurchase, type Owned, type Purchase } from '@/data/purchase';

export interface PurchaseFollower {
  /** For `useSyncExternalStore`: the reading goes on while somebody watches. */
  watch: (onChange: () => void) => () => void;
  /** The purchase this page waits for; null for none. */
  awaited: () => Purchase | null;
  /** The account shows it. */
  isHere: () => void;
}

/** `readAccount` reads for the whole page, and gives null when the read got lost. */
export function followPurchase(readAccount: () => Promise<Owned | null>): PurchaseFollower {
  const watchers = new Set<() => void>();
  let awaited: Purchase | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stop = (): void => {};

  const setAwaited = (next: Purchase | null) => {
    if (next === awaited) return;
    awaited = next;
    watchers.forEach((tell) => tell());
  };
  const isHere = () => {
    clearTimeout(timer);
    const found = awaited;
    setAwaited(null);
    if (found) forgetPurchase(found);
  };

  /** Every 3 seconds at first, and the rarer the longer it takes. */
  const readLater = (paidAt: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => void readNow(), Math.max(3000, (Date.now() - paidAt) / 10));
  };
  const readNow = async () => {
    // Nobody looks at a hidden tab.
    const account = document.hidden ? null : await readAccount();
    if (!awaited || watchers.size === 0) return;
    // Without the note, another tab has found the purchase, or its time is over: this read was the last one.
    if (account && (hasArrived(awaited, account) || !paidPurchase())) isHere();
    else readLater(awaited.paidAt ?? 0);
  };
  const lookAtNote = () => {
    const noted = paidPurchase();
    if (noted) {
      setAwaited(noted);
      readLater(noted.paidAt ?? 0);
    } else if (awaited) {
      void readNow();
    }
  };
  const lookAgain = () => {
    if (awaited) void readNow();
  };

  const start = () => {
    lookAtNote();
    const stopWatching = watchPurchase(lookAtNote);
    document.addEventListener('visibilitychange', lookAgain);
    stop = () => {
      stopWatching();
      document.removeEventListener('visibilitychange', lookAgain);
      clearTimeout(timer);
    };
  };

  return {
    watch: (onChange) => {
      watchers.add(onChange);
      if (watchers.size === 1) start();
      return () => {
        watchers.delete(onChange);
        if (watchers.size === 0) stop();
      };
    },
    awaited: () => awaited,
    isHere,
  };
}
