/** The sets of colors a look can wear: its topic's own, Postr's palettes made into look colors, and those that were made for this poster. */
import type { LookColors, Palette, PosterLook, TopicId } from '@postr/shared';
import { PALETTES } from '@/poster/constants';
import { lookColorsOf } from '../colorSets';
import { paperColors } from '../drawing/scheme';
import type { MadeSet } from '../fresh/colors';
import { OWN_COLORS, TOPIC_COLORS, TOPIC_NAMES } from '../look';
import { TOPICS } from '../topics';

export interface ColorSet {
  /** What the look saves as its `colorSet`. */
  id: string;
  name: string;
  /** Null for the topic's own colors, which follow the topic. */
  colors: LookColors | null;
  /** The same colors as they come out on paper. */
  onPaper: LookColors;
}

const PALETTE_SETS = PALETTES.map((palette) => {
  const colors = lookColorsOf(palette);
  return { palette, set: { id: palette.name, name: palette.name, colors, onPaper: paperColors(colors) } };
});

const topicSetName = (topic: TopicId) => `${TOPIC_NAMES[topic]} colors`;

/** The topic's own first. The palette the poster has now says so. */
export function colorSetsFor(topic: TopicId, postersOwn: Palette | undefined): readonly ColorSet[] {
  const topicSet = { id: TOPIC_COLORS, name: topicSetName(topic), colors: null, onPaper: paperColors(TOPICS[topic].colors) };
  const others = PALETTE_SETS.map(({ palette, set }) =>
    postersOwn && isSamePalette(palette, postersOwn) ? { ...set, name: `${set.name} (your poster now)` } : set,
  );
  return [topicSet, ...others];
}

const isPalette = (colorSet: string): boolean => PALETTES.some(({ name }) => name === colorSet);

/** What the look wears now, in words. */
export function colorSetName({ colorSet, topic }: Pick<PosterLook, 'colorSet' | 'topic'>): string {
  if (colorSet === TOPIC_COLORS) return topicSetName(topic);
  if (colorSet === OWN_COLORS) return 'Your own mix';
  return isPalette(colorSet) ? `${colorSet} colors` : colorSet;
}

const MOST_MADE = 5; // beside the topic's own, Postr's eight palettes and a person's own mix: three rows

/** The sets made for this poster, with the one it wears now in its place: a mix changes, and a poster that is opened again brings one along. */
export function madeSetsNow({ colorSet, colors, pieceColors, bannerColors, keptColors }: PosterLook, made: readonly MadeSet[]): readonly MadeSet[] {
  if (!colors || isPalette(colorSet)) return made;
  const worn = { name: colorSet, colors, byHand: { pieceColors, bannerColors, keptColors } };
  if (made.some(({ name }) => name === colorSet)) return made.map((set) => (set.name === colorSet ? worn : set));
  const sets = [...made, worn];
  const last = sets.filter(({ name }) => name !== OWN_COLORS).slice(-MOST_MADE);
  return sets.filter((set) => set.name === OWN_COLORS || last.includes(set));
}

/** The same, to click. */
export const madeSetsFor = (look: PosterLook, made: readonly MadeSet[]): readonly ColorSet[] =>
  madeSetsNow(look, made).map(({ name, colors }) => ({
    id: name, name: colorSetName({ colorSet: name, topic: look.topic }), colors, onPaper: paperColors(colors),
  }));

/** The colors that tell the editor's Style tab which palette a poster has. */
const TELLING = ['bg', 'primary', 'accent', 'accent2', 'muted'] as const;

const isSamePalette = (a: Palette, b: Palette): boolean => TELLING.every((color) => a[color] === b[color]);
