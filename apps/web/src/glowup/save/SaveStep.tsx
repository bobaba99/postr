/** Stands between Save PDF and the print window while a poster wears a look: it knows who has paid, and holds the save window. */
import { useEffect, useImperativeHandle, useState } from 'react';
import type { Ref } from 'react';
import { useGlowUpStore } from '../glowUpStore';
import type { Print } from './printWithGlowUp';
import { usePaidAccess } from './usePaidAccess';
import type { PaidAccess, PaidBy } from './usePaidAccess';
import { usePlainMenuPrint } from './usePlainMenuPrint';
import { useSaveWindow } from './useSaveWindow';

/** Without the window there is no place for a message of our own. */
const WINDOW_NOT_LOADED = 'Something went wrong. Check your connection and try again.';

export interface SaveStepHandle {
  /** What pays for a save with Glow up; null for nothing yet, and while it is being read. */
  paidBy: PaidBy | null;
  openWindow: () => void;
}

interface SaveStepProps {
  ref: Ref<SaveStepHandle>;
  posterId: string;
  print: Print;
}

export function SaveStep({ ref, posterId, print }: SaveStepProps) {
  const access = usePaidAccess(posterId);
  usePlainMenuPrint(access.paidBy !== null);
  usePreviewLabel(access);
  const { SaveWindow, load } = useSaveWindow();
  const [opening, setOpening] = useState({ isOpen: false, count: 0 });
  const close = () => setOpening(({ count }) => ({ isOpen: false, count }));

  const openWindow = () => {
    // Another click while the window is on its way.
    if (opening.isOpen) return;
    setOpening({ isOpen: true, count: opening.count + 1 });
    load().catch(() => {
      close();
      window.alert(WINDOW_NOT_LOADED);
    });
    // What was read before can be old by now: a credit used on another computer, a pack just paid for, a read that got lost.
    if (!access.paidBy && !access.isChecking) void access.startOver();
  };
  useImperativeHandle(ref, () => ({ paidBy: access.paidBy, openWindow }));

  // Every opening gets a window of its own, also while the last one still fades out: no tick, message or picture is left over.
  return SaveWindow && <SaveWindow key={opening.count} isOpen={opening.isOpen} posterId={posterId} access={access} print={print} onClose={close} />;
}

/** Switches "Glow up preview" on and off beside the save status. While the answers are read again, it stays as it was. */
function usePreviewLabel({ paidBy, isChecking, hasFailed }: PaidAccess): void {
  const isKnown = paidBy !== null || !(isChecking || hasFailed);
  useEffect(() => {
    if (isKnown) useGlowUpStore.setState({ isPreview: paidBy === null });
  }, [isKnown, paidBy]);
  useEffect(() => () => useGlowUpStore.setState({ isPreview: false }), []);
}
