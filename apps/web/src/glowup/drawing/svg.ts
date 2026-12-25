/** Small pieces of SVG that every drawing uses. Lengths are poster units: 1 unit = 1/10 inch on paper. */

/** One decimal: 1/100 inch, for where a piece stands. */
export const round1 = (value: number): number => Math.round(value * 10) / 10;

/** Two decimals: 1/1000 inch, finer than any printer. */
export const round2 = (value: number): number => Math.round(value * 100) / 100;

export const filled = (path: string, color: string): string => `<path d="${path}" fill="${color}"/>`;

export const stroked = (path: string, color: string, width: number, cap: 'round' | 'butt' = 'round'): string =>
  `<path d="${path}" fill="none" stroke="${color}" stroke-width="${round2(width)}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
