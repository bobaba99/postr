/** More drawings for the topic `penguins`: a penguin that slides past a polar station, and two emperor chicks on the sea ice. */
import { WHITE, mix, shadingFor } from '../../drawing/colors';
import { eye, eyes } from '../../drawing/face';
import { relight } from '../../drawing/light';
import { filled, round2, stroked } from '../../drawing/svg';
import type { BorderContext, DrawContext, MoreDrawings, SceneryObject, SceneryTones } from '../../drawing/types';
import { MOONLIGHT, plumageFor, webbedFoot } from '../penguins';
import type { Plumage } from '../penguins';
import type { LookColors } from '@postr/shared';
import { penguinsSubjects } from './penguinsSubjects';

// ── The sliding penguin ──

const lightOn = (path: string, color: string, lit: string | null, shaded: string | null) => relight(filled(path, color), () => [lit, shaded], { smallestArea: 9 });

/** It lies on its belly along y = 0 and looks to the left. */
const COAT =
  'M-36-31C-36-39-31-44.6-23.6-44.6C-16-44.6-11.4-39.4-11.4-33C-11.4-29-9-26.4-4-25.6C10-24 21.4-19.2 28-12.6C31-9.6 35-7.4 39.6-6.2C34-4.2 28-3.6 23-4.4C12-6.6 0-9.6-8-14C-14-17-19-20-24-20.4C-31-20.4-36-25-36-31Z';
const BELLY = 'M-28-24C-33-16-31-4-20-1C-14 .2-6 0 4 0H18C24 0 28-2 31-6L0-22Z';
const FLIPPER = 'M-10-18C-9-24-2-28 4-32.6C8-35.8 12-40 16.4-40.6C18.6-40.8 19.2-38.6 18.4-36.4C15-27 8-17-2-14C-6.6-12.8-10.8-14.6-10-18Z';
/** Two webbed feet, stretched out behind. */
const FEET =
  'M23-8C28-10.6 33-12 37.4-12.6C39.6-12.8 40.4-10.8 38.8-9.8C41-10 42-8.2 40.6-7.2L30-4.6Z' +
  'M25-5C30-6.6 35-7 39.6-6.4C41.8-6 41.8-3.8 40-3.4C41.8-2.6 41.2-.8 39.2-1C38-.2 36-.2 34.6-.8C31-1 28-1.4 25-2.4Z';
const SHORT_BILL = 'M-34-35C-38-34.8-42.6-32.6-45.4-29.4C-43-27.6-38-27.2-34-28Z';

function slidingBird(plumage: Plumage, { chart2, dark, bright }: LookColors, belly: string, flipper = ''): string {
  const { coat, coatLit, coatShaded, whiteShaded } = plumage;
  const bill = filled(SHORT_BILL, chart2) + stroked('M-45-29.4C-41-29.6-38-30.2-34-32', dark, 1);
  return `<g data-flat="1">${filled(FEET, mix(bright, WHITE, 0.24))}${lightOn(BELLY, belly, null, whiteShaded)}${bill}${lightOn(COAT, coat, coatLit, coatShaded)}${flipper}</g>${eye(-25.4, -34, 11, { pupil: dark })}`;
}

/** A drift that the wind has shaped: steep on one side. */
const DRIFT = 'M-48 0C-41-.8-34-4.4-26-7.6C-9-14 14-21 31-24.6C36-25.6 38.4-24 39-20.6C40-13 42-4 47 0Z';
const DRIFT_TOP = 'M-48 0C-41-.8-34-4.4-26-7.6C-9-14 14-21 31-24.6C36-25.6 38.4-24 39-20.6C35.6-21 31.6-19.6 26.6-17C10-8-18-1-48 0Z';
/** Snow that its chest pushes along. */
const POWDER = 'M-43 0C-45.4-3.6-42-7.4-38.4-6.4C-38.4-11-32-13.4-29-9.6C-26.4-13.6-19.6-12-19.4-7C-15.6-7.8-12.6-3.6-15 0Z';

function penguinOnSlope(context: DrawContext): string {
  const { colors, onDark } = context;
  const plumage = plumageFor(context);
  const ice = mix(colors.main, colors.chart, onDark ? 0.34 : 0.16);
  const snow = mix(colors.main, WHITE, 0.74);
  const flipper = lightOn(FLIPPER, plumage.coat, plumage.coatLit, plumage.coatShaded);
  return `<g data-flat="1">${filled(DRIFT, ice)}${filled(DRIFT_TOP, snow)}</g><g transform="translate(0 -13.6) rotate(-15)">${slidingBird(plumage, colors, WHITE, flipper)}</g>
  <g data-flat="1">${lightOn(POWDER, snow, WHITE, null)}${filled('M-17-6.8C-13.2-6-12.8-2.8-15 0H-17.2C-15.4-2.2-15.4-4.8-17-6.8Z', mix(ice, snow, 0.5))}</g>`;
}

// ── Close-up: it lies on the line, one flipper over it ──

const HANGING_FLIPPER = 'M-15.4-27C-9.6-31-2.6-28 1.6-21C6-13 8.8-3.4 9.4 4.6C9.6 8 7 9 4.8 7C-2 1-9.6-8-14.2-17C-16.2-21-17.6-25.4-15.4-27Z';

/** On white paper the belly wears a little blue, so its outline shows. */
const penguinOnLine = (context: DrawContext) =>
  `<g transform="translate(2 ${round2(-0.7 / context.scale)}) scale(1.36)">${slidingBird(plumageFor(context), context.colors, mix(context.colors.main, WHITE, 0.6))}</g>`;

function flipperOverLine(context: DrawContext): string {
  const { coat, coatLit, coatShaded } = plumageFor(context);
  return `<g data-flat="1"><path d="${HANGING_FLIPPER}" fill="none" stroke="${WHITE}" stroke-width="3" stroke-linejoin="round"/>${lightOn(HANGING_FLIPPER, coat, coatLit, coatShaded)}</g>`;
}

// ── Two emperor penguin chicks that keep each other warm ──

const DOWN = '#8FA0B6'; // the silver-gray down of an emperor chick
const CHICK_BODY =
  'M0-42C7-42 11-36 13.6-30C16-24.4 18-18.6 17.6-12C17.2-4.4 12-1.2 6-1.2H-6C-12-1.2-17.2-4.4-17.6-12C-18-18.6-16-24.4-13.6-30C-11-36-7-42 0-42Z';
const CHICK_FRONT = 'M-.6-31C6-31 10.4-22 10.4-13.6C10.4-6.4 6-2.2-.6-2.2S-11.6-6.4-11.6-13.6C-11.6-22-7.2-31-.6-31Z';
const CHICK_HEAD = 'M0-61C8.4-61 14-55.2 14-47.4C14-39 8.4-34 0-34S-14-39-14-47.4C-14-55.2-8.4-61 0-61Z';
/** The white of the face; the dark of the crown runs down in a point to the bill. */
const CHICK_FACE = 'M-1.6-49.6C-4-56-12.4-55-12.8-47.4C-13.2-40.6-7.6-36.4-1.6-36.4S10-40.6 9.6-47.4C9.2-55 .8-56-1.6-49.6Z';

/** The right wing; a mirrored one lies on the left. */
const CHICK_WING = 'M12-33C16.6-30.6 21.6-22.6 22.6-15C22.8-12.8 20.8-12 19-13.4C15.6-16 12.6-20 11-25Z';
/** A few tufts of down on the chest. */
const LOCKS = 'M-7.4-22q.2 2 1.8 3M-2-25.6q.2 2 1.8 3M3.6-21q.2 2 1.8 3M-4.4-14.4q.2 2 1.8 3M1.6-12.6q.2 2 1.8 3';

interface Chick {
  x: number;
  size: number;
  tilt: number;
  isAsleep: boolean;
  /** The side its wing shows on: -1 left, 1 right, 0 none. */
  wingSide: -1 | 0 | 1;
}

type ChickColors = Pick<DrawContext, 'body' | 'colors' | 'onDark'>;

function chick({ x, size, tilt, isAsleep, wingSide }: Chick, { body, colors, onDark }: ChickColors): string {
  const { dark } = colors;
  const [lit, shaded] = shadingFor(colors)(body);
  const front = mix(body, WHITE, 0.42);
  const wing = wingSide ? `<g transform="scale(${wingSide} 1)">${filled(CHICK_WING, wingSide > 0 ? shaded ?? body : body)}</g>` : '';
  const wool = `${wing}${lightOn(CHICK_BODY, body, lit, shaded)}${filled(CHICK_FRONT, front)}${stroked(LOCKS, body, 1.2)}`;
  const head = `${lightOn(CHICK_HEAD, dark, onDark ? MOONLIGHT : mix(dark, WHITE, 0.3), onDark ? mix(dark, MOONLIGHT, 0.42) : null)}${filled(CHICK_FACE, WHITE)}`;
  const looks = isAsleep
    ? stroked('M-10.6-45.8q2.6 2.6 5.2 0M2-45.8q2.6 2.6 5.2 0', dark, 1.5)
    : eyes(-1.8, -45.4, 9.6, 11.8, { pupil: dark });
  const bill = filled('M-4.8-43C-3.2-45-0-45 1.6-43C1-40.6-.4-39-1.6-38.2C-2.8-39-4.2-40.6-4.8-43Z', mix(dark, WHITE, 0.16));
  const footColor = onDark ? mix(dark, WHITE, 0.46) : dark;
  return `<g transform="translate(${x} 0) scale(${size})"><g transform="rotate(${tilt} 0 -2)">${wool}${head}${looks}${bill}</g>${webbedFoot(-6.4, 0.9, footColor)}${webbedFoot(6, 0.9, footColor)}</g>`;
}

/** The small one sleeps against the neck of the large one. */
const huddle = (context: ChickColors, showWings = true) =>
  `<g data-flat="1">${chick({ x: 13, size: 1.14, tilt: -5, isAsleep: false, wingSide: showWings ? 1 : 0 }, context)}${chick({ x: -14, size: 0.82, tilt: 9, isAsleep: true, wingSide: showWings ? -1 : 0 }, context)}</g>`;

// ── Close-up: the two look over the line and hold on to it ──

/** The same two, larger; the line hides their feet. */
function huddleBehindLine(context: DrawContext): string {
  const floor = round2(-0.7 / context.scale); // the thick line stays whole
  return `<g style="clip-path:path('M-90-90H90V${floor}H-90Z') view-box"><g transform="translate(-4 36) scale(1.7)">${huddle(context, false)}</g></g>`;
}

const LARGE_WING = 'M37-27C43-28 50.4-19 53.4-9C55.4-2.6 56.2 4.6 54.8 8.2C53.8 10.6 51.4 10.4 49.8 8.2C44.6 1.4 38.6-7 35.8-16C34.4-20.8 34-26.4 37-27Z';
const SMALL_WING = 'M-38.4-12.6C-42.6-12-47-5.6-49 .6C-50.2 4.4-50.6 7.6-49.2 9.2C-48 10.6-46 10-44.8 8.2C-41.6 3.8-37.6-.6-36-5.6C-35-9-35.8-13-38.4-12.6Z';

function wingsOverLine({ body, colors }: DrawContext): string {
  const [lit, shaded] = shadingFor(colors)(body);
  const wings = LARGE_WING + SMALL_WING;
  return `<g data-flat="1"><path d="${wings}" fill="none" stroke="${WHITE}" stroke-width="3" stroke-linejoin="round"/>${lightOn(LARGE_WING, body, lit, shaded)}${lightOn(SMALL_WING, body, lit, shaded)}</g>`;
}

// ── Heading icons ──

const snowflakeIcon = (color: string) =>
  `<g fill="none" stroke="${color}" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">${[0, 60, 120, 180, 240, 300].map((turned) => `<path d="M0 0V-5.5M-1.6-4.9L0-3.3L1.6-4.9" transform="rotate(${turned})"/>`).join('')}</g>`;

/** An egg that is about to open. */
const eggIcon = (color: string, hole: string) =>
  `${filled('M0-6C3-6 5-1.4 5 1.4C5 4.4 2.8 6 0 6S-5 4.4-5 1.4C-5-1.4-3-6 0-6Z', color)}<path d="M-5.6 1.2L-3-.6L-1 1.6L1.2-.8L3.2 1.2L5.6-.6" fill="none" stroke="${hole}" stroke-width="1.3" stroke-linejoin="round"/>`;

// ── Bottom borders ──

/**
 * A webbed foot seen from above, as [along, across] the way it points: heel,
 * three toe tips and the skin between them. The broad heel matters: with a
 * pointed one, a row of prints reads as arrows that point back.
 */
const FOOT = [[0, -0.5], [2.9, -1.8], [1.9, -0.75], [3.7, 0], [1.9, 0.75], [2.9, 1.8], [0, 0.5]] as const;

function footprint(x: number, y: number, size: number, degrees: number): string {
  const [cos, sin] = [Math.cos((degrees * Math.PI) / 180) * size, Math.sin((degrees * Math.PI) / 180) * size];
  return `M${FOOT.map(([along, across]) => `${round2(x + along * cos - across * sin)} ${round2(y + along * sin + across * cos)}`).join('L')}Z`;
}

/** Tracks in the snow, with the toes turned in as penguins walk; where there is room, the bird slides along at their end. */
function tracksInSnow({ colors, zone }: BorderContext): string {
  const line = 1.3;
  const size = zone.tall ? (zone.tall - line) / 41 : 0; // the bird is drawn 41 high
  const step = 8.4;
  const end = zone.tall ? zone.right - 96 * size : zone.right - 2;
  const footSize = (Math.min(6, zone.thin) - line) / 5.5;
  const prints = Array.from({ length: Math.floor((end - zone.left - 2) / step) }, (_, i) => {
    const isNearFoot = i % 2 === 1;
    return footprint(zone.left + 2 + i * step, zone.bottom - line - footSize * (isNearFoot ? 2.5 : 3.4), footSize, isNearFoot ? -14 : 14);
  });
  const trail = `<path d="${prints.join('')}" fill="${colors.main}" stroke="${colors.main}" stroke-width="${round2(1.05 * footSize)}" stroke-linejoin="round" data-flat="1"/>`;
  const ground = stroked(`M${round2(zone.left + line / 2)} ${round2(zone.bottom - line / 2)}H${round2(zone.right - line / 2)}`, colors.main, line);
  if (!zone.tall) return trail + ground;
  // Its coat stays dark, whatever color somebody picked for the large penguin.
  const plumage = plumageFor({ colors, body: colors.dark, onDark: false });
  const flipper = lightOn(FLIPPER, plumage.coat, plumage.coatLit, plumage.coatShaded);
  return `${trail}${ground}<g transform="translate(${round2(zone.right - 45.6 * size)} ${round2(zone.bottom - line)}) scale(${round2(-size)} ${round2(size)})">${slidingBird(plumage, colors, mix(colors.main, WHITE, 0.6), flipper)}</g>`;
}

/** How long each icicle is, as a share of the longest: first the row in front, then the one behind it. */
const ICICLES = [[0.55, 1, 0.4, 0.78, 0.5, 0.9, 0.34, 0.68], [0.7, 0.45, 0.8, 0.5]] as const;

/** One row of icicles that hang from `y` between `left` and `right`. */
function icicleRow(left: number, right: number, y: number, longest: number, lengths: readonly number[]): string {
  const count = Math.round((right - left) / 5.6);
  const width = (right - left) / count;
  const [bend, side, slope] = [round2(width * 0.3), round2(width / 2 - 0.4), round2(width * 0.2 - 0.4)];
  const drops = Array.from({ length: count }, (_, i) => {
    const length = longest * lengths[i % lengths.length]! - 0.3; // the round tip adds 0.3
    const [near, far] = [round2(length * 0.1), round2(length * 0.7)];
    return `c${bend} ${near} ${round2(side - 0.4)} ${far} ${side} ${round2(length)}q.4 .6 .8 0c.4-${round2(length - far)} ${slope}-${round2(length - near)} ${side}-${round2(length)}`;
  });
  return `M${round2(left)} ${round2(y)}${drops.join('')}V${round2(y - 1)}H${round2(left)}Z`;
}

/** Icicles on an edge of ice; where there is room, the two chicks stand on it. */
function icicles({ colors, zone }: BorderContext): string {
  const edge = 1.5;
  const height = Math.min(zone.tall ? 4.8 : 6, zone.thin, zone.tall ? zone.tall * 0.4 : 6);
  const top = zone.bottom - height;
  const [under, longest] = [top + edge, height - edge];
  const behind = filled(icicleRow(zone.left + 3.8, zone.right - 3.8, under, longest * 0.9, ICICLES[1]), mix(colors.main, WHITE, 0.5));
  const inFront = filled(icicleRow(zone.left + 1, zone.right - 1, under, longest, ICICLES[0]), colors.main);
  const ice = `<g data-flat="1">${behind}${inFront}</g>${stroked(`M${round2(zone.left + edge / 2)} ${round2(top + edge / 2)}H${round2(zone.right - edge / 2)}`, colors.main, edge)}`;
  if (!zone.tall) return ice;
  const size = (zone.tall - height) / 70;
  const birds = huddle({ body: DOWN, colors, onDark: false });
  return `<g transform="translate(${round2(zone.right - 40 * size)} ${round2(top + 0.2)}) scale(${round2(size)})">${birds}</g>${ice}`;
}

// ── The small worlds behind the title ──

/** A polar station on stilts, so that the snow can blow through below. */
const researchStation: SceneryObject = {
  width: 31,
  height: 30,
  draw: ({ near, deep, rim, lit, warm, glint }) => `${stroked('M-10.6-9V-.8M-3.6-9V-.8M3.6-9V-.8M10.6-9V-.8M-12-.8H-9.2M-5-.8H-2.2M2.2-.8H5M9.2-.8H12', deep, 1.6)}${stroked('M-7.6-20L-8.8-23.4L-12.4-27.4', rim, 1.2)}
  <path d="M-13.2-22.6C-12.8-19.6-8.4-19.6-6-22.2C-4-24.6-4.2-28.4-6.6-29.4Z" fill="${lit}"/><circle cx="6.4" cy="-23.6" r="5.4" fill="${lit}"/><path d="M8.2-28.7C10.3-28 11.8-26 11.8-23.6C11.8-22 11.1-20.6 10-19.6C10.6-22.8 10-26 8.2-28.7Z" fill="${rim}"/>
  <path d="M-15-12.6V-16.4C-15-18.6-13.6-20-11.4-20H11.4C13.6-20 15-18.6 15-16.4V-12.6C15-10.4 13.6-9 11.4-9H-11.4C-13.6-9-15-10.4-15-12.6Z" fill="${near}"/><path d="M-14.8-17.6C-14.4-19.2-13.2-20-11.4-20H11.4C13.2-20 14.4-19.2 14.8-17.6Z" fill="${glint}"/>
  <path d="M-14.8-11.2H14.8C14.4-9.8 13.2-9 11.4-9H-11.4C-13.2-9-14.4-9.8-14.8-11.2Z" fill="${deep}"/><path d="M-11.6-16.2H-7.4V-12.8H-11.6ZM-5.3-16.2H-1.1V-12.8H-5.3ZM1.1-16.2H5.3V-12.8H1.1Z" fill="${lit}"/><path d="M7.4-16.2H11.6V-12.8H7.4Z" fill="${warm}"/>`,
};

/** A vehicle on tracks that drives over deep snow. */
const snowVehicle: SceneryObject = {
  width: 29,
  height: 20,
  draw: ({ near, deep, rim, lit, warm }) => `<rect x="-11.6" y="-6.4" width="24.8" height="6.4" rx="3.2" fill="${deep}"/>${[-8.2, -2.2, 3.8, 9.8].map((x) => `<circle cx="${x}" cy="-3.2" r="1.7" fill="${rim}"/>`).join('')}
  <path d="M5.4-10V-14.2H12.6V-10Z" fill="${near}"/><path d="M-9.8-10.4L-7.8-17.2C-7.6-18-7-18.4-6.2-18.4H3.4C4.4-18.4 5-17.8 5-16.8V-10.4Z" fill="${lit}"/><path d="M-7.8-11.4L-6.4-16.2H-2.6V-11.4ZM-1-16.2H3V-11.4H-1Z" fill="${deep}"/>
  <path d="M-11.8-6.8V-9.4C-11.8-10.4-11.2-11-10.2-11H12C13-11 13.4-10.4 13.4-9.6V-6.8Z" fill="${rim}"/><path d="M-11.8-8.8H13.4V-7.2H-11.8Z" fill="${warm}"/><rect x="-3" y="-20" width="3" height="2" rx=".8" fill="${warm}"/>${stroked('M-13.6-7.2C-12.6-5-12.6-2.8-13.6-.8', lit, 1.5)}`,
};

/** An ice core on its rack; every band is one layer of old snow. */
const iceCore: SceneryObject = {
  width: 24,
  height: 11,
  draw: ({ near, deep, rim, lit, warm, glint }) => `${stroked('M-8.8-.7L-7-5L-5.2-.7M5.2-.7L7-5L8.8-.7', near, 1.4)}<path d="M-11-6.2H11L10-4H-10Z" fill="${deep}"/><path d="M-10.2-11H10C11.8-11 11.8-5.6 10-5.6H-10.2Z" fill="${lit}"/>
  <path d="M-6.6-11H-5.4V-5.6H-6.6ZM-3-11H-.6V-5.6H-3ZM1-11H2.2V-5.6H1ZM8.6-11H9.6V-5.6H8.6Z" fill="${rim}"/><path d="M4.6-11H6.4V-5.6H4.6Z" fill="${warm}"/><ellipse cx="-10.2" cy="-8.3" rx="1.5" ry="2.7" fill="${glint}"/>`,
};

/** A balloon carries a small weather sensor up. */
const sensorBalloon: SceneryObject = {
  width: 10,
  height: 10,
  draw: ({ rim, lit, warm, glint }) => `${stroked('M0-.4V6', rim, 0.9)}<path d="M0-10C3-10 5-8 5-5.4C5-3 3-1.4 .9 .2H-.9C-3-1.4-5-3-5-5.4C-5-8-3-10 0-10Z" fill="${lit}"/><path d="M1.6-9.8C3.8-9.2 5-7.6 5-5.4C5-3 3-1.4 .9 .2C2.6-3 3-6.6 1.6-9.8Z" fill="${rim}"/>${stroked('M-3-6C-2.8-7-2.2-7.7-1.4-8', glint, 1)}<rect x="-1.9" y="5.6" width="3.8" height="4" rx=".9" fill="${warm}"/>`,
};

/** An iceberg that waves have hollowed out to an arch. */
const iceArch: SceneryObject = {
  width: 31,
  height: 30,
  draw: ({ near, deep, rim, lit, glint }) => `<path d="M8.6 0L7-7.4C6.4-12.8 3.8-16.6 .2-16.6C2.4-15 3.4-11.8 3.6-7.4L4 0Z" fill="${deep}"/><path d="M-15 0L-13.6-9L-11-17L-9.4-25L-3-30L5-27.4L11-21.4L12.6-12L15 0H8.6L7-7.4C6.4-12.8 3.8-16.6 .2-16.6C-3.6-16.6-6-12.8-6.4-7.4L-7.4 0Z" fill="${rim}"/>
  <path d="M-15 0L-13.6-9L-11-17L-9.4-25L-3-30L-4.4-21.4L-9-13L-10.4-5L-10.6 0Z" fill="${lit}"/><path d="M-9.4-25L-3-30L5-27.4L2.8-23.6L-4.4-21.4Z" fill="${glint}"/><path d="M11-21.4L12.6-12L15 0H11.6L9.2-11.4Z" fill="${near}"/>`,
};

const adultPenguin = ({ near, deep, lit, warm }: SceneryTones) =>
  `<path d="M-4.4-21.8C-2.4-21.8-.7-20.2-.3-17.8C-1.4-18.8-2.4-19.2-3.6-19Z" fill="${deep}"/><path d="M-7.8 0C-12-3.4-12.2-11-9-16.2C-8.2-17.6-8.4-19-7.8-20.4C-6.8-22.8-3.6-23-2.4-20.8C-1.8-19.8-2.2-18.2-3-17.2C-1.2-14.6-.6-11.4-.8-8C-1-4.6-1.8-1.6-3 0Z" fill="${deep}"/>` +
  `<path d="M-3.6-17C-1.6-14.6-1-11.4-1.2-8C-1.4-4.6-2.2-2-3.4-.6H-5.6C-8-4-8-11.8-3.6-17Z" fill="${lit}"/><path d="M-5.4-19.6C-4.4-19.8-3.6-18.8-3.8-17.6C-4-16.6-4.6-15.6-5.6-14.8C-6.4-16-6.6-19-5.4-19.6Z" fill="${warm}"/>` +
  `<path d="M-8.8-14.6C-7.6-13.8-7.2-11.6-7.4-9.4C-7.6-7-8.4-5-9.6-4C-11-6.6-10.8-11.8-8.8-14.6Z" fill="${near}"/>`;

/** Two adult emperor penguins bow to each other. */
const emperorPair: SceneryObject = {
  width: 24,
  height: 23,
  draw: (tones) => `${adultPenguin(tones)}<g transform="scale(-1 1)">${adultPenguin(tones)}</g>`,
};

/** A Weddell seal lifts its head and its hind flippers. */
const seal: SceneryObject = {
  width: 30,
  height: 13,
  draw: ({ near, deep, rim, lit, dark }) => `<path d="M-14.4-8.8C-14.2-9.8-13.4-10.4-12.6-10.6C-12-12-10.6-12.8-9-12.6C-6.8-12.2-6-10.6-5-9.4C-3.6-8.4-1.4-8.8 1-8.2C4-7.4 6.4-5.8 8.4-4.4C9.6-5.6 10-8 11.6-10C12.4-10.8 13.4-10 13-8.6C14-9.2 15-8.6 14.7-7.4C14-4 11.4-1.2 7.4-.4C3.4 .3-4 .3-7.6-.4C-10.2-1-11.4-3.4-11.6-6.4C-13-6.4-14.6-7-14.4-8.8Z" fill="${near}"/>
  <path d="M-11.6-6.4C-9.6-6-8.8-4.2-6.8-3.2C-2.4-1.4 3.6-1.4 9.6-1.2C6-.1 3.4 .2-.4 .2C-4 .2-6 0-7.6-.4C-10.2-1-11.4-3.4-11.6-6.4Z" fill="${lit}"/><path d="M-6-5.4C-4-3.6-2.6-1.6-.8-.2H-4.6C-6.4-1.4-7-3.6-6-5.4Z" fill="${deep}"/>
  <circle cx="-10.6" cy="-9.8" r="1" fill="${dark}"/><circle cx="-14" cy="-8.8" r=".7" fill="${dark}"/><g fill="${rim}"><circle cx=".6" cy="-5.8" r="1"/><circle cx="3.8" cy="-4.8" r=".9"/><circle cx="1.8" cy="-3.2" r=".7"/></g>`,
};

/** The full moon behind a thin cloud. */
const moon: SceneryObject = {
  width: 18,
  height: 6,
  draw: ({ rim, lit, glint }) => `<circle cx="1" cy="0" r="5.8" fill="${lit}"/><g fill="${rim}"><circle cx="-.8" cy="-2.2" r="1.3"/><circle cx="3.4" cy="-1" r="1"/><circle cx="1.6" cy="-4" r=".7"/></g>
  <path d="M-7.4 5.2C-9.4 5.2-9.4 2.6-7.4 2.6C-6.4 .8-3.6 .8-2.6 2.4C-1 1.4 1.2 2 1.6 3.2C3.6 2.6 4.8 5.2 2.8 5.2Z" fill="${glint}"/>`,
};

export const penguinsMore: MoreDrawings = {
  subjects: [
    {
      name: 'Sliding penguin',
      standing: { outline: [[-52, -52, -18, -26], [-15, -58, 9, -36], [-36, -39, 40, -20], [-48, -22, 47, 0]], draw: penguinOnSlope },
      closeup: { outline: [[-60, -62, -13, -28], [-41, -36, 40, 0], [36, -19, 60, 0]], draw: penguinOnLine, drawFront: flipperOverLine },
    },
    {
      name: 'Huddled chicks',
      coat: { onLight: DOWN, onDark: '#AEBDCF', closeup: DOWN },
      standing: { outline: [[-8, -70, 25, -48], [-20, -50, 27, -38], [-31, -38, 38, 0]], draw: (context) => huddle(context) },
      closeup: { outline: [[-16, -82, 39, -40], [-38, -48, 42, -20], [-50, -20, 56, 0]], draw: huddleBehindLine, drawFront: wingsOverLine },
    },
    ...penguinsSubjects,
  ],
  sceneries: [
    { far: 'clouds', near: 'hills', specks: 'stars', farHeight: 0.36, nearHeight: 0.14, objects: [researchStation, snowVehicle, iceCore], inTheAir: sensorBalloon },
    { far: 'hills', near: 'clouds', specks: 'dots', farHeight: 0.3, nearHeight: 0.18, objects: [iceArch, emperorPair, seal], inTheAir: moon },
  ],
  headingIcons: [snowflakeIcon, eggIcon],
  bottomBorders: [tracksInSnow, icicles],
};
