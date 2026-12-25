/** Sleep: the pink brain asleep on a plump pillow, in a striped night cap, with a moonlit bedroom behind it. */
import { WHITE, mix, shadingFor, type Shading } from '../drawing/colors';
import { smile } from '../drawing/face';
import { round2, stroked } from '../drawing/svg';
import type { BorderContext, DrawContext, SceneryObject, Topic } from '../drawing/types';
import type { LookColors } from '@postr/shared';
import { BRAIN_PINK, brainTones, cheek, largeBrain, roundEnded, wholeBrain } from './brainShape';

const COLORS: LookColors = {
  main: '#C3A9F7', dark: '#2A1A52', night: '#2A1A52', bright: '#F47FA8', chart: '#5B3FA8', chart2: '#C2255C',
};

interface BeddingColors {
  cap: string;
  /** The cap's stripes and the pillow are the same cloth. */
  cloth: string;
  clothShade: string;
  pompom: string;
  shading: (fill: string) => Shading;
}

/** A violet cap, and white cloth that turns pale violet where the paper itself is white. */
function beddingColors({ colors, banner }: DrawContext): BeddingColors {
  const shading = shadingFor(colors);
  const cloth = banner ? WHITE : mix(colors.main, WHITE, 0.55);
  return {
    cap: mix(colors.chart, colors.main, 0.3),
    cloth,
    clothShade: shading(cloth)[1] ?? cloth,
    pompom: mix(colors.main, WHITE, 0.4),
    shading,
  };
}

// ── Striped cloth ──

type Point = readonly [x: number, y: number];
/** A cubic curve: its start, two handles and its end. */
type Curve = readonly [Point, Point, Point, Point];
/** Where a stripe begins and ends, as shares of the cloth's length. */
type Stripe = readonly [from: number, to: number];

/** Cloth between two edges that run side by side from its near end to its far end. */
interface Cloth {
  firstEdge: Curve;
  otherEdge: Curve;
  /** How far a stripe arches toward the far end, as a share of the stripe's own length. */
  arch: number;
  stripes: readonly Stripe[];
  /** Where the cloth folds over, as a share of its length: the light on the first edge fades out there. */
  crease?: number;
}

/** A place across the cloth, 0 = on the first edge and 1 = on the other, for each place along it (0 to 1). */
type PlaceAcross = (along: number) => number;

const between = (a: Point, b: Point, share: number): Point => [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];

function pointOnCurve([start, handle1, handle2, end]: Curve, share: number): Point {
  const first = between(start, handle1, share);
  const second = between(handle1, handle2, share);
  const third = between(handle2, end, share);
  return between(between(first, second, share), between(second, third, share), share);
}

/** The straight cut across the cloth at one place along it. */
function cutAt({ firstEdge, otherEdge }: Cloth, along: number) {
  const from = pointOnCurve(firstEdge, along);
  const to = pointOnCurve(otherEdge, along);
  const NEARLY_ZERO = 1e-6; // where the edges meet, so that nothing is divided by 0
  return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) || NEARLY_ZERO };
}

function pointOnCloth(cloth: Cloth, along: number, across: number): string {
  const { from, to } = cutAt(cloth, along);
  const [x, y] = between(from, to, across);
  const arch = 4 * cloth.arch * across * (1 - across); // 0 at both edges, full in the middle
  return `${round2(x + (to[1] - from[1]) * arch)} ${round2(y - (to[0] - from[0]) * arch)}`;
}

/** `count` + 1 points at even steps from one number to another. */
const pointsBetween = (from: number, to: number, count: number, pointAt: (value: number) => string): string[] =>
  Array.from({ length: count + 1 }, (_, i) => pointAt(from + (to - from) * (i / count)));

/** The part of the cloth between two places along it and two places across it. */
function patch(cloth: Cloth, [near, far]: Stripe, start: PlaceAcross, end: PlaceAcross, color: string): string {
  const lengthwise = (from: number, to: number, place: PlaceAcross) =>
    pointsBetween(from, to, Math.ceil(Math.abs(to - from) * 50) + 2, (along) => pointOnCloth(cloth, along, place(along)));
  const crosswise = (along: number, from: number, to: number) =>
    pointsBetween(from, to, Math.ceil(Math.abs(to - from) * 26) + 1, (across) => pointOnCloth(cloth, along, across));
  const around = [
    ...lengthwise(near, far, start),
    ...crosswise(far, start(far), end(far)),
    ...lengthwise(far, near, end),
    ...crosswise(near, end(near), start(near)),
  ];
  const withoutRepeats = around.filter((point, i) => point !== around[i - 1]);
  return `<path d="M${withoutRepeats.join('L')}Z" fill="${color}"/>`;
}

/** 1 = the first edge faces the light, which comes from the upper left; -1 = the other edge does. */
function lightOnFirstEdge(cloth: Cloth, along: number): number {
  const { from, to, length } = cutAt(cloth, along);
  return (-0.78 * (from[0] - to[0]) - 0.62 * (from[1] - to[1])) / length;
}

/** One ring of a single color: lighter along the edge that faces the light, darker along the other. */
function ring(cloth: Cloth, stretch: Stripe, color: string, shading: BeddingColors['shading']): string {
  const { crease = Infinity } = cloth;
  // How wide a lit or shaded band is: at most a share of the cloth's width, and at most so many units.
  const band = (share: number, units: number, side: 1 | -1): PlaceAcross => (along) =>
    Math.min(share, units / cutAt(cloth, along).length) * Math.max(0, side * lightOnFirstEdge(cloth, along));
  const litBand = (side: 1 | -1) => band(0.24, 2.2, side);
  const shadedBand = (side: 1 | -1) => band(0.34, 3.2, side);
  const atFirstEdge: PlaceAcross = () => 0;
  const atOtherEdge: PlaceAcross = () => 1;
  const alongFirstEdge = (width: PlaceAcross, tone: string) => patch(cloth, stretch, atFirstEdge, width, tone);
  const alongOtherEdge = (width: PlaceAcross, tone: string) => patch(cloth, stretch, (along) => 1 - width(along), atOtherEdge, tone);

  const [lit, shaded] = shading(color);
  const fadingLight: PlaceAcross = (along) => litBand(1)(along) * Math.max(0, 1 - along / crease);
  const base = patch(cloth, stretch, atFirstEdge, atOtherEdge, color);
  const shade = shaded ? alongFirstEdge(shadedBand(-1), shaded) + alongOtherEdge(shadedBand(1), shaded) : '';
  const light = lit ? alongFirstEdge(fadingLight, lit) + alongOtherEdge(litBand(-1), lit) : '';
  return base + shade + light;
}

/** Each color has rings of its own, so each keeps its own light and shade. */
function stripedCloth(cloth: Cloth, { cap, cloth: stripeColor, shading }: BeddingColors): string {
  const { stripes } = cloth;
  const overlap = 0.01; // the cap's color reaches a little under each stripe, so no gap shows between them
  const plainStarts = [0, ...stripes.map(([, to]) => to)];
  const plainRings = plainStarts.map((start, i) => {
    const end = stripes[i]?.[0] ?? 1;
    return ring(cloth, [Math.max(0, start - overlap), Math.min(1, end + overlap)], cap, shading);
  });
  const stripeRings = stripes.map((stripe) => ring(cloth, stripe, stripeColor, shading));
  return `<g data-flat="1">${plainRings.join('')}${stripeRings.join('')}</g>`;
}

// ── The night cap ──

/** The tail's edges begin on the dome, so only the rest of each curve is given. */
type TailEdge = readonly [handle1: Point, handle2: Point, end: Point];

interface NightCap {
  brim: string;
  brimWidth: number;
  dome: Cloth;
  tail: { firstEdge: TailEdge; otherEdge: TailEdge; arch: number; stripes: readonly Stripe[] };
}

/** A striped dome, a brim that lies across the head, and a tail that folds over from the dome's edge and hangs down. */
function nightCap({ brim, brimWidth, dome, tail }: NightCap, bedding: BeddingColors): string {
  const crease = 0.55;
  const tailStart = pointOnCurve(dome.firstEdge, crease);
  const wholeTail: Cloth = {
    ...tail,
    firstEdge: [tailStart, ...tail.firstEdge],
    otherEdge: [tailStart, ...tail.otherEdge],
  };
  return stripedCloth({ ...dome, crease }, bedding) + roundEnded(brim, bedding.cap, brimWidth) + stripedCloth(wholeTail, bedding);
}

const SMALL_CAP: NightCap = {
  brim: 'M-16.6-41C-8-44.4 14-40.8 26-28.4',
  brimWidth: 5.2,
  dome: {
    firstEdge: [[-16.6, -41], [-16.2, -49.2], [-8, -51.2], [6, -51.2]],
    otherEdge: [[26, -28.4], [29.8, -36.6], [24, -51.2], [6, -51.2]],
    arch: 0.11,
    stripes: [[0.1, 0.27]],
  },
  tail: {
    firstEdge: [[6, -55.8], [37.6, -53], [39, -13]],
    otherEdge: [[6, -49.4], [28.4, -50.6], [33.8, -13]],
    arch: 0.12,
    stripes: [[0.29, 0.39], [0.49, 0.59], [0.74, 0.83]], // the tail ends in violet, because the pillow behind it is white
  },
};

const LARGE_CAP: NightCap = {
  brim: 'M-20-37.6C-8-41.4 26-38.8 41.4-26',
  brimWidth: 6.6,
  dome: {
    firstEdge: [[-20, -37.6], [-20, -46], [-10, -49.4], [6, -49.4]],
    otherEdge: [[41.4, -26], [44.4, -34.8], [34, -49.4], [6, -49.4]],
    arch: 0.09,
    stripes: [[0.1, 0.26]],
  },
  tail: {
    firstEdge: [[10, -54.4], [55, -51.8], [57.6, -4]],
    otherEdge: [[10, -47.8], [43, -50.4], [50, -4]],
    arch: 0.12,
    stripes: [[0.27, 0.37], [0.47, 0.56], [0.74, 0.84]],
  },
};

// ── The sleeping brain, standing and in Close-up ──

/** Two closed eyes. (x, y) = the middle between them, `gap` = from the middle of one to the middle of the other. */
export function closedEyes(x: number, y: number, width: number, gap: number, color: string): string {
  const lid = (side: 1 | -1) => {
    const left = round2(x + (side * gap) / 2 - width / 2);
    return `<path d="M${left} ${y}q${round2(width / 2)} ${round2(width * 0.72)} ${width} 0" stroke-width="${round2(width * 0.2)}"/>`;
  };
  return `<g data-flat="1" fill="none" stroke="${color}" stroke-linecap="round">${lid(-1)}${lid(1)}</g>`;
}

const PILLOW =
  'M-46.6-23.6C-47.8-26-45.4-27.8-43-26.6C-34-29.4-22-29.4-12-28.4H12C22-29.4 30-29.2 37.6-26.6C40-27.8 42.4-26 41.4-23.6' +
  'C38.4-17.6 38.4-9.8 41.4-2.2C42.4 .2 40.2 0 38 0H-43.4C-45.6 0-47.8 .2-46.8-2.2C-43.8-9.8-43.8-17.6-46.6-23.6Z';
const PILLOW_RIGHT_SIDE = 'M36-27.1L37.6-26.6C40-27.8 42.4-26 41.4-23.6C38.4-17.6 38.4-9.8 41.4-2.2L38.6-2.4C35-11 34.6-19 36-27.1Z';
/** The part of the pillow in front of the brain, which has sunk into it. */
const PILLOW_FRONT =
  'M-46.8-2.2C-44.8-7.2-44.2-12.4-44.4-17.4C-36-10.4-24-7.6-10-7.4C8-7.2 26-8.6 38.8-15.8C38.8-11 39.6-6.4 41.4-2.2' +
  'C42.4 .2 40.2 0 38 0H-43.4C-45.6 0-47.8 .2-46.8-2.2Z';
const PILLOW_UNDERSIDE = 'M-46.8-2.2C-30-1.4-14-1.8 0-1.8C14-1.8 28-1.4 41.4-2.2C42.4 .2 40.2 0 38 0H-43.4C-45.6 0-47.8 .2-46.8-2.2Z';
const PILLOW_CREASES = ['M-43-6.2C-39.8-7-37.6-8.8-36.2-11.6', 'M-43-22.6C-40.6-21.6-38.8-20-37.8-17.8'];

const pompom = (x: number, y: number, radius: number, color: string): string =>
  `<circle cx="${x}" cy="${y}" r="${radius}" fill="${color}"/>`;

/** The brain sleeps on its pillow, a little tilted and pressed flat. Grooves that the cap would cut are left out. */
function sleeperOnPillow(context: DrawContext): string {
  const tones = brainTones(context);
  const bedding = beddingColors(context);
  const cheeks = cheek(-30.2, -20, 2.6, tones.cheek) + cheek(1.4, -18.6, 2.7, tones.cheek);
  const face = `${cheeks}${closedEyes(-12, -24.4, 11, 17.8, tones.line)}${smile(-14, -15.6, 6.8, tones.line)}`;
  const creases = PILLOW_CREASES.map((path) => roundEnded(path, bedding.clothShade, 1.6)).join('');
  return `<g data-flat="1"><path d="${PILLOW}" fill="${bedding.cloth}"/><path d="${PILLOW_RIGHT_SIDE}" fill="${bedding.clothShade}"/></g>
  <g transform="translate(-4 3) rotate(-9 0 -30) scale(1.02 .76)">${wholeBrain(tones, [0, 1, 3, 4, 5, 7, 9, 10])}</g>
  ${face}
  ${nightCap(SMALL_CAP, bedding)}
  <g data-flat="1"><path d="${PILLOW_FRONT}" fill="${bedding.cloth}"/><path d="${PILLOW_UNDERSIDE}" fill="${bedding.clothShade}"/></g>
  ${creases}${pompom(36, -11.6, 5, bedding.pompom)}`;
}

/** The brain sleeps behind the line, and the tail of its cap hangs beside it. */
function sleeperBehindLine(context: DrawContext): string {
  const tones = brainTones(context);
  const head = `<g transform="scale(1 .85)">${largeBrain(tones, [2, 3, 4, 5, 7])}</g>`;
  const cheeks = cheek(-38.4, -9.4, 4.4, tones.cheek) + cheek(20.8, -9.2, 4.6, tones.cheek);
  const face = `${cheeks}${closedEyes(-10, -20.4, 20, 34, tones.line)}${smile(-10.6, -8.4, 9.4, tones.line)}`;
  return head + face + nightCap(LARGE_CAP, beddingColors(context));
}

/** The cap's pompom rests on the line, so it comes in front of it. */
const pompomOnLine = (context: DrawContext): string => pompom(52.6, -2.6, 7, beddingColors(context).pompom);

// ── Heading icon and bottom border ──

const CRESCENT = 'M-.53-5.58A5.6 5.6 0 1 0 5.25 1.95A4.8 4.8 0 0 1-.53-5.58Z';

const moonIcon = (color: string): string => `<path d="${CRESCENT}" fill="${color}"/>`;

const FIRST_WAVE = 2.1; // the width of the first half wave

/** How many half waves fill `length`, and how much wider each one is than the one before. */
function waveGrowth(length: number): { count: number; growth: number } {
  const widthOfAll = (growth: number, count: number) => (FIRST_WAVE * (growth ** count - 1)) / (growth - 1);
  let growth = 1.06;
  let count = 1;
  while (widthOfAll(growth, count) < length) count += 1;
  // The last wave now ends a little too far; 40 small corrections make the row end exactly at `length`.
  for (let round = 0; round < 40; round += 1) growth *= (length / widthOfAll(growth, count)) ** (1 / count);
  return { count, growth };
}

/** The brain waves of someone who falls asleep: quick and small at first, then slow and large. */
function slowingWaves(left: number, right: number, middle: number, fullHeight: number): string {
  const { count, growth } = waveGrowth(right - left);
  let x = left;
  let path = `M${round2(x)} ${round2(middle)}`;
  for (let i = 0; i < count; i += 1) {
    const width = FIRST_WAVE * growth ** i;
    const direction = i % 2 ? 1 : -1;
    const height = fullHeight * (0.3 + 0.7 * Math.min(1, i / (count - 3))) * direction;
    const handleY = round2(middle + height * 1.32);
    path += `C${round2(x + width * 0.36)} ${handleY} ${round2(x + width * 0.64)} ${handleY} ${round2(x + width)} ${round2(middle)}`;
    x += width;
  }
  return path;
}

/** Waves that slow down into sleep. Where there is room, the moon stands at their end. */
function wavesToMoon({ colors, zone }: BorderContext): string {
  const height = Math.min(6, zone.thin);
  const lineWidth = 1.5;
  const moonRadius = Math.min(8.4, zone.tall / 2);
  const end = moonRadius ? zone.right - moonRadius * 2 - 3 : zone.right - 0.8;
  const path = slowingWaves(zone.left, end, zone.bottom - height / 2, height / 2 - lineWidth / 2);
  const waves = stroked(path, colors.main, lineWidth);
  if (!moonRadius) return waves;
  const place = `translate(${round2(zone.right - moonRadius)} ${round2(zone.bottom - moonRadius)}) scale(${round2(moonRadius / 5.65)})`;
  return `${waves}<g transform="${place}">${moonIcon(colors.main)}</g>`;
}

// ── The bedroom behind the title ──

/** A lamp on a bedside table. */
const bedsideLamp: SceneryObject = {
  width: 27,
  height: 33,
  draw: ({ far, near, deep, rim, lit, warm, glint }) => `<path d="M-11.4-13H11.4V-1.4A1.4 1.4 0 0 1 8.6-1.4V-2.8H-8.6V-1.4A1.4 1.4 0 0 1-11.4-1.4Z" fill="${far}"/><path d="M6.6-13H11.4V-1.4A1.4 1.4 0 0 1 8.6-1.4V-2.8H6.6Z" fill="${deep}"/><rect x="-8.4" y="-10.6" width="11.8" height="5.4" rx="1.4" fill="${near}"/><circle cx="-2.5" cy="-7.9" r="1.3" fill="${lit}"/>
    <path d="M-1.2-23H1.2V-17.8C3.4-17.6 5-16.8 5-15.4H12A1.5 1.5 0 0 1 12-12.4H-12A1.5 1.5 0 0 1-12-15.4H-5C-5-16.8-3.4-17.6-1.2-17.8Z" fill="${rim}"/><circle cx="0" cy="-21" r="2.8" fill="${glint}"/>
    <path d="M-4-33H4C4.8-33 5.3-32.6 5.6-31.9L9.4-22.6C9.9-21.4 9.2-20.4 8-20.4H-8C-9.2-20.4-9.9-21.4-9.4-22.6L-5.6-31.9C-5.3-32.6-4.8-33-4-33Z" fill="${lit}"/><path d="M1.6-33H4C4.8-33 5.3-32.6 5.6-31.9L9.4-22.6H4.4Z" fill="${rim}"/><path d="M-9.4-22.6H9.4C9.9-21.4 9.2-20.4 8-20.4H-8C-9.2-20.4-9.9-21.4-9.4-22.6Z" fill="${warm}"/>`,
};

/** An alarm clock without numbers. */
const alarmClock: SceneryObject = {
  width: 19.4,
  height: 21,
  draw: ({ far, deep, rim, lit, warm }) => `<path d="M-5.4-3L-7.2-1.1M5.4-3L7.2-1.1M0-18V-19.9" stroke="${rim}" stroke-width="2.2" stroke-linecap="round"/><path d="M-9.2-13.8A4.6 4.6 0 0 1-2.6-19.2ZM9.2-13.8A4.6 4.6 0 0 0 2.6-19.2Z" fill="${warm}"/>
    <circle cx="0" cy="-9.6" r="8.6" fill="${rim}"/><path d="M6.1-15.7A8.6 8.6 0 0 1-6.1-3.5A10 10 0 0 0 6.1-15.7Z" fill="${far}"/><circle cx="0" cy="-9.6" r="6.4" fill="${lit}"/>${stroked('M0-13.8V-9.6L3-7.8', deep, 1.7)}`,
};

const sheep: SceneryObject = {
  width: 20,
  height: 14,
  draw: ({ deep, rim, lit, warm }) => `<g transform="translate(-.8 0)"><path d="M-6-4V-1.1M-3.1-4V-1.1M.2-4V-1.1M3.1-4V-1.1" stroke="${rim}" stroke-width="2.2" stroke-linecap="round"/><path d="M-6.4-2.4A3.6 3.6 0 0 1-8.4-7.8A3.7 3.7 0 0 1-3.8-11.3A4.3 4.3 0 0 1 3.6-10.9A3.5 3.5 0 0 1 6-6.6A3.4 3.4 0 0 1 4.4-2.4Z" fill="${rim}"/><path d="M-6.2-4.6A3 3 0 0 1-8.6-8.4A3.7 3.7 0 0 1-4.2-12A4.3 4.3 0 0 1 3.2-11.6A3.5 3.5 0 0 1 5.6-7.4C3.6-4.6-1.4-3.6-6.2-4.6Z" fill="${lit}"/>
    <g transform="translate(-.5 1) scale(1.12)"><path d="M3.4-10.4C1.8-10.6 .5-9.4 1-8.2C2-7.4 3.8-8 4.4-9Z" fill="${warm}"/><path d="M4-10.6C5.8-12.2 9.2-11.4 9.8-8.2C10.3-5.2 8.2-3.2 6.4-3.8C4.4-4.6 2.8-8.2 4-10.6Z" fill="${warm}"/><path d="M4.6-7.8q.65 1 1.3 0M7.8-7.6q.65 1 1.3 0" fill="none" stroke="${deep}" stroke-width=".7" stroke-linecap="round"/><path d="M3.4-10.6A2.3 2.3 0 0 1 6-12.9A2.2 2.2 0 0 1 8.8-11.2A1.8 1.8 0 0 1 7-9.8Z" fill="${lit}"/></g></g>`,
};

const moon: SceneryObject = {
  width: 13,
  height: 13,
  draw: ({ lit }) => `<path transform="rotate(14) scale(1.12)" d="${CRESCENT}" fill="${lit}"/>`,
};

export const sleep: Topic = {
  id: 'sleep',
  seed: 'sleep',
  colors: COLORS,
  coat: { onLight: BRAIN_PINK, onDark: BRAIN_PINK, closeup: BRAIN_PINK },
  standing: {
    outline: [
      [-47.2, -28, 41.8, 0], [-36.9, -36, 36.8, -28], [-26.4, -44, 33.7, -36],
      [-16.4, -50, 27.6, -44], [-10.2, -52.3, 18.4, -50],
    ],
    draw: sleeperOnPillow,
  },
  closeup: {
    outline: [
      [-60.2, -24, 60, 0], [-50.4, -34, 53.6, -24], [-34.6, -42, 47.4, -34],
      [-19, -48, 38.6, -42], [-11, -50.4, 25.6, -48],
    ],
    largest: 1.15,
    draw: sleeperBehindLine,
    drawFront: pompomOnLine,
  },
  scenery: {
    far: 'clouds', near: 'clouds', specks: 'stars', farHeight: 0.5, nearHeight: 0.26,
    objects: [bedsideLamp, alarmClock, sheep],
    inTheAir: moon,
  },
  headingIcon: moonIcon,
  bottomBorder: wavesToMoon,
};
