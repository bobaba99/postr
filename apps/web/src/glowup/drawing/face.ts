/**
 * The face every subject shares: round white eyes with a large dark pupil
 * turned toward the title, one glint on the light side, and a small smile.
 * Glasses, a screen or a head seen from the side may shape the white of the
 * eye; pupil and glint stay the same. Only the cat has eyes of its own.
 */
import { WHITE } from './colors';
import { round2 } from './svg';

export interface EyeColors {
  pupil: string;
  white?: string;
  /** The shaded lower right of the white; left out on small eyes. */
  shade?: string | null;
}

/** One eye. (x, y) = the middle of the pupil's track; the white runs from y - 0.54 to y + 0.31 widths. */
export function eye(x: number, y: number, width: number, { pupil, white = WHITE, shade = null }: EyeColors): string {
  const drawnWidth = 12.8;
  const place = `translate(${round2(x)} ${round2(y)}) scale(${round2(width / drawnWidth)})`;
  const shaded = shade ? `<path d="M6.4-2.8C7.1 6.1-7.1 6.1-6.4-2.8C-5.6 3.9 3.9 4.3 6.4-2.8Z" fill="${shade}"/>` : '';
  return (
    `<g data-flat="1" transform="${place}"><path d="M-6.4-2.8C-5.8-8.2 5.8-8.2 6.4-2.8C7.1 6.1-7.1 6.1-6.4-2.8Z" fill="${white}"/>${shaded}` +
    `<circle cx="-1.8" cy="-.9" r="3.5" fill="${pupil}"/><circle cx="-2.95" cy="-2.2" r="1.15" fill="${WHITE}"/></g>`
  );
}

/** Both eyes, with `gap` between their middles: 1.3 to 1.6 widths. */
export const eyes = (x: number, y: number, width: number, gap: number, colors: EyeColors): string =>
  eye(x - gap / 2, y, width, colors) + eye(x + gap / 2, y, width, colors);

export const smile = (x: number, y: number, width: number, color: string): string =>
  `<path d="M${round2(x - width / 2)} ${round2(y)}Q${round2(x)} ${round2(y + width * 0.34)} ${round2(x + width / 2)} ${round2(y)}" fill="none" stroke="${color}" stroke-width="${round2(width * 0.21)}" stroke-linecap="round"/>`;
