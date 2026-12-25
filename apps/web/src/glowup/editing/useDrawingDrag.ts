/** Moves the drawing sideways with the pointer, and changes its size at the handle. A whole drag is one undo step. */
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import type { PointerEvent } from 'react';
import type { PosterLook } from '@postr/shared';
import { beginDragStep, endDragStep } from '@/stores/posterStore';
import { round2 } from '../drawing/svg';
import type { Box } from '../drawing/types';
import { useGlowUpStore } from '../glowUpStore';
import { nearestSize } from '../look';
import { wear, wornLook } from '../wear';
import { isOnRight, middleOf, placeNow, sidesWithRoom } from './drawingPlace';
import { followPointer } from './followPointer';
import { pick } from './pieceActions';

export type OnPress = (event: PointerEvent<Element>) => void;

/** The change to the look after a way to the right. Lengths are units. */
type ChangeAfter = (way: number) => Partial<PosterLook>;

/** What a press takes hold of. */
interface Grip {
  /** A shorter way is a click with an unsteady hand. */
  countsFrom: number;
  historyKey: string;
  /** The drawing goes along with the pointer. */
  carriesDrawing: boolean;
  /**
   * Works from what was there at the press, never from what the drag has changed since: the drawing's edges move with its
   * size, and a size taken from them again went back and forth under a resting hand.
   */
  takeHold: (look: PosterLook, place: Box, sheetWidth: number) => ChangeAfter;
}

const MOVE: Grip = {
  countsFrom: 4,
  historyKey: 'glow-up-drag',
  carriesDrawing: true,
  takeHold: (look, place, sheetWidth) => {
    // With one place alone, another side in the look would be a step of Undo that shows nothing.
    const { measured } = useGlowUpStore.getState();
    if (!measured || sidesWithRoom(measured, look).length < 2) return () => ({});
    return (way) => ({ drawingSide: middleOf(place) + way > sheetWidth / 2 ? 'right' : 'left' });
  },
};

const RESIZE: Grip = {
  countsFrom: 0,
  historyKey: 'glow-up-size',
  carriesDrawing: false,
  takeHold: ({ drawingSize }, place, sheetWidth) => {
    const [left, , right] = place;
    const fullWidth = (right - left) / drawingSize;
    // The handle is on the side of the sheet's middle: away from there, the drawing gets smaller.
    const outward = isOnRight(place, sheetWidth) ? 1 : -1;
    return (way) => ({ drawingSize: nearestSize(drawingSize - (outward * way) / fullWidth) });
  },
};

interface Drag {
  /** It went far enough to be a drag. */
  counts: boolean;
  /** Where the pointer holds the drawing's middle; null while the drawing stands in its place. */
  middle: number | null;
  letGo: () => void;
}

interface DrawingDrag {
  /** For the drawing itself. */
  pressDrawing: OnPress;
  /** For the handle at its corner. */
  pressHandle: OnPress;
  /** Ends a drag where it is; false when none was running. */
  stop: () => boolean;
}

export function useDrawingDrag(sheetWidth: number, zoom: number): DrawingDrag {
  const running = useRef<Drag | null>(null);
  const place = useGlowUpStore((state) => state.drawn?.pieces.drawing?.[0]);

  const stop = useCallback((): boolean => {
    const drag = running.current;
    if (!drag) return false;
    running.current = null;
    drag.letGo();
    useGlowUpStore.setState({ dragged: 0 });
    return drag.counts;
  }, []);

  useEffect(() => () => void stop(), [stop]);

  // Undo, or a title that settles on another topic, can draw it somewhere else while it is held, or take it away.
  useLayoutEffect(() => {
    const middle = running.current?.middle ?? null;
    if (!place) stop();
    else if (middle !== null) carryTo(middle);
  }, [place, stop]);

  const pressOn = (grip: Grip): OnPress => (event) => {
    event.stopPropagation();
    const look = wornLook();
    // One pointer at a time: a second finger would take the drawing from under the first.
    if (event.button !== 0 || running.current || !look || !place) return;
    const changeAfter = grip.takeHold(look, place, sheetWidth);
    const bring = (way: number) => {
      const [drag, worn] = [running.current, wornLook()];
      if (!drag || !worn || (!drag.counts && Math.abs(way) < grip.countsFrom)) return;
      const middle = grip.carriesDrawing ? middleOf(place) + way : null;
      running.current = { ...drag, counts: true, middle };
      wear({ ...worn, ...changeAfter(way) }, grip.historyKey);
      if (middle === null) return;
      pick('drawing');
      carryTo(middle);
    };
    const stopFollowing = followPointer(event, { onMove: (pixels) => bring(pixels / zoom), onEnd: stop });
    beginDragStep();
    const letGo = () => {
      stopFollowing();
      endDragStep();
    };
    running.current = { counts: false, middle: null, letGo };
  };

  return { pressDrawing: pressOn(MOVE), pressHandle: pressOn(RESIZE), stop };
}

/** Shows the drawing with its middle there, wherever the look puts it now. */
function carryTo(middle: number): void {
  const place = placeNow();
  useGlowUpStore.setState({ dragged: place ? round2(middle - middleOf(place)) : 0 });
}
