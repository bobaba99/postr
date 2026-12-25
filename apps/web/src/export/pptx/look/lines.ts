/** Lines as the areas they cover, and broken lines as their single strokes. */
import type { Line } from './readLayer';
import type { Point } from './paths';

/** One stroke of the pen as points. */
export interface Track {
  points: readonly Point[];
  closed: boolean;
}

/** The strokes that a broken line is made of. */
export function dashed({ points, closed }: Track, dashes: readonly number[]): Track[] {
  if (!dashes.length) return [{ points, closed }];
  const pattern = dashes.length % 2 ? [...dashes, ...dashes] : dashes;
  const way = closed ? [...points, points[0]!] : points;
  const strokes: Track[] = [];
  let turn = 0;
  let left = pattern[0]!;
  let stroke: Point[] = [way[0]!];
  for (let i = 1; i < way.length; i += 1) {
    let from = way[i - 1]!;
    const to = way[i]!;
    let rest = Math.hypot(to[0] - from[0], to[1] - from[1]);
    while (rest > left) {
      const share = left / rest;
      from = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
      if (turn % 2 === 0) strokes.push({ points: [...stroke, from], closed: false });
      rest -= left;
      turn += 1;
      left = pattern[turn % pattern.length]!;
      stroke = [from];
    }
    left -= rest;
    stroke = [...stroke, to];
  }
  if (turn % 2 === 0 && stroke.length > 1) strokes.push({ points: stroke, closed: false });
  return strokes;
}

/** A corner sharper than this gets the line's own join; a smaller one belongs to a curve. */
const CORNER = Math.PI / 12;
/** SVG's own limit: a miter longer than four line widths becomes a bevel. */
const LONGEST_MITER = 4;

/** The polygons that cover what a line paints. They overlap and all run the same way around, so together they are the line under the nonzero rule. */
export function areaOfLine(track: Track, { width, cap, join }: Pick<Line, 'width' | 'cap' | 'join'>): Point[][] {
  const half = width / 2;
  const points = track.points.filter((point, i) => i === 0 || !isSame(point, track.points[i - 1]!));
  if (points.length > 1 && track.closed && isSame(points[0]!, points.at(-1)!)) points.pop();
  if (points.length < 2) return points[0] ? dot(points[0], half, cap) : [];

  const corners = track.closed ? points.length : points.length - 1;
  const strips = Array.from({ length: corners }, (_, i) => {
    const [from, to] = [points[i]!, points[(i + 1) % points.length]!];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const along: Point = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
    return { from, to, along, beside: [-along[1] * half, along[0] * half] as Point };
  });
  const areas = strips.map(({ from, to, beside: [x, y] }): Point[] => [
    [from[0] + x, from[1] + y],
    [to[0] + x, to[1] + y],
    [to[0] - x, to[1] - y],
    [from[0] - x, from[1] - y],
  ]);
  strips.forEach((strip, i) => {
    const next = strips[i + 1] ?? (track.closed ? strips[0] : undefined);
    if (next) areas.push(...joint(strip, next, half, join));
  });
  if (!track.closed) {
    const [first, last] = [strips[0]!, strips.at(-1)!];
    if (cap === 'round') areas.push(circle(first.from, half), circle(last.to, half));
    if (cap === 'square') areas.push(square(first, first.from, half, -1), square(last, last.to, half, 1));
  }
  return areas.map(sameWayAround);
}

interface Strip {
  from: Point;
  to: Point;
  along: Point;
  beside: Point;
}

function joint(before: Strip, after: Strip, half: number, join: Line['join']): Point[][] {
  const at = before.to;
  const turn = Math.atan2(
    before.along[0] * after.along[1] - before.along[1] * after.along[0],
    before.along[0] * after.along[0] + before.along[1] * after.along[1],
  );
  if (Math.abs(turn) < 1e-6) return [];
  if (join === 'round' && Math.abs(turn) > CORNER) return [circle(at, half)];
  // the open side is the one the line turns away from
  const side = turn > 0 ? -1 : 1;
  const [a, b]: [Point, Point] = [
    [at[0] + before.beside[0] * side, at[1] + before.beside[1] * side],
    [at[0] + after.beside[0] * side, at[1] + after.beside[1] * side],
  ];
  const reach = 1 / Math.cos(turn / 2);
  if (join !== 'miter' || reach > LONGEST_MITER) return [[at, a, b]];
  const middle: Point = [(a[0] + b[0]) / 2 - at[0], (a[1] + b[1]) / 2 - at[1]];
  const stretch = (reach * half) / (Math.hypot(middle[0], middle[1]) || 1);
  return [[at, a, [at[0] + middle[0] * stretch, at[1] + middle[1] * stretch], b]];
}

/** What a line without a length paints: its ends only. */
function dot(at: Point, half: number, cap: Line['cap']): Point[][] {
  if (cap === 'butt') return [];
  const [x, y] = at;
  return [cap === 'round' ? circle(at, half) : [[x - half, y - half], [x + half, y - half], [x + half, y + half], [x - half, y + half]]];
}

function circle([x, y]: Point, radius: number): Point[] {
  const count = Math.max(12, Math.ceil(Math.PI / Math.acos(Math.max(0, 1 - 0.03 / Math.max(radius, 0.05)))));
  return Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count;
    return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)];
  });
}

function square({ along, beside }: Strip, [x, y]: Point, half: number, way: 1 | -1): Point[] {
  const [outX, outY] = [along[0] * half * way, along[1] * half * way];
  return [
    [x + beside[0], y + beside[1]],
    [x + beside[0] + outX, y + beside[1] + outY],
    [x - beside[0] + outX, y - beside[1] + outY],
    [x - beside[0], y - beside[1]],
  ];
}

const isSame = ([ax, ay]: Point, [bx, by]: Point): boolean => Math.hypot(ax - bx, ay - by) < 1e-4;

function sameWayAround(polygon: Point[]): Point[] {
  const size = polygon.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = polygon[(i + 1) % polygon.length]!;
    return sum + x * nextY - nextX * y;
  }, 0);
  return size < 0 ? [...polygon].reverse() : polygon;
}
