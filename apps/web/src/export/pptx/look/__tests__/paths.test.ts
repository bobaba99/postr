/**
 * Reads the outlines of the drawings: every command of an SVG path, arcs, transforms, circles and rectangles. What
 * should come out is written by hand, or lies on a circle whose middle is known.
 */
import { describe, expect, it } from 'vitest';
import {
  IDENTITY, boundsOf, growthOf, matrixOf, movedBy, outlineOfEllipse, outlineOfPath, outlineOfRectangle, pointsOf, type Outline, type Point,
} from '../paths';
import { distanceTo, isInBox, isInCircle, sizeOf, wrongPlaces, type IsPainted } from './counting';

const rounded = (value: number) => Number(value.toFixed(2)) || 0;
const at = ([x, y]: Point) => `${rounded(x)} ${rounded(y)}`;
/** An outline as a path again, with full lines and curves only. */
const written = (outline: Outline) =>
  outline.map(({ start, segments, closed }) =>
    `M${at(start)}${segments.map(({ handles, to }) => (handles ? `C${at(handles[0])} ${at(handles[1])} ${at(to)}` : `L${at(to)}`)).join('')}${closed ? 'Z' : ''}`).join('');

const COMMANDS: { name: string; path: string; relative: string; drawn: string }[] = [
  { name: 'a line', path: 'M10 10L30 20', relative: 'm10 10l20 10', drawn: 'M10 10L30 20' },
  { name: 'a line across', path: 'M10 10H30', relative: 'M10 10h20', drawn: 'M10 10L30 10' },
  { name: 'a line down', path: 'M10 10V30', relative: 'M10 10v20', drawn: 'M10 10L10 30' },
  { name: 'a curve', path: 'M10 10C20 0 30 0 40 10', relative: 'M10 10c10-10 20-10 30 0', drawn: 'M10 10C20 0 30 0 40 10' },
  {
    name: 'a curve that goes on smoothly', path: 'M10 10C20 0 30 0 40 10S60 20 70 10S90 0 100 10', relative: 'M10 10c10-10 20-10 30 0s20 10 30 0s20-10 30 0',
    drawn: 'M10 10C20 0 30 0 40 10C50 20 60 20 70 10C80 0 90 0 100 10',
  },
  { name: 'a smooth curve with nothing before it', path: 'M10 10S20 0 40 10', relative: 'M10 10s10-10 30 0', drawn: 'M10 10C10 10 20 0 40 10' },
  { name: 'a curve with one handle', path: 'M0 0Q15 30 30 0', relative: 'M0 0q15 30 30 0', drawn: 'M0 0C10 20 20 20 30 0' },
  {
    name: 'a curve with one handle that goes on smoothly', path: 'M0 0Q15 30 30 0T60 0T90 0', relative: 'M0 0q15 30 30 0t30 0t30 0',
    drawn: 'M0 0C10 20 20 20 30 0C40 -20 50 -20 60 0C70 20 80 20 90 0',
  },
  { name: 'a curve with one handle that goes on from nothing is straight', path: 'M0 0T30 0', relative: 'M0 0t30 0', drawn: 'M0 0C0 0 10 0 30 0' },
  { name: 'a smooth curve with two handles takes none from a curve with one', path: 'M0 0Q15 30 30 0S50 9 60 0', relative: 'M0 0q15 30 30 0s20 9 30 0', drawn: 'M0 0C10 20 20 20 30 0C30 0 50 9 60 0' },
  { name: 'a smooth curve with one handle takes none from a curve with two', path: 'M0 0C10 20 20 20 30 0T60 0', relative: 'M0 0c10 20 20 20 30 0t30 0', drawn: 'M0 0C10 20 20 20 30 0C30 0 40 0 60 0' },
  {
    name: 'a smooth curve after a line takes no handle from the curve before that', path: 'M0 0C10 20 20 20 30 0L50 0S60 9 70 0', relative: 'M0 0c10 20 20 20 30 0l20 0s10 9 20 0',
    drawn: 'M0 0C10 20 20 20 30 0L50 0C50 0 60 9 70 0',
  },
  { name: 'closing', path: 'M10 10H30V30Z', relative: 'm10 10h20v20z', drawn: 'M10 10L30 10L30 30Z' },
  { name: 'an outline after a closed one, counted from where that began', path: 'M10 10H30V30ZM15 15H19', relative: 'M10 10h20v20zm5 5h4', drawn: 'M10 10L30 10L30 30ZM15 15L19 15' },
  { name: 'going on after closing', path: 'M10 10H30V30ZH20', relative: 'M10 10h20v20zh10', drawn: 'M10 10L30 10L30 30ZM10 10L20 10' },
  { name: 'letters that are left out', path: 'M0 0 10 0 10 10', relative: 'm0 0 10 0 0 10', drawn: 'M0 0L10 0L10 10' },
  { name: 'numbers without a space', path: 'M-5-5L5.5.5-5 5', relative: 'm-5-5 10.5 5.5-10.5 4.5', drawn: 'M-5 -5L5.5 0.5L-5 5' },
  { name: 'a dot: a line to where it starts', path: 'M5 5H5', relative: 'M5 5h0', drawn: 'M5 5L5 5' },
  { name: 'a place without a line is nothing', path: 'M5 5M7 7', relative: 'm5 5m2 2', drawn: '' },
];

describe('the commands of a path', () => {
  it.each(COMMANDS.map((one) => [one.name, one] as const))('%s', (_name, { path, relative, drawn }) => {
    expect(written(outlineOfPath(path))).toBe(drawn);
    expect(written(outlineOfPath(relative)), 'counted from the place before').toBe(drawn);
  });
});

describe('arcs', () => {
  /** Lies on this path, within a hair. */
  const passes = (path: string, place: Point) => Math.min(...pointsOf(outlineOfPath(path)).map((points) => distanceTo(points, place))) < 0.04;

  it.each<[string, string, Point, Point]>([
    ['the short way, clockwise', '0 1', [0, 0], [7.07, 7.07]],
    ['the short way, against the clock', '0 0', [10, 10], [2.93, 2.93]],
    ['the long way, against the clock', '1 0', [0, 0], [-7.07, -7.07]],
    ['the long way, clockwise', '1 1', [10, 10], [17.07, 17.07]],
  ])('%s, lie on their circle', (_way, flags, middle, halfway) => {
    const path = `M10 0A10 10 0 ${flags} 0 10`;
    const [points = []] = pointsOf(outlineOfPath(path));
    for (const [x, y] of points) expect(Math.hypot(x - middle[0], y - middle[1])).toBeCloseTo(10, 2);
    expect(points.at(-1), 'ends exactly where it should').toEqual([0, 10]);
    expect(passes(path, halfway)).toBe(true);
    expect(written(outlineOfPath(`M10 0a10 10 0 ${flags}-10 10`)), 'counted from the place before').toBe(written(outlineOfPath(path)));
  });

  it('of an ellipse that is turned lie on that ellipse', () => {
    const [cos, sin] = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)];
    const path = `M${-20 * cos} ${-20 * sin}A20 8 30 0 1 ${20 * cos} ${20 * sin}`;
    const [points = []] = pointsOf(outlineOfPath(path));
    expect(points.length).toBeGreaterThan(10);
    // turned back by 30 degrees, it lies flat: 20 to each side and 8 up and down
    for (const [x, y] of points) expect(((x * cos + y * sin) / 20) ** 2 + ((y * cos - x * sin) / 8) ** 2).toBeCloseTo(1, 2);
    expect(passes(path, [8 * sin, -8 * cos]), 'clockwise from the left end goes over the top').toBe(true);
  });

  it.each<[string, string, string]>([
    ['too small for the way grow until they reach', 'M0 0A1 1 0 0 1 20 0', 'M0 0A10 10 0 0 1 20 0'],
    ['with a radius below zero take it without the sign', 'M0 0A-15 15 0 0 1 20 0', 'M0 0A15 15 0 0 1 20 0'],
    ['without a radius are straight', 'M0 0A0 5 0 0 1 20 0', 'M0 0L20 0'],
    ['to where they start are nothing', 'M0 0A5 5 0 0 1 0 0L20 0', 'M0 0L20 0'],
    ['with their two switches written without a space', 'M10 0a10 10 0 01-10 10', 'M10 0A10 10 0 0 1 0 10'],
  ])('%s', (_name, path, same) => {
    expect(written(outlineOfPath(path))).toBe(written(outlineOfPath(same)));
  });

  it('are followed by a smooth curve that takes no handle over, neither theirs nor an earlier one', () => {
    expect(written(outlineOfPath('M0 0C10 20 20 20 30 0A0 0 0 0 1 50 0S60 9 70 0'))).toBe('M0 0C10 20 20 20 30 0L50 0C50 0 60 9 70 0');
  });
});

describe('transforms', () => {
  /** A line from 1, 0 to 1, 2 with a transform. */
  const movedLine = (transform: string | null) => written(movedBy(matrixOf(transform), outlineOfPath('M1 0L1 2')));

  it('leave a line where it is when there are none', () => {
    expect(movedLine(null)).toBe('M1 0L1 2');
  });

  it.each<[string, string]>([
    ['translate(10 5)', 'M11 5L11 7'],
    ['translate(10,5)', 'M11 5L11 7'],
    ['translate(10)', 'M11 0L11 2'],
    ['scale(3)', 'M3 0L3 6'],
    ['scale(3 2)', 'M3 0L3 4'],
    ['scale(-1 1)', 'M-1 0L-1 2'],
    ['rotate(90)', 'M0 1L-2 1'],
    ['rotate(90 10 10)', 'M20 1L18 1'],
    ['translate(10 0) scale(2)', 'M12 0L12 4'],
    ['scale(2) translate(10 0)', 'M22 0L22 4'],
    ['translate(100 50) rotate(90) scale(2 1)', 'M100 52L98 52'],
    ['translate(100 50) scale(-1 1) rotate(90 0 10)', 'M90 61L92 61'],
  ])('%s', (transform, drawn) => {
    expect(movedLine(transform)).toBe(drawn);
  });

  it('take the handles of a curve along, and keep a closed outline closed', () => {
    expect(written(movedBy(matrixOf('translate(5 0) scale(2)'), outlineOfPath('M0 0C1 1 2 1 3 0Z')))).toBe('M5 0C7 2 9 2 11 0Z');
  });

  it.each([
    ['nothing', IDENTITY, 1],
    ['a turn', matrixOf('rotate(33)'), 1],
    ['a mirror', matrixOf('scale(-1 1)'), 1],
    ['twice the size', matrixOf('translate(9 9) scale(2)'), 2],
    ['four times as wide', matrixOf('scale(4 1)'), 2],
  ])('make a line thicker by the right amount: %s', (_name, matrix, growth) => {
    expect(growthOf(matrix)).toBeCloseTo(growth);
  });
});

describe('ready-made shapes', () => {
  const pointsOn = (outline: Outline) => pointsOf(outline).flat();

  it('a circle and an ellipse lie around their middle', () => {
    expect(wrongPlaces(pointsOf(outlineOfEllipse(12, 8, 5, 5)), 'nonzero', isInCircle(12, 8, 5), [0, 0, 24, 16], 0.3)).toEqual([]);
    for (const [x, y] of pointsOn(outlineOfEllipse(12, 8, 10, 4))) expect(((x - 12) / 10) ** 2 + ((y - 8) / 4) ** 2).toBeCloseTo(1, 2);
    expect(boundsOf(pointsOn(outlineOfEllipse(12, 8, 10, 4))).map(rounded)).toEqual([2, 4, 22, 12]);
    // it begins at its right side, as in SVG: that is where the first stroke of a broken line is
    expect(outlineOfEllipse(12, 8, 5, 4).map(({ start, closed }) => [start, closed])).toEqual([[[17, 8], true]]);
  });

  it('a circle without a radius is nothing', () => {
    expect(outlineOfEllipse(5, 5, 0, 0)).toEqual([]);
  });

  it('a rectangle has its four corners', () => {
    expect(written(outlineOfRectangle(2, 3, 20, 10))).toBe('M2 3L22 3L22 13L2 13Z');
  });

  it('a rectangle with round corners loses a bit of each', () => {
    const corners: Point[] = [[5, 6], [19, 6], [19, 10], [5, 10]];
    const isIn: IsPainted = (x, y) => isInBox(5, 3, 19, 13)(x, y) || isInBox(2, 6, 22, 10)(x, y) || corners.some(([cx, cy]) => isInCircle(cx, cy, 3)(x, y));
    const outline = outlineOfRectangle(2, 3, 20, 10, 3);
    expect(wrongPlaces(pointsOf(outline), 'nonzero', isIn, [0, 0, 24, 16], 0.23)).toEqual([]);
    expect(sizeOf(pointsOf(outline))).toBeCloseTo(200 - (4 - Math.PI) * 9, 0);
    expect(outline).toHaveLength(1);
  });

  it('a rectangle whose corners take up its short sides ends in half circles', () => {
    const isIn: IsPainted = (x, y) => isInBox(5, 0, 15, 10)(x, y) || isInCircle(5, 5, 5)(x, y) || isInCircle(15, 5, 5)(x, y);
    expect(wrongPlaces(pointsOf(outlineOfRectangle(0, 0, 20, 10, 5)), 'nonzero', isIn, [-2, -2, 22, 12], 0.23)).toEqual([]);
  });

  it('a rectangle stays as large as it is when its corners are far too large', () => {
    expect(boundsOf(pointsOn(outlineOfRectangle(2, 3, 20, 10, 50))).map(rounded)).toEqual([2, 3, 22, 13]);
  });

  it('a rectangle whose corners are larger than half of its short sides has oval corners', () => {
    // SVG shortens a corner that is too large for each side by itself: these are 8 wide and 5 tall
    const isInCorner: IsPainted = (x, y) => [8, 12].some((middle) => ((x - middle) / 8) ** 2 + ((y - 5) / 5) ** 2 < 1);
    const isIn: IsPainted = (x, y) => isInBox(8, 0, 12, 10)(x, y) || isInCorner(x, y);
    expect(wrongPlaces(pointsOf(outlineOfRectangle(0, 0, 20, 10, 8)), 'nonzero', isIn, [-2, -2, 22, 12], 0.23)).toEqual([]);
  });

  it('the box around points goes from the first to the last in both directions', () => {
    expect(boundsOf([[3, -1], [-4, 8], [0, 9], [2, 2]])).toEqual([-4, -1, 3, 9]);
  });
});

describe('an outline as points', () => {
  it('leaves a curve by no more than a hair, on a circle as wide as a poster too', () => {
    for (const radius of [1, 20, 240]) {
      const [points = []] = pointsOf(outlineOfEllipse(0, 0, radius, radius));
      const middles = points.slice(1).map(([x, y], i) => Math.hypot((x + points[i]![0]) / 2, (y + points[i]![1]) / 2));
      // the curves of a circle lie 0.03 percent outside of it at most
      expect(radius - Math.min(...middles)).toBeLessThan(0.031);
      expect(points.length, 'and has no more points than that takes').toBeLessThan(10 + 20 * Math.sqrt(radius));
    }
  });

  it.each<[string, string, (x: number) => number]>([
    ['last', 'M0 0C33.3333 0 66.6667 0 100 60', (x) => 60 * (x / 100) ** 3],
    ['first', 'M0 60C33.3333 0 66.6667 0 100 0', (x) => 60 * (1 - x / 100) ** 3],
  ])('keeps a bend that is all in the %s part of a curve', (_which, path, y) => {
    const [points = []] = pointsOf(outlineOfPath(path));
    expect(Math.max(...Array.from({ length: 100 }, (_, x) => distanceTo(points, [x, y(x)])))).toBeLessThan(0.031);
  });

  it('is one list for each stroke of the pen, and straight lines keep their ends only', () => {
    expect(pointsOf(outlineOfPath('M0 0H10V10M20 20L30 30Z'))).toEqual([[[0, 0], [10, 0], [10, 10]], [[20, 20], [30, 30]]]);
  });

  it('can be coarser where that is enough', () => {
    const outline = outlineOfEllipse(0, 0, 50, 50);
    expect(pointsOf(outline, 1).flat().length).toBeLessThan(pointsOf(outline).flat().length / 3);
  });
});
