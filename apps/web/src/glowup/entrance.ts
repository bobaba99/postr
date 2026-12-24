/** How pieces come in when they are switched on: the banner unrolls, the land and the drawing rise, icons pop. */
import type { PieceId } from '@postr/shared';

export interface Entrance {
  pieces: readonly PieceId[];
  /** All pieces of a look at once come in one after another; a single one comes in right away. */
  isWhole: boolean;
}

interface Move {
  from: Keyframe[];
  easing: string;
  duration: number;
  /** Its turn when a whole look comes in. */
  turn: number;
}

/** The curves of --ease-out and --ease-in-out-strong in index.css. */
const SETTLE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const SWEEP = 'cubic-bezier(0.77, 0, 0.175, 1)';

const FADE: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }];
const RISE: Keyframe[] = [{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }];
const POP: Keyframe[] = [{ opacity: 0, scale: '0.8' }, { opacity: 1, scale: '1' }];
/** The clip reaches past the shape, so that nothing of it is cut off at rest. */
const UNROLL: Keyframe[] = [{ clipPath: 'inset(-20% 102% -20% -2%)' }, { clipPath: 'inset(-20% -2% -20% -2%)' }];

/** By the `data-part` of a group in the layer. */
const MOVES: Readonly<Record<string, Move>> = {
  band: { from: UNROLL, easing: SWEEP, duration: 380, turn: 0 },
  line: { from: UNROLL, easing: SWEEP, duration: 320, turn: 0 },
  glow: { from: FADE, easing: SETTLE, duration: 240, turn: 260 },
  disc: { from: FADE, easing: SETTLE, duration: 240, turn: 260 },
  land: { from: RISE, easing: SETTLE, duration: 320, turn: 220 },
  subject: { from: RISE, easing: SETTLE, duration: 340, turn: 300 },
  front: { from: RISE, easing: SETTLE, duration: 280, turn: 400 },
  rule: { from: UNROLL, easing: SWEEP, duration: 280, turn: 200 },
  icon: { from: POP, easing: SETTLE, duration: 220, turn: 420 },
  border: { from: UNROLL, easing: SWEEP, duration: 460, turn: 300 },
};

const wantsLessMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Plays the entrance. The pieces are in place from the start: a copy for print or for the dashboard never waits for it. */
export function enter(layer: SVGSVGElement, { pieces, isWhole }: Entrance): void {
  const calm = wantsLessMotion();
  for (const group of layer.querySelectorAll<SVGGElement>('[data-piece]')) {
    const move = MOVES[group.dataset.part ?? ''];
    if (!move || !pieces.includes(group.dataset.piece as PieceId) || !group.animate) continue;
    if (calm) group.animate(FADE, { duration: 160, easing: 'ease' });
    else group.animate(move.from, { duration: move.duration, easing: move.easing, delay: isWhole ? move.turn : 0, fill: 'backwards' });
  }
}
