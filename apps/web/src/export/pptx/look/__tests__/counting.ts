/**
 * For the tests of a look's shapes: says place by place what lies inside an outline, the way a browser and PowerPoint
 * fill one, and gives a few outlines of a known size. It calls none of the code under test.
 */
import type { Bounds, Point } from '../paths';

export type Polygons = readonly (readonly Point[])[];
export type Rule = 'nonzero' | 'evenodd';

/** Looks from a place to the right: each edge it meets there runs up or down. */
export function isInside(polygons: Polygons, rule: Rule, [x, y]: Point): boolean {
  let turns = 0;
  let meetings = 0;
  for (const polygon of polygons) {
    polygon.forEach(([ax, ay], i) => {
      const [bx, by] = polygon[(i + 1) % polygon.length]!;
      if (ay <= y === by <= y || ax + ((y - ay) / (by - ay)) * (bx - ax) <= x) return;
      turns += by > ay ? 1 : -1;
      meetings += 1;
    });
  }
  return rule === 'nonzero' ? turns !== 0 : meetings % 2 === 1;
}

/** Places all over a box, at uneven distances, so that hardly any lies on an edge. */
export function placesIn([left, top, right, bottom]: Bounds, step: number): Point[] {
  const places: Point[] = [];
  for (let x = left + step * 0.37; x < right; x += step) {
    for (let y = top + step * 0.61; y < bottom; y += step) places.push([x, y]);
  }
  return places;
}

/** How far a place is from a line through points. */
export function distanceTo(points: readonly Point[], [x, y]: Point): number {
  let nearest = Infinity;
  points.forEach(([bx, by], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)]!;
    const length = (bx - ax) ** 2 + (by - ay) ** 2;
    const along = length ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / length)) : 0;
    nearest = Math.min(nearest, Math.hypot(x - ax - along * (bx - ax), y - ay - along * (by - ay)));
  });
  return nearest;
}

export type IsPainted = (x: number, y: number) => boolean;

/** A round edge is made of short straight ones, which may lie this far inside it: 1/13 of a millimeter on paper. */
const HAIR = 0.031;

/** The first places in a box where an outline paints something else than expected, more than a hair from its edge; empty is what we want. */
export function wrongPlaces(polygons: Polygons, rule: Rule, isPainted: IsPainted, box: Bounds, step = 0.7): string[] {
  const isAtEdge = (place: Point) => polygons.some((polygon) => distanceTo([...polygon, polygon[0]!], place) < HAIR);
  return placesIn(box, step)
    .filter((place) => isInside(polygons, rule, place) !== isPainted(...place) && !isAtEdge(place))
    .slice(0, 5)
    .map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`);
}

/**
 * Does some work, and breaks it off when it goes on without an end: the code under test asks Math.max in every round.
 * The largest look asks 480,000 times.
 */
export function endingWork<Result>(work: () => Result, most = 3_000_000): Result {
  const { max } = Math;
  let asked = 0;
  Math.max = (...numbers) => {
    asked += 1;
    if (asked > most) throw new Error('this goes on without an end');
    return max(...numbers);
  };
  try {
    return work();
  } finally {
    Math.max = max;
  }
}

/** The area inside loops that all have their inside on the same side of them: a hole takes its own away. */
export const sizeOf = (loops: Polygons): number =>
  Math.abs(loops.reduce((sum, loop) => sum + loop.reduce((part, [x, y], i) => {
    const [nextX, nextY] = loop[(i + 1) % loop.length]!;
    return part + (x * nextY - nextX * y) / 2;
  }, 0), 0));

export const rectangle = (left: number, top: number, right: number, bottom: number): Point[] =>
  [[left, top], [right, top], [right, bottom], [left, bottom]];

export const circle = (x: number, y: number, radius: number, count = 360): Point[] =>
  Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count;
    return [x + radius * Math.cos(angle), y + radius * Math.sin(angle)];
  });

export const isInBox = (left: number, top: number, right: number, bottom: number): IsPainted => (x, y) =>
  x > left && x < right && y > top && y < bottom;
export const isInCircle = (middleX: number, middleY: number, radius: number): IsPainted => (x, y) =>
  Math.hypot(x - middleX, y - middleY) < radius;
