/** The sets of colors a look can wear: its topic's own, and Postr's palettes made into look colors. */
import type { LookColors, Palette, PosterLook, TopicId } from '@postr/shared';
import { PALETTES } from '@/poster/constants';
import { lookColorsOf } from '../colorSets';
import { paperColors } from '../drawing/scheme';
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

/** What the look wears now, in words. */
export function colorSetName({ colorSet, topic }: PosterLook): string {
  if (colorSet === TOPIC_COLORS) return topicSetName(topic);
  return colorSet === OWN_COLORS ? 'Your own mix' : `${colorSet} colors`;
}

/** The colors that tell the editor's Style tab which palette a poster has. */
const TELLING = ['bg', 'primary', 'accent', 'accent2', 'muted'] as const;

const isSamePalette = (a: Palette, b: Palette): boolean => TELLING.every((color) => a[color] === b[color]);
