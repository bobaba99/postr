/** A paid save: the print window opens with the look and without Postr's marks. */
import { markPaidExport } from '@/data/billing';
import type { PrintRequest } from './printWindow';
import type { PaidBy } from './usePaidAccess';

/** Opens the print window. True = it is open; a pop-up blocker keeps it closed, and the browser's own message has said so. */
export type Print = (request?: PrintRequest) => boolean | undefined;

/** True = the print window is open. */
export function printWithGlowUp(print: Print, paidBy: PaidBy): boolean {
  if (!print({ isPaid: true })) return false;
  if (paidBy === 'term') noteTermExport();
  return true;
}

/** A term is refunded only while nothing was exported with it. The print opens inside the click and is open already, so a failure is only logged. */
function noteTermExport(): void {
  markPaidExport().catch((error: unknown) => {
    console.error('[billing] mark-export failed (export already done):', error);
  });
}
