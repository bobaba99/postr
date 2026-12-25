/** Color arithmetic for Glow up: mixing, contrast, and shades that keep their own hue. Every color is `#rrggbb`. */

export const WHITE = '#ffffff';
const BLACK = '#000000';

/** The contrast ordinary text needs to be easy to read (WCAG AA). */
export const READABLE = 4.5;

export type Rgb = [red: number, green: number, blue: number];
export type Hsl = [hue: number, saturation: number, lightness: number];

export function rgbOf(color: string): Rgb {
  const channel = (start: number) => parseInt(color.slice(start, start + 2), 16);
  return [channel(1), channel(3), channel(5)];
}

function hexOf(channels: Rgb): string {
  return `#${channels.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`;
}

/** The color `share` of the way from `a` to `b`. */
export function mix(a: string, b: string, share: number): string {
  const [from, to] = [rgbOf(a), rgbOf(b)];
  const at = (i: 0 | 1 | 2) => from[i] + (to[i] - from[i]) * share;
  return hexOf([at(0), at(1), at(2)]);
}

export function hslOf(color: string): Hsl {
  const [r, g, b] = rgbOf(color).map((value) => value / 255) as Rgb;
  const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)];
  const lightness = (most + least) / 2;
  const spread = most - least;
  if (!spread) return [0, 0, lightness];
  const sector = most === r ? ((g - b) / spread + 6) % 6 : most === g ? (b - r) / spread + 2 : (r - g) / spread + 4;
  return [60 * sector, spread / (1 - Math.abs(2 * lightness - 1)), lightness];
}

export function fromHsl([hue, saturation, lightness]: Hsl): string {
  const spread = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const sector = (((hue % 360) + 360) % 360) / 60;
  const second = spread * (1 - Math.abs((sector % 2) - 1));
  const base = lightness - spread / 2;
  const bySector: Rgb[] = [
    [spread, second, 0],
    [second, spread, 0],
    [0, spread, second],
    [0, second, spread],
    [second, 0, spread],
    [spread, 0, second],
  ];
  const [r, g, b] = bySector[Math.floor(sector) % 6]!;
  const channel = (value: number) => Math.max(0, Math.min(1, value + base)) * 255;
  return hexOf([channel(r), channel(g), channel(b)]);
}

/** The same color, lighter by `amount`. It keeps its hue, so a dark banner never turns brown. */
export function lift(color: string, amount: number): string {
  const [hue, saturation, lightness] = hslOf(color);
  return fromHsl([hue, saturation * 0.9, Math.min(1, lightness + amount)]);
}

const COOL_HUE = 262; // violet: shade on paper leans toward it, light leans toward yellow

/** Light warms and shade cools: turns the hue up to `degrees` toward `toward` and changes the lightness by `lighter`. */
export function turn(color: string, degrees: number, lighter: number, toward = COOL_HUE): string {
  const [hue, saturation, lightness] = hslOf(color);
  const gap = ((toward - hue + 540) % 360) - 180;
  const turned = hue + Math.sign(gap) * Math.min(Math.abs(gap), degrees);
  return fromHsl([turned, saturation, Math.max(0.03, Math.min(0.97, lightness + lighter))]);
}

/** Relative luminance, 0 for black to 1 for white (WCAG 2). */
export function luminance(color: string): number {
  const linear = (value: number) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = rgbOf(color).map((value) => linear(value / 255)) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contrast between two colors, 1 to 21 (WCAG 2). */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const clearerOn = (ground: string, a: string, b: string) => (contrast(a, ground) >= contrast(b, ground) ? a : b);

/** Words on a banner of any color: the look's dark or white, whichever reads better; black or white where neither is readable. */
export function wordsOn(ground: string, dark: string): string {
  const best = clearerOn(ground, dark, WHITE);
  return contrast(best, ground) >= READABLE ? best : clearerOn(ground, BLACK, WHITE);
}

/** Darkens a color until it stands out from white paper by at least `least`. */
export function darkEnough(color: string, least: number): string {
  let share = 0;
  let result = color;
  while (contrast(result, WHITE) < least && share < 1) {
    share += 0.04;
    result = mix(color, BLACK, share);
  }
  return result;
}

/** A line on white paper that people can see: a pale color is deepened just enough. */
export function visibleOnPaper(color: string, least = 1.75): string {
  let result = color;
  for (let step = 0; contrast(result, WHITE) < least && step < 60; step += 1) result = turn(result, 1, -0.012);
  return result;
}

/** Two colors so alike in hue and lightness that one would vanish on the other. */
export function alike(a: string, b: string, degrees = 24): boolean {
  const [first, second] = [hslOf(a), hslOf(b)];
  const apart = Math.abs(first[0] - second[0]);
  return first[1] > 0.4 && Math.min(apart, 360 - apart) < degrees && Math.abs(first[2] - second[2]) < 0.2;
}

/** The lit and the shaded tone of a color; null where that side has no room left. */
export type Shading = [lit: string | null, shaded: string | null];

const SUNLIGHT_HUE = 48; // yellow

/** How shapes are shaded beside a look's colors: near-black gets a lit edge only, near-white a shaded one only. */
export function shadingFor(colors: { main: string; dark: string }): (fill: string) => Shading {
  return (fill) => {
    if (luminance(fill) < 0.07) return [mix(fill, colors.main, 0.36), null];
    if (hslOf(fill)[2] > 0.93) return [null, mix(fill, colors.dark, 0.15)];
    return [turn(fill, 9, 0.09, SUNLIGHT_HUE), turn(fill, 12, -0.085)];
  };
}
