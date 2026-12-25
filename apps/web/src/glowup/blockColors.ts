/** Hands a look's colors to one block of the sheet. The poster's own palette stays as it is. */
import type { BlockType, Palette } from '@postr/shared';
import type { BlockColors } from './drawing/lookLayer';

/** The palette the inside of a block is drawn with. The same object without a look: a chart draws again for a new one. */
export function paletteUnder(look: BlockColors | undefined, type: BlockType, palette: Palette): Palette {
  if (!look) return palette;
  if (type === 'authors') {
    return {
      ...palette,
      primary: look.names ?? palette.primary,
      accent: look.names ?? palette.accent,
      muted: look.affiliations ?? palette.muted,
    };
  }
  if (type === 'references') return { ...palette, accent: look.headingWords ?? palette.accent };
  if (type === 'chart' || type === 'table') {
    return { ...palette, accent: look.chart ?? palette.accent, accent2: look.chart2 ?? palette.accent2 };
  }
  return palette;
}
