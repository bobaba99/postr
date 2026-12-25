/** Opens Stripe's checkout for the term or the pack. The person comes back to this poster from there. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createCheckout, isAlreadySubscribedError } from '@/data/billing';
import { noteCheckout } from '@/data/purchase';
import type { PaidAccess } from './usePaidAccess';

export type Sku = 'term' | 'pack';

interface CheckoutOptions {
  posterId: string;
  access: PaidAccess;
  /** A term runs already, and the plan shows it. */
  onHasTerm: () => void;
  /** Leaves this page for the checkout's address. */
  goTo: (address: string) => void;
}

export interface Checkout {
  /** From the click until the browser has left this page, which can take a moment longer than the server's answer. */
  isOpening: boolean;
  hasFailed: boolean;
  open: (sku: Sku) => Promise<void>;
}

export function useCheckout({ posterId, access, onHasTerm, goTo }: CheckoutOptions): Checkout {
  const [state, setState] = useState<'idle' | 'opening' | 'failed'>('idle');
  const isOpening = useRef(false);
  const isGone = useRef(false);

  const stop = useCallback((next: 'idle' | 'failed') => {
    isOpening.current = false;
    setState(next);
  }, []);
  const beReady = useCallback(() => stop('idle'), [stop]);

  const open = async (sku: Sku) => {
    if (isOpening.current) return;
    isOpening.current = true;
    setState('opening');
    try {
      // What pays for a save can arrive after the window opened, and nobody should buy it twice. The window shows it by itself.
      const { plan, isForSale } = await access.readBeforeSale();
      if (!isForSale) {
        beReady();
        if (plan.hasActiveTerm) onHasTerm();
        return;
      }
      const address = await createCheckout(sku, 'en', posterId);
      if (isGone.current) return;
      noteCheckout(plan);
      goTo(address);
    } catch (error) {
      const hasTerm = await isTermRunning(error, access);
      stop(hasTerm ? 'idle' : 'failed');
      if (hasTerm) onHasTerm();
      else console.error('[billing] checkout failed:', error);
    }
  };

  // The offer goes away once there is something to save with, and a checkout that is still on its way must not open then.
  useEffect(() => {
    isGone.current = false;
    return () => {
      isGone.current = true;
    };
  }, []);

  // The browser's Back button can bring this same page back as it was left, still "opening".
  useEffect(() => {
    window.addEventListener('pageshow', beReady);
    return () => window.removeEventListener('pageshow', beReady);
  }, [beReady]);

  return { isOpening: state === 'opening', hasFailed: state === 'failed', open };
}

/** Both have to say so: told of a term that the app does not see, a person would own something they cannot use. */
async function isTermRunning(error: unknown, { plan }: PaidAccess): Promise<boolean> {
  if (!isAlreadySubscribedError(error)) return false;
  const read = await plan.refresh().catch(() => null);
  return read?.hasActiveTerm ?? false;
}
