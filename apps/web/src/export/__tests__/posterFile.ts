/**
 * The PowerPoint file of a made-up poster for the tests, plain or with a Glow up. The look and what the sheet shows are
 * made by hand, so that every color and every place in the file is known.
 */
import type { HeadingStyle, Palette, PieceId, PosterDoc } from '@postr/shared';
import type { LookOnPaper } from '@/glowup/dress';
import { newLook } from '@/glowup/look';
import type { PlacesOnSheet } from '../pptx/placesOnSheet';
import { exportPosterPptx } from '../pptx/writer';
import { TINY_PNG_BYTES, makeFixtureDoc } from './fixtures';
import { objectsOf } from './slideObjects';

export const PALETTE: Palette = {
  bg: '#ffffff', primary: '#1a1a26', accent: '#7c6aed', accent2: '#4a6cf7', muted: '#6b7280', headerBg: '#f3f4f6', headerFg: '#1a1a26',
};
export const COLORS: LookOnPaper['colors'] = {
  banner: '#1f3a5f', title: '#ffffff', names: '#ffeecc', affiliations: '#cceeff', headingWords: '#225588', headingLine: '#dd8833',
};

const piece = (id: PieceId, [x, y, width, height]: number[], color: string) =>
  `<g data-piece="${id}" data-part="made-up"><rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${color}"/></g>`;

/** A rectangle for each piece, in tenths of an inch. */
export const LOOK: LookOnPaper = {
  look: newLook('day', 'cats'),
  markup: [
    piece('banner', [0, 0, 480, 75], '#1f3a5f'),
    piece('headingLines', [20, 92, 150, 2], '#dd8833'),
    piece('headingIcons', [90, 82, 8, 8], '#dd8833'),
    piece('bottomBorder', [10, 350, 440, 5], '#225588'),
  ].join(''),
  colors: COLORS,
};

/** Every test that holds for all posters runs on both. */
export const BOTH = [['a plain poster', null], ['a poster with a look', LOOK]] as const;

/** The heading "Methods" stands at 20, 80, is 150 wide, saved as 12 tall and drawn 19 tall, with its words 11.5 in. */
export const PLACES: PlacesOnSheet = { titleOverflow: 0, heights: { head1: 19 }, wordsBesideNumber: { head1: 11.5 }, wordsWidth: {}, figures: {} };

export const fileOf = async (look: LookOnPaper | null = null, changes: Partial<PosterDoc> = {}, places: PlacesOnSheet | null = PLACES) =>
  exportPosterPptx(makeFixtureDoc({ palette: PALETTE, ...changes }), { fetcher: async () => TINY_PNG_BYTES, look, places, attribution: { paidPlan: true } });

/** Everything on the poster's slide, the bottom one first. */
export const slideOf = async (...args: Parameters<typeof fileOf>) => objectsOf((await fileOf(...args)).bytes);

export const saysInstead = (id: string, content: string) => makeFixtureDoc().blocks.map((block) => (block.id === id ? { ...block, content } : block));
export const headingsWith = (border: HeadingStyle['border'], fill = false): Partial<PosterDoc> => ({ headingStyle: { border, fill, align: 'left' } });
