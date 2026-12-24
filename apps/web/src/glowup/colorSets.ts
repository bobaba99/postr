/** Postr's palettes as look colors, and the swatches a person mixes their own colors from. */
import type { LookColors, Palette } from '@postr/shared';
import { WHITE, contrast, mix } from './drawing/colors';

const BLACK = '#000000';
const STEP = 0.04;

/** `color` moved toward black or white, step by step, until `isFine` accepts it. */
function toward(color: string, end: string, isFine: (candidate: string) => boolean): string {
  let result = color;
  for (let share = 0; !isFine(result) && share < 1; ) {
    share += STEP;
    result = mix(color, end, share);
  }
  return result;
}

/**
 * The look colors that belong to a palette. A banner takes a paler accent than a
 * chart line does, so each color is moved until words (11 and 7 to 1), small
 * details (3 to 1) and chart lines (4.5 to 1) read well.
 */
export function lookColorsOf(palette: Pick<Palette, 'primary' | 'accent' | 'accent2'>): LookColors {
  const accent = palette.accent.toLowerCase();
  const accent2 = palette.accent2.toLowerCase();
  const dark = toward(palette.primary.toLowerCase(), BLACK, (color) => contrast(color, WHITE) >= 11);
  return {
    main: toward(accent, WHITE, (color) => contrast(color, dark) >= 7),
    dark,
    night: dark,
    bright: toward(accent2, WHITE, (color) => contrast(color, dark) >= 3),
    chart: toward(accent, BLACK, (color) => contrast(color, WHITE) >= 4.5),
    chart2: accent2,
  };
}

/** The three colors people set for a whole look; the others follow from the palette. */
export type MixedColor = 'main' | 'dark' | 'chart';

export interface Swatch {
  name: string;
  color: string;
}

const swatches = (entries: Record<string, string>): readonly Swatch[] =>
  Object.entries(entries).map(([name, color]) => ({ name, color: color.toLowerCase() }));

export const MIXED_COLORS: Readonly<Record<MixedColor, { name: string; swatches: readonly Swatch[] }>> = {
  main: {
    name: 'Main',
    swatches: swatches({
      Orange: '#F7A440', Gold: '#F2C14E', Green: '#9BD0A0', Mint: '#8FD0C1', Blue: '#9CC4EC', Lavender: '#C3B4F0', Pink: '#F3B6C8',
    }),
  },
  dark: {
    name: 'Dark',
    swatches: swatches({
      Midnight: '#1B2638', Navy: '#0B2A4A', Pine: '#143A36', Wine: '#4A1230', Brown: '#3A2413', Graphite: '#23262E', Violet: '#3B1C6B',
    }),
  },
  chart: {
    name: 'Charts',
    swatches: swatches({
      Teal: '#1F6F78', Blue: '#1F5C99', Green: '#2F7D5B', Rose: '#A61E4D', Purple: '#5B45C9', Amber: '#9A4B12', Slate: '#33415C',
    }),
  },
};
