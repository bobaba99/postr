/** The pink brain that two topics share, seen from the side and without a face: awake in brain.ts, asleep in sleep.ts. */
import { WHITE, fromHsl, hslOf, mix, shadingFor, turn } from '../drawing/colors';
import { round2 } from '../drawing/svg';
import type { DrawContext } from '../drawing/types';

/** Its color on every banner. */
export const BRAIN_PINK = '#FF9EBB';

/** Every tone of a brain, all made from its one body color. */
export interface BrainTones {
  body: string;
  /** The grooves. */
  fold: string;
  /** The lit edge beside a groove. */
  lit: string;
  /** The small striped lobe at the back. */
  deep: string;
  foot: string;
  cheek: string;
  /** The smile. */
  line: string;
  pupil: string;
  eyeShade: string | null;
}

export function brainTones({ colors, body, line }: Pick<DrawContext, 'colors' | 'body' | 'line'>): BrainTones {
  const [hue, saturation, lightness] = hslOf(body);
  const foldLightness = lightness > 0.45 ? lightness - 0.24 : lightness + 0.26; // a dark brain gets pale grooves
  const fold = fromHsl([hue - 5, saturation * 0.6, foldLightness]);
  const shading = shadingFor(colors);
  const RED_HUE = 8;
  return {
    body,
    fold,
    lit: shading(body)[0] ?? body,
    deep: mix(body, fold, 0.34),
    foot: mix(body, fold, 0.6),
    cheek: mix(turn(body, 7, -0.08, RED_HUE), fold, 0.12),
    line,
    pupil: colors.dark,
    eyeShade: shading(WHITE)[1],
  };
}

/** An open line with round ends. Its corners stay sharp, unlike those of stroked(). */
export const roundEnded = (path: string, color: string, width: number): string =>
  `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;

export const cheek = (x: number, y: number, radius: number, color: string): string =>
  `<ellipse data-flat="1" cx="${x}" cy="${y}" rx="${radius}" ry="${round2(radius * 0.6)}" fill="${color}"/>`;

// ── The outline, made of round bumps, and the grooves on it ──

/** Where two bumps meet. `roundness` = the radius of the bump that ends here, as a share of its width. */
type Notch = readonly [x: number, y: number, roundness?: number];

/** Circular arcs from notch to notch. */
function bumps(notches: readonly Notch[]): string {
  const arcs = notches.slice(1).map(([x, y, roundness = 0.68], i) => {
    const [fromX, fromY] = notches[i]!;
    const radius = round2(Math.hypot(x - fromX, y - fromY) * roundness);
    return `A${radius} ${radius} 0 0 1 ${x} ${y}`;
  });
  return arcs.join('');
}

function grooveLines(paths: readonly string[], color: string, width: number): string {
  const lines = paths.map((path) => `<path d="${path}"/>`).join('');
  return `<g fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${lines}</g>`;
}

interface Cortex {
  notches: readonly [Notch, ...Notch[]];
  /** The path from the last notch back to the first. */
  underside: string;
  grooves: readonly string[];
  grooveWidth: number;
  /** So many of the grooves, counted from the first, have a lit edge. */
  litGrooves: number;
}

/** The large front part of the brain. `chosen` = the numbers of the grooves to draw; all of them by default. */
function cortex(shape: Cortex, tones: BrainTones, chosen: readonly number[] = shape.grooves.map((_, i) => i)): string {
  const { notches, underside, grooves, grooveWidth, litGrooves } = shape;
  const chosenBelow = (limit: number) => chosen.filter((i) => i < limit).map((i) => grooves[i]!);
  const shift = round2(grooveWidth * 0.4); // the lit edge peeks out below and to the right of its groove
  const [startX, startY] = notches[0];
  const litEdges = grooveLines(chosenBelow(litGrooves), tones.lit, round2(grooveWidth * 0.8));
  return (
    `<path data-lit=".8" d="M${startX} ${startY}${bumps(notches)}${underside}" fill="${tones.body}"/>` +
    `<g transform="translate(${shift} ${shift})">${litEdges}</g>${grooveLines(chosenBelow(grooves.length), tones.fold, grooveWidth)}`
  );
}

// ── The whole brain, for the subject that stands on the line ──

const WHOLE_CORTEX: Cortex = {
  notches: [
    [-18.6, -20.6], [-29.2, -29.4, 0.6], [-27.6, -43.4, 0.62], [-18, -56, 0.64], [-4, -62.6, 0.66],
    [11.4, -61.4, 0.66], [23.2, -52.6, 0.64], [29.6, -39.4, 0.62], [29.6, -24, 0.62],
  ],
  underside: 'C26.4-14 17-13.4 12.6-9.6C7.2-5-8.6-4.8-15.2-9C-20.4-12.4-21.4-17.4-18.6-20.6Z',
  // Every groove ends well clear of the eyes, or it reads as an eyebrow.
  grooves: [
    'M-17.9-20.9C-11.4-23.4-3.6-19.8 3.6-21.6C10.4-23.4 12.6-29.2 18.8-31.4',
    'M11.2-60.2C13.2-55 7.4-53.2 9.4-47.8C11.2-43.6 15.6-43.2 15.2-37.6',
    'M-3.6-61.4C-1.4-57-6.4-54.4-4.4-49.4',
    'M-17.2-55.4C-12.8-55.8-9.8-52.8-11.2-48.8',
    'M-26.9-43.3C-26.3-44.3-25.1-44.6-24-44',
    'M-28.4-29.3C-27.2-30.2-26-30.2-25.2-29.4',
    'M9.2-48.4C7-46.9 4.4-47.7 3-50.2',
    'M-5.6-13.4C.6-15.2 6.2-13.4 11.4-16.2C14-17.6 15.6-19.2 18.2-20',
    'M23.2-52.1C18.8-52.2 16-50 16.2-46.2',
    'M28.5-39C25-40.8 21.4-39.6 20.4-36.2',
    'M28.5-24.2C25.6-26.4 22.6-25.8 21.4-23.2',
  ],
  grooveWidth: 2.3,
  litGrooves: 8,
};

const BACK_LOBE = 'M12-13C14.4-23 32.6-22.6 32.6-13.2C32.6-4.4 16.6-2.4 11.8-7.6Z';
const BACK_LOBE_STRIPES = [
  'M20.4-16.8C24-18.6 27.8-18 30.2-15.6',
  'M19-12.3C23.2-14.2 27.8-13.6 30.8-11',
  'M18-7.8C21.4-9.4 24.8-9.2 27.4-7.7',
];

/** The brow points to the title, on the left; the small striped lobe (the cerebellum) sits low at the back. */
export function wholeBrain(tones: BrainTones, chosenGrooves?: readonly number[]): string {
  const backLobe = `<path data-lit=".6" d="${BACK_LOBE}" fill="${tones.deep}"/>${grooveLines(BACK_LOBE_STRIPES, tones.fold, 1.6)}`;
  return `${backLobe}
  ${cortex(WHOLE_CORTEX, tones, chosenGrooves)}`;
}

// ── The large top of a brain, for Close-up ──

const LARGE_CORTEX: Cortex = {
  notches: [
    [-53, 12], [-57, -7, 0.62], [-50.5, -24.6, 0.64], [-35.6, -37.6, 0.64], [-14, -45, 0.66],
    [9.6, -45.4, 0.66], [31, -38, 0.66], [47.4, -25, 0.64], [55, -7.6, 0.62], [52, 12],
  ],
  underside: 'Z',
  grooves: [
    'M9.4-43.6C12.6-40.6 10.4-37.8 15-37C18-36.5 20-37.4 21.6-35.6',
    'M-13.6-43.2C-10.8-40.6-14.6-38.8-12.6-36',
    'M-35-37.2C-32.4-36.2-29.4-37.8-29.6-41.4',
    'M-49.2-24.6C-46.4-27.4-42.6-26.8-42.4-23.4',
    'M-55-7.4C-51.6-9.2-48.6-8.4-47.4-5.6',
    'M26 7C33.4 3.4 33.6-4.4 42.4-7.6',
    'M30.4-36.6C27.4-33.6 29-30 33-30',
    'M46-24.4C39.8-26.8 33.6-24.8 33.2-19.6C33-16.8 34.6-15 37-14.6',
  ],
  grooveWidth: 3.5,
  litGrooves: 6,
};

/** It rises from behind the line, so its outline runs on below it. */
export const largeBrain = (tones: BrainTones, chosenGrooves?: readonly number[]): string => cortex(LARGE_CORTEX, tones, chosenGrooves);
