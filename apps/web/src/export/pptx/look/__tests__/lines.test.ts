/**
 * Lines as areas: what a pen covers, counted place by place (counting.ts), and where the strokes of a broken line lie.
 * What should come out follows the rules of SVG, which the poster on screen is drawn with.
 */
import { describe, expect, it, vi } from 'vitest';
import { areaOfLine, dashed, type Track } from '../lines';
import type { Point } from '../paths';
import { distanceTo, isInBox, isInside, wrongPlaces, type IsPainted } from './counting';

vi.setConfig({ testTimeout: 60_000 }); // for a busy computer

type Pen = Parameters<typeof areaOfLine>[1];

const open = (...points: Point[]): Track => ({ points, closed: false });
const closed = (...points: Point[]): Track => ({ points, closed: true });
/** 4 wide, so it reaches 2 to each side. */
const pen = (changes: Partial<Pen> = {}): Pen => ({ width: 4, cap: 'butt', join: 'miter', ...changes });

describe('a broken line', () => {
  const STRAIGHT = open([0, 0], [20, 0]);
  const CORNER = open([0, 0], [10, 0], [10, 10]);
  const SQUARE = closed([0, 0], [10, 0], [10, 10], [0, 10]);

  /** The points of each stroke, without those that repeat the one before. */
  const strokesOf = (track: Track, dashes: readonly number[]) =>
    dashed(track, dashes).map(({ points }) =>
      points.map(([x, y]) => `${Number(x.toFixed(3))} ${Number(y.toFixed(3))}`).filter((point, i, all) => point !== all[i - 1]).join(', '));

  it.each<[string, Track, number[], string[]]>([
    ['is drawn and left out in turn', STRAIGHT, [4, 2], ['0 0, 4 0', '6 0, 10 0', '12 0, 16 0', '18 0, 20 0']],
    ['ends in a gap where the pattern has one', STRAIGHT, [12, 10], ['0 0, 12 0']],
    ['takes an odd number of lengths twice, so that a gap becomes a stroke', STRAIGHT, [4, 1, 2], ['0 0, 4 0', '5 0, 7 0', '11 0, 12 0', '14 0, 18 0', '19 0, 20 0']],
    ['with one length has gaps as long as its strokes', STRAIGHT, [5], ['0 0, 5 0', '10 0, 15 0']],
    ['bends with the line where a stroke crosses a corner', CORNER, [12, 3], ['0 0, 10 0, 10 2', '10 5, 10 10']],
    ['can stop right at a corner', CORNER, [10, 4], ['0 0, 10 0', '10 4, 10 10']],
    ['goes on over the side that closes an outline', SQUARE, [8, 4], ['0 0, 8 0', '10 2, 10 10', '6 10, 0 10, 0 8', '0 4, 0 0']],
    ['with strokes of no length is a row of dots', STRAIGHT, [0, 5], ['0 0', '5 0', '10 0', '15 0']],
  ])('%s', (_name, track, dashes, strokes) => {
    expect(strokesOf(track, dashes)).toEqual(strokes);
    expect(dashed(track, dashes).filter((stroke) => stroke.closed), 'every stroke has two ends').toEqual([]);
  });

  it('without a pattern stays one line, and a closed one stays closed', () => {
    expect(dashed(STRAIGHT, [])).toEqual([STRAIGHT]);
    expect(dashed(SQUARE, [])).toEqual([SQUARE]);
  });
});

describe('what a line covers', () => {
  const STRAIGHT = open([0, 0], [20, 0]);
  const [right, down, up]: Point[] = [[20, 0], [20, 20], [20, -20]];
  const TURN = open([0, 0], right!, down!);
  const isOnTurn: IsPainted = (x, y) => isInBox(0, -2, 22, 2)(x, y) || isInBox(18, -2, 22, 20)(x, y);
  const RING = closed([0, 0], [20, 0], [20, 20], [0, 20]);
  const isOnRing: IsPainted = (x, y) => isInBox(-2, -2, 22, 22)(x, y) && !isInBox(2, 2, 18, 18)(x, y);
  /** How far beyond the outer edges of both arms a place at the corner lies. */
  const beyond = (x: number, y: number): [number, number] => [Math.max(0, x - 20), Math.max(0, -y)];

  it.each<[string, Track, Pen, IsPainted]>([
    ['ends where its points end', STRAIGHT, pen(), isInBox(0, -2, 20, 2)],
    ['has round ends that reach half its width further', STRAIGHT, pen({ cap: 'round' }), (x, y) => distanceTo(STRAIGHT.points, [x, y]) < 2],
    ['has square ends that reach half its width further', STRAIGHT, pen({ cap: 'square' }), isInBox(-2, -2, 22, 2)],
    ['with a pointed corner fills it up to the point', TURN, pen(), isOnTurn],
    ['with a pointed corner to the other side does the same', open([0, 0], right!, up!), pen(), (x, y) => isOnTurn(x, -y)],
    ['with a cut corner loses the point', TURN, pen({ join: 'bevel' }), (x, y) => isOnTurn(x, y) && beyond(x, y)[0] + beyond(x, y)[1] < 2],
    ['with a round corner stays within half its width', TURN, pen({ join: 'round' }), (x, y) => isOnTurn(x, y) && Math.hypot(...beyond(x, y)) < 2],
    ['with a cut corner to the other side loses the point there', open([0, 0], right!, up!), pen({ join: 'bevel' }), (x, y) => isOnTurn(x, -y) && beyond(x, -y)[0] + beyond(x, -y)[1] < 2],
    ['that is closed has four corners and no ends', RING, pen(), isOnRing],
    // a square end at its first point would fill that corner
    ['that is closed and has cut corners has all four cut', RING, pen({ cap: 'square', join: 'bevel' }), (x, y) => isOnRing(x, y) && Math.abs(x - 10) + Math.abs(y - 10) < 22],
    ['that is closed on its first point again has no corner more', closed(...RING.points, [0, 0]), pen(), isOnRing],
    ['with points that repeat keeps its corner', open([0, 0], [0, 0], right!, right!, right!, down!, down!), pen(), isOnTurn],
    ['that goes back the way it came has no spike', open([0, 0], right!, [0, 0]), pen(), isInBox(0, -2, 20, 2)],
    [
      'that crosses itself has no hole there', open([0, 0], right!, [20, 10], [10, 10], [10, -10]), pen(),
      (x, y) => isInBox(0, -2, 22, 2)(x, y) || isInBox(18, -2, 22, 12)(x, y) || isInBox(8, 8, 22, 12)(x, y) || isInBox(8, -10, 12, 12)(x, y),
    ],
    ['of one point is a dot with round ends', open([10, 10]), pen({ cap: 'round' }), (x, y) => Math.hypot(x - 10, y - 10) < 2],
    ['of one point that repeats is a dot, too', open([10, 10], [10, 10]), pen({ cap: 'round' }), (x, y) => Math.hypot(x - 10, y - 10) < 2],
    ['of one point is a small square with square ends', open([10, 10]), pen({ cap: 'square' }), isInBox(8, 8, 12, 12)],
    ['of one point is nothing with cut ends', open([10, 10]), pen(), () => false],
  ])('%s', (_name, track, itsPen, isCovered) => {
    expect(wrongPlaces(areaOfLine(track, itsPen), 'nonzero', isCovered, [-6, -24, 28, 28], 0.4)).toEqual([]);
  });

  /** Two arms that meet at 0, 0 and leave this angle open between them; the corner points to the right. */
  const arms = (degrees: number): Track => {
    const half = (degrees * Math.PI) / 360;
    return open([-20 * Math.cos(half), -20 * Math.sin(half)], [0, 0], [-20 * Math.cos(half), 20 * Math.sin(half)]);
  };
  it.each<[string, number, boolean]>([
    ['comes to a point at a corner of 29.2 degrees', 29.2, true],
    ['loses the point at 28.7 degrees, where it would be longer than four widths', 28.7, false],
  ])('%s', (_name, degrees, hasPoint) => {
    const area = areaOfLine(arms(degrees), pen());
    expect(isInside(area, 'nonzero', [0.3, 0.01]), 'the corner is filled in both').toBe(true);
    expect(isInside(area, 'nonzero', [7, 0.01])).toBe(hasPoint);
  });

  it.each(['round', 'bevel', 'miter'] as const)('along a curve of short straight pieces has no gaps, with %s corners', (join) => {
    const around = Array.from({ length: 60 }, (_, i): Point => [10 * Math.cos((i * Math.PI) / 30), 10 * Math.sin((i * Math.PI) / 30)]);
    const isCovered: IsPainted = (x, y) => Math.abs(Math.hypot(x, y) - 10) < 3;
    for (const points of [around, [...around].reverse()]) {
      expect(wrongPlaces(areaOfLine(closed(...points), pen({ width: 6, join })), 'nonzero', isCovered, [-15, -15, 15, 15], 0.23)).toEqual([]);
    }
  });

  it('has round ends that are round: many short sides on a wide line, and never fewer than twelve', () => {
    const sidesAt = (width: number) => areaOfLine(open([0, 0]), pen({ width, cap: 'round' }))[0]!.length;
    expect(sidesAt(0.1)).toBe(12);
    const wide = sidesAt(60);
    // a side of a circle lies this far inside it at most: 0.03 units
    expect(30 * (1 - Math.cos(Math.PI / wide))).toBeLessThan(0.0301);
    expect(wide, 'and not many more than that takes').toBeLessThan(80);
  });
});
