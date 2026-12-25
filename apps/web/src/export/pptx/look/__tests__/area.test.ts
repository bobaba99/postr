/**
 * What flat areas have in common: PowerPoint has no clips, so the app works out by itself what the poster shows of a
 * shape. The answers here are known sizes, and places that are counted one by one (counting.ts).
 */
import { describe, expect, it, vi } from 'vitest';
import { commonArea, rulesAgree, type Area } from '../area';
import type { Point } from '../paths';
import { circle, distanceTo, endingWork, isInBox, isInCircle, isInside, placesIn, rectangle, sizeOf, wrongPlaces, type IsPainted } from './counting';

vi.setConfig({ testTimeout: 60_000 }); // for a busy computer

const nonzero = (...polygons: Point[][]): Area => ({ polygons, rule: 'nonzero' });
const evenOdd = (...polygons: Point[][]): Area => ({ polygons, rule: 'evenodd' });
const backward = (polygon: readonly Point[]): Point[] => [...polygon].reverse();

const FRAME = rectangle(0, 0, 20, 10);
const HOLE = rectangle(5, 3, 15, 7);
const isInFrame = isInBox(0, 0, 20, 10);
const isInHole = isInBox(5, 3, 15, 7);
const OVERLAPPING = [rectangle(0, 0, 10, 10), rectangle(6, 4, 16, 14)] as const;
const [isInFirst, isInSecond] = [isInBox(0, 0, 10, 10), isInBox(6, 4, 16, 14)];

const SHARED: { name: string; areas: Area[]; isShared: IsPainted; size: number }[] = [
  { name: 'two squares that overlap share a smaller one', areas: [nonzero(OVERLAPPING[0]), nonzero(OVERLAPPING[1])], isShared: isInBox(6, 4, 10, 10), size: 24 },
  {
    name: 'two circles share a lens',
    areas: [nonzero(circle(10, 10, 10)), nonzero(circle(20, 10, 10))],
    isShared: (x, y) => isInCircle(10, 10, 10)(x, y) && isInCircle(20, 10, 10)(x, y),
    size: 200 * (Math.PI / 3) - 5 * Math.sqrt(300),
  },
  {
    name: 'three circles share a triangle with round sides',
    areas: [nonzero(circle(5, 5, 10)), nonzero(circle(15, 5, 10)), nonzero(circle(10, 5 + 5 * Math.sqrt(3), 10))],
    isShared: (x, y) => isInCircle(5, 5, 10)(x, y) && isInCircle(15, 5, 10)(x, y) && isInCircle(10, 5 + 5 * Math.sqrt(3), 10)(x, y),
    size: 50 * (Math.PI - Math.sqrt(3)),
  },
  { name: 'a shape inside another one stays whole', areas: [nonzero(HOLE), nonzero(FRAME)], isShared: isInHole, size: 40 },
  { name: 'a shape around another one is cut down to it', areas: [nonzero(FRAME), nonzero(HOLE)], isShared: isInHole, size: 40 },
  { name: 'a hole stays one under the even-odd rule', areas: [evenOdd(FRAME, HOLE)], isShared: (x, y) => isInFrame(x, y) && !isInHole(x, y), size: 160 },
  {
    name: 'a hole that something cuts in two becomes a dent',
    areas: [evenOdd(FRAME, HOLE), nonzero(rectangle(-5, -5, 10, 15))],
    isShared: (x, y) => x < 10 && isInFrame(x, y) && !isInHole(x, y),
    size: 80,
  },
  { name: 'the same two outlines have no hole under the nonzero rule', areas: [nonzero(FRAME, HOLE)], isShared: isInFrame, size: 200 },
  {
    name: 'a hole whose outline runs the other way around stays one under the nonzero rule',
    areas: [nonzero(FRAME, backward(HOLE))],
    isShared: (x, y) => isInFrame(x, y) && !isInHole(x, y),
    size: 160,
  },
  { name: 'squares that overlap are one area under the nonzero rule', areas: [nonzero(...OVERLAPPING)], isShared: (x, y) => isInFirst(x, y) || isInSecond(x, y), size: 176 },
  {
    name: 'squares that overlap leave their shared place out under the even-odd rule',
    areas: [evenOdd(...OVERLAPPING)],
    isShared: (x, y) => isInFirst(x, y) !== isInSecond(x, y),
    size: 152,
  },
];

describe('what areas have in common', () => {
  it.each(SHARED.map((one) => [one.name, one] as const))('%s', (_name, { areas, isShared, size }) => {
    const loops = commonArea(areas);
    expect(sizeOf(loops)).toBeCloseTo(size, 1);
    expect(wrongPlaces(loops, 'nonzero', isShared, [-6, -6, 32, 22]), 'as a browser fills it').toEqual([]);
    expect(wrongPlaces(loops, 'evenodd', isShared, [-6, -6, 32, 22]), 'as PowerPoint fills it').toEqual([]);
  });

  it.each<[string, Point[], Point[]]>([
    ['side by side', rectangle(0, 0, 10, 10), rectangle(10, 0, 20, 10)],
    ['corner to corner', rectangle(0, 0, 10, 10), rectangle(10, 10, 20, 20)],
    ['with a corner on a side', rectangle(0, 0, 10, 10), [[10, 5], [20, 0], [20, 10]]],
    ['two circles at one point', circle(0, 0, 10), circle(20, 0, 10)],
    ['by less than a grain', rectangle(0, 0, 10, 10), rectangle(9.9, 9.9, 20, 20)],
    ['at no place', rectangle(0, 0, 10, 10), rectangle(30, 0, 40, 10)],
  ])('is nothing where they only touch: %s', (_how, one, other) => {
    expect(commonArea([nonzero(one), nonzero(other)])).toEqual([]);
  });

  it('keeps a shared place as small as half a millimeter', () => {
    expect(sizeOf(commonArea([nonzero(rectangle(0, 0, 10, 10)), nonzero(rectangle(9.8, 9.8, 20, 20))]))).toBeCloseTo(0.04, 5);
  });

  it('comes as one outline with its corners only, however many points lay on its sides', () => {
    const dotted = [0, 1, 2, 3].flatMap((side) => Array.from({ length: 50 }, (_, i): Point => {
      const along = i / 5;
      return ([[along, 0], [10, along], [10 - along, 10], [0, 10 - along]] as const)[side]!;
    }));
    const [outline, ...others] = commonArea([nonzero(dotted, OVERLAPPING[1])]);
    expect(others).toEqual([]);
    const corners = [[0, 0], [10, 0], [10, 4], [16, 4], [16, 14], [6, 14], [6, 10], [0, 10]];
    expect(outline).toHaveLength(corners.length);
    expect(outline).toEqual(expect.arrayContaining(corners));
  });
});

describe('strips and corners', () => {
  it('short strips that overlap along a curve become a thick line without gaps', () => {
    // around a circle of radius 20, one and a quarter times: a line that is 6 wide
    const strips = Array.from({ length: 300 }, (_, i): Point[] => {
      const angle = (2.5 * Math.PI * i) / 300;
      const at = (along: number, out: number): Point => [
        (20 + out) * Math.cos(angle) - along * Math.sin(angle),
        (20 + out) * Math.sin(angle) + along * Math.cos(angle),
      ];
      return [at(-0.5, -3), at(-0.5, 3), at(0.5, 3), at(0.5, -3)];
    });
    const loops = commonArea([nonzero(...strips)]);
    const isOnLine: IsPainted = (x, y) => Math.abs(Math.hypot(x, y) - 20) < 3;
    expect(wrongPlaces(loops, 'evenodd', isOnLine, [-25, -25, 25, 25])).toEqual([]);
    expect(loops, 'its outer and its inner edge').toHaveLength(2);
    expect(sizeOf(loops)).toBeCloseTo(Math.PI * (23 ** 2 - 17 ** 2), 0);
  });

  it('a corner made of two points that almost touch keeps its place', () => {
    // each of the two lies within a hair of the straight line between its neighbors
    const tip: Point = [10, 10];
    const loops = commonArea([nonzero([[0, 1.17], [5.3, 1.17], tip, [10, 10.001], [5.3, 18.831], [0, 18.831]])]);
    expect(Math.min(...loops.flat().map(([x, y]) => Math.hypot(x - tip[0], y - tip[1])))).toBeLessThan(0.002);
    expect(sizeOf(loops)).toBeCloseTo(5.3 * 17.661 + (4.7 * 17.662) / 2, 1);
  });

  it('a blunt corner between two sides that are made of very short pieces stays', () => {
    // down to 3, 1 in a thousand steps, and on a little steeper: each step is nearly straight after the one before
    const sides = Array.from({ length: 2001 }, (_, i): Point => (i <= 1000 ? [0.003 * i, 0.001 * i] : [3 + 0.002 * (i - 1000), 0.001 * i]));
    const [outline = []] = commonArea([nonzero([...sides, [5, 4], [0, 4]])]);
    expect(distanceTo([...outline, outline[0]!], [3, 1])).toBeLessThan(0.002);
    expect(outline.length).toBeLessThan(10);
  });

  it.each<[string, Point[]]>([
    ['first', [[25, 8], [1, 2], [36, 15], [2, 15]]],
    ['second', [[8, 30], [22, 6], [0, 32], [2, 8]]],
  ])('an outline that crosses itself halfway between two places of the grid is filled as it is: %s shape', (_which, outline) => {
    const loops = commonArea([nonzero(outline)]);
    expect(wrongPlaces(loops, 'evenodd', (x, y) => isInside([outline], 'nonzero', [x, y]), [0, 0, 40, 40])).toEqual([]);
  });

  // The cut corner lies in the middle between two corners of the others. An edge that is split at both of them is split forever, and the page stands still.
  it('squares whose corners lie within a hair of each other are worked out in the end', () => {
    const cut: Point[] = [[0.001, 0], [10, 0], [10, 10], [0, 10], [0, 0.001]];
    const squares = [rectangle(0, 0, 10, 10), cut, rectangle(0.001, 0.001, 10.001, 10.001)];
    expect(sizeOf(endingWork(() => commonArea(squares.map((square) => nonzero(square)))))).toBeCloseTo(100, 1);
  });

  it('outlines with thousands of points are done in seconds, and stay round', () => {
    const before = performance.now();
    const loops = commonArea([nonzero(circle(0, 0, 100, 3000)), nonzero(circle(100, 0, 100, 3000))]);
    expect(performance.now() - before, 'milliseconds').toBeLessThan(20_000);
    expect(sizeOf(loops)).toBeCloseTo(20_000 * (Math.PI / 3) - 50 * Math.sqrt(30_000), -1);
    const fromEdge = loops.flat().map(([x, y]) => Math.min(Math.abs(Math.hypot(x, y) - 100), Math.abs(Math.hypot(x - 100, y) - 100)));
    expect(Math.max(...fromEdge)).toBeLessThan(0.002);
  });

  it('outlines thrown at random share exactly the places that lie inside all of them', () => {
    const dice = diceFrom(24);
    // only eleven by eleven places for the corners, so that corners and sides often meet
    const corner = (): Point => [Math.round(dice() * 10) * 10, Math.round(dice() * 10) * 10];
    const area = (): Area => ({
      polygons: Array.from({ length: 2 }, () => Array.from({ length: 6 }, corner)),
      rule: dice() < 0.5 ? 'nonzero' : 'evenodd',
    });
    for (let round = 0; round < 120; round += 1) {
      const areas = [area(), area()];
      const isShared: IsPainted = (x, y) => areas.every(({ polygons, rule }) => isInside(polygons, rule, [x, y]));
      const loops = commonArea(areas);
      expect(wrongPlaces(loops, 'nonzero', isShared, [0, 0, 100, 100], 3), JSON.stringify(areas)).toEqual([]);
      expect(wrongPlaces(loops, 'evenodd', isShared, [0, 0, 100, 100], 3), JSON.stringify(areas)).toEqual([]);
    }
  });
});

/** Chance that falls the same way in every run. */
function diceFrom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

describe('both ways of filling an outline', () => {
  const STAR = [0, 2, 4, 1, 3].map((corner) => circle(10, 10, 10, 5)[corner]!);
  it.each<[string, boolean, Point[][]]>([
    ['agree on one simple shape', true, [FRAME]],
    ['agree on two shapes beside each other', true, [rectangle(0, 0, 8, 8), rectangle(9, 0, 17, 8)]],
    ['agree on a hole whose outline runs the other way around', true, [FRAME, backward(HOLE)]],
    ['agree on a figure of eight', true, [[[0, 0], [20, 10], [20, 0], [0, 10]]]],
    ['differ on a hole whose outline runs the same way around', false, [FRAME, HOLE]],
    ['differ where two shapes overlap', false, [...OVERLAPPING]],
    ['differ in the middle of a star that is drawn in one go', false, [STAR]],
  ])('%s', (_name, agree, polygons) => {
    const places = placesIn([0, 0, 20, 20], 0.7).filter((place) => polygons.every((polygon) => distanceTo(polygon, place) > 0.01));
    const differing = places.filter((place) => isInside(polygons, 'nonzero', place) !== isInside(polygons, 'evenodd', place));
    expect(differing.length === 0, 'counted place by place').toBe(agree);
    expect(rulesAgree(polygons)).toBe(agree);
  });
});
