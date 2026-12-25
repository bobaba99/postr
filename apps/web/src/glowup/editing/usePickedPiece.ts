/** What a picked piece answers to, besides the pointer on it: its keys, and a press elsewhere on the canvas. */
import { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import type { PieceId } from '@postr/shared';
import { dialogOpen, isTextEntry, onHistoryButtons } from '@/poster/editorHistory';
import { escapeTakenFirst } from '@/poster/selectionKeys';
import { goToRow, letGo, takeOff } from './pieceActions';

interface PickedPieceOptions {
  /** Ends a drag that is running; false when none is. */
  stopDrag: () => boolean;
  /** Lets go of a picked block. */
  onPick: () => void;
}

export function usePickedPiece(piece: PieceId | null, { stopDrag, onPick }: PickedPieceOptions): void {
  const letBlockGo = useRef(onPick);
  letBlockGo.current = onPick;

  // Picked on the poster or in the panel: next to a picked block, Delete would have two things to take away.
  useEffect(() => {
    if (piece) letBlockGo.current();
  }, [piece]);

  useEffect(() => {
    if (!piece) return undefined;
    // First of all listeners: the same keys delete a block and move between the panel's choices.
    const onKeyDown = (event: KeyboardEvent) => {
      const focused = document.activeElement;
      if (event.defaultPrevented || isTextEntry(focused) || dialogOpen()) return;
      // Drawn at once, to see whether what had the focus went with the piece: the red button, or a choice in the panel.
      const isAnswered = flushSync(() => answerKey(event, piece, stopDrag));
      if (!isAnswered) return;
      event.preventDefault();
      event.stopPropagation();
      if (focused && !focused.isConnected) goToRow(piece);
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('pointerdown', letGoBeside, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('pointerdown', letGoBeside, true);
    };
  }, [piece, stopDrag]);
}

/** Does what a key asks for; false for a key that is somebody else's. */
function answerKey({ key, target }: KeyboardEvent, piece: PieceId, stopDrag: () => boolean): boolean {
  if (key === 'Delete' || key === 'Backspace') return !isOnTopBar(target) && takeOff(piece);
  if (key !== 'Escape' || escapeTakenFirst()) return false;
  if (!stopDrag()) letGo();
  return true;
}

/**
 * Undo, Redo, A− and A+ keep the focus after a press from the keyboard, and Delete there would cost the Redo.
 * `onHistoryButtons` counts in the Glow up panel too, and there Delete is meant for the piece.
 */
const isOnTopBar = (target: EventTarget | null): boolean =>
  onHistoryButtons(target) && (target as Element).closest('[data-postr-glow-up]') === null;

/** A press on a block or on empty paper. The press goes on to the editor; one in the panel leaves the piece picked. */
function letGoBeside({ button, target }: PointerEvent): void {
  if (button !== 0 || !(target instanceof Element)) return;
  if (target.closest('[data-postr-canvas-outer]') && !target.closest('[data-postr-look-editing]')) letGo();
}
