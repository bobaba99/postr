/**
 * Every change a person can make to a look, as a function from the look before
 * to the look after. `null` is Original: the plain poster. Nothing here knows
 * the panel, the poster or undo.
 */
import type { LookColors, LookId, MixedColor, PieceId, PosterLook, SwappablePieceId, TopicId, VariedPieceId } from '@postr/shared';
import { secondBeside } from './drawing/chartPair';
import type { MadeSet } from './fresh/colors';
import { LOOK_IDS, OWN_COLORS, PIECE_IDS, inColorOrder, inPieceOrder, newLook, piecesOff } from './look';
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

/** A poster in its topic's own colors gets those of the new topic. A lock was closed on another color, so it opens. */
const withTopic = (look: PosterLook, topic: TopicId): PosterLook =>
  look.colors || look.topic === topic ? { ...look, topic } : { ...look, topic, keptColors: [] };

/** Pieces taken from other topics are for the old topic's drawing, so a new topic starts without them. */
export const pickTopic = (look: PosterLook, topic: TopicId, topicFromTitle: boolean): PosterLook =>
  ({ ...withTopic(look, topic), topicFromTitle, swaps: {} });

/** The look with the topic it has now: the title's, as long as nobody picked another. */
export const followTitle = (look: PosterLook, titleTopic: TopicId): PosterLook =>
  look.topicFromTitle && look.topic !== titleTopic ? withTopic(look, titleTopic) : look;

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

/** A whole set of colors, for every piece but the drawing, which keeps its natural colors. `colors: null` = the topic's own. */
export const pickColorSet = (look: PosterLook, colorSet: string, colors: LookColors | null): PosterLook =>
  ({ ...look, colorSet, colors, keptColors: [], pieceColors: {}, bannerColors: {} });

/** A set that was made around the colors somebody picked: those of single pieces stay too. */
export function wearMade(look: PosterLook, { name, colors }: MadeSet): PosterLook {
  const pieceColors = { ...look.pieceColors };
  // The lock holds the color that the charts wear, and the set has it now. "Main color" for the charts would change with the set.
  if (look.keptColors.includes('chart')) delete pieceColors.chartColors;
  return { ...look, colorSet: name, colors, pieceColors };
}

/** Keeps one of the three colors when new ones are made, or lets it go again. */
export function switchKept(look: PosterLook, which: MixedColor): PosterLook {
  const { keptColors } = look;
  return { ...look, keptColors: inColorOrder(keptColors.includes(which) ? keptColors.filter((id) => id !== which) : [...keptColors, which]) };
}

/** The pieces that wear a mixed color: setting it takes their own colors off, or the change would not show. */
const WORN_BY: Readonly<Record<MixedColor, readonly Exclude<PieceId, 'banner'>[]>> = {
  main: ['scenery', 'headingLines', 'headingIcons', 'bottomBorder'],
  dark: ['headingIcons'],
  chart: ['chartColors'],
};
const BANNER_WEARS: Readonly<Record<LookId, MixedColor>> = { day: 'main', night: 'dark', closeup: 'dark', quiet: 'dark' };

/** Changes one color of the mix, which "New colors" keeps from then on. `current` holds the colors in use now. */
export function mixColor(look: PosterLook, current: LookColors, which: MixedColor, color: string): PosterLook {
  const goesWithIt = which === 'dark' ? { night: color } : which === 'chart' ? { chart2: secondBeside(color, current) } : {};
  const colors = { ...current, [which]: color, ...goesWithIt };
  const pieceColors = { ...look.pieceColors };
  for (const piece of WORN_BY[which]) delete pieceColors[piece];
  const bannerColors = { ...look.bannerColors };
  for (const id of LOOK_IDS) if (BANNER_WEARS[id] === which) delete bannerColors[id];
  return { ...look, colorSet: OWN_COLORS, colors, keptColors: inColorOrder([...look.keptColors, which]), pieceColors, bannerColors };
}

/** Takes one piece from another topic; from the poster's own topic, the swap is gone. */
export function swapPiece(look: PosterLook, piece: SwappablePieceId, topic: TopicId): PosterLook {
  const swaps = { ...look.swaps, [piece]: topic };
  if (topic === look.topic) delete swaps[piece];
  return { ...look, swaps };
}

/** Shows another drawing of a piece: its place in the list of drawings, or for scenery its recipe and throw (drawing/versions.ts). */
export function pickVersion(look: PosterLook, piece: VariedPieceId, version: number): PosterLook {
  const versions = { ...look.versions, [piece]: version };
  if (!version) delete versions[piece];
  return { ...look, versions };
}

/** Look and topic stay; colors, drawings, switches, swaps, side and size are as they came. */
export const withoutChanges = (look: PosterLook): PosterLook | null =>
  look.onePiece ? null : newLook(look.id, look.topic, look.topicFromTitle);

/** A look to keep: its colors are written out, so it looks the same on a poster with another topic or palette. A topic's own set becomes a mix, and any other set keeps its name. */
export const toKeep = (look: PosterLook, colors: LookColors): PosterLook => ({ ...look, colorSet: look.colors ? look.colorSet : OWN_COLORS, colors });

/** A kept look on this poster, with this poster's topic. */
export const wearKept = (kept: PosterLook, { topic, topicFromTitle }: PosterLook): PosterLook => ({ ...kept, topic, topicFromTitle });
