/**
 * Every change a person can make to a look, as a function from the look before
 * to the look after. `null` is Original: the plain poster. Nothing here knows
 * the panel, the poster or undo.
 */
import type { LookColors, LookId, PieceId, PosterLook, SwappablePieceId, TopicId } from '@postr/shared';
import type { MixedColor } from './colorSets';
import { OWN_COLORS, PIECE_IDS, inPieceOrder, newLook, piecesOff } from './look';
import { canShow, showsPiece } from './lookDetails';

/** All pieces of a look again, after a single one stood by itself. */
function withAllPieces(look: PosterLook): PosterLook {
  const { off, offInQuiet } = newLook(look.id, look.topic);
  return look.onePiece ? { ...look, off, offInQuiet, onePiece: false } : look;
}

/** Another look with the same topic, colors and pieces. */
export const pickLook = (look: PosterLook, id: LookId): PosterLook => ({ ...withAllPieces(look), id });

/** What comes back when a look is picked again after Original. */
export const toRemember = withAllPieces;

/** Pieces taken from other topics are for the old topic's drawing, so a new topic starts without them. */
export const pickTopic = (look: PosterLook, topic: TopicId, topicFromTitle: boolean): PosterLook =>
  ({ ...look, topic, topicFromTitle, swaps: {} });

/** The look with the topic it has now: the title's, as long as nobody picked another. */
export const followTitle = (look: PosterLook, titleTopic: TopicId): PosterLook =>
  look.topicFromTitle && look.topic !== titleTopic ? { ...look, topic: titleTopic } : look;

const withPiecesOff = (look: PosterLook, off: readonly PieceId[]): PosterLook =>
  look.id === 'quiet' ? { ...look, offInQuiet: inPieceOrder(off) } : { ...look, off: inPieceOrder(off) };

/** Switches a piece of a dressed poster on or off. Without its last piece, the poster is Original. */
export function switchPiece(look: PosterLook, piece: PieceId): PosterLook | null {
  if (!canShow(look, piece)) return look;
  const off = piecesOff(look);
  const next = withPiecesOff(look, off.includes(piece) ? off.filter((id) => id !== piece) : [...off, piece]);
  return PIECE_IDS.some((id) => showsPiece(next, id)) ? next : null;
}

/** Switches one piece on by itself on a plain poster, in the colors of the look worn last. */
export function startWithPiece(remembered: PosterLook, piece: PieceId): PosterLook {
  const id = remembered.id === 'closeup' && piece === 'scenery' ? 'day' : remembered.id;
  const others = PIECE_IDS.filter((other) => other !== piece);
  return { ...remembered, id, off: others, offInQuiet: others, onePiece: true };
}

/** `color` is `#rrggbb`, or the name of a look color. */
export function paintPiece(look: PosterLook, piece: PieceId, color: string): PosterLook {
  if (piece === 'banner') return { ...look, bannerColors: { ...look.bannerColors, [look.id]: color } };
  return { ...look, pieceColors: { ...look.pieceColors, [piece]: color } };
}

/** A whole palette, for every piece but the drawing, which keeps its natural colors. `colors: null` = the topic's own. */
export const pickColorSet = (look: PosterLook, colorSet: string, colors: LookColors | null): PosterLook =>
  ({ ...look, colorSet, colors, pieceColors: {}, bannerColors: {} });

/** The pieces that wear a mixed color: setting it takes their own colors off, or the change would not show. */
const WORN_BY: Readonly<Record<MixedColor, readonly Exclude<PieceId, 'banner'>[]>> = {
  main: ['scenery', 'headingLines', 'headingIcons', 'bottomBorder'],
  dark: ['headingIcons'],
  chart: ['chartColors'],
};

/** Changes one color of the mix. `current` holds the colors in use now. */
export function mixColor(look: PosterLook, current: LookColors, which: MixedColor, color: string): PosterLook {
  const colors = { ...current, [which]: color, ...(which === 'dark' ? { night: color } : {}) };
  const pieceColors = { ...look.pieceColors };
  for (const piece of WORN_BY[which]) delete pieceColors[piece];
  return { ...look, colorSet: OWN_COLORS, colors, pieceColors, bannerColors: which === 'chart' ? look.bannerColors : {} };
}

/** Takes one piece from another topic; from the poster's own topic, the swap is gone. */
export function swapPiece(look: PosterLook, piece: SwappablePieceId, topic: TopicId): PosterLook {
  const swaps = { ...look.swaps, [piece]: topic };
  if (topic === look.topic) delete swaps[piece];
  return { ...look, swaps };
}

/** Look and topic stay; colors, switches, swaps, side and size are as they came. */
export const withoutChanges = (look: PosterLook): PosterLook | null =>
  look.onePiece ? null : newLook(look.id, look.topic, look.topicFromTitle);

/** A look to keep: its colors are written out, so it looks the same on a poster with another topic or palette. */
export const toKeep = (look: PosterLook, colors: LookColors): PosterLook => ({ ...look, colorSet: OWN_COLORS, colors });

/** A kept look on this poster, with this poster's topic. */
export const wearKept = (kept: PosterLook, { topic, topicFromTitle }: PosterLook): PosterLook => ({ ...kept, topic, topicFromTitle });
