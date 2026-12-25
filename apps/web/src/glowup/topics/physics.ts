/** Physics and engineering: a horseshoe magnet with a face, and the paper clips it attracts. */
import { WHITE, mix } from '../drawing/colors';
import { eyes, smile } from '../drawing/face';
import { filled, round2, stroked } from '../drawing/svg';
import type { BorderContext, BorderZone, DrawContext, SceneryObject, Topic } from '../drawing/types';
import type { LookColors } from '@postr/shared';

const COLORS: LookColors = {
  main: '#9CC3FF', dark: '#1C2333', night: '#1C2333', bright: '#E5383B', chart: '#2F6DA8', chart2: '#C2272D',
};

// ── The magnet ──

interface MagnetColors {
  body: string;
  /** The ends of the two poles. */
  tip: string;
  /** The dark soles under the tips. */
  sole: string;
}

/** The white tips take a steel tone where they stand on white paper. */
function magnetColors(body: string, colors: LookColors, onPaper: boolean): MagnetColors {
  const steel = mix(mix(WHITE, colors.main, 0.4), colors.dark, 0.27);
  return { body, tip: onPaper ? steel : WHITE, sole: mix(colors.main, colors.dark, 0.45) };
}

/** An arch with a half-round top that stands on y = 0. */
interface Arch {
  outerRadius: number;
  innerRadius: number;
  height: number;
  /** How thick it is at the top. */
  crown: number;
}

/**
 * The outline of an arch, cut off at y = `base`. Both curves have a point at the
 * crown, so the shared light can tell how large the shape is.
 */
function archPath({ outerRadius, innerRadius, height, crown }: Arch, base: number): string {
  // The middles of the two half circles; below them the sides run straight down.
  const outerMiddle = -(height - outerRadius);
  const innerMiddle = -(height - crown - innerRadius);
  const halfWidth = (radius: number, middle: number) =>
    base < middle ? Math.sqrt(radius * radius - (base - middle) ** 2) : radius;
  const outerX = halfWidth(outerRadius, outerMiddle);
  const innerX = halfWidth(innerRadius, innerMiddle);
  const curve = (radius: number, topY: number, sweep: 0 | 1, endX: number, middle: number) => {
    const arc = `A${radius} ${radius} 0 0 ${sweep} `;
    return `${arc}0 ${round2(topY)}${arc}${round2(endX)} ${round2(Math.min(base, middle))}`;
  };
  const sideUp = (middle: number) => (base > middle ? `V${round2(middle)}` : '');
  const sideDown = (middle: number) => (base > middle ? `V${base}` : '');
  const outer = `${sideUp(outerMiddle)}${curve(outerRadius, -height, 1, outerX, outerMiddle)}${sideDown(outerMiddle)}`;
  const inner = `${sideUp(innerMiddle)}${curve(innerRadius, crown - height, 0, -innerX, innerMiddle)}${sideDown(innerMiddle)}`;
  return `M${round2(-outerX)} ${base}${outer}H${round2(innerX)}${inner}Z`;
}

/** Tips and body: the same arch twice, the body cut off higher, so both share one edge. */
const tipsAndBody = (arch: Arch, colors: MagnetColors, tipsEnd: number, bodyEnd: number) =>
  filled(archPath(arch, tipsEnd), colors.tip) + filled(archPath(arch, bodyEnd), colors.body);

// ── A paper clip ──

/** Rounded down: a half circle whose radius is a hair too small is drawn exact, one too large is drawn askew. */
const roundDown = (value: number) => Math.floor(value * 100 - 0.01) / 100;

/** The wire of a clip that lies along x from the origin: three turns, its four runs evenly spaced. */
interface ClipShape {
  path: string;
  thickness: number;
  /** The large bend at the start: its radius and the x of its middle. */
  startRadius: number;
  startX: number;
  /** The bend at the far end: its radius and the x of its middle. */
  endRadius: number;
  endX: number;
  /** How far the two inner runs lie from the middle line. */
  innerY: number;
}

function clipShape(length: number, width: number, thickness: number): ClipShape {
  const startRadius = (width - thickness) / 2;
  const innerY = (width - thickness) / 6;
  const endRadius = (innerY + startRadius) / 2;
  const startX = thickness / 2 + startRadius;
  const endX = length - thickness / 2 - endRadius;
  const innerX = 0.34 * length + innerY;
  const [large, middle, small] = [round2(startRadius), roundDown(endRadius), round2(innerY)];
  const path = [
    `M${round2(0.6 * length)} ${large}H${round2(startX)}`,
    `A${large} ${large} 0 0 1 ${round2(startX)} ${round2(-startRadius)}H${round2(endX)}`,
    `A${middle} ${middle} 0 0 1 ${round2(endX)} ${small}H${round2(innerX)}`,
    `A${small} ${small} 0 0 1 ${round2(innerX)} ${round2(-innerY)}H${round2(0.63 * length)}`,
  ].join('');
  return { path, thickness, startRadius, startX, endRadius, endX, innerY };
}

/** One loose clip with its middle at (x, y), turned by `degrees`. */
function looseClip(x: number, y: number, degrees: number, length: number, color: string): string {
  const { path, thickness } = clipShape(length, length * 0.42, length * 0.078);
  const place = `translate(${round2(x)} ${round2(y)}) rotate(${degrees}) translate(${round2(-length / 2)} 0)`;
  return `<g transform="${place}">${stroked(path, color, thickness)}</g>`;
}

const clipColor = ({ onDark, colors }: DrawContext) => (onDark ? colors.main : colors.dark);

// ── The magnet, standing and in Close-up ──

const LEAN = -4; // degrees: the magnet tips toward its clip
const STANDING_ARCH: Arch = { outerRadius: 23.5, innerRadius: 8.6, height: 68.5, crown: 26.5 };
const CLOSEUP_ARCH: Arch = { outerRadius: 26, innerRadius: 10, height: 62.5, crown: 30 };

/** The magnet, up on its left pole; one clip clings to it. */
function standingMagnet(context: DrawContext): string {
  const { body, line, banner, colors } = context;
  const magnet = magnetColors(body, colors, !banner);
  const soles = `<g data-flat="1">${filled(archPath(STANDING_ARCH, 0), magnet.sole)}</g>`;
  const face = `${eyes(0.6, -54, 13.8, 18, { pupil: colors.dark })}${smile(0.4, -47.5, 6.2, line)}`;
  return `<g transform="translate(.6 0) rotate(${LEAN} -23.5 0)">${soles}${tipsAndBody(STANDING_ARCH, magnet, -2.8, -17.4)}
  ${face}</g>
  ${looseClip(-31.4, -10.4, 16, 17, clipColor(context))}`;
}

/** The same magnet behind the line under the title, which cuts through its tips; it eyes the clip that comes flying in. */
function closeupMagnet(context: DrawContext): string {
  const { body, line, colors, scale } = context;
  const magnet = magnetColors(body, colors, true);
  const face = `${eyes(0.6, -45.6, 16.5, 21.5, { pupil: colors.dark })}${smile(0.4, -38.4, 7.6, line)}`;
  const bottom = round2(-0.9 / scale); // the upper edge of the line, at any scale, so the line stays whole
  return `<g style="clip-path:path('M-90-90H90V${bottom}H-90Z') view-box"><g transform="rotate(${LEAN})">${tipsAndBody(CLOSEUP_ARCH, magnet, 4, -11.6)}
  ${face}</g></g>
  ${looseClip(-37.4, -7.4, -6, 23, clipColor(context))}`;
}

// ── Heading icon ──

/** A small horseshoe magnet, tilted, its poles up and to the left. */
const magnetIcon = (color: string) =>
  `<g transform="translate(1.35 1.35) rotate(135)" fill="${color}"><path d="M-4.6 3.15V0A4.6 4.6 0 0 1 4.6 0V3.15H1.5V0A1.5 1.5 0 0 0-1.5 0V3.15Z"/><path d="M-4.6 3.6H-1.5V5.75H-4.6ZM1.5 3.6H4.6V5.75H1.5Z"/></g>`;

// ── The way a chain follows: a dense list of points ──

type Point = readonly [x: number, y: number];

const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

const lengthOf = (points: readonly Point[]) =>
  points.slice(1).reduce((total, point, i) => total + distance(points[i]!, point), 0);

/** Points along a straight line, 0.05 apart; the first point itself is left out. */
function linePoints(from: Point, to: Point): Point[] {
  const count = Math.max(2, Math.ceil(distance(from, to) / 0.05));
  const at = (i: number, axis: 0 | 1) => from[axis] + ((to[axis] - from[axis]) * (i + 1)) / count;
  return Array.from({ length: count }, (_, i): Point => [at(i, 0), at(i, 1)]);
}

/** Points along a curve with two handles, as in an SVG path. */
function curvePoints(from: Point, firstHandle: Point, secondHandle: Point, to: Point): Point[] {
  const steps = 400;
  const at = (t: number, axis: 0 | 1) => {
    const rest = 1 - t;
    const start = rest * rest * rest * from[axis] + 3 * rest * rest * t * firstHandle[axis];
    return start + 3 * rest * t * t * secondHandle[axis] + t * t * t * to[axis];
  };
  return Array.from({ length: steps + 1 }, (_, i): Point => [at(i / steps, 0), at(i / steps, 1)]);
}

/** Walks along the points and marks a joint each time it is `spacing` away from the last one. */
function jointsAlong(points: readonly Point[], spacing: number): Point[] {
  let last = points[0]!;
  const joints = [last];
  for (const point of points) {
    if (distance(last, point) < spacing) continue;
    joints.push(point);
    last = point;
  }
  return joints;
}

/** Joints for `count` clips. On a bend the straight clips cut corners, so the spacing shrinks until all of them fit. */
function jointsFor(points: readonly Point[], count: number): { joints: Point[]; spacing: number } {
  let spacing = lengthOf(points) / count;
  let joints = jointsAlong(points, spacing);
  while (joints.length <= count) {
    spacing -= 0.02;
    joints = jointsAlong(points, spacing);
  }
  return { joints, spacing };
}

// ── The chain: each clip hooks through the one before it ──

/** How far two neighboring clips overlap. */
const OVERLAP = 3.6;
/** The white space on each side of a wire that passes over another, as a share of the wire's thickness. */
const CLEARANCE = 0.38;

interface Link {
  start: Point;
  /** The direction it points in, in radians. */
  angle: number;
  color: string;
}

function placeOf({ start, angle }: Link): string {
  const degrees = round2((angle * 180) / Math.PI);
  return `translate(${round2(start[0])} ${round2(start[1])}) rotate(${degrees}) translate(${round2(-OVERLAP / 2)} 0)`;
}

/** From a link's own coordinates to those of the sheet. */
function toSheet({ start, angle }: Link, [x, y]: Point): Point {
  const along = x - OVERLAP / 2;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return [start[0] + along * cos - y * sin, start[1] + along * sin + y * cos];
}

/** From the sheet's coordinates to a link's own. */
function toLink({ start, angle }: Link, [x, y]: Point): Point {
  const [right, down] = [x - start[0], y - start[1]];
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return [right * cos + down * sin + OVERLAP / 2, down * cos - right * sin];
}

const farBendLength = (clip: ClipShape) => Math.PI * clip.endRadius;

/** The point `along` the wire from where the far bend begins; past the bend the wire runs straight back. */
function onFarBend(clip: ClipShape, along: number): Point {
  const { endRadius, endX, innerY } = clip;
  const bend = farBendLength(clip);
  if (along >= bend) return [endX - along + bend, innerY];
  const turned = along / endRadius;
  return [endX + endRadius * Math.sin(turned), innerY - endRadius - endRadius * Math.cos(turned)];
}

/** Whether a point of the sheet lies within the start of a link's outline. */
function isInside(clip: ClipShape, link: Link, point: Point): boolean {
  const [x, y] = toLink(link, point);
  const fromMiddle = x < clip.startX ? Math.hypot(x - clip.startX, y) : Math.abs(y);
  return fromMiddle < clip.startRadius;
}

/** Where, along the far bend of `link`, its wire crosses the wire of the next link: found by walking back from the end. */
function crossingOf(clip: ClipShape, link: Link, next: Link): number {
  const bend = farBendLength(clip);
  let along = bend + OVERLAP;
  while (along > 0.4 * bend && !isInside(clip, next, toSheet(link, onFarBend(clip, along)))) along -= 0.05;
  return along;
}

/** The short piece of wire around a crossing, `extra` longer at each end. */
function crossingPath(clip: ClipShape, crossing: number, extra: number): string {
  const bend = farBendLength(clip);
  const from = crossing - 1.4 * clip.thickness - extra;
  const to = crossing + 1.4 * clip.thickness + extra;
  const at = (along: number) => onFarBend(clip, along).map((value) => round2(value)).join(' ');
  const radius = round2(clip.endRadius);
  const curved = from < bend ? `A${radius} ${radius} 0 0 1 ${at(Math.min(to, bend))}` : '';
  const straight = to > bend ? `L${at(to)}` : '';
  return `M${at(from)}${curved}${straight}`;
}

/** The start of a clip, around its large bend: the part that lies over the clip before. */
function startPath({ startX, startRadius }: ClipShape): string {
  const x = round2(startX);
  const radius = round2(startRadius);
  const reachX = round2(startX + OVERLAP * 0.8);
  return `M${reachX} ${round2(-startRadius)}H${x}A${radius} ${radius} 0 0 0 ${x} ${radius}H${reachX}`;
}

/** The place where the clip before comes out on top of the new one: a white bed, then its wire once more. */
function wireOnTop(clip: ClipShape, previous: Link, link: Link, bedWidth: number): string {
  const crossing = crossingOf(clip, previous, link);
  const bed = stroked(crossingPath(clip, crossing, 0), WHITE, bedWidth, 'butt');
  const wire = stroked(crossingPath(clip, crossing, 0.25), previous.color, clip.thickness, 'butt');
  return `<g transform="${placeOf(previous)}">${bed}${wire}</g>`;
}

/**
 * `count` straight paper clips linked along the points. At each link the new clip
 * passes over the one before on one side and under it on the other.
 */
function clipChain(points: readonly Point[], count: number, width: number, colorOf: (i: number) => string): string {
  const { joints, spacing } = jointsFor(points, count);
  const clip = clipShape(spacing + OVERLAP, width, width * 0.2);
  const bedWidth = clip.thickness * (1 + 2 * CLEARANCE);
  const links = joints.slice(1).map((end, i): Link => {
    const start = joints[i]!;
    return { start, angle: Math.atan2(end[1] - start[1], end[0] - start[0]), color: colorOf(i) };
  });
  const drawLink = (link: Link, i: number) => {
    const previous = links[i - 1];
    const wire = stroked(clip.path, link.color, clip.thickness);
    if (!previous) return `<g transform="${placeOf(link)}">${wire}</g>`;
    const bed = stroked(startPath(clip), WHITE, bedWidth, 'butt');
    return `<g transform="${placeOf(link)}">${bed}${wire}</g>${wireOnTop(clip, previous, link, bedWidth)}`;
  };
  return links.map(drawLink).join('');
}

// ── Bottom border ──

const BORDER_ARCH: Arch = { outerRadius: 23, innerRadius: 9, height: 46, crown: 16 };

/** Along the margin and, where a magnet waits at the end, up to the middle of its poles. */
function chainWay(zone: BorderZone, clipWidth: number, magnetSize: number): Point[] {
  const y = zone.bottom - clipWidth / 2;
  const start: Point = [zone.left + 1.7, y];
  if (!magnetSize) return linePoints(start, [zone.right - 1.7, y]);
  const endX = zone.right - magnetSize - 3.4;
  const endY = zone.bottom - magnetSize / 2;
  const liftX = Math.max(zone.objectLeft + 2, endX - 40);
  const rise = curvePoints([liftX, y], [liftX + (endX - liftX) * 0.45, y], [endX - 14, endY + 0.6], [endX, endY]);
  return [...linePoints(start, [liftX, y]), ...rise];
}

/** A chain of clips; where there is room, its last clips lift off toward a small magnet. */
function clipBorder({ colors, zone }: BorderContext): string {
  const clipWidth = Math.min(zone.thin, 5.8);
  const magnetSize = Math.min(17, zone.tall);
  const way = chainWay(zone, clipWidth, magnetSize);
  const count = Math.max(1, Math.round(lengthOf(way) / 15.6));
  const isLifted = (i: number) => magnetSize > 0 && i >= count - 3;
  const chain = clipChain(way, count, clipWidth, (i) => (isLifted(i) ? colors.bright : colors.main));
  const polesEnd = `${round2(zone.right - magnetSize)} ${round2(zone.bottom - magnetSize / 2)}`;
  const place = `translate(${polesEnd}) rotate(90) scale(${round2(magnetSize / BORDER_ARCH.height)})`;
  const magnet = tipsAndBody(BORDER_ARCH, magnetColors(colors.bright, colors, true), 0, -13);
  return `${chain}
  ${magnetSize ? `<g transform="${place}">${magnet}</g>` : ''}`;
}

// ── The small world behind the title: three things from the teaching lab ──

const circlePath = (x: number, y: number, radius: number) =>
  `M${round2(x - radius)} ${round2(y)}a${radius} ${radius} 0 1 1 ${round2(2 * radius)} 0a${radius} ${radius} 0 1 1 ${round2(-2 * radius)} 0Z`;

/** A bar with round corners; (x, y) is its upper left. */
function barPath(x: number, y: number, width: number, height: number, radius = height / 2): string {
  const corner = `a${round2(radius)} ${round2(radius)} 0 0 1 `;
  const [plus, minus] = [round2(radius), round2(-radius)];
  const top = `M${round2(x + radius)} ${round2(y)}H${round2(x + width - radius)}${corner}${plus} ${plus}`;
  const right = `V${round2(y + height - radius)}${corner}${minus} ${plus}`;
  const bottom = `H${round2(x + radius)}${corner}${minus} ${minus}`;
  return `${top}${right}${bottom}V${round2(y + radius)}${corner}${plus} ${minus}Z`;
}

/** Five balls on strings, the first one lifted and about to swing back. */
const cradle: SceneryObject = {
  width: 34.6,
  height: 30.2,
  draw: ({ rim, deep, lit, warm }) => {
    const frame = 'M-9.2-2V-25.6Q-9.2-28.8-6-28.8H13.6Q16.8-28.8 16.8-25.6V-2';
    const restingX = [-0.9, 3.7, 8.3, 12.9];
    const topY = -28.4;
    const [liftedX, swingX, swingY] = [-5.5, -7.4, 17.3];
    const strings = `${restingX.map((x) => `M${x} ${topY}V-11`).join('')}M${liftedX} ${topY}l${swingX} ${swingY}`;
    const restingBalls = filled(restingX.map((x) => circlePath(x, -8.6, 2.3)).join(''), lit);
    const liftedBall = filled(circlePath(liftedX + swingX, topY + swingY + 0.9, 2.3), warm);
    const base = filled(barPath(-12.6, -3.2, 32, 3.2, 1.4), deep) + filled(barPath(-12.6, -3.6, 32, 1.9), rim);
    const frameShade = `<g transform="translate(.9 .7)">${stroked(frame, deep, 2.4)}</g>`;
    return `<g transform="translate(-2.1 0)">${frameShade}${stroked(frame, rim, 2.4)}${stroked(strings, lit, 0.8)}
    ${restingBalls}${liftedBall}${base}</g>`;
  },
};

/** A gear wheel around (x, y), its teeth `depth` deep, turned by `turned` radians. */
function gearPath(x: number, y: number, radius: number, teeth: number, depth: number, turned: number): string {
  const pitch = (2 * Math.PI) / teeth;
  const at = (angle: number, r: number) => `${round2(x + r * Math.cos(angle))} ${round2(y + r * Math.sin(angle))}`;
  const tooth = (i: number) => {
    const middle = turned + i * pitch;
    const rootStart = at(middle - 0.29 * pitch, radius - depth);
    const rootEnd = at(middle + 0.29 * pitch, radius - depth);
    return `${rootStart}L${at(middle - 0.15 * pitch, radius)}L${at(middle + 0.15 * pitch, radius)}L${rootEnd}`;
  };
  return `M${Array.from({ length: teeth }, (_, i) => tooth(i)).join('L')}Z`;
}

/** Two wheels that mesh, the small one on its own stand. */
const gears: SceneryObject = {
  width: 22,
  height: 21.8,
  draw: ({ rim, deep, near, lit, warm }) => {
    const stand = filled('M4.4-16H6.8L8.6 0H2.6Z', deep);
    const largeShade = filled(gearPath(-2.2, -8.2, 8.2, 10, 1.7, 0.1), deep);
    const largeWheel = filled(gearPath(-2.8, -8.2, 8.2, 10, 1.7, 0.1), rim);
    const largeHub = filled(circlePath(-2.8, -8.2, 3.7), near) + filled(circlePath(-2.8, -8.2, 1.7), lit);
    const smallWheel = filled(gearPath(5.6, -16.5, 5.2, 6, 1.7, 0.42), warm);
    const smallHub = filled(circlePath(5.6, -16.5, 1.5), lit);
    return stand + largeShade + largeWheel + largeHub + smallWheel + smallHub;
  },
};

/** A coil spring that pushes a weight away from its wall. */
const spring: SceneryObject = {
  width: 23.2,
  height: 12,
  draw: ({ rim, deep, lit, warm }) => {
    const wall = filled(barPath(-10.6, -11.4, 2.9, 11.4, 1), deep) + filled(barPath(-11.4, -12, 2.9, 12, 1), rim);
    const coilBehind = stroked('M-6.5-2.2L-4.8-8.6M-3.6-2.2L-1.9-8.6M-.7-2.2L1-8.6', rim, 1.7);
    const coilInFront = stroked('M-8.8-5.4L-7.7-8.6L-6.5-2.2M-4.8-8.6L-3.6-2.2M-1.9-8.6L-.7-2.2M1-8.6L2-5.4H3.4', lit, 1.7);
    const weightShade = filled(barPath(2.8, -9.8, 8.8, 9.8, 1.2), deep);
    const weight = filled('M4-9.8H9.2V0H4Q2.8 0 2.8-1.2V-8.6Q2.8-9.8 4-9.8Z', warm);
    const weightLight = filled('M4-9.8H9.2V-8.2H2.8V-8.6Q2.8-9.8 4-9.8Z', lit);
    return wall + coilBehind + coilInFront + weightShade + weight + weightLight;
  },
};

export const physics: Topic = {
  id: 'physics',
  seed: 'physics',
  colors: COLORS,
  coat: { onLight: 'bright', onDark: 'bright', closeup: 'bright' },
  standing: {
    outline: [[-17, -70, 12, -65], [-22.8, -65, 18, -58.6], [-25.6, -58.6, 23.4, 0], [-40.4, -16.6, -25, -4]],
    largest: 1.02,
    draw: standingMagnet,
  },
  closeup: {
    outline: [
      [-18.4, -62.5, 13.4, -57], [-25.2, -57, 20.4, -48.6], [-27.9, -48.6, 25.3, 0], [-49.2, -24.4, -27.9, -1.4],
    ],
    largest: 1.2,
    draw: closeupMagnet,
  },
  scenery: { far: 'hills', near: 'hills', specks: 'dots', farHeight: 0.46, nearHeight: 0.1, objects: [cradle, gears, spring] },
  headingIcon: magnetIcon,
  bottomBorder: clipBorder,
};
