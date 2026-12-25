import { oklchOf } from '../drawing/oklch';

/** How different two colors look: 0 for the same color, 1 for black and white (OKLab). Two groups of a chart need 0.15. */
export function colorDistance(a: string, b: string): number {
  const [one, other] = [a, b].map((color) => {
    const [lightness, strength, hue] = oklchOf(color);
    const angle = (hue * Math.PI) / 180;
    return [lightness, strength * Math.cos(angle), strength * Math.sin(angle)] as const;
  });
  return Math.hypot(...one!.map((value, i) => value - other![i]!));
}
