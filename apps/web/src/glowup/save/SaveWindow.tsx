/** The window that Save PDF opens on a poster with a look nobody has paid for yet: save it with Glow up, or plain and free. */
import { useLayoutEffect, useRef, useState } from 'react';
import { useModalTransition } from '@/hooks/useModalTransition';
import type { ModalTransitionState } from '@/hooks/useModalTransition';
import { AccountFirst } from './AccountFirst';
import { GlowUpSide } from './GlowUpSide';
import { PlainSide } from './PlainSide';
import type { Print } from './printWithGlowUp';
import { SaveWindowFrame } from './SaveWindowFrame';
import { useSheetPictures } from './sheetPictures';
import { useCreditSave } from './useCreditSave';
import { useNewAccount } from './useNewAccount';
import type { PaidAccess } from './usePaidAccess';
import './save.css';

interface SaveWindowProps {
  isOpen: boolean;
  posterId: string;
  access: PaidAccess;
  print: Print;
  onClose: () => void;
}

export function SaveWindow(props: SaveWindowProps) {
  const { mounted, state } = useModalTransition(props.isOpen);
  return mounted ? <WindowOnScreen {...props} state={state} /> : null;
}

function WindowOnScreen({ isOpen, posterId, access, print, onClose, state }: SaveWindowProps & { state: ModalTransitionState }) {
  const [needsAccount, setNeedsAccount] = useState(false);
  const newAccount = useNewAccount(access.plan);
  const [foundTerm, setFoundTerm] = useState(false);
  const pictures = useSheetPictures();
  const whileOpen = useWhileOpen(isOpen);
  const printOnce = whileOpen(print);
  const credit = useCreditSave({
    posterId,
    print: printOnce,
    onPaid: access.markPaid,
    onNoCredits: access.markNoCredits,
    onSaved: onClose,
  });
  const savePlain = () => {
    if (printOnce()) onClose();
  };

  // While a credit is being taken, the plan can show already that it is gone. The offer changes when it is known how that ended.
  const accessShown = useHeld(access, credit.isTaking);
  // The credit that was just used does not flash up while the window fades out.
  const sides = useHeld(
    <div className="postr-glow-save-sides">
      <GlowUpSide
        picture={pictures.dressed}
        posterId={posterId}
        access={accessShown}
        credit={credit}
        foundTerm={foundTerm}
        isReadingAccount={newAccount.isReading}
        print={printOnce}
        goToCheckout={whileOpen(leavePage)}
        onNeedsAccount={() => setNeedsAccount(true)}
        onHasTerm={() => setFoundTerm(true)}
        onClose={onClose}
      />
      <PlainSide picture={pictures.plain} isDisabled={credit.isTaking} onSave={savePlain} />
    </div>,
    !isOpen,
  );

  const closeAccount = () => setNeedsAccount(false);
  const account = needsAccount && <AccountFirst onAccount={newAccount.read} onClose={closeAccount} />;
  return (
    <SaveWindowFrame isOpen={isOpen} state={state} isLocked={credit.isTaking} onClose={onClose} over={account} onCloseOver={closeAccount}>
      {sides}
    </SaveWindowFrame>
  );
}

const leavePage = (address: string) => {
  window.location.href = address;
};

/**
 * Makes an action do nothing from the moment the window closes. While it fades out it still takes clicks, and the second
 * half of a double click would print once more; the checkout's address can arrive then too, or later.
 */
function useWhileOpen(isOpen: boolean) {
  const isOpenNow = useRef(false);
  useLayoutEffect(() => {
    isOpenNow.current = isOpen;
    return () => {
      isOpenNow.current = false;
    };
  }, [isOpen]);
  return <Input extends unknown[], Result>(action: (...input: Input) => Result) =>
    (...input: Input) => (isOpenNow.current ? action(...input) : undefined);
}

/** What it was last, for as long as it is held. */
function useHeld<Shown>(now: Shown, isHeld: boolean): Shown {
  const last = useRef(now);
  if (!isHeld) last.current = now;
  return last.current;
}
