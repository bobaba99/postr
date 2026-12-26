/** More for brain and mind: a nerve cell in a cell lab, and a thinking head among psychology's classic tests. */
import { WHITE, alike, mix, shadingFor, turn } from '../../drawing/colors';
import { eye, eyes, smile } from '../../drawing/face';
import { round2, stroked } from '../../drawing/svg';
import type { BorderContext, Box, DrawContext, MoreDrawings, SceneryObject } from '../../drawing/types';
import { BRAIN_PINK, brainTones, roundEnded, wholeBrain } from '../brainShape';
import { brainSubjects } from './brainSubjects';

const LAMPLIGHT = '#FFC44D'; // a lit bulb, and nerve cells by night

type Point = readonly [x: number, y: number];

const radians = (degrees: number): number => (degrees * Math.PI) / 180;
const moved = ([x, y]: Point, degrees: number, length: number): Point => [
  x + length * Math.cos(radians(degrees)), y + length * Math.sin(radians(degrees)),
];
const text = ([x, y]: Point): string => `${round2(x)} ${round2(y)}`;

// ── A nerve cell's body with its dendrites ──

/** One end of a branch: how far it turns away from the branch, in degrees, and how long it is. */
type Twig = readonly [turn: number, length: number];

/** A branch leaves the body at `degrees` (0 = right, 90 = down), and after `length` it splits into its twigs. */
interface Branch {
  degrees: number;
  length: number;
  twigs: readonly Twig[];
  /** Half of its foot on the body, in degrees. */
  foot?: number;
}

interface CellShape {
  middle: Point;
  /** Half the width and half the height of the body. */
  size: Point;
  /** Half the width of a twig. */
  twig: number;
  branches: readonly Branch[];
}

/** One long curve that leaves a place in one direction and arrives at another in a second one. `near` and `far` = its handles, as shares of the way. */
function curve(from: Point, leaving: number, to: Point, arriving: number, near: number, far: number): string {
  const way = Math.hypot(to[0] - from[0], to[1] - from[1]);
  return `C${text(moved(from, leaving, way * near))} ${text(moved(to, arriving + 180, way * far))} ${text(to)}`;
}

/** Clockwise around the cell: along the round body to a branch, around its twigs, and back to the body. */
function cellOutline({ middle, size: [across, up], twig, branches }: CellShape): string {
  const onBody = (degrees: number): Point => [middle[0] + across * Math.cos(radians(degrees)), middle[1] + up * Math.sin(radians(degrees))];
  const alongBody = (degrees: number) => (Math.atan2(up * Math.cos(radians(degrees)), -across * Math.sin(radians(degrees))) * 180) / Math.PI;
  const footOf = ({ foot = 17 }: Branch) => foot;

  const around = branches.map((branch, i) => {
    const { degrees, length } = branch;
    const [from, to] = [degrees - footOf(branch), degrees + footOf(branch)];
    const split = moved(onBody(degrees), degrees, length);
    const twigs = branch.twigs.map(([turn, reach]) => {
      const direction = degrees + turn;
      const end = moved(split, direction, reach);
      return { direction, start: moved(end, direction - 90, twig), stop: moved(end, direction + 90, twig) };
    });
    const [first, last] = [twigs[0]!, twigs[twigs.length - 1]!];
    const tips = twigs.map(({ direction, start, stop }, k) => {
      const cap = `A${twig} ${twig} 0 0 1 ${text(stop)}`;
      const next = twigs[k + 1];
      if (!next) return cap;
      const between = (direction + next.direction) / 2;
      const crotch = moved(split, between, twig * 1.5);
      return `${cap}${curve(stop, direction + 180, crotch, between + 90, 0.5, 0.3)}${curve(crotch, between + 90, next.start, next.direction, 0.3, 0.5)}`;
    });
    return [
      i ? `A${across} ${up} 0 0 1 ${text(onBody(from))}` : `M${text(onBody(from))}`,
      curve(onBody(from), alongBody(from), first.start, first.direction, 0.3, 0.52),
      ...tips,
      curve(last.stop, last.direction + 180, onBody(to), alongBody(to), 0.52, 0.3),
    ].join('');
  });
  const start = branches[0]!;
  return `${around.join('')}A${across} ${up} 0 0 1 ${text(onBody(start.degrees - footOf(start)))}Z`;
}

// ── Its long fiber, the axon, in sleeves of myelin ──

interface Axon {
  /** Where it leaves the body, and the direction it leaves in. */
  from: Point;
  degrees: number;
  /** It has turned straight down at `corner` and ends at the height `end`. */
  corner: Point;
  end: number;
  width: number;
  sleeve: { width: number; length: number; gap: number };
}

/** The place `length` units along an arc and then straight down from its end, and how far the line is turned there. */
function placeAlong([from, handle1, handle2, corner]: readonly [Point, Point, Point, Point]) {
  const STEPS = 48;
  const points = Array.from({ length: STEPS + 1 }, (_, i): Point => {
    const t = i / STEPS;
    const at = (axis: 0 | 1) =>
      (1 - t) ** 3 * from[axis] + 3 * (1 - t) ** 2 * t * handle1[axis] + 3 * (1 - t) * t ** 2 * handle2[axis] + t ** 3 * corner[axis];
    return [at(0), at(1)];
  });
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i]![0], y - points[i]![1]));
  const upTo = (count: number) => lengths.slice(0, count).reduce((sum, length) => sum + length, 0);
  const arc = upTo(STEPS);
  const at = (length: number): { point: Point; turned: number } => {
    if (length >= arc) return { point: [corner[0], corner[1] + length - arc], turned: 0 };
    const i = lengths.findIndex((_, k) => upTo(k + 1) > length);
    const [a, b] = [points[i]!, points[i + 1]!];
    return { point: a, turned: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI - 90 };
  };
  return { arc, at };
}

/** The bare fiber shows between the sleeves, and it ends in two round knobs that would touch the next cell. */
function axon({ from, degrees, corner, end, width, sleeve }: Axon, fiber: string, myelin: string): string {
  const [x, straightFrom] = corner;
  const arc = [from, moved(from, degrees, (x - from[0]) * 0.62), [x, straightFrom - (straightFrom - from[1]) * 0.6], corner] as const;
  const line = placeAlong(arc);
  const knob = width * 0.68;
  const split = end - width * 2.7;
  const knobs = [-1, 1].map((side) => {
    const to = round2(x + side * width * 0.84);
    return `${stroked(`M${round2(x)} ${round2(split)}Q${round2(x)} ${round2(split + width)} ${to} ${round2(end - knob)}`, fiber, width)}<circle cx="${to}" cy="${round2(end - knob)}" r="${round2(knob)}" fill="${fiber}"/>`;
  });

  // as many sleeves as fit between the body and the fork, each a little longer or shorter so that they fill it
  const [first, last] = [width * 0.6, line.arc + split - straightFrom - width * 0.2];
  const count = Math.max(1, Math.round((last - first + sleeve.gap) / (sleeve.length + sleeve.gap)));
  const step = (last - first + sleeve.gap) / count;
  const length = round2(step - sleeve.gap);
  const sleeves = Array.from({ length: count }, (_, i) => {
    const { point, turned } = line.at(first + step * i + length / 2);
    return `<rect transform="translate(${text(point)}) rotate(${round2(turned)})" x="${-sleeve.width / 2}" y="${-length / 2}" width="${sleeve.width}" height="${length}" rx="${round2(sleeve.width * 0.44)}" fill="${myelin}"/>`;
  });
  const middleLine = `M${text(arc[0])}C${text(arc[1])} ${text(arc[2])} ${text(arc[3])}V${round2(split)}`;
  return `<g data-flat="1">${stroked(middleLine, fiber, width)}${knobs.join('')}</g>${sleeves.join('')}`;
}

// ── The nerve cell, standing and in Close-up ──

const FARTHEST_REACH = 37; // beside a logo the margin is farther away than this, and the axon ends on the ledge

const gaze = ({ colors }: DrawContext) => ({ pupil: colors.dark, shade: shadingFor(colors)(WHITE)[1] });

/** The sleeves are pink, and berry on a cell that is pink itself. */
const myelinFor = ({ body, colors }: DrawContext): string => (alike(body, colors.bright) ? colors.chart2 : colors.bright);

const STANDING_CELL: CellShape = {
  middle: [-4, -31.8],
  size: [18.8, 17],
  twig: 1.9,
  branches: [
    { degrees: 126, length: 8, twigs: [[-52, 9.9], [6, 12.4]], foot: 14 },
    { degrees: 174, length: 5, twigs: [[-36, 9], [30, 9.4]] },
    { degrees: 224, length: 7.4, twigs: [[-32, 10], [28, 10.4]] },
    { degrees: 275, length: 9, twigs: [[-34, 10], [28, 12]] },
    { degrees: 325, length: 7.4, twigs: [[-30, 12], [32, 10]] },
    { degrees: 4, length: 0, twigs: [[-12, 3.2]], foot: 16 },
    { degrees: 64, length: 7, twigs: [[-20, 11.7], [38, 8.3]], foot: 14 },
  ],
};

/** Its axon comes out behind it and hangs down the sheet's margin. */
function standingCell(context: DrawContext): string {
  const { body, line, reach, hang } = context;
  const isFar = reach > FARTHEST_REACH;
  const fiber = axon({
    from: [18.4, -31.2], degrees: -10, corner: [isFar ? 30 : Math.max(29, reach), -9], end: isFar ? 0 : hang, width: 2.7,
    sleeve: { width: 6.8, length: 9, gap: 2.1 },
  }, body, myelinFor(context));
  return `${fiber}<path data-lit=".6" d="${cellOutline(STANDING_CELL)}" fill="${body}"/>
  ${eyes(-4, -32.4, 12.8, 17.6, gaze(context))}${smile(-4.4, -22.8, 7.8, line)}`;
}

const LARGE_CELL: CellShape = {
  middle: [-5, -20],
  size: [33.6, 33],
  twig: 3.3,
  branches: [
    { degrees: 160, length: 7, twigs: [[-86, 9.2], [-26, 13]], foot: 16 },
    { degrees: 204, length: 8, twigs: [[-34, 13], [24, 16]] },
    { degrees: 244, length: 11, twigs: [[-30, 16], [27, 16]] },
    { degrees: 286, length: 12, twigs: [[-30, 17], [28, 17]] },
    { degrees: 328, length: 10, twigs: [[-28, 18], [34, 14]] },
    { degrees: 2, length: 0, twigs: [[-10, 5]], foot: 14 },
    { degrees: 90, length: 1, twigs: [[0, 4]] },
  ],
};

const largeCell = ({ body }: DrawContext) => `<path data-lit=".7" d="${cellOutline(LARGE_CELL)}" fill="${body}"/>`;

function largeAxon(context: DrawContext): string {
  const { body, reach, hang } = context;
  const isFar = reach > 60;
  return axon({
    from: [32, -20], degrees: -8, corner: [isFar ? 47 : Math.max(46, reach), -4], end: isFar ? 0 : hang, width: 3.4,
    sleeve: { width: 8, length: 11, gap: 2.4 },
  }, body, myelinFor(context));
}

/** The same cell, larger, rises behind the line. */
const risingCell = (context: DrawContext): string =>
  `${largeAxon(context)}${largeCell(context)}${eyes(-6, -25, 21, 29, gaze(context))}${smile(-6.6, -9.4, 11.4, context.line)}`;

/** Two twigs hold on to the line, and the axon hangs over it. */
const holdingOn = (context: DrawContext): string =>
  `<g style="clip-path:path('M-70-3H-34V20H-70Z') view-box">${largeCell(context)}</g><g style="clip-path:path('M34-3H90V60H34Z') view-box">${largeAxon(context)}</g>`;

// ── A head in profile, with the brain in it ──

const HEAD =
  'M0-5.4C-3-5.4-4.4-9-4.4-12.6C-4.4-14.2-4.8-15.2-5.6-16.4C-10.4-14.4-15.8-13.9-18.9-16.9C-21.4-19.4-20-22.4-21.2-24.8C-22.2-26.4-22.9-27.4-21.8-29.2' +
  'C-23.9-30.4-24.5-32.2-23.2-34.3C-25.8-34.1-28.9-35.1-28.6-37.8C-28.2-40.7-23.3-43-22.6-47.4C-22.2-49.8-23.6-52-23.2-56C-21.8-68.6-11-76 3.4-76' +
  'C19.4-76 30-65.4 30-51.6C30-41.6 24.6-36.6 21.8-31C19.2-25.6 19.4-18.6 21.2-13C22.4-9 21-5.4 16-5.4Z';
/** The jaw throws it on the neck. */
const JAW_SHADOW = 'M-5.6-16.4C-.6-17.8 4.4-20 8.4-23.4C7.4-16.6 3-11.4-4.4-10.6C-4.2-13-4.4-14.8-5.6-16.4Z';
const BRAIN_STEM = 'M9.2-47.6H16.2C15.4-42 16-37 17-32.6C17.4-30.4 13.6-29.6 12.8-31.6C10.8-36.6 9.4-42 9.2-47.6Z';
const EAR = 'M1.2-36.4C.6-42 8.6-42.6 9-37C9.2-33.4 6.4-32.4 5.8-29.6C5.2-26.8 1.8-27.2 1.8-30.2C1.8-32.4 1.4-34 1.2-36.4Z';
const SWEATER = 'M-25 14C-25 2-21.4-3.4-12-6.4C-6-8.4 14-9.4 22.6-9.4C33.6-7.4 37 0 37 14Z';
const COLLAR = 'M-8.4-7.6C-9.6-11.6-7.6-14-4.4-13.4C4-11.6 13-12.4 19.6-16.4C22.6-17.8 25.4-14.6 24.4-10.6C23.4-6.4 13-2.6 3-2.6C-3-2.6-7.4-4.2-8.4-7.6Z';

/** The sweater has the brain's pink, and deep teal on a head that is pink itself. */
const wool = ({ body, colors }: DrawContext): string => (alike(body, colors.bright) ? colors.chart : colors.bright);

/** The head down to the neck. It looks left, toward the title, so the cerebellum and the stem are on the right. */
function headWithBrain(context: DrawContext): string {
  const { body, line, colors } = context;
  const tones = brainTones({ colors, body: BRAIN_PINK, line });
  const shading = shadingFor(colors);
  return `<path d="${HEAD}" fill="${body}"/>
  <g data-flat="1"><path d="${JAW_SHADOW}" fill="${shading(body)[1] ?? body}"/><path d="${BRAIN_STEM}" fill="${tones.fold}"/></g>
  <g transform="translate(3.6 -42.6) scale(.64 .46)">${wholeBrain(tones, [0, 1, 2, 3, 6, 8, 9])}</g>
  ${eye(-13.6, -39.6, 10, { pupil: colors.dark, shade: shading(WHITE)[1] })}${roundEnded('M-21-28.8C-18.6-26.4-15.6-26.2-13-28', line, 1.5)}
  <path data-flat="1" d="${EAR}" fill="${mix(body, colors.dark, 0.3)}"/>`;
}

/** The shoulders run on below the ledge, where they are cut off: so their lower edge gets no shade. */
const thinkingHead = (context: DrawContext): string =>
  `${headWithBrain(context)}<g style="clip-path:path('M-90-90H90V0H-90Z') view-box"><path d="${SWEATER}" fill="${wool(context)}"/></g><path d="${COLLAR}" fill="${wool(context)}"/>`;

/** Much larger, it rests its chin on the line. */
const largeHead = (context: DrawContext): string => `<g transform="translate(-2 24.8) scale(1.5)">${headWithBrain(context)}</g>`;

// ── Heading icons and bottom borders ──

const SMALL_CELL: CellShape = {
  middle: [-1, -1],
  size: [3, 3],
  twig: 0.82,
  branches: [
    { degrees: 104, length: 0.5, twigs: [[0, 2]], foot: 24 },
    { degrees: 164, length: 0.5, twigs: [[0, 1.5]], foot: 24 },
    { degrees: 225, length: 0.5, twigs: [[0, 2]], foot: 24 },
    { degrees: 286, length: 0.5, twigs: [[0, 1.5]], foot: 24 },
    { degrees: 346, length: 0.5, twigs: [[0, 2]], foot: 24 },
  ],
};

/** A nerve cell with its nucleus; its fiber runs to the lower right and ends in two knobs. */
const cellIcon = (color: string, hole: string): string =>
  `<path d="${cellOutline(SMALL_CELL)}" fill="${color}"/>${roundEnded('M0 0L3.6 3.6M3.6 3.6L5.5 3.2M3.6 3.6L3.2 5.5', color, 1.6)}<circle cx="-1" cy="-1" r="1.3" fill="${hole}"/>`;

const BULB = 'M0-6.5A4.5 4.5 0 0 1 2.8 1.5C2.1 2.1 1.9 2.4 1.9 3H-1.9C-1.9 2.4-2.1 2.1-2.8 1.5A4.5 4.5 0 0 1 0-6.5Z';
const BULB_SHINE = 'M-2.6-2.1A2.6 2.6 0 0 1-.5-4.5';

/** A light bulb: the glass with a shine, and two turns of its thread. */
const bulbIcon = (color: string, hole: string): string =>
  `<path d="${BULB}" fill="${color}"/>${roundEnded('M-1.5 4.6H1.5M-.7 6H.7', color, 1)}${roundEnded(BULB_SHINE, hole, 1.2)}`;

/** One long fiber in its sleeves of myelin. It ends in two knobs on the left; where there is room, its cell sits on the right. */
function sleevedFiber({ colors, body, zone }: BorderContext): string {
  const height = Math.min(6, zone.thin) * 0.72;
  const y = round2(zone.bottom - Math.min(6, zone.thin) / 2);
  const fiberColor = shadingFor(colors)(colors.main)[1] ?? colors.main;
  const cellSize = zone.tall / 18;
  const straightEnd = zone.right - (zone.tall ? 28 * cellSize : 2);
  const [first, gap] = [zone.left + 6, 2.6];
  const count = Math.max(1, Math.round((straightEnd - first + gap) / 21));
  const step = (straightEnd - first + gap) / count;
  const sleeves = Array.from({ length: count }, (_, i) =>
    `<rect x="${round2(first + step * i)}" y="${round2(y - height / 2)}" width="${round2(step - gap)}" height="${round2(height)}" rx="${round2(height / 2)}" fill="${colors.main}"/>`).join('');
  const knobs = [-1.7, 1.7].map((side) =>
    `${stroked(`M${round2(zone.left + 4.4)} ${y}Q${round2(zone.left + 3)} ${y} ${round2(zone.left + 1.4)} ${round2(y + side)}`, fiberColor, 1.1)}<circle cx="${round2(zone.left + 1.2)}" cy="${round2(y + side)}" r="1.1" fill="${fiberColor}"/>`).join('');
  const start = `M${round2(zone.left + 4)} ${y}`;
  if (!zone.tall) return `${stroked(`${start}H${round2(zone.right - 0.6)}`, fiberColor, 1.2)}${knobs}${sleeves}`;

  const [cellX, cellY] = [round2(zone.right - 8.8 * cellSize), round2(zone.bottom - 8.8 * cellSize)];
  const fiber = stroked(`${start}H${round2(straightEnd)}C${round2(straightEnd + 7 * cellSize)} ${y} ${round2(cellX - 14 * cellSize)} ${cellY} ${cellX} ${cellY}`, fiberColor, 1.4);
  // the icon's cell, turned so that its fiber leaves on the left
  const cell = `<g transform="translate(${cellX} ${cellY}) scale(${round2(cellSize * 1.36)})"><path data-lit=".5" transform="rotate(135) translate(1 1)" d="${cellOutline(SMALL_CELL)}" fill="${body}"/><circle r="1.5" fill="${mix(body, WHITE, 0.8)}"/></g>`;
  return `${fiber}${knobs}${sleeves}${cell}`;
}

/** Nerve impulses on their way to a light bulb: one, then two together, then three, until the bulb is lit. */
function impulses({ colors, zone }: BorderContext): string {
  const width = 1.3;
  const dip = 0.9;
  const y = zone.bottom - width / 2 - dip;
  const height = Math.min(6, zone.thin) - width - dip;
  const bulbSize = zone.tall / 13.6;
  const bulbX = zone.right - 5 * bulbSize;
  const end = zone.tall ? bulbX - 1.6 * bulbSize : zone.right - width / 2;
  const [spike, together] = [4.9, 1.6];
  const room = end - 6 - zone.left;
  const groups = Math.max(2, Math.round(Math.sqrt(room / 11)));
  const spikes = (groups * (groups + 1)) / 2;
  const rest = (room - spikes * (spike + together)) / groups;
  const one = `c.6 0 .9-.3 1.1-1l.6-${round2(height - 1)}l1.1 ${round2(height + dip)}c.2 .9 .8 .9 1.1 .1c.2-.7 .5-1 1-1`;
  const line = Array.from({ length: groups }, (_, i) => `h${round2(rest - together)}${`h${together}${one}`.repeat(i + 1)}`).join('');
  const trace = stroked(`M${round2(zone.left + width / 2)} ${round2(y)}${line}H${round2(end)}`, colors.main, width);
  if (!zone.tall) return trace;
  return `${trace}<g transform="translate(${round2(bulbX)} ${round2(zone.bottom - 6.6 * bulbSize)}) scale(${round2(bulbSize)})"><path d="${BULB}" fill="${LAMPLIGHT}"/>
    <g data-flat="1"><path d="M-2.2 3H2.2V4.9Q2.2 6.6 .6 6.6H-.6Q-2.2 6.6-2.2 4.9Z" fill="${colors.dark}"/>${roundEnded(BULB_SHINE, WHITE, 1.1)}</g></g>`;
}

// ── A cell lab, and tests of the mind ──

const MODEL_BRAIN =
  'M-9.6-15.6C-12.6-16.4-13.6-20-11.6-22.2C-12-25.6-9-28-6.4-27.6C-4.6-30.6-.8-31.4 1.6-29.6C4.6-31 8.2-29.4 8.8-26.6C11.6-25.8 13-22.6 11.8-20.2C12-17.4 9.4-15.6 7-16C5-13.2-6-12-9.6-15.6Z';

/** A model of the brain on its stand, as in a lecture room. */
const brainModel: SceneryObject = {
  width: 26,
  height: 31,
  draw: ({ rim, near, warm, dark }) => {
    const groove = mix(turn(warm, 0, -0.24), dark, 0.22);
    return `<path d="M-1.2-14H1.2V-2H-1.2Z" fill="${rim}"/><path d="M-9-1.2C-9-3.2-5-4.6 0-4.6C5-4.6 9-3.2 9-1.2V0H-9Z" fill="${rim}"/><path d="M2.4-4.4C6.2-4 9-2.8 9-1.2V0H4.4C4.6-1.6 4-3.2 2.4-4.4Z" fill="${near}"/>
    <path d="M3.4-15.6C5.4-18 12.6-17.6 12.4-13.8C12.2-10.4 5-9.6 2.8-12Z" fill="${mix(warm, groove, 0.42)}"/>${roundEnded('M6-12.2C7.6-13.4 9.4-13.4 11-12.6', groove, 1.1)}<path d="${MODEL_BRAIN}" fill="${warm}"/>
    ${roundEnded('M-9.8-16.6C-5.6-18.4-1.6-16.2 2.2-17.8C4.6-19 5.2-20.6 7.6-21M-10.8-22C-9.4-23-8-22.6-7.6-21.2M-5.8-26.8C-4.4-25.2-6-24-4.8-22M1.4-28.6C2.6-26.6 .2-25.4 1.4-23.4C2-22.2 1.6-21.4 1.2-20.8M8-26.2C6.2-26 5.2-25 5.4-23.4', groove, 1.35)}`;
  },
};

/** An oscilloscope with a nerve impulse on its screen, drawn evenly so that it is also right in a mirror. */
const oscilloscope: SceneryObject = {
  width: 26,
  height: 19,
  draw: ({ rim, deep, near, warm, lit }) => `<path d="M-10-2.4H-5.6V0H-10ZM5.6-2.4H10V0H5.6Z" fill="${deep}"/><rect x="-13" y="-19" width="26" height="17.2" rx="2.6" fill="${rim}"/><path d="M6-19H10.4Q13-19 13-16.4V-4.4Q13-1.8 10.4-1.8H6Z" fill="${near}"/>
    <rect x="-10.8" y="-16.6" width="14.8" height="12.4" rx="1.4" fill="${deep}"/>${stroked('M-8.9-6.6H-6.6C-5.2-6.6-5-7.4-4.7-8.8L-3.4-14.3L-2.1-8.8C-1.8-7.4-1.6-6.6-.2-6.6H2.1', warm, 1.4)}<circle cx="9.4" cy="-13.4" r="2" fill="${lit}"/><circle cx="9.4" cy="-7.4" r="2" fill="${lit}"/>`,
};

const labMouse: SceneryObject = {
  width: 22,
  height: 12,
  draw: ({ rim, deep, warm, lit }) => `${roundEnded('M-5.6-.9C-9.4 .2-11.4-2.4-9.8-4.6', warm, 1.3)}<circle cx="1.6" cy="-8.8" r="2.5" fill="${rim}"/><path d="M-7.6-3.4C-7.8-7.6-4.8-10-1.4-9.6C.8-9.4 2.2-8.4 3.8-8.2C7-7.8 9.4-5 10.2-3C10.6-1.8 9.8-1.2 8.6-1.2C7.2-1.2 6.4-1 6 0H-4.4C-6.6 0-7.6-1.4-7.6-3.4Z" fill="${lit}"/>
    <path d="M-7.6-3.4L-7.5-4.4C-6-2-3-1.4 0-1.4C2.4-1.4 4.4-1 6 0H-4.4C-6.6 0-7.6-1.4-7.6-3.4Z" fill="${rim}"/><circle cx="4.2" cy="-8.8" r="2.7" fill="${rim}"/><circle cx="4.2" cy="-8.8" r="1.5" fill="${warm}"/><circle cx="7" cy="-4.9" r=".85" fill="${deep}"/><circle cx="10.1" cy="-2.6" r=".8" fill="${warm}"/>`,
};

const VASE = 'M-7.4-28.9C-7.4-26.6-5.2-25-5.4-22.4C-5.5-20.8-2.6-20.4-2.6-18.9C-2.6-18-4.3-18.1-4.2-17.3C-4.1-16.6-3.2-16.4-3.4-15.6C-3.6-14.9-4.3-14.9-4.1-14.1C-3.8-13.2-3.2-12.6-4-11.6C-5-10.4-8.2-10.6-8.4-8.7H8.4C8.2-10.6 5-10.4 4-11.6C3.2-12.6 3.8-13.2 4.1-14.1C4.3-14.9 3.6-14.9 3.4-15.6C3.2-16.4 4.1-16.6 4.2-17.3C4.3-18.1 2.6-18 2.6-18.9C2.6-20.4 5.5-20.8 5.4-22.4C5.2-25 7.4-26.6 7.4-28.9Z';

/** The famous picture that is a vase or two faces, on an easel. */
const vaseOrFaces: SceneryObject = {
  width: 25,
  height: 31,
  draw: ({ rim, deep, near, lit, warm }) => `${stroked('M-7.4-8L-10.4-1M7.4-8L10.4-1M0-8V-1', near, 2)}<rect x="-12" y="-31" width="24" height="24.4" rx="1.8" fill="${rim}"/><rect x="-9.9" y="-28.9" width="19.8" height="20.2" fill="${deep}"/>
    <path d="${VASE}" fill="${lit}"/><rect x="-12.4" y="-7.6" width="24.8" height="2.2" rx="1.1" fill="${warm}"/>`,
};

/** The puzzle of the three rods after its first move: the smallest disc has left the pile. */
const discTower: SceneryObject = {
  width: 28,
  height: 18,
  draw: ({ rim, deep, near, lit, warm }) => `${stroked('M-9-16.8V-3M0-16.8V-3M9-16.8V-3', rim, 2)}<rect x="-14" y="-3.4" width="28" height="3.4" rx="1.2" fill="${near}"/>
    <rect x="-13.6" y="-6.8" width="9.2" height="3.4" rx="1.5" fill="${deep}"/><rect x="-12.6" y="-10.2" width="7.2" height="3.4" rx="1.5" fill="${lit}"/><rect x="6.3" y="-6.8" width="5.4" height="3.4" rx="1.5" fill="${warm}"/>`,
};

/** The bell of the most famous lesson in conditioning, ringing. */
const bell: SceneryObject = {
  width: 20,
  height: 12,
  draw: ({ rim, near, warm, lit }) => `<rect x="-1.9" y="-12" width="3.8" height="2" rx="1" fill="${near}"/><rect x="-.8" y="-10.6" width="1.6" height="2.4" fill="${near}"/><path d="M-6.4-2.4C-6.4-6.6-3.8-9.2 0-9.2C3.8-9.2 6.4-6.6 6.4-2.4Z" fill="${warm}"/>
    <path d="M-6.4-2.4C-6.4-6.6-3.8-9.2 0-9.2C-2.8-8-4-5.6-4.1-2.4Z" fill="${lit}"/><rect x="-7.2" y="-2" width="14.4" height="2" rx="1" fill="${near}"/>${stroked('M-8-8.2Q-9.2-7.2-9.4-5.6M8-8.2Q9.2-7.2 9.4-5.6', rim, 1.3)}`,
};

// ── Where the words of the header stay out ──

const CELL_BOXES: readonly Box[] = [
  [-8.6, -69.8, 7, -60.6], [-34.6, -60.6, 29.6, -43], [-22.4, -43, 19.6, -35.6],
  [-38.2, -35.6, 33, -21.6], [-20.6, -21.6, 34.9, -12.6], [-30, -12.6, 34.9, 0],
];
const LARGE_CELL_BOXES: readonly Box[] = [
  [0, -83.2, 7.1, -79], [-41.2, -79, 22.7, -61.6], [-34.4, -61.6, 44.4, -52],
  [-59.2, -52, 49.4, -29], [-41, -29, 49.9, -14], [-53.8, -14, 49.9, 0],
];
const HEAD_BOXES: readonly Box[] = [
  [-16.4, -76.1, 22.2, -69.4], [-23.6, -69.4, 30.1, -45], [-28.8, -45, 29.2, -34],
  [-24, -34, 24.4, -14.4], [-9.4, -14.4, 28.6, -7.4], [-23, -7.4, 35.8, 0],
];
const LARGE_HEAD_BOXES: readonly Box[] = [
  [-20.2, -89.4, 25.2, -83.6], [-30.9, -83.6, 35.7, -74.6], [-37, -74.6, 43.2, -43.2],
  [-45.2, -43.2, 42, -26.2], [-38, -26.2, 33.4, -19.2], [-35.6, -19.2, 29.8, 0],
];

export const brainMore: MoreDrawings = {
  subjects: [
    {
      name: 'Nerve cell',
      coat: { onLight: '#8B63DB', onDark: LAMPLIGHT, closeup: '#8B63DB' },
      standing: { outline: CELL_BOXES, draw: standingCell },
      closeup: { outline: LARGE_CELL_BOXES, draw: risingCell, drawFront: holdingOn },
    },
    {
      name: 'Thinking head',
      coat: { onLight: 'chart', onDark: 'main', closeup: 'chart' },
      standing: { outline: HEAD_BOXES, draw: thinkingHead },
      closeup: { outline: LARGE_HEAD_BOXES, draw: largeHead },
    },
    ...brainSubjects,
  ],
  sceneries: [
    { far: 'clouds', near: 'hills', specks: 'bubbles', farHeight: 0.46, nearHeight: 0.16, objects: [brainModel, oscilloscope, labMouse] },
    { far: 'roofs', near: 'clouds', specks: 'leaves', farHeight: 0.5, nearHeight: 0.18, objects: [vaseOrFaces, discTower, bell] },
  ],
  headingIcons: [cellIcon, bulbIcon],
  bottomBorders: [sleevedFiber, impulses],
  doubles: [[0, 1], [3, 1], [4, 0]], // the brain, the mouse, the scanner
};
