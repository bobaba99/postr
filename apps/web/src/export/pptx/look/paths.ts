/**
 * SVG outlines as points and curves on the sheet: every command of a path, and
 * circles, ellipses and rectangles, moved by their transforms.
 */
import { commandsOf } from '@/glowup/drawing/pathText';

export type Point = readonly [x: number, y: number];

/** A line to a point, or with two handles a Bezier curve to it. */
export interface Segment {
  handles?: readonly [Point, Point];
  to: Point;
}

/** One stroke of the pen. */
export interface SubPath {
  start: Point;
  segments: readonly Segment[];
  closed: boolean;
}

export type Outline = readonly SubPath[];

/** x' = a·x + c·y + e, y' = b·x + d·y + f, as in SVG. */
export type Matrix = readonly [a: number, b: number, c: number, d: number, e: number, f: number];
export const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];

export const multiply = (p: Matrix, q: Matrix): Matrix => [
  p[0] * q[0] + p[2] * q[1],
  p[1] * q[0] + p[3] * q[1],
  p[0] * q[2] + p[2] * q[3],
  p[1] * q[2] + p[3] * q[3],
  p[0] * q[4] + p[2] * q[5] + p[4],
  p[1] * q[4] + p[3] * q[5] + p[5],
];

/** How much longer a length gets on average: for the width of a line. */
export const growthOf = ([a, b, c, d]: Matrix): number => Math.sqrt(Math.abs(a * d - b * c));

const moved = ([a, b, c, d, e, f]: Matrix, [x, y]: Point): Point => [a * x + c * y + e, b * x + d * y + f];

/** The transforms the drawings use: translate, scale and rotate, in any order. */
export function matrixOf(transform: string | null): Matrix {
  let result = IDENTITY;
  for (const [, name, list = ''] of (transform ?? '').matchAll(/(\w+)\(([^)]*)\)/g)) {
    const [first = 0, second, third] = list.split(/[\s,]+/).filter(Boolean).map(Number);
    if (name === 'translate') result = multiply(result, [1, 0, 0, 1, first, second ?? 0]);
    if (name === 'scale') result = multiply(result, [first, 0, 0, second ?? first, 0, 0]);
    if (name === 'rotate') {
      const angle = (first * Math.PI) / 180;
      const turn: Matrix = [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0];
      const [x, y] = [second ?? 0, third ?? 0];
      result = multiply(multiply(multiply(result, [1, 0, 0, 1, x, y]), turn), [1, 0, 0, 1, -x, -y]);
    }
  }
  return result;
}

export function movedBy(matrix: Matrix, outline: Outline): Outline {
  const at = (point: Point) => moved(matrix, point);
  return outline.map(({ start, segments, closed }) => ({
    start: at(start),
    segments: segments.map(({ handles, to }) => (handles ? { handles: [at(handles[0]), at(handles[1])] as const, to: at(to) } : { to: at(to) })),
    closed,
  }));
}

/** Two thirds of the way: where a curve with one handle has the two of a curve with two. */
const toward = ([x, y]: Point, [bendX, bendY]: Point): Point => [x + (2 / 3) * (bendX - x), y + (2 / 3) * (bendY - y)];

/** The outline that the `d` of a path draws. */
export function outlineOfPath(path: string): Outline {
  const finished: SubPath[] = [];
  let start: Point = [0, 0];
  let at: Point = [0, 0];
  let segments: Segment[] = [];
  /** What S and T mirror: the last handle, after a curve of their own kind. */
  let last: { kind: string; handle: Point } = { kind: '', handle: at };

  const finish = (closed: boolean) => {
    if (segments.length) finished.push({ start, segments, closed });
    segments = [];
  };
  const lineTo = (to: Point) => {
    segments.push({ to });
    at = to;
  };
  const curveTo = (first: Point, second: Point, to: Point) => {
    segments.push({ handles: [first, second], to });
    at = to;
  };
  const mirroredHandle = (kinds: string): Point =>
    kinds.includes(last.kind || ' ') ? [2 * at[0] - last.handle[0], 2 * at[1] - last.handle[1]] : at;

  for (const [command, n] of commandsOf(path)) {
    const kind = command.toUpperCase();
    const [fromX, fromY] = command === kind ? [0, 0] : at;
    const point = (i: number): Point => [fromX + n[i]!, fromY + n[i + 1]!];
    const from = at;
    let handle: Point | null = null;
    if (kind === 'M') {
      finish(false);
      start = point(0);
      at = start;
    } else if (kind === 'Z') {
      finish(true);
      at = start;
    } else if (kind === 'H') lineTo([fromX + n[0]!, at[1]]);
    else if (kind === 'V') lineTo([at[0], fromY + n[0]!]);
    else if (kind === 'L') lineTo(point(0));
    else if (kind === 'C') {
      handle = point(2);
      curveTo(point(0), handle, point(4));
    } else if (kind === 'S') {
      const first = mirroredHandle('CS');
      handle = point(0);
      curveTo(first, handle, point(2));
    } else if (kind === 'Q' || kind === 'T') {
      const bend = kind === 'Q' ? point(0) : mirroredHandle('QT');
      const end = kind === 'Q' ? point(2) : point(0);
      handle = bend;
      curveTo(toward(from, bend), toward(end, bend), end);
    } else if (kind === 'A') {
      const [rx, ry, turned, large, sweep] = n as [number, number, number, number, number];
      for (const { handles, to } of arc(from, point(5), { rx, ry, turned, large: large === 1, sweep: sweep === 1 })) {
        if (handles) curveTo(handles[0], handles[1], to);
        else lineTo(to);
      }
    }
    last = { kind: handle ? kind : '', handle: handle ?? at };
  }
  finish(false);
  return finished;
}

interface ArcShape {
  rx: number;
  ry: number;
  /** Degrees the ellipse is turned by. */
  turned: number;
  large: boolean;
  sweep: boolean;
}

/** An arc as curves of a quarter turn or less (SVG 2, appendix B.2.4). */
function arc(from: Point, to: Point, { rx: givenRx, ry: givenRy, turned, large, sweep }: ArcShape): Segment[] {
  if (from[0] === to[0] && from[1] === to[1]) return [];
  let [rx, ry] = [Math.abs(givenRx), Math.abs(givenRy)];
  if (!rx || !ry) return [{ to }];
  const angle = (turned * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const [halfX, halfY] = [(from[0] - to[0]) / 2, (from[1] - to[1]) / 2];
  const [x, y] = [cos * halfX + sin * halfY, -sin * halfX + cos * halfY];
  const tooSmall = Math.sqrt((x / rx) ** 2 + (y / ry) ** 2);
  if (tooSmall > 1) [rx, ry] = [rx * tooSmall, ry * tooSmall];
  const rest = Math.max(0, (rx * rx * ry * ry - rx * rx * y * y - ry * ry * x * x) / (rx * rx * y * y + ry * ry * x * x));
  const away = Math.sqrt(rest) * (large === sweep ? -1 : 1);
  const [middleX, middleY] = [(away * rx * y) / ry, (-away * ry * x) / rx];
  const begins = Math.atan2((y - middleY) / ry, (x - middleX) / rx);
  const ends = Math.atan2((-y - middleY) / ry, (-x - middleX) / rx);
  let way = ends - begins;
  if (sweep && way < 0) way += 2 * Math.PI;
  if (!sweep && way > 0) way -= 2 * Math.PI;

  const onSheet = (px: number, py: number): Point => [
    cos * (px * rx + middleX) - sin * (py * ry + middleY) + (from[0] + to[0]) / 2,
    sin * (px * rx + middleX) + cos * (py * ry + middleY) + (from[1] + to[1]) / 2,
  ];
  const count = Math.max(1, Math.ceil(Math.abs(way) / (Math.PI / 2) - 1e-9));
  const step = way / count;
  const reach = (4 / 3) * Math.tan(step / 4);
  return Array.from({ length: count }, (_, i) => {
    const [a, b] = [begins + i * step, begins + (i + 1) * step];
    const end = i === count - 1 ? to : onSheet(Math.cos(b), Math.sin(b));
    return {
      handles: [
        onSheet(Math.cos(a) - reach * Math.sin(a), Math.sin(a) + reach * Math.cos(a)),
        onSheet(Math.cos(b) + reach * Math.sin(b), Math.sin(b) - reach * Math.cos(b)),
      ] as const,
      to: end,
    };
  });
}

/** From its right side on, as SVG draws it: a broken line has its strokes in the same places. */
export const outlineOfEllipse = (cx: number, cy: number, rx: number, ry: number): Outline =>
  outlineOfPath(`M${cx + rx} ${cy}A${rx} ${ry} 0 0 1 ${cx - rx} ${cy}A${rx} ${ry} 0 0 1 ${cx + rx} ${cy}Z`);

export function outlineOfRectangle(x: number, y: number, width: number, height: number, corner = 0): Outline {
  const [rx, ry] = [Math.min(corner, width / 2), Math.min(corner, height / 2)];
  const [right, bottom] = [x + width, y + height];
  if (!rx || !ry) return outlineOfPath(`M${x} ${y}H${right}V${bottom}H${x}Z`);
  const bend = `A${rx} ${ry} 0 0 1`;
  return outlineOfPath(
    `M${x + rx} ${y}H${right - rx}${bend} ${right} ${y + ry}V${bottom - ry}${bend} ${right - rx} ${bottom}H${x + rx}${bend} ${x} ${bottom - ry}V${y + ry}${bend} ${x + rx} ${y}Z`,
  );
}

/** [left, top, right, bottom] around a list of points. */
export type Bounds = readonly [left: number, top: number, right: number, bottom: number];

export function boundsOf(points: readonly Point[]): Bounds {
  const bounds: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of points) {
    bounds[0] = Math.min(bounds[0], x);
    bounds[1] = Math.min(bounds[1], y);
    bounds[2] = Math.max(bounds[2], x);
    bounds[3] = Math.max(bounds[3], y);
  }
  return bounds;
}

/** How far a chord may lie from its curve, in units: 0.03 is 1/13 of a millimeter on paper. */
const FINE = 0.03;

/** The points along an outline: one list for each stroke of the pen. */
export function pointsOf(outline: Outline, fine = FINE): Point[][] {
  return outline.map(({ start, segments }) => {
    const points: Point[] = [start];
    let from = start;
    for (const { handles, to } of segments) {
      if (handles) {
        const [first, second] = handles;
        // the second differences bound how far a chord is from the curve
        const bend = Math.max(
          Math.hypot(from[0] - 2 * first[0] + second[0], from[1] - 2 * first[1] + second[1]),
          Math.hypot(first[0] - 2 * second[0] + to[0], first[1] - 2 * second[1] + to[1]),
        );
        const count = Math.max(1, Math.ceil(Math.sqrt((0.75 * bend) / fine)));
        for (let i = 1; i < count; i += 1) points.push(onCurve(from, first, second, to, i / count));
      }
      points.push(to);
      from = to;
    }
    return points;
  });
}

function onCurve(from: Point, first: Point, second: Point, to: Point, t: number): Point {
  const u = 1 - t;
  const [a, b, c, d] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [a * from[0] + b * first[0] + c * second[0] + d * to[0], a * from[1] + b * first[1] + c * second[1] + d * to[1]];
}
