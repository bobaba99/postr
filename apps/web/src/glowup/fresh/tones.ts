/**
 * The tones that "New colors" mixes from, by lightness, strength and hue
 * (drawing/oklch.ts). They hold what belongs to a designer's eye: which dark
 * tone suits which banner. scripts/glow-up-colors.mjs draws them on posters.
 */
import type { Oklch } from '../drawing/oklch';

export type Dark = 'navy' | 'midnight' | 'indigo' | 'violet' | 'plum' | 'wine' | 'cocoa' | 'forest' | 'pine';

/** Near-black tones for words, and for the banner of Night. */
export const DARKS: Readonly<Record<Dark, Oklch>> = {
  navy: [0.27, 0.07, 255],
  midnight: [0.25, 0.035, 270],
  indigo: [0.27, 0.105, 278],
  violet: [0.27, 0.1, 296],
  plum: [0.26, 0.08, 332],
  wine: [0.27, 0.085, 8],
  cocoa: [0.27, 0.045, 45],
  forest: [0.29, 0.055, 150],
  pine: [0.28, 0.045, 175],
};

/** Light tones for the banner of Day, each with the dark ones that suit it. */
export const MAINS: readonly { name: string; tone: Oklch; darks: readonly Dark[] }[] = [
  { name: 'Coral', tone: [0.77, 0.125, 30], darks: ['navy', 'indigo', 'plum', 'wine', 'midnight'] },
  { name: 'Peach', tone: [0.83, 0.095, 52], darks: ['navy', 'plum', 'wine', 'pine', 'violet'] },
  { name: 'Apricot', tone: [0.81, 0.13, 68], darks: ['navy', 'pine', 'wine', 'cocoa'] },
  { name: 'Honey', tone: [0.85, 0.14, 84], darks: ['navy', 'indigo', 'violet', 'pine', 'cocoa'] },
  { name: 'Sand', tone: [0.87, 0.05, 78], darks: ['navy', 'pine', 'wine', 'forest', 'cocoa'] },
  { name: 'Pistachio', tone: [0.84, 0.12, 122], darks: ['pine', 'forest', 'navy', 'indigo'] },
  { name: 'Leaf', tone: [0.8, 0.13, 142], darks: ['forest', 'pine', 'navy', 'midnight'] },
  { name: 'Mint', tone: [0.84, 0.1, 165], darks: ['navy', 'pine', 'plum', 'violet', 'midnight'] },
  { name: 'Aqua', tone: [0.82, 0.09, 195], darks: ['navy', 'midnight', 'indigo', 'pine', 'plum'] },
  { name: 'Sky', tone: [0.82, 0.09, 232], darks: ['navy', 'midnight', 'violet', 'wine', 'cocoa'] },
  { name: 'Periwinkle', tone: [0.79, 0.11, 275], darks: ['indigo', 'navy', 'violet', 'plum'] },
  { name: 'Lavender', tone: [0.8, 0.105, 300], darks: ['violet', 'plum', 'indigo', 'midnight', 'pine'] },
  { name: 'Orchid', tone: [0.8, 0.12, 325], darks: ['plum', 'violet', 'indigo', 'wine'] },
  { name: 'Rose', tone: [0.81, 0.11, 0], darks: ['wine', 'plum', 'navy', 'pine', 'violet'] },
];

/** Strong tones for small details in the drawings; deepened, the second color of charts. */
export const ACCENTS: readonly Oklch[] = [
  [0.66, 0.19, 28], // coral red
  [0.73, 0.17, 50], // tangerine
  [0.63, 0.2, 5], // raspberry
  [0.67, 0.19, 345], // magenta
  [0.62, 0.19, 298], // violet
  [0.63, 0.16, 250], // azure
  [0.68, 0.11, 190], // teal
  [0.68, 0.15, 155], // emerald
];

/** Deep tones for the first color of charts. */
export const CHARTS: readonly { name: string; tone: Oklch }[] = [
  { name: 'Blue', tone: [0.47, 0.155, 256] },
  { name: 'Indigo', tone: [0.46, 0.17, 274] },
  { name: 'Purple', tone: [0.46, 0.17, 297] },
  { name: 'Berry', tone: [0.45, 0.15, 355] },
  { name: 'Teal', tone: [0.47, 0.085, 200] },
  { name: 'Green', tone: [0.47, 0.105, 155] },
];
