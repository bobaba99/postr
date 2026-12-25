/** Decides what Save PDF does: print right away, or ask first, because the poster wears a look that nobody has paid for yet. */
import { useCallback, useRef } from 'react';
import type { ReactNode } from 'react';
import { GLOW_UP_ENABLED } from '@/config/features';
import { partsNow } from '../loadParts';
import { printWithGlowUp } from './printWithGlowUp';
import type { Print } from './printWithGlowUp';
import { SaveStep } from './SaveStep';
import type { SaveStepHandle } from './SaveStep';

interface GlowUpSaveOptions {
  posterId: string | null;
  wearsLook: boolean;
  /** Opens the print window, which browsers allow only inside a click or a key press. True = it is open. */
  print: Print;
}

export function useGlowUpSave({ posterId, wearsLook, print }: GlowUpSaveOptions): { save: () => void; dialog: ReactNode } {
  const step = useRef<SaveStepHandle>(null);
  const isDressed = GLOW_UP_ENABLED && wearsLook && posterId !== null;

  // All of it inside the click: what the person has was read before, and a look without its drawings cannot be printed.
  const save = useCallback(() => {
    if (!isDressed) print();
    else if (step.current?.paidBy && partsNow()) printWithGlowUp(print, step.current.paidBy);
    else step.current?.openWindow();
  }, [isDressed, print]);

  // Mounted for a dressed poster only: a plain one reads nothing about plans. Another poster starts from nothing known.
  const dialog = isDressed ? <SaveStep key={posterId} ref={step} posterId={posterId} print={print} /> : null;
  return { save, dialog };
}
