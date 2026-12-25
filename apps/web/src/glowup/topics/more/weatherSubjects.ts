/** Two more subjects for the topic `weather`: a rainbow with both feet in the clouds, and a rooster on a weather vane. */
import { WHITE, mix, shadingFor } from '../../drawing/colors';
import { eye, eyes, smile } from '../../drawing/face';
import { filled, round2, stroked } from '../../drawing/svg';
import type { DrawContext, Subject } from '../../drawing/types';
import type { LookColors } from '@postr/shared';
import { cloud, type Puff } from '../weather';

// ── The rainbow ──

/** From the outside to the inside, as in the sky: red is always on top. */
const BANDS = ['#F2543D', '#FFC22E', '#49B882', '#2F86DE', '#7A58C8'];

interface Bow {
  /** The radius of the red band's outer side. */
  outer: number;
  /** How wide one band is. */
  band: number;
  /** How high the middle of the circle is. */
  middle: number;
}

/** A rainbow is part of a circle. Below its middle it goes straight down, hidden in the clouds. */
function bow({ outer, band, middle }: Bow): string {
  const bands = BANDS.map((color, i) => {
    const r = round2(outer - i * band);
    const inner = round2(i < BANDS.length - 1 ? r - band - 0.5 : r - band); // each band lies a little under the next, so no gap shows
    return filled(`M${-r}-3V${middle}A${r} ${r} 0 0 1 ${r} ${middle}V-3H${inner}V${middle}A${inner} ${inner} 0 0 0 ${-inner} ${middle}V-3Z`, color);
  });
  return `<g data-flat="1">${bands.join('')}</g>`;
}

const larger = (puffs: readonly Puff[], size: number, right = 0, down = 0): readonly Puff[] =>
  puffs.map(([x, y, r]): Puff => [x * size + right, y * size + down, r * size]);

/** The whole outline in shade, and on it slightly smaller puffs in light and in the cloud's own color. `base` is the height of the flat side. */
function softCloud(puffs: readonly Puff[], color: string, colors: LookColors, size = 1, base = 0): string {
  const [lit, shaded] = shadingFor(colors)(color);
  const layer = (toLight: number, smaller: number, tone: string) => {
    const moved = puffs.map(([x, y, r]): Puff => [x - 0.8 * toLight * size, y - 0.7 * toLight * size, r]);
    return filled(cloud(moved, -smaller * size, base - 2.2 * size), tone);
  };
  const body = lit ? layer(1.2, 1.2, lit) + layer(0.4, 1.3, color) : layer(1.1, 1.1, color);
  return `<g data-flat="1">${filled(cloud(puffs, 0, base), shaded ?? color)}${body}</g>`;
}

const SMALL_PUFFS: readonly Puff[] = [[-33.6, -6, 7], [-25.6, -13.4, 9], [-14, -9.8, 7.6], [-8.4, -5, 5.9]];
const LARGE_PUFFS: readonly Puff[] = [[7.4, -6, 7], [15, -16.6, 9.6], [27, -18.6, 12.4], [35.8, -7, 8]];

/** Eyes, cheeks and mouth of the large cloud, as wide as its eyes are apart. (x, y) is between the eyes. */
function cloudFace({ body, line, colors }: DrawContext, x: number, y: number, size: number): string {
  const cheek = (side: 1 | -1) => `<ellipse cx="${round2(x + side * 11.2 * size)}" cy="${round2(y + 6.6 * size)}" rx="${round2(2.4 * size)}" ry="${round2(1.6 * size)}"/>`;
  return `<g data-flat="1" fill="${mix(mix(body, WHITE, 0.5), colors.bright, 0.46)}">${cheek(-1)}${cheek(1)}</g>${eyes(x, y, 10.4 * size, 13.8 * size, { pupil: colors.dark, shade: mix(body, colors.dark, 0.12) })}${smile(x - 0.6 * size, y + 8.6 * size, 5.8 * size, line)}`;
}

function standingRainbow(context: DrawContext): string {
  const { body, colors } = context;
  return `${bow({ outer: 34, band: 4, middle: -21 })}${softCloud(SMALL_PUFFS, body, colors)}${softCloud(LARGE_PUFFS, body, colors)}${cloudFace(context, 21.4, -17.4, 1)}`;
}

/** The same bow rises from behind the line. */
const largeBow = () => bow({ outer: 52, band: 6.4, middle: -13 });

const LARGE = 1.42;
const SMALL = 1.24;

/** Its clouds lie on the line, with an edge of white paper around them. */
function cloudsOnTheLine(context: DrawContext): string {
  const { body, colors } = context;
  const base = 5;
  const clouds = [larger(SMALL_PUFFS, SMALL, -8.6, base), larger(LARGE_PUFFS, LARGE, -2.4, base)];
  const edges = clouds.map((puffs) => filled(cloud(puffs, 1.8, base + 1.8), WHITE)).join('');
  return `<g data-flat="1">${edges}</g>${clouds.map((puffs, i) => softCloud(puffs, body, colors, i ? LARGE : SMALL, base)).join('')}${cloudFace(context, 28, -19.8, LARGE)}`;
}

const rainbow: Subject = {
  name: 'Rainbow',
  coat: { onLight: '#F3F9FF', onDark: '#E6F2FD', closeup: '#CFE6FA' },
  standing: { outline: [[-18.2, -55.1, 18.2, -49.7], [-26.6, -49.7, 26.6, -42], [-32.9, -42, 32.9, -29.8], [-34.6, -29.8, 39.5, -14], [-40.7, -14, 43.9, 0]], largest: 1.25, draw: standingRainbow },
  closeup: { outline: [[-25.3, -65.1, 25.3, -58], [-36.8, -58, 36.8, -49.8], [-45.4, -49.8, 45.4, -38.4], [-52.5, -38.4, 55.4, -16], [-59, -16, 59.8, 0]], largest: 1, draw: largeBow, drawFront: cloudsOnTheLine },
};

// ── The weather vane ──

const GOLD = '#FFC145';
const COMB = '#D42C3C';

const ROOSTER =
  'M-13-43.6C-17.4-43.6-20-40.6-20-37C-20-33-20.6-30-21.6-26C-23.8-16.6-17-5.6-4.6-5.6C6-5.6 14.4-12.6 17-25.6' +
  'C11-22.4 3.6-22.8-.6-27.4C-4.4-31.6-4.4-36-6-39.2C-7.4-42-10-43.6-13-43.6Z';

/** Three sickle feathers, the longest on top. */
const TAIL = [
  'M9-18C8-36 14-49 26-49C34.8-49 39.8-42.4 38.6-34.4Q38-32 36.2-33.8C33.2-37.6 29.6-38.8 25.6-37C20.2-34.6 17.4-28 16.4-18Z',
  'M10-17C12-31 19-39.2 28-38.2C34.8-37.4 38.2-31.8 36.8-25Q36-22.8 34.4-24.4C31.8-27.4 28.6-28 25-26C20.4-23.4 17.6-19 15-14Z',
  'M9-16C14-24.6 20.6-28.8 28-27.6C33.8-26.6 35.8-22 34-16.4Q33-14.4 31.4-16C29-18.4 26.4-18.6 23.2-16.8C19.6-14.8 15.6-12.8 10-12.8Z',
];

/** The rooster looks into the wind, like the arrow under him. (0, 0) is between his feet. */
function rooster({ body, colors, onDark }: DrawContext): string {
  const [blue, pale] = onDark ? [mix(colors.chart, colors.main, 0.36), colors.main] : [colors.chart, mix(colors.chart, colors.main, 0.55)];
  const tail = TAIL.map((path, i) => filled(path, i === 1 ? pale : blue)).join('');
  const legs = stroked('M-8.8-7V-1.1M1-7V-1.1M-13-1.1H-6.8M-3.2-1.1H3', GOLD, 2.2);
  const comb = filled('M-17.6-40C-20.4-45-17.6-49.6-14.8-46.6C-14.4-51.6-9.4-51.6-9.4-46.8C-7-49.8-3-47-5-42.6C-6-40-9-39-12-39Z', COMB);
  const beak = filled('M-19-40.8C-22.8-40.6-25.8-38.8-27.4-35.8Q-27.8-34.8-26.6-34.7C-24-34.4-21.4-34.3-18.8-34.6Z', GOLD);
  const wattle = filled('M-19-35C-22.8-33.8-24.8-28.8-23-26.6C-21-24.4-17.2-26.4-16.8-30.6C-16.6-32.8-17.4-34.4-19-35Z', COMB);
  const wing = filled('M-11-19.6C-9-25 3-25 13.4-18.8C11.8-15.4 9-14.2 6.6-14.6C5.6-11.6 2.6-10.6 .2-11.4C-1.4-9.2-4.6-8.8-6.8-10.2C-10.2-12.2-12-16-11-19.6Z', mix(body, GOLD, 0.6));
  const mouth = stroked('M-26.2-35.9C-23.8-35.5-21.2-35.7-19.6-37.2', mix(GOLD, COMB, 0.5), 1);
  return `${tail}<g data-flat="1">${legs}${comb}</g>${filled(ROOSTER, body)}<g data-flat="1">${beak}${mouth}${wattle}</g>${wing}${eye(-13.4, -36.8, 7.6, { pupil: colors.dark })}`;
}

/** The arrow that turns into the wind; (0, 0) is the middle of its shaft. A line of its own color gives it soft corners. */
const arrow = (color: string) =>
  `<path data-flat="1" d="M-37 0L-26.4-5.8V-.9H25.2L29-5.4H36.8L33 0L36.8 5.4H29L25.2 .9H-26.4V5.8Z" fill="${color}" stroke="${color}" stroke-width="1.4" stroke-linejoin="round"/>`;

/** On the gable of a house. */
function standingVane(context: DrawContext): string {
  const { colors, onDark } = context;
  const iron = onDark ? colors.main : colors.dark;
  return `<g data-flat="1">${stroked('M0-10V-29', iron, 3, 'butt')}<circle cy="-20.4" r="3.4" fill="${GOLD}"/>${filled('M0-12L18 0H-18Z', '#FFE9C9')}${filled('M-3.4-1.8A3.4 3.4 0 0 1 3.4-1.8Z', colors.chart)}</g>
  ${filled('M-1.6-15.2Q0-16.4 1.6-15.2L25-1.6Q26 0 24.4 0H17.4L0-9.8L-17.4 0H-24.4Q-26 0-25-1.6Z', colors.chart2)}
  <g transform="translate(0 -29)">${arrow(iron)}<g transform="translate(0 -1.4) scale(.92)">${rooster(context)}</g></g>`;
}

const largeRooster = (context: DrawContext) => `<g transform="translate(-4 -1.6) scale(1.56)">${rooster(context)}</g>`;

/** The line under the title is the shaft of his arrow. */
function arrowOnTheLine({ colors }: DrawContext): string {
  const gaps = stroked('M-41 0H-34M32 0H40.4', WHITE, 3, 'butt'); // the line stops before the arrow's two ends
  return `<g data-flat="1" transform="translate(-4 0) scale(1.4)">${gaps}${arrow(colors.dark)}</g>`;
}

const vane: Subject = {
  name: 'Weather vane',
  coat: { onLight: 'bright', onDark: '#FF7A52', closeup: 'bright' },
  standing: { outline: [[-25.4, -76.9, 35.8, -42], [-17.5, -42, 10.4, -35.4], [-37.8, -35.4, 37.6, -22.4], [-14.5, -22.4, 14.5, -7.6], [-25.5, -7.6, 25.5, 0]], draw: standingVane },
  closeup: { outline: [[-33.5, -80.3, 55.6, -65.2], [-47, -65.2, 56.6, -53], [-40.4, -53, 54, -21.5], [-33.7, -21.5, 13.6, -9], [-56.9, -9, 48.6, 0]], draw: largeRooster, drawFront: arrowOnTheLine },
};

export const weatherSubjects: readonly Subject[] = [rainbow, vane];
