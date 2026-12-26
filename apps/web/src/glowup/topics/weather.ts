/** Weather and climate: a soft, smiling cloud that waits under its own umbrella. */
import { WHITE, alike, fromHsl, hslOf, mix, shadingFor, turn } from '../drawing/colors';
import { eyes, smile } from '../drawing/face';
import { round2 } from '../drawing/svg';
import type { BorderContext, Box, DrawContext, SceneryObject, Topic } from '../drawing/types';
import type { LookColors } from '@postr/shared';

const COLORS: LookColors = {
  main: '#8CC9F5', dark: '#15304F', night: '#15304F', bright: '#F2643D', chart: '#1A56B8', chart2: '#C7472F',
};

// ── Cloud outlines, used by the subject, the border and the small world ──

type Point = readonly [x: number, y: number];

/** One round part of a cloud: the middle of a circle and its radius. */
export type Puff = readonly [x: number, y: number, r: number];

/** Part of a circle, clockwise between two angles in radians, as curves of at most a quarter turn each. */
function arc([middleX, middleY, r]: Puff, startAngle: number, endAngle: number): string {
  const count = Math.max(1, Math.ceil(Math.abs(endAngle - startAngle) / (Math.PI / 2) - 1e-6));
  const step = (endAngle - startAngle) / count;
  const handle = (4 / 3) * Math.tan(step / 4) * r; // the handle length that makes a cubic curve follow a circle
  const pointAt = (angle: number): Point => [middleX + r * Math.cos(angle), middleY + r * Math.sin(angle)];
  const curve = (_: unknown, i: number) => {
    const from = startAngle + i * step;
    const to = startAngle + (i + 1) * step;
    const [fromX, fromY] = pointAt(from);
    const [toX, toY] = pointAt(to);
    const firstHandle = `${round2(fromX - handle * Math.sin(from))} ${round2(fromY + handle * Math.cos(from))}`;
    const secondHandle = `${round2(toX + handle * Math.sin(to))} ${round2(toY - handle * Math.cos(to))}`;
    return `C${firstHandle} ${secondHandle} ${round2(toX)} ${round2(toY)}`;
  };
  return Array.from({ length: count }, curve).join('');
}

/** The upper of the two points where neighboring puffs cross. */
function crossing([leftX, leftY, leftRadius]: Puff, [rightX, rightY, rightRadius]: Puff): Point {
  const [dx, dy] = [rightX - leftX, rightY - leftY];
  const distance = Math.hypot(dx, dy);
  const along = (leftRadius * leftRadius - rightRadius * rightRadius + distance * distance) / (2 * distance);
  const across = Math.sqrt(Math.max(0, leftRadius * leftRadius - along * along));
  return [leftX + (along * dx + across * dy) / distance, leftY + (along * dy - across * dx) / distance];
}

/**
 * One outline for a whole cloud, so that light falls on it as on one body.
 * The puffs run from left to right and each overlaps the next; the first and
 * the last stand on the flat base. `grow` makes every puff larger (or smaller,
 * when negative); `base` is the height of the flat side.
 */
export function cloud(puffs: readonly Puff[], grow = 0, base = grow): string {
  const grown = puffs.map(([x, y, r]): Puff => [x, y, r + grow]);
  const touchesBase = ([x, y, r]: Puff, side: -1 | 1): Point => [x + side * Math.sqrt(Math.max(0, r * r - (base - y) ** 2)), base];
  const start = touchesBase(grown[0]!, -1);
  const crossings = grown.slice(1).map((puff, i) => crossing(grown[i]!, puff));
  const corners = [start, ...crossings, touchesBase(grown[grown.length - 1]!, 1)];
  const arcs = grown.map((puff, i) => {
    const angleTo = ([x, y]: Point) => Math.atan2(y - puff[1], x - puff[0]);
    const from = angleTo(corners[i]!);
    const to = angleTo(corners[i + 1]!);
    return arc(puff, from, to <= from ? to + 2 * Math.PI : to); // always clockwise, over the top
  });
  return `M${round2(start[0])} ${round2(base)}${arcs.join('')}Z`;
}

// ── The cloud under its umbrella, standing and in Close-up ──

const BODY_PUFFS: readonly Puff[] = [[-15.6, -7.8, 8.6], [-8, -19.4, 13.9], [7.6, -17.6, 11.8], [15.6, -7, 7.8]];

/** Three flat tones: the whole outline in shade, on it slightly smaller puffs in light, and on those the body. */
function softCloud(body: string, lit: string, shaded: string): string {
  const layer = (towardLight: number, color: string) => {
    const moved = BODY_PUFFS.map(([x, y, r]): Puff => [x - 0.78 * towardLight, y - 0.62 * towardLight, r]);
    return `<path d="${cloud(moved, -1.8, -2.5)}" fill="${color}"/>`;
  };
  return `<g data-flat="1"><path d="${cloud(BODY_PUFFS)}" fill="${shaded}"/>${layer(1.8, lit)}${layer(0.6, body)}</g>`;
}

// The umbrella is drawn upright around the middle of its rim.
const HALF_WIDTH = 24;
const CANOPY_HEIGHT = 20;

/** Where the ribs end along the rim, from left to right, as shares of half the width; the rim bulges down in the middle. */
const RIB_ENDS = [-1, -0.66, -0.23, 0.23, 0.66, 1].map((share): Point => [share * HALF_WIDTH, 1.4 * (1 - share * share)]);

const pair = ([x, y]: Point) => `${round2(x)} ${round2(y)}`;

const ribRadii = ([x, y]: Point) => `${round2(Math.abs(x))} ${round2(CANOPY_HEIGHT + y)}`;

const ribUp = (end: Point) => `A${ribRadii(end)} 0 0 ${end[0] < 0 ? 1 : 0} 0 ${-CANOPY_HEIGHT}`;

const ribDown = (end: Point) => `A${ribRadii(end)} 0 0 ${end[0] < 0 ? 0 : 1} ${pair(end)}`;

/** The hem hangs between two ribs in a shallow arch; `raised` lifts it a little more. */
function hem(from: Point, to: Point, raised = 0): string {
  const sag = Math.abs(to[0] - from[0]) * 0.2 * 2;
  const middle: Point = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - sag - raised];
  return `Q${pair(middle)} ${pair(to)}`;
}

/** The canopy: one piece of cloth with two white panels, the second and the fourth of five. */
function canopy(cloth: string): string {
  const ribEnd = (i: number) => RIB_ENDS[i]!;
  // The cloth stops a little higher under the white panels, so no thin edge of it shows.
  const hems = [4, 3, 2, 1, 0].map((i) => hem(ribEnd(i + 1), ribEnd(i), i % 2 ? 1.6 : 0)).join('');
  const whole = `M${pair(ribEnd(0))}${ribUp(ribEnd(0))}${ribDown(ribEnd(5))}${hems}Z`;
  const panel = (i: number) => `M${pair(ribEnd(i))}${ribUp(ribEnd(i))}${ribDown(ribEnd(i + 1))}${hem(ribEnd(i + 1), ribEnd(i))}Z`;
  return `<path d="${whole}" fill="${cloth}"/><path d="${panel(1)}${panel(3)}" fill="${WHITE}"/>`;
}

/** The umbrella leans over the cloud, with its crook on the ledge. The origin is the grip, just above the crook. */
function umbrella(cloth: string): string {
  const stickLength = 33.6; // from the grip up to the rim
  const tip = round2(-stickLength - CANOPY_HEIGHT - 2.2);
  const stick = `<path d="M0${tip}V5.8A3.2 3.2 0 0 1-6.4 5.8V4.6" fill="none" stroke="${cloth}" stroke-width="2.5" stroke-linecap="round"/>`;
  return `<g transform="translate(16.6 -11) rotate(-22.5)">${stick}<g data-lit=".7" transform="translate(0 ${-stickLength})">${canopy(cloth)}</g></g>`;
}

function cheeks(color: string): string {
  const [x, y, gap] = [-5.4, -9.4, 24];
  const width = 2.6; // half of one cheek
  const height = round2(width * 0.62);
  const cheek = (side: -1 | 1) =>
    `M${round2(x + (side * gap) / 2 - width)} ${y}a${width} ${height} 0 1 1 ${2 * width} 0a${width} ${height} 0 1 1-${2 * width} 0Z`;
  return `<path data-flat="1" d="${cheek(-1)}${cheek(1)}" fill="${color}"/>`;
}

/** Every tone of the cloud comes from the body's own color, so it stays one soft shape on any banner. */
function cloudWithUmbrella({ body, line, colors }: DrawContext): string {
  const skyBlue = 205; // the hue its shade leans toward
  const shaded = turn(body, 5, -0.12, skyBlue);
  const lit = shadingFor(colors)(body)[0] ?? WHITE;
  const [, saturation, lightness] = hslOf(body);
  const blush = fromHsl([10, Math.min(0.8, Math.max(0.6, saturation)), lightness - 0.07]); // as pale or as dark as the body
  const cloth = alike(body, colors.bright) ? colors.chart : colors.bright;
  // Slightly larger eyes in a darker tone lie under the real ones: a thin ring that lifts the white off a pale cloud.
  const ring = mix(body, shaded, 0.8);
  const eyeRings = eyes(-4.55, -16.3, 12.7, 15.4, { white: ring, pupil: ring });
  const face = `${cheeks(blush)}${eyeRings}${eyes(-4.7, -16.6, 11.8, 15.4, { pupil: colors.dark })}${smile(-6, -7.6, 5.7, line)}`;
  return `<g>${softCloud(body, lit, shaded)}
  ${umbrella(cloth)}
  ${face}</g>`;
}

const OUTLINE: readonly Box[] = [
  [-6.2, -64, 11.6, -61], [-11.4, -61.4, 21.6, -57], [-15, -57.4, 25, -53], [-18.4, -53.4, 26.3, -46.6],
  [-19.6, -46.8, 13.2, -32.2], [-22.2, -32.4, 19.6, -14.6], [-24.4, -15, 23.6, 0],
];

// ── Heading icon and bottom border ──

/** The same umbrella, with a stick thick enough for a small icon. */
const umbrellaIcon = (color: string) =>
  `<g transform="translate(-.05 .2) rotate(-16) scale(.97)"><path d="M0-5V-5.5" stroke="${color}" stroke-width="1.7" stroke-linecap="round"/><path d="M0-1V3.6A1.55 1.55 0 0 0 3.1 3.6V3.3" fill="none" stroke="${color}" stroke-width="1.75" stroke-linecap="round"/><path d="M-5.9 .5A5.9 5.7 0 0 1 5.9 .5Q3.95-1.5 1.97 .5Q0-1.5-1.97 .5Q-3.95-1.5-5.9 .5Z" fill="${color}" stroke="${color}" stroke-width=".5" stroke-linejoin="round"/></g>`;

const BORDER_PUFFS: readonly Puff[] = [[-5.4, -2.7, 2.7], [-1.6, -4.8, 3.8], [3.6, -3.4, 3.4]];

/** The sun coming out behind a small cloud. A white edge separates the cloud from the sun. */
function sunBehindCloud(x: number, y: number, size: number, colors: LookColors): string {
  const ray = (angle: number) =>
    `<rect x="-1.2" y="-15.2" width="2.4" height="4" rx="1.2" transform="rotate(${angle})" fill="${colors.bright}"/>`;
  const rays = [-68, -34, 0, 34].map(ray).join('');
  const halfSun = `<path d="M-9.4 0${arc([0, 0, 9.4], -Math.PI, 0)}Z" fill="${colors.bright}"/>`;
  const whiteEdge = `<path d="${cloud(BORDER_PUFFS, 0.9)}" fill="${WHITE}" data-flat="1"/>`;
  const smallCloud = `<path d="${cloud(BORDER_PUFFS)}" fill="${colors.main}"/>`;
  return `<g transform="translate(${round2(x)} ${round2(y)}) scale(${round2(size)})"><g transform="translate(-3 0)">${rays}${halfSun}</g><g transform="translate(6.2 0)">${whiteEdge}${smallCloud}</g></g>`;
}

const puddle = (x: number, y: number, width: number, height: number, color: string) =>
  `<g transform="translate(${round2(x)} ${round2(y)}) scale(${round2(width)} ${round2(height)})"><path d="M-12 .2C-12-1.4-8.4-2-4.6-1.9C-2.4-2.8 4.4-2.9 6.6-1.7C10-1.7 12.4-.8 12.2 .5C12 1.8 8.6 2.1 5.6 1.9C3 2.8-4.4 2.8-6.6 1.9C-9.6 2-12 1.4-12 .2Z" fill="${color}"/><path d="M-6.4 0C-4.6-.7-2.4-.9-.2-.8M3.4 .7H6" fill="none" stroke="${WHITE}" stroke-width=".9" stroke-linecap="round"/></g>`;

/** After the rain: a thin line with large and small puddles in turn. The sun comes out at its end where there is room. */
function puddles({ colors, zone }: BorderContext): string {
  const lineWidth = 1.4;
  const height = Math.min(6, zone.thin) / 6; // 1 = a puddle as drawn
  const middle = zone.bottom - 2.7 * height;
  const sunSize = zone.tall ? (Math.min(18, zone.tall) - 2) / 16 : 0;
  const puddlesEnd = zone.right - 28 * sunSize;
  const count = Math.max(1, Math.round((puddlesEnd - zone.left) / 74));
  const spacing = (puddlesEnd - zone.left) / count;
  const spots = Array.from({ length: count }, (_, i) => {
    const width = (0.6 + 0.4 * height) * (i % 2 ? 0.72 : 1);
    return { x: zone.left + spacing * (i + 0.5), width, room: 12.4 * width + 3 }; // the line stops 3 units before the water
  });

  const starts = [zone.left + lineWidth / 2, ...spots.map(({ x, room }) => x + room)];
  const ends = [...spots.map(({ x, room }) => x - room), zone.right - lineWidth / 2 - 6 * sunSize];
  const pieces = starts.map((start, i) => `M${round2(start)} ${round2(middle)}H${round2(ends[i]!)}`).join('');
  const line = `<path d="${pieces}" stroke="${colors.main}" stroke-width="${lineWidth}" stroke-linecap="round"/>`;

  const water = spots.map(({ x, width }) => puddle(x, middle, width, height, colors.main)).join('');
  const sun = sunSize ? sunBehindCloud(zone.right - 13.2 * sunSize, middle + 0.7, sunSize, colors) : '';
  return `<g data-flat="1">${line}${water}</g>${sun}`;
}

// ── The small world behind the title: a weather station ──

/** A mast with three spinning wind cups on top and a wind vane below. The cup in front is seen from its other side. */
const windMast: SceneryObject = {
  width: 28.4,
  height: 33,
  draw: ({ rim, deep, lit, warm }) => {
    const cup = (x: number, height: number, r: number, sweep: 0 | 1) =>
      `<path d="M${x}-${height + r}A${r} ${r} 0 0 ${sweep} ${x}-${height - r}Z" fill="${warm}"/><ellipse cx="${x}" cy="-${height}" rx="${r * 0.3}" ry="${r}" fill="${deep}"/>`;
    const cups = `${cup(-10.6, 28.4, 4.4, 1)}${cup(9.4, 28.4, 4.4, 1)}${cup(2, 24.6, 5, 0)}`;
    return `<path d="M-9 0L-1.4-10V-6L-5.8 0ZM9 0L1.4-10V-6L5.8 0Z" fill="${rim}"/><path d="M-9-28.4H10" stroke="${rim}" stroke-width="1.8"/><path d="M-1.6 0V-28H1.6V0Z" fill="${rim}"/><path d="M.4 0V-28H1.6V0Z" fill="${deep}"/>
  <path d="M-14-13.4L-7.2-17.6V-15H6L9-18H14L11.2-13.4L14-8.8H9L6-11.8H-7.2V-9.2Z" fill="${lit}"/>${cups}`;
  },
};

/** The box with slatted sides that keeps thermometers in the shade. */
const thermometerBox: SceneryObject = {
  width: 22.8,
  height: 22,
  draw: ({ rim, near, lit, glint }) => `<path d="M-8.4 0L-6.8-7H-4.2L-5.4 0ZM8.4 0L6.8-7H4.2L5.4 0Z" fill="${rim}"/><rect x="-9" y="-19" width="18" height="13" fill="${lit}"/><path d="M5.6-19H9V-6H5.6Z" fill="${rim}"/>
  <path d="M-7-15.8H3.8M-7-13.1H3.8M-7-10.4H3.8M-7-7.7H3.8" stroke="${near}" stroke-width="1.2"/><path d="M-11.4-18.2L-9.4-22H9.4L11.4-18.2Z" fill="${glint}"/><path d="M6.6-22H9.4L11.4-18.2H7.6Z" fill="${rim}"/>`,
};

/** A wide funnel over a glass with a scale, partly filled with rain. */
const rainGauge: SceneryObject = {
  width: 16,
  height: 14,
  draw: ({ far, deep, lit, warm, glint }) =>
    `<rect x="-5" y="-11" width="10" height="10.2" fill="${glint}"/><path d="M-3.8-5.4H3.8V-1H-3.8Z" fill="${far}"/><path d="M1.4-8.2H3.8M1.4-6.2H3.8M1.4-4.2H3.8" stroke="${deep}" stroke-width=".8"/><path d="M-8-14H8L5-9.8H-5Z" fill="${warm}"/><rect x="-7" y="-1.6" width="14" height="1.6" rx=".8" fill="${lit}"/>`,
};

const DRIFTING_PUFFS: readonly Puff[] = [[-4.4, -3.6, 3.6], [-0.2, -5.8, 4.4], [4.6, -3.4, 3.4]];

const driftingCloud: SceneryObject = {
  width: 16,
  height: 10.4,
  draw: ({ lit }) => `<g transform="translate(0 5.1)"><path d="${cloud(DRIFTING_PUFFS)}" fill="${lit}"/></g>`,
};

export const weather: Topic = {
  id: 'weather',
  seed: 'weather',
  colors: COLORS,
  coat: { onLight: '#DCEBFB', onDark: '#C4DFFA', closeup: 'main' },
  standing: { outline: OUTLINE, largest: 1.16, draw: cloudWithUmbrella },
  closeup: { outline: OUTLINE, largest: 1.6, draw: cloudWithUmbrella },
  scenery: {
    far: 'clouds',
    near: 'hills',
    specks: 'dots',
    farHeight: 0.5,
    nearHeight: 0.26,
    objects: [windMast, thermometerBox, rainGauge],
    inTheAir: driftingCloud,
  },
  headingIcon: umbrellaIcon,
  bottomBorder: puddles,
};
