/**
 * What the clicks in the Glow up panel do. The poster changes through `wear`
 * and `recolor` alone, once per click, so every click is one step of Undo.
 */
import type { LookColors, LookId, PieceId, PosterLook, SwappablePieceId, TopicId } from '@postr/shared';
import type { MixedColor } from '../colorSets';
import { useGlowUpStore } from '../glowUpStore';
import {
  mixColor, paintPiece, pickColorSet, pickLook, pickTopic, startWithPiece, swapPiece, switchPiece, wearKept, withoutChanges,
} from '../lookChanges';
import { newLook } from '../look';
import { canShow, detailsOf, showsPiece } from '../lookDetails';
import { TOPICS } from '../topics';
import { firstLook, recolor, wear, wornLook } from '../wear';
import { isSameColor } from './isSameColor';

/** The look a click starts from: the poster's own, or on a plain poster the one it would wear first. */
const lookNow = (): PosterLook => wornLook() ?? firstLook();

const selectPiece = (selected: PieceId | null): void => useGlowUpStore.setState({ selected });

/** For a poster that is plain now. By itself it would bring back the look as it was, and only Original promises that. */
const wearNext = (look: PosterLook): void => useGlowUpStore.setState({ remembered: look });

// ── The Look tab ──

/** Null is Original, the plain poster. */
export function chooseLook(id: LookId | null): void {
  wear(id && pickLook(lookNow(), id));
  selectPiece(null);
}

export function chooseSavedLook(kept: PosterLook): void {
  wear(wearKept(kept, lookNow()));
  selectPiece(null);
}

export function chooseTopic(topic: TopicId): void {
  wear(pickTopic(lookNow(), topic, topic === useGlowUpStore.getState().titleTopic));
}

/** `colors: null` is the topic's own set. */
export function chooseColorSet(id: string, colors: LookColors | null): void {
  recolor(pickColorSet(lookNow(), id, colors));
}

export function chooseMixedColor(which: MixedColor, color: string, historyKey: string | null = null): void {
  const look = lookNow();
  const { colors } = detailsOf(look, TOPICS);
  // A topic has a dark color of its own for Night, and a mix has one for both. The marked color, clicked again, would swap it.
  if (isSameColor(colors[which], color)) return;
  recolor(mixColor(look, colors, which, color), historyKey);
}

export function resetChanges(): void {
  const look = lookNow();
  const asItCame = withoutChanges(look);
  wear(asItCame);
  if (!asItCame) wearNext(newLook(look.id, look.topic, look.topicFromTitle));
  selectPiece(null);
}

// ── The Pieces tab ──

/** Scenery stands on a banner. A single piece on a plain poster has none under it. */
export const canSwitch = (look: PosterLook | null, piece: PieceId): boolean =>
  look ? canShow(look, piece) : piece !== 'scenery';

/** For the look after the one whose last piece was taken off, which would come back with nothing on. */
function withEveryPiece(look: PosterLook): PosterLook {
  const { off, offInQuiet, onePiece } = newLook(look.id, look.topic);
  return { ...look, off, offInQuiet, onePiece };
}

/** The switch of a piece. A piece that was just switched on shows its choices. */
export function flipPiece(piece: PieceId): void {
  const look = wornLook();
  if (!canSwitch(look, piece)) return;
  const wasOn = look !== null && showsPiece(look, piece);
  const { selected } = useGlowUpStore.getState();
  const next = look ? switchPiece(look, piece) : startWithPiece(firstLook(), piece);
  wear(next);
  if (look && !next) wearNext(withEveryPiece(look));
  if (!wasOn) selectPiece(piece);
  else if (selected === piece) selectPiece(null);
}

/** The name or the color dot of a piece: opens and closes its choices, and switches on a piece that is off. */
export function openPiece(piece: PieceId): void {
  const look = wornLook();
  if (!look || !showsPiece(look, piece)) flipPiece(piece);
  else selectPiece(useGlowUpStore.getState().selected === piece ? null : piece);
}

/** `color` is `#rrggbb`, or the name of a look color, which then follows the palette. */
export function choosePieceColor(piece: PieceId, color: string, historyKey: string | null = null): void {
  recolor(paintPiece(lookNow(), piece, color), historyKey);
}

export const chooseSide = (drawingSide: PosterLook['drawingSide']): void => wear({ ...lookNow(), drawingSide });

export const chooseSize = (drawingSize: number): void => wear({ ...lookNow(), drawingSize });

export function takePieceFrom(topic: TopicId, piece: SwappablePieceId): void {
  wear(swapPiece(lookNow(), piece, topic));
}
