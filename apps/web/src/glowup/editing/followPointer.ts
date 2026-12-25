/** Follows one pointer from its press to its release, wherever it goes. Another finger on the screen is somebody else's. */
import type { PointerEvent as PressEvent } from 'react';

interface Follower {
  /** How far the pointer is from where it came down: pixels, to the right. */
  onMove: (way: number) => void;
  /** It was let go, or the browser took it away. */
  onEnd: () => void;
}

/** Returns what stops the following. Whoever hears `onEnd` calls it too. */
export function followPointer(press: PressEvent<Element>, { onMove, onEnd }: Follower): () => void {
  const { pointerId, pointerType, clientX, currentTarget } = press;
  const listening = new AbortController();
  const follow = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    // A move without a button comes after a release that went to a context menu or to another window.
    if (event.type === 'pointermove' && event.buttons) onMove(event.clientX - clientX);
    else onEnd();
  };
  // The click at the end of a drag belongs to what was pressed, and not to a block that lies under the pointer by then.
  currentTarget.setPointerCapture(pointerId);
  // On the window: what was pressed can leave the page during the drag, and its release would be heard by nobody.
  for (const type of ['pointermove', 'pointerup', 'pointercancel'] as const) {
    window.addEventListener(type, follow, { capture: true, signal: listening.signal });
  }
  window.addEventListener('blur', onEnd, { signal: listening.signal });
  // The browser's own menu keeps the release of a mouse. A finger that rests asks for that menu too, and can still drag.
  if (pointerType === 'mouse') window.addEventListener('contextmenu', onEnd, { signal: listening.signal });
  return () => listening.abort();
}
