/** A small made-up poster: the pictures of single drawings are cut from it, so they look alike beside each other whatever poster is open. */
import type { PieceId, PosterLook, VariedPieceId } from '@postr/shared';
import { drawLook } from '../drawing/lookLayer';
import type { DrawnLook } from '../drawing/lookLayer';
import type { BlockBox, Sheet } from '../drawing/placement';
import type { Box } from '../drawing/types';
import { PIECE_IDS, piecesOff } from '../look';
import { pickVersion } from '../lookChanges';
import { TOPICS } from '../topics';

const SHEET: Sheet = { width: 480, height: 360 };

/** The words of its one heading, which the pictures of heading lines show as a bar. */
export const HEADING_WORDS: Box = [20, 150, 46, 160];

const BLOCKS: readonly BlockBox[] = [
  { id: 'title', type: 'title', x: 200, y: 80, w: 80, h: 18, lines: [[215, 84, 265, 96]], underline: null },
  { id: 'heading', type: 'heading', x: 20, y: 150, w: 56, h: 14, lines: [HEADING_WORDS], underline: [20, 163, 76, 163.4] },
];

/** One drawing of a piece in the look's colors, alone on the sample but for the banner it stands on. */
export function drawSample(look: PosterLook, piece: VariedPieceId, version: number, paper: string, clipId: string): DrawnLook {
  const hasBanner = !piecesOff(look).includes('banner');
  const off: PieceId[] = PIECE_IDS.filter((other) => other !== piece && !(other === 'banner' && hasBanner));
  const alone = pickVersion({ ...look, off, offInQuiet: off, drawingSide: 'right', drawingSize: 1 }, piece, version);
  return drawLook({ look: alone, topics: TOPICS, blocks: BLOCKS, sheet: SHEET, paper, logoId: 'none', clipId });
}

/** The part of the sample that shows the piece. Subjects are cut off at the line they stand on, just under the banner. */
export function windowOn(piece: VariedPieceId, { pieces }: DrawnLook): Box {
  const [left, top, right, bottom] = pieces[piece]?.[0] ?? [0, 0, SHEET.width, SHEET.height];
  if (piece === 'scenery') return [0, bottom - 62, 150, bottom];
  if (piece === 'bottomBorder') return [right - 86, bottom - 22, right + 4, bottom + 4];
  if (piece === 'headingLines') return [16, 146, 80, 172];
  if (piece === 'headingIcons') return [left - 2, top - 2, right + 2, bottom + 2];
  const size = Math.max(right - left, bottom - top) + 6;
  const from = Math.min((left + right - size) / 2, SHEET.width - size);
  return [from, bottom - size, from + size, bottom];
}
