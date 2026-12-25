/**
 * The names of everything a Glow up is made of, and the one door through which
 * a saved look enters the app. A poster's JSON can hold anything (an older or a
 * newer app wrote it, or a person did), and the drawings end up as markup, so
 * only known ids and `#rrggbb` colors pass `readLook`.
 */
import type { LookColors, LookId, MixedColor, PieceId, PosterLook, SwappablePieceId, TopicId, VariedPieceId } from '@postr/shared';

/** In the order the panel shows them. Original, the poster without a look, comes before these. */
export const LOOK_NAMES: Readonly<Record<LookId, string>> = {
  day: 'Day',
  night: 'Night',
  closeup: 'Close-up',
  quiet: 'Quiet',
};

/** In the order the panel shows them, from the top of the poster to its foot. */
export const PIECE_NAMES: Readonly<Record<PieceId, string>> = {
  banner: 'Banner',
  scenery: 'Scenery',
  drawing: 'Drawing',
  headingLines: 'Heading lines',
  headingIcons: 'Heading icons',
  bottomBorder: 'Bottom border',
  chartColors: 'Chart colors',
};

/** Close-up has one line under the title in place of a banner. */
export const pieceName = (piece: PieceId, look: Pick<PosterLook, 'id'>): string =>
  piece === 'banner' && look.id === 'closeup' ? 'Title line' : PIECE_NAMES[piece];

export const TOPIC_NAMES: Readonly<Record<TopicId, string>> = {
  cats: 'Cats',
  ocean: 'Ocean',
  learning: 'Learning',
  space: 'Space',
  health: 'Health',
  physics: 'Physics',
  computers: 'Computers',
  brain: 'Brain',
  genes: 'Genes',
  weather: 'Weather',
  chemistry: 'Chemistry',
  penguins: 'Penguins',
  sleep: 'Sleep',
  food: 'Food',
  plants: 'Plants',
  dogs: 'Dogs',
  any: 'Any topic',
};

const idsOf = <Id extends string>(names: Readonly<Record<Id, string>>) => Object.keys(names) as Id[];
export const LOOK_IDS: readonly LookId[] = idsOf(LOOK_NAMES);
export const PIECE_IDS: readonly PieceId[] = idsOf(PIECE_NAMES);
export const TOPIC_IDS: readonly TopicId[] = idsOf(TOPIC_NAMES);
export const SWAPPABLE_PIECES: readonly SwappablePieceId[] = ['scenery', 'drawing', 'headingIcons', 'bottomBorder'];
/** In the order of PIECE_NAMES. */
export const VARIED_PIECES: readonly VariedPieceId[] = ['scenery', 'drawing', 'headingLines', 'headingIcons', 'bottomBorder'];
export const isVaried = (piece: PieceId): piece is VariedPieceId => (VARIED_PIECES as readonly PieceId[]).includes(piece);
/** Larger than any list of drawings will get; for scenery, a thousand throws of the dice for each of its recipes. */
export const LAST_VERSION = 9999;
const LOOK_COLOR_NAMES: readonly (keyof LookColors)[] = ['main', 'dark', 'night', 'bright', 'chart', 'chart2'];
/** In the order the panel shows them. */
export const MIXED_COLOR_IDS: readonly MixedColor[] = ['main', 'dark', 'chart'];

/** The three sizes a drawing can have: as large as fits, and two smaller ones. */
export const DRAWING_SIZES = [1, 0.8, 0.62] as const;

/** Quiet is Night with only its banner and heading lines, until a person switches more on. */
const OFF_IN_QUIET: readonly PieceId[] = ['scenery', 'drawing', 'headingIcons', 'bottomBorder', 'chartColors'];

/** `colorSet` while the topic's own colors are used, and once a person mixed their own. */
export const TOPIC_COLORS = 'topic';
export const OWN_COLORS = 'own';

/** A look as it comes, before a person changed anything. */
export function newLook(id: LookId, topic: TopicId, topicFromTitle = true): PosterLook {
  return {
    id,
    topic,
    topicFromTitle,
    colorSet: TOPIC_COLORS,
    colors: null,
    keptColors: [],
    off: [],
    offInQuiet: [...OFF_IN_QUIET],
    onePiece: false,
    pieceColors: {},
    bannerColors: {},
    swaps: {},
    versions: {},
    drawingSide: 'right',
    drawingSize: 1,
  };
}

/** The pieces that are switched off in the look a poster wears. */
export const piecesOff = (look: PosterLook): readonly PieceId[] => (look.id === 'quiet' ? look.offInQuiet : look.off);

/** Always in one order, so that the same pieces are the same list and add no undo step. */
export const inPieceOrder = (pieces: readonly unknown[]): PieceId[] => PIECE_IDS.filter((id) => pieces.includes(id));

/** The same for colors. */
export const inColorOrder = (colors: readonly unknown[]): MixedColor[] => MIXED_COLOR_IDS.filter((id) => colors.includes(id));

export const nearestSize = (size: number): number =>
  DRAWING_SIZES.reduce((best, option) => (Math.abs(option - size) < Math.abs(best - size) ? option : best));

/**
 * The look saved on a poster, or null for a plain one. A value this app does
 * not know takes its default, and the rest is kept.
 */
export function readLook(saved: unknown): PosterLook | null {
  if (!isRecord(saved)) return null;
  const id = oneOf(LOOK_IDS, saved.id) ?? 'day';
  const topic = oneOf(TOPIC_IDS, saved.topic) ?? 'any';
  const fresh = newLook(id, topic, saved.topicFromTitle !== false);
  const colors = readColors(saved.colors);
  return {
    ...fresh,
    colors,
    colorSet: colors && typeof saved.colorSet === 'string' && saved.colorSet !== TOPIC_COLORS ? saved.colorSet : colors ? OWN_COLORS : TOPIC_COLORS,
    keptColors: Array.isArray(saved.keptColors) ? inColorOrder(saved.keptColors) : fresh.keptColors,
    off: Array.isArray(saved.off) ? inPieceOrder(saved.off) : fresh.off,
    offInQuiet: Array.isArray(saved.offInQuiet) ? inPieceOrder(saved.offInQuiet) : fresh.offInQuiet,
    onePiece: saved.onePiece === true,
    pieceColors: entriesOf(PIECE_IDS.filter((piece) => piece !== 'banner'), saved.pieceColors, readColorChoice),
    bannerColors: entriesOf(LOOK_IDS, saved.bannerColors, readColorChoice),
    swaps: entriesOf(SWAPPABLE_PIECES, saved.swaps, (value) => oneOf(TOPIC_IDS, value)),
    versions: entriesOf(VARIED_PIECES, saved.versions, readVersion),
    drawingSide: saved.drawingSide === 'left' ? 'left' : 'right',
    drawingSize: typeof saved.drawingSize === 'number' && Number.isFinite(saved.drawingSize) ? nearestSize(saved.drawingSize) : 1,
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const oneOf = <Id extends string>(ids: readonly Id[], value: unknown): Id | undefined => ids.find((id) => id === value);

/** Lower case, so that the same color picked twice is the same value. */
export function readColor(value: unknown): string | undefined {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : undefined;
}

/** A color of its own, or the name of a look color, which follows the palette. */
const readColorChoice = (value: unknown): string | undefined => readColor(value) ?? oneOf(LOOK_COLOR_NAMES, value);

/** 0, the first drawing, is saved as a missing one, so that the same picture is the same value. */
const readVersion = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= LAST_VERSION ? value : undefined;

/** All six, or none: half a palette would mix two sets of colors. */
function readColors(value: unknown): LookColors | null {
  if (!isRecord(value)) return null;
  const [main, dark, night, bright, chart, chart2] = LOOK_COLOR_NAMES.map((name) => readColor(value[name]));
  return main && dark && night && bright && chart && chart2 ? { main, dark, night, bright, chart, chart2 } : null;
}

/** The known keys of a saved record, each with a value that `read` accepts. */
function entriesOf<Key extends string, Value>(
  keys: readonly Key[], saved: unknown, read: (value: unknown) => Value | undefined,
): Partial<Record<Key, Value>> {
  if (!isRecord(saved)) return {};
  const result: Partial<Record<Key, Value>> = {};
  for (const key of keys) {
    const value = read(saved[key]);
    if (value !== undefined) result[key] = value;
  }
  return result;
}
