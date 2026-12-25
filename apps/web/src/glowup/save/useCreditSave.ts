/** Saves with one credit: the print window opens inside the click and waits there until the credit is taken. */
import { useRef, useState } from 'react';
import { NoExportCreditError } from '@/data/billing';
import { unlockGlowUp } from '@/data/glowUp';
import type { GlowUpUnlock } from '@/data/glowUp';
import type { Print } from './printWithGlowUp';

/**
 * How long the window stays closed to everything else while it waits for the server. The API sleeps when nobody uses
 * it, and it needs a minute or so to wake up (an estimate, nobody has measured it): the limit has to be longer than that.
 */
const LONGEST_WAIT_MS = 90_000;

interface CreditSaveOptions {
  posterId: string;
  print: Print;
  /** The server let the save through. This can come after the wait was over, and after the window was closed. */
  onPaid: (answer: GlowUpUnlock) => void;
  onNoCredits: () => void;
  /** The print window has the poster. */
  onSaved: () => void;
}

export interface CreditSave {
  /** A credit is being taken, and only the server knows whether it was. */
  isTaking: boolean;
  hasFailed: boolean;
  /** The server had none to take. */
  hadNoCredit: boolean;
  start: () => void;
}

export function useCreditSave({ posterId, print, onPaid, onNoCredits, onSaved }: CreditSaveOptions): CreditSave {
  const [state, setState] = useState<'idle' | 'taking' | 'failed' | 'noCredit'>('idle');
  const isTaking = useRef(false);

  const takeCredit = async (tellPrintWindow: (isPaid: boolean) => void) => {
    try {
      await inTime(unlockGlowUp(posterId).then(onPaid));
      tellPrintWindow(true);
      setState('idle');
      onSaved();
    } catch (error) {
      tellPrintWindow(false);
      if (error instanceof NoExportCreditError) {
        setState('noCredit');
        onNoCredits();
        return;
      }
      console.error('[glow up] the poster was not unlocked', error);
      setState('failed');
    } finally {
      isTaking.current = false;
    }
  };

  const start = () => {
    // The second of two fast clicks: the button is drawn as disabled a moment too late for it.
    if (isTaking.current) return;
    const { until, answer } = openQuestion();
    // The window first: when the browser keeps it closed, no credit is spent on it.
    if (!print({ isPaid: true, until })) return;
    isTaking.current = true;
    setState('taking');
    void takeCredit(answer);
  };

  return { isTaking: state === 'taking', hasFailed: state === 'failed', hadNoCredit: state === 'noCredit', start };
}

/** Fails when the server takes too long. */
function inTime(answer: Promise<void>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const waitIsOver = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error('The server took too long')), LONGEST_WAIT_MS);
  });
  return Promise.race([answer, waitIsOver]).finally(() => clearTimeout(timer));
}

/** A promise that is answered from outside. */
function openQuestion(): { until: Promise<boolean>; answer: (isPaid: boolean) => void } {
  let answer: (isPaid: boolean) => void = () => undefined;
  const until = new Promise<boolean>((resolve) => {
    answer = resolve;
  });
  return { until, answer };
}
