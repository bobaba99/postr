/** Where the drawing stands on the sheet, and whether it can stand on the other side too. Lengths are units. */
import type { PosterLook } from '@postr/shared';
import { ACK_BLOCK_ID } from '@/export/ackBlock';
import { WHITE } from '../drawing/colors';
import { drawLook } from '../drawing/lookLayer';
import type { DrawnLook } from '../drawing/lookLayer';
import type { Box } from '../drawing/types';
import { CLIP_ID, useGlowUpStore } from '../glowUpStore';
import type { MeasuredSheet } from '../measure';
import { TOPICS } from '../topics';

type SheetSide = PosterLook['drawingSide'];
export const SIDES: readonly SheetSide[] = ['left', 'right'];

/** Read from the store each time, because a new side or size draws the drawing somewhere else at once. */
export const placeNow = (): Box | undefined => useGlowUpStore.getState().drawn?.pieces.drawing?.[0];

export const middleOf = ([left, , right]: Box): number => (left + right) / 2;

export const isOnRight = (place: Box, sheetWidth: number): boolean => middleOf(place) > sheetWidth / 2;

/** Draws a look for the sheet to find something out about it. That takes about 5 milliseconds. */
export const tryOn = (measured: MeasuredSheet, look: PosterLook): DrawnLook =>
  drawLook({ ...measured, look, topics: TOPICS, paper: WHITE, logoId: ACK_BLOCK_ID, clipId: CLIP_ID });

/** Where the look puts its drawing on the sheet. */
const placeOn = (measured: MeasuredSheet, look: PosterLook): Box | undefined => tryOn(measured, look).pieces.drawing?.[0];

export const hasRoomForDrawing = (measured: MeasuredSheet, look: PosterLook): boolean => placeOn(measured, look) !== undefined;

/**
 * The sides of the sheet where the words leave room for the drawing. With one of them alone it has the same place
 * whatever side the look names.
 */
export function sidesWithRoom(measured: MeasuredSheet, look: PosterLook): readonly SheetSide[] {
  const [left, right] = SIDES.map((drawingSide) => placeOn(measured, { ...look, drawingSide }));
  if (!left || !right) return [];
  if (left[0] !== right[0]) return SIDES;
  return [isOnRight(right, measured.sheet.width) ? 'right' : 'left'];
}
