/**
 * What the slide shows of a shape: it ends where the poster shows it ending, a line covers what it covers there, and a
 * hole stays a hole. The shapes are read back out of the slide's XML, and counted place by place (counting.ts).
 */
import { describe, expect, it, vi } from 'vitest';
import { PIECE_NAMES } from '@/glowup/look';
import { lookObjects } from '../lookObjects';
import type { Point } from '../paths';
import { distanceTo, endingWork, isInBox, isInCircle, isInside, wrongPlaces, type IsPainted } from './counting';
import { readObjects, type ReadShape } from './readBack';

vi.setConfig({ testTimeout: 60_000 }); // for a busy computer

const SHEET = { width: 100, height: 80 };
const BANNER = '<clipPath id="banner"><rect x="0" y="0" width="100" height="30"/></clipPath>';
const onBanner = (inside: string) => `<g clip-path="url(#banner)">${inside}</g>`;

const written = (inside: string, scale = 1) =>
  lookObjects({ markup: `${BANNER}<g data-piece="drawing" data-part="subject">${inside}</g>`, nameOf: (piece) => PIECE_NAMES[piece], ...SHEET, scale });
/** The shapes of a drawing on the slide. */
const shapesOn = (inside: string, scale = 1): ReadShape[] => readObjects(written(inside, scale), scale).flatMap(({ shapes }) => shapes);

const isOnSheet = isInBox(0, 0, 100, 80);
/** Inside every one of them. */
const inAll = (...all: IsPainted[]): IsPainted => (x, y) => all.every((isPainted) => isPainted(x, y));
const outside = (isPainted: IsPainted): IsPainted => (x, y) => !isPainted(x, y);
/** What an outline shows of a square that lies inside the box around it, from 25 to 55 both ways. */
const squareIn = (outline: string) => `<g style="clip-path:path('${outline}') view-box"><rect x="25" y="25" width="30" height="30"/></g>`;
const isInSquare = isInBox(25, 25, 55, 55);
const line = (path: string, more = '') => `<path d="${path}" fill="none" stroke="#112233" stroke-width="8" ${more}/>`;
/** From 10, 10 down to the right to 60, 60, as wide as `line` draws it. */
const isOnSlope: IsPainted = (x, y) => Math.abs(x - y) < 4 * Math.SQRT2 && x + y > 20 && x + y < 120;

describe('one shape on the slide', () => {
  it.each<[string, string, IsPainted]>([
    ['at a corner of the sheet ends at its edges', '<circle cx="0" cy="0" r="20"/>', inAll(isInCircle(0, 0, 20), isOnSheet)],
    ['over the right and the lower edge ends there', '<rect x="90" y="70" width="40" height="40"/>', isInBox(90, 70, 100, 80)],
    ['that reaches past the banner ends where the banner ends', onBanner('<circle cx="50" cy="30" r="20"/>'), inAll(isInCircle(50, 30, 20), isInBox(0, 0, 100, 30))],
    ['that reaches past the banner and the sheet ends at both', onBanner('<circle cx="100" cy="30" r="20"/>'), inAll(isInCircle(100, 30, 20), isInBox(0, 0, 100, 30))],
    ['inside two outlines shows only what lies in both', onBanner(`<g style="clip-path:path('M20 20H60V60H20Z') view-box"><rect width="90" height="70"/></g>`), isInBox(20, 20, 60, 30)],
    ['inside an outline like an hourglass shows only what lies in it', squareIn('M20 20H60L20 60H60Z'), inAll(isInSquare, (x, y) => Math.abs(x - 40) < Math.abs(y - 40))],
    ['inside an outline like an L shows only what lies in it', squareIn('M20 20H40V40H60V60H20Z'), inAll(isInSquare, (x, y) => x < 40 || y > 40)],
    ['inside an outline with a dent shows only what lies in it', squareIn('M20 20Q40 60 60 20V60H20Z'), inAll(isInSquare, (x, y) => y > 20 + ((x - 20) * (60 - x)) / 20)],
    ['inside an outline with a hole has the hole, too', squareIn('M20 20H60V60H20ZM30 30V50H50V30Z'), inAll(isInSquare, outside(isInBox(30, 30, 50, 50)))],
    ['on a turned outline ends along its slanted sides', `<g transform="rotate(45 50 40)"><g style="clip-path:path('M40 30H60V50H40Z') view-box"><rect width="90" height="70"/></g></g>`, (x, y) => Math.abs(x - 50) + Math.abs(y - 40) < 10 * Math.SQRT2],
    ['that is a line ends where the banner ends', onBanner(line('M10 10L60 60')), inAll(isOnSlope, isInBox(0, 0, 100, 30))],
    ['that is a line along the edge of the sheet is half as wide', line('M10 0H60'), isInBox(10, 0, 60, 4)],
    [
      'that is a frame close to the edge ends there', line('M2 20H30V40H2Z'),
      inAll(isInBox(0, 16, 34, 44), outside(isInBox(6, 24, 26, 36))),
    ],
    ['that is a dotted line has its dots', line('M10 40H60', 'stroke-dasharray="0 12" stroke-linecap="round"'), (x, y) => [10, 22, 34, 46, 58].some((middle) => isInCircle(middle, 40, 4)(x, y))],
    ['that is a broken line has its gaps', line('M10 40H60', 'stroke-dasharray="15 10"'), (x, y) => isInBox(10, 36, 25, 44)(x, y) || isInBox(35, 36, 50, 44)(x, y)],
    ['with a hole keeps it', '<path d="M10 10H70V70H10ZM30 30H50V50H30Z" fill-rule="evenodd"/>', inAll(isInBox(10, 10, 70, 70), outside(isInBox(30, 30, 50, 50)))],
    ['with a hole that the sheet cuts open keeps the rest of it', '<path d="M50 10H150V70H50ZM80 30H120V50H80Z" fill-rule="evenodd"/>', inAll(isInBox(50, 10, 100, 70), outside(isInBox(80, 30, 100, 50)))],
    ['of two outlines that run the same way has no hole', '<path d="M10 10H70V70H10ZM30 30H50V50H30Z"/>', isInBox(10, 10, 70, 70)],
    ['of two outlines that overlap is one area', '<path d="M10 10H50V50H10ZM30 30H70V70H30Z"/>', (x, y) => isInBox(10, 10, 50, 50)(x, y) || isInBox(30, 30, 70, 70)(x, y)],
    ['in a mirror stays mirrored', '<g transform="translate(80 10) scale(-1 1)"><path d="M0 0H30L0 20Z"/></g>', inAll(isInBox(50, 10, 80, 30), (x, y) => (80 - x) / 30 + (y - 10) / 20 < 1)],
    ['in a mirror that the banner cuts off stays mirrored', onBanner('<g transform="translate(80 10) scale(-2 2)"><path d="M0 0H30L0 20Z"/></g>'), inAll(isInBox(20, 10, 80, 30), (x, y) => (80 - x) / 60 + (y - 10) / 40 < 1)],
    [
      // as glowup/drawing/light.ts draws it: everything outside of the outline moved up and left, seen through the outline
      'that is the shaded edge of another one lies along that one’s far side',
      `<g style="clip-path:path('M20 20H60V60H20Z') view-box"><path transform="translate(-3 -2)" d="M-400-400H400V400H-400ZM20 20H60V60H20Z" fill-rule="evenodd"/></g>`,
      inAll(isInBox(20, 20, 60, 60), outside(isInBox(17, 18, 57, 58))),
    ],
  ])('%s', (_name, markup, isPainted) => {
    const shapes = shapesOn(markup);
    expect(shapes).toHaveLength(1);
    // PowerPoint fills by the even-odd rule
    expect(wrongPlaces(shapes[0]!.polygons, 'evenodd', isPainted, [-10, -10, 110, 90])).toEqual([]);
    expect(wrongPlaces(shapesOn(markup, 0.5)[0]!.polygons, 'evenodd', isPainted, [-10, -10, 110, 90]), 'on a slide at half size').toEqual([]);
  });

  it('that comes to a sharp point past the edge ends at the edge', () => {
    // the point of this line would reach to 107, and half its width beside the corner only to 96
    const [shape] = shapesOn(line('M57 30.6L92 40L57 49.4'));
    expect(Math.max(...shape!.polygons.flat().map(([x]) => x))).toBeCloseTo(100, 3);
  });

  it('along a wavy line covers what the line covers, also where the banner cuts it off', () => {
    const way = Array.from({ length: 200 }, (_, i) => [10 + i * 0.4, 28 + 6 * Math.sin(i / 12)] as const);
    const path = `M${way.map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join('L')}`;
    const isNear: IsPainted = (x, y) => distanceTo(way, [x, y]) < 4;
    const round = 'stroke-linecap="round" stroke-linejoin="round"';
    expect(wrongPlaces(shapesOn(line(path, round))[0]!.polygons, 'evenodd', isNear, [0, 0, 100, 60], 0.9)).toEqual([]);
    expect(wrongPlaces(shapesOn(onBanner(line(path, round)))[0]!.polygons, 'evenodd', inAll(isNear, isInBox(0, 0, 100, 30)), [0, 0, 100, 60], 0.9)).toEqual([]);
  });

  it('outside of the sheet, or outside of the banner, is not there', () => {
    expect(shapesOn('<circle cx="-30" cy="20" r="20"/>')).toEqual([]);
    expect(shapesOn(onBanner('<rect x="10" y="40" width="20" height="20"/>'))).toEqual([]);
  });

  it('keeps its curves while nothing cuts it off, and has straight edges after that', () => {
    const curvesOf = (markup: string) => shapesOn(markup).map(({ hasCurves }) => hasCurves);
    expect(curvesOf('<circle cx="50" cy="40" r="20"/>')).toEqual([true]);
    expect(curvesOf(onBanner('<circle cx="50" cy="15" r="10"/>')), 'inside the banner').toEqual([true]);
    expect(curvesOf('<circle cx="50" cy="40" r="60"/>')).toEqual([false]);
    expect(curvesOf(onBanner('<circle cx="50" cy="25" r="10"/>'))).toEqual([false]);
  });

  it('with a fill and a line becomes two, the line on top, each an area in one color', () => {
    const shapes = shapesOn('<circle cx="50" cy="40" r="20" fill="#aabbcc" stroke="#112233" stroke-width="4"/>');
    expect(shapes.map(({ color }) => color)).toEqual(['AABBCC', '112233']);
    expect(wrongPlaces(shapes[0]!.polygons, 'evenodd', isInCircle(50, 40, 20), [0, 0, 100, 80])).toEqual([]);
    expect(wrongPlaces(shapes[1]!.polygons, 'evenodd', (x, y) => Math.abs(Math.hypot(x - 50, y - 40) - 20) < 2, [0, 0, 100, 80])).toEqual([]);
  });

  it('thinner than a point keeps its width, in a frame that PowerPoint can take hold of', () => {
    const xml = written('<rect x="10" y="10" width="0.05" height="20"/>');
    expect(xml).toContain('<a:ext cx="12700" cy="1828800"/>');
    const [thin] = readObjects(xml);
    const across = thin!.shapes[0]!.polygons.flat().map(([x]) => x);
    expect(Math.max(...across) - Math.min(...across)).toBeCloseTo(0.05, 4);
  });

  it('that is a short line with a tight bend covers what the line covers', () => {
    // it has corners a hair apart; about 1 in 500 random curves has some, and an edge there can be split forever: see area.test.ts
    const round = 'fill="none" stroke="#112233" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
    const [bend] = endingWork(() => shapesOn(`<path d="M26 24C22 22 27 22 25 23" ${round}/>`));
    const along = (from: number, first: number, second: number, to: number, t: number) =>
      (1 - t) ** 3 * from + 3 * (1 - t) ** 2 * t * first + 3 * (1 - t) * t ** 2 * second + t ** 3 * to;
    const way = Array.from({ length: 101 }, (_, i): Point => [along(26, 22, 27, 25, i / 100), along(24, 22, 22, 23, i / 100)]);
    expect(wrongPlaces(bend!.polygons, 'evenodd', (x, y) => distanceTo(way, [x, y]) < 1.5, [20, 18, 30, 28], 0.23)).toEqual([]);
  });

  it('that is a circle in a broken line has its strokes where the poster has them', () => {
    // SVG starts at the right side of a circle and goes the way a clock does; this stroke is a quarter long
    const [quarter] = shapesOn('<circle cx="50" cy="40" r="20" fill="none" stroke="#112233" stroke-width="8" stroke-dasharray="31.416 1000"/>');
    const at = (degrees: number): Point => [50 + 20 * Math.cos((degrees * Math.PI) / 180), 40 + 20 * Math.sin((degrees * Math.PI) / 180)];
    const painted = Array.from({ length: 36 }, (_, i) => 5 + 10 * i).filter((degrees) => isInside(quarter!.polygons, 'evenodd', at(degrees)));
    expect(painted).toEqual([5, 15, 25, 35, 45, 55, 65, 75, 85]);
  });

  it('that is a straight line comes without an empty black shape under it', () => {
    // SVG fills a path that names no fill in black, and a straight line has nothing to fill
    expect(shapesOn('<path d="M30 40H60" stroke="#112233" stroke-width="2"/>').map(({ color }) => color)).toEqual(['112233']);
  });
});
