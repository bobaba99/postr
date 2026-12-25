/**
 * Colors by how people see them: lightness (0 to 1), strength and hue (0 to 360). Two colors of the same
 * lightness here look equally light, which HSL cannot promise: its yellow and its blue are far apart.
 * The space is OKLCH (Björn Ottosson, 2020), which browsers use for `oklch()`.
 */
import { rgbOf, type Rgb } from './colors';

export type Oklch = readonly [lightness: number, strength: number, hue: number];

const toLinear = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
const fromLinear = (value: number) => (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055);

export function oklchOf(color: string): Oklch {
  const [r, g, b] = rgbOf(color).map((value) => toLinear(value / 255)) as Rgb;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const greenToRed = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const blueToYellow = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const hue = (Math.atan2(blueToYellow, greenToRed) * 180) / Math.PI;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(greenToRed, blueToYellow), (hue + 360) % 360];
}

/** Red, green and blue from 0 to 1; outside of that a screen cannot show the color. */
function channelsOf([lightness, strength, hue]: Oklch): Rgb {
  const angle = (hue * Math.PI) / 180;
  const [a, b] = [strength * Math.cos(angle), strength * Math.sin(angle)];
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const isOnScreen = (channels: Rgb): boolean => channels.every((value) => value > -0.0005 && value < 1.0005);

/** As `#rrggbb`. A color stronger than a screen can show gets weaker, and keeps its lightness and hue. */
export function fromOklch([lightness, strength, hue]: Oklch): string {
  let shown = strength;
  while (shown > 0 && !isOnScreen(channelsOf([lightness, shown, hue]))) shown = Math.max(0, shown - 0.004);
  const hex = (value: number) => Math.round(Math.max(0, Math.min(1, fromLinear(Math.max(0, value)))) * 255).toString(16).padStart(2, '0');
  return `#${channelsOf([lightness, shown, hue]).map(hex).join('')}`;
}

/** How far two hues are apart on the color circle, 0 to 180. */
export function hueDistance(a: number, b: number): number {
  const apart = Math.abs(a - b) % 360;
  return Math.min(apart, 360 - apart);
}
