/**
 * Settles a PowerPoint export with the server, between building the file and
 * handing it over: a pack pays with a credit, a term writes the export down.
 *
 * The file goes to the person unless the server clearly says there is nothing
 * to take. A server that fails, or stays silent, costs nobody their file: the
 * worst case is a credit that stays (docs/manual-test-flows.md, section 13).
 */
import { consumeExportCredit, markPaidExport, NoExportCreditError, RefundRunningError } from '@/data/billing';

/** How long a finished file waits for the server's answer. */
export const EXPORT_ANSWER_WAIT_MS = 5000;

export const NO_CREDIT_NOTE = 'You have no export credit left, so this file was not saved.';
export const REFUND_RUNNING_NOTE =
  'Your refund is being processed, so this file was not saved. If you keep your purchase, try again in a few minutes.';

interface Payment {
  /** A pack pays with one credit; otherwise a term covers the export. */
  usesCredit: boolean;
  /** Takes the balance the server answered with (usePlan). */
  applyCredits: (credits: number) => void;
}

/** Null when the file may be handed over, otherwise the sentence that says why it was not. */
export async function payForExport(payment: Payment): Promise<string | null> {
  const silence = new Promise<null>((resolve) => setTimeout(() => resolve(null), EXPORT_ANSWER_WAIT_MS));
  return Promise.race([askServer(payment), silence]);
}

async function askServer({ usesCredit, applyCredits }: Payment): Promise<string | null> {
  try {
    if (usesCredit) {
      const remaining = await consumeExportCredit();
      if (remaining !== null) applyCredits(remaining);
    } else {
      await markPaidExport();
    }
    return null;
  } catch (error) {
    if (error instanceof RefundRunningError) return REFUND_RUNNING_NOTE;
    if (error instanceof NoExportCreditError) {
      applyCredits(0);
      return NO_CREDIT_NOTE;
    }
    console.error('[billing] the export was not settled, and the file goes out all the same:', error);
    return null;
  }
}
