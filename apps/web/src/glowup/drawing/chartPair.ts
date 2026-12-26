/** The two colors of a chart: what keeps two groups apart. */
import type { LookColors } from '@postr/shared';
import { READABLE, darkEnough } from './colors';
import { fromOklch, hueDistance, oklchOf } from './oklch';
import type { Oklch } from './oklch';

/** The least distance between two groups, as people see it (OKLab: 0 is the same color, 1 black and white). */
const APART = 0.15;
/** The least difference in lightness (0 to 1) for a second color that is made to go with the first, for people who see no hue. */
const LIGHTER = 0.16;
/** Degrees on the color circle from which two chart colors have different hues. */
const OTHER_HUE = 70;

export const isOtherHue = (chart: string, [, , hue]: Oklch): boolean => hueDistance(hue, oklchOf(chart)[2]) >= OTHER_HUE;

/** A tone as the second color of a chart: clearly lighter than the first. */
export const lighterThan = (chart: string, [, strength, hue]: Oklch): string =>
  fromOklch([Math.max(0.62, oklchOf(chart)[0] + LIGHTER), strength, hue]);

function distance(a: string, b: string): number {
  const [[light, strength, hue], [otherLight, otherStrength, otherHue]] = [oklchOf(a), oklchOf(b)];
  const angle = ((hue - otherHue) * Math.PI) / 180;
  return Math.hypot(light - otherLight, strength - otherStrength * Math.cos(angle), otherStrength * Math.sin(angle));
}

/**
 * The second chart color beside a first one that somebody picked. It stays where people can tell the two apart. Otherwise
 * it makes room: in the hue of the look's small details, or opposite the picked one where that would be too close as well.
 */
export function secondBeside(picked: string, { chart2, bright }: LookColors): string {
  const first = darkEnough(picked, READABLE);
  const isApart = (second: string) => distance(first, darkEnough(second, 3)) >= APART;
  if (isApart(chart2)) return chart2;
  const [, strength, hue] = oklchOf(bright);
  const details: Oklch = [0, Math.max(0.13, strength), hue];
  const inItsHue = lighterThan(first, details);
  return isOtherHue(first, details) && isApart(inItsHue) ? inItsHue : lighterThan(first, [0, 0.13, oklchOf(first)[2] + 180]);
}
