/** Makes every drag in the browser's own color field one step of Undo, however many values it reports on the way. */
import { useCallback, useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { beginDragStep, endDragStep } from '@/stores/posterStore';

/**
 * A browser may send `change` after every value and not only at the end of a
 * drag. A value that follows a `change` this closely is still the same drag;
 * the history joins it to the one before by its key.
 */
const SAME_DRAG_MS = 600;

interface ColorDrag {
  /** For every value that comes while somebody drags. */
  hold: () => void;
  /** For the end of the drag; it does nothing without one. */
  letGo: () => void;
}

export function useColorDrag(field: RefObject<HTMLInputElement | null>, onEnd: () => void): ColorDrag {
  const isHeld = useRef(false);
  const changedAt = useRef(-Infinity);
  const tellEnd = useRef(onEnd);
  tellEnd.current = onEnd;

  const hold = useCallback(() => {
    if (isHeld.current || Date.now() - changedAt.current < SAME_DRAG_MS) return;
    isHeld.current = true;
    beginDragStep();
  }, []);

  const letGo = useCallback(() => {
    tellEnd.current();
    if (!isHeld.current) return;
    isHeld.current = false;
    endDragStep();
  }, []);

  // React's onChange answers to the browser's `input` as well, so the end of a drag is heard here.
  useEffect(() => {
    const input = field.current;
    const settle = () => {
      changedAt.current = Date.now();
      letGo();
    };
    input?.addEventListener('change', settle);
    return () => {
      input?.removeEventListener('change', settle);
      letGo();
    };
  }, [field, letGo]);

  return { hold, letGo };
}
