/** The frame of the save window: the dark area around it, its title with Close, and the part that scrolls. */
import { useRef } from 'react';
import type { ReactNode } from 'react';
import type { ModalTransitionState } from '@/hooks/useModalTransition';
import { backdrop, closeButton, header, saveWindow, scrolling, windowTitle } from './saveStyles';
import { useDialogKeys } from './useDialogKeys';

interface SaveWindowFrameProps {
  isOpen: boolean;
  state: ModalTransitionState;
  /** Nothing closes the window while a credit is being taken: how that ended is told here. */
  isLocked: boolean;
  onClose: () => void;
  /** The account window while it is open over this one, and what closes it. */
  over: ReactNode;
  onCloseOver: () => void;
  children: ReactNode;
}

export function SaveWindowFrame({ isOpen, state, isLocked, onClose, over, onCloseOver, children }: SaveWindowFrameProps) {
  const shell = useRef<HTMLDivElement>(null);
  const close = () => {
    if (!isLocked) onClose();
  };
  useDialogKeys(shell, isOpen, over ? onCloseOver : close);

  return (
    <div
      ref={shell}
      className="postr-glow-save-dark"
      data-postr-modal-backdrop=""
      data-state={state}
      style={backdrop}
      onClick={(event) => {
        // The second click of a double click on Save PDF lands here.
        if (event.target === event.currentTarget && event.detail < 2) close();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Save this poster"
        tabIndex={-1} // a click on its text keeps the focus in the window
        data-postr-modal-content=""
        data-state={state}
        className="postr-glow-save-window"
        style={saveWindow}
      >
        <div style={header}>
          <h2 style={windowTitle}>Save this poster</h2>
          <button type="button" aria-label="Close" style={closeButton} disabled={isLocked} onClick={close}>
            <Cross />
          </button>
        </div>
        <div style={scrolling}>{children}</div>
      </div>
      {over}
    </div>
  );
}

function Cross() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 14 14" style={{ display: 'block' }}>
      <path d="M3 3l8 8m0-8-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
