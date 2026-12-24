/**
 * Light and shade for flat drawings. Every large shape gets a lighter edge on
 * the side the light comes from (the title's side) and a darker one on the far
 * side. The edges are flat shapes too, so the poster prints as vectors.
 *
 * It reads the drawing's own markup, so a drawing only names its colors.
 * Attributes a drawing can set: `data-flat` leaves a shape or a group alone,
 * `data-lit="1.6"` makes its edges wider.
 */
import type { Shading } from './colors';
import { round2 } from './svg';

type Point = [x: number, y: number];
/** The turning and scaling part of a transform, column by column. */
type Matrix = [a: number, b: number, c: number, d: number];

interface Options {
  /** The smallest area, in square units, that is worth an edge. */
  smallestArea?: number;
}

/** Light comes from the upper left; the shaded edge lies along this direction. */
const LIGHT: Point = [-0.78, -0.62];

interface State {
  matrix: Matrix;
  fill: string;
  flat: boolean;
  wide: number;
}

export function relight(markup: string, shading: (fill: string) => Shading, { smallestArea = 46 }: Options = {}): string {
  const groups: State[] = [{ matrix: [1, 0, 0, 1], fill: '#000000', flat: false, wide: 1 }];
  const tags = /<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g;
  let out = '';
  let copied = 0;
  for (let match = tags.exec(markup); match; match = tags.exec(markup)) {
    const [whole, closing, tag = '', attributes = '', selfClosing] = match;
    out += markup.slice(copied, match.index) + whole;
    copied = match.index + whole.length;
    if (closing) {
      if (tag === 'g') groups.pop();
      continue;
    }
    const state = stateOf(attributes, groups[groups.length - 1]!);
    if (tag === 'g') {
      if (!selfClosing) groups.push(state);
      continue;
    }
    if (!selfClosing || state.flat) continue;
    out += edgesOfLine(tag, attributes, state, shading) ?? edgesOfShape(tag, attributes, state, shading, smallestArea);
  }
  return out + markup.slice(copied);
}

function stateOf(attributes: string, parent: State): State {
  return {
    matrix: multiply(parent.matrix, matrixOf(valueOf(attributes, 'transform'))),
    fill: valueOf(attributes, 'fill') ?? parent.fill,
    flat: parent.flat || /data-flat/.test(attributes),
    wide: Number(valueOf(attributes, 'data-lit') ?? parent.wide),
  };
}

/** A tail or a cord: a thin stroke along its lit side and another along the far side. Null when this is no such line. */
function edgesOfLine(tag: string, attributes: string, state: State, shading: (fill: string) => Shading): string | null {
  const color = valueOf(attributes, 'stroke');
  const width = Number(valueOf(attributes, 'stroke-width') ?? 0);
  const thickEnough = width * Math.sqrt(Math.abs(determinant(state.matrix))) >= 3.6;
  if (tag !== 'path' || !color || color === 'none' || !thickEnough || /opacity=/.test(attributes)) return null;
  const [lit, shaded] = shading(color);
  const own = valueOf(attributes, 'transform');
  const cap = valueOf(attributes, 'stroke-linecap') ?? 'butt';
  const edge = (edgeColor: string | null, side: 1 | -1) => {
    if (!edgeColor) return '';
    const [x, y] = [LIGHT[0] * width * 0.36 * side, LIGHT[1] * width * 0.22 * side];
    return `<path d="${valueOf(attributes, 'd')}" transform="translate(${round2(x)} ${round2(y)})${own ? ` ${own}` : ''}" fill="none" stroke="${edgeColor}" stroke-width="${round2(width * 0.2)}" stroke-linecap="${cap}" stroke-linejoin="round"/>`;
  };
  return edge(shaded, -1) + edge(lit, 1);
}

/** A filled shape: the part of it that its own outline leaves free when shifted toward or away from the light. */
function edgesOfShape(tag: string, attributes: string, state: State, shading: (fill: string) => Shading, smallestArea: number): string {
  if (!state.fill || state.fill === 'none' || /(?:^|\s)(?:opacity|fill-opacity)=/.test(attributes)) return '';
  const outline = outlineOf(tag, attributes);
  const polygons = outline ? polygonsOf(outline) : [];
  const scale = Math.abs(determinant(state.matrix));
  if (!polygons.length || !scale) return '';
  const area = areaOf(polygons) * scale;
  const thinnest = thinnestSide(polygons) * Math.sqrt(scale);
  if (area < smallestArea || thinnest < 5.5) return '';

  const [lit, shaded] = shading(state.fill);
  const width = Math.max(0.9, Math.min(3, 0.075 * Math.sqrt(area), thinnest * 0.16)) * state.wide;
  const own = valueOf(attributes, 'transform');
  const edge = (color: string | null, reach: number) => {
    if (!color) return '';
    const [x, y] = toLocal(state.matrix, [LIGHT[0] * reach, LIGHT[1] * reach]);
    return `<g style="clip-path:path('${outline}') view-box"${own ? ` transform="${own}"` : ''}><path transform="translate(${round2(x)} ${round2(y)})" d="M-400-400H400V400H-400Z${outline}" fill-rule="evenodd" fill="${color}"/></g>`;
  };
  return edge(shaded, width * 1.5) + edge(lit, -width);
}

function valueOf(attributes: string, name: string): string | null {
  return new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attributes)?.[1] ?? null;
}

const multiply = (p: Matrix, q: Matrix): Matrix => [
  p[0] * q[0] + p[2] * q[1],
  p[1] * q[0] + p[3] * q[1],
  p[0] * q[2] + p[2] * q[3],
  p[1] * q[2] + p[3] * q[3],
];

const determinant = (m: Matrix) => m[0] * m[3] - m[1] * m[2];

/** A direction on the sheet, seen from inside the shape's own transform. */
function toLocal(m: Matrix, [x, y]: Point): Point {
  const d = determinant(m);
  const [a, b, c, e] = [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d];
  return [a * x + c * y, b * x + e * y];
}

function matrixOf(transform: string | null): Matrix {
  let result: Matrix = [1, 0, 0, 1];
  for (const [, name, list = ''] of (transform ?? '').matchAll(/(\w+)\(([^)]*)\)/g)) {
    const values = list.split(/[\s,]+/).filter(Boolean).map(Number);
    const first = values[0] ?? 0;
    if (name === 'scale') result = multiply(result, [first, 0, 0, values[1] ?? first]);
    if (name === 'rotate') {
      const angle = (first * Math.PI) / 180;
      result = multiply(result, [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle)]);
    }
  }
  return result;
}

/** The outline of a shape as one path, or null for a shape that has none. */
function outlineOf(tag: string, attributes: string): string | null {
  const number = (name: string, fallback = 0) => Number(valueOf(attributes, name) ?? fallback);
  if (tag === 'path') {
    const path = (valueOf(attributes, 'd') ?? '').replace(/\s+/g, ' ').trim();
    return /^m/.test(path) ? null : path;
  }
  if (tag === 'circle' || tag === 'ellipse') {
    return ellipsePath(number('cx'), number('cy'), number('rx', number('r')), number('ry', number('r')));
  }
  if (tag === 'rect') return rectanglePath(number('x'), number('y'), number('width'), number('height'), number('rx'));
  return null;
}

function ellipsePath(cx: number, cy: number, rx: number, ry: number): string {
  const CURVE = 0.5523; // four curves with handles this long draw an ellipse
  const [a, b] = [rx * CURVE, ry * CURVE];
  const at = (x: number, y: number) => `${round2(x)} ${round2(y)}`;
  return (
    `M${at(cx - rx, cy)}C${at(cx - rx, cy - b)} ${at(cx - a, cy - ry)} ${at(cx, cy - ry)}S${at(cx + rx, cy - b)} ${at(cx + rx, cy)}` +
    `S${at(cx + a, cy + ry)} ${at(cx, cy + ry)}S${at(cx - rx, cy + b)} ${at(cx - rx, cy)}Z`
  );
}

function rectanglePath(x: number, y: number, width: number, height: number, corner: number): string {
  const r = Math.min(corner, width / 2, height / 2);
  const [right, bottom] = [x + width, y + height];
  if (!r) return `M${round2(x)} ${round2(y)}H${round2(right)}V${round2(bottom)}H${round2(x)}Z`;
  return (
    `M${round2(x + r)} ${round2(y)}H${round2(right - r)}Q${round2(right)} ${round2(y)} ${round2(right)} ${round2(y + r)}` +
    `V${round2(bottom - r)}Q${round2(right)} ${round2(bottom)} ${round2(right - r)} ${round2(bottom)}` +
    `H${round2(x + r)}Q${round2(x)} ${round2(bottom)} ${round2(x)} ${round2(bottom - r)}` +
    `V${round2(y + r)}Q${round2(x)} ${round2(y)} ${round2(x + r)} ${round2(y)}Z`
  );
}

function areaOf(polygons: Point[][]): number {
  const twice = (polygon: Point[]) =>
    polygon.reduce((sum, [x, y], i) => {
      const [nextX, nextY] = polygon[(i + 1) % polygon.length]!;
      return sum + x * nextY - nextX * y;
    }, 0);
  return polygons.reduce((sum, polygon) => sum + Math.abs(twice(polygon) / 2), 0);
}

function thinnestSide(polygons: Point[][]): number {
  const points = polygons.flat();
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  return Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
}

/** How many numbers each path command takes. */
const NUMBERS: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

/** Reads a path command by command; a repeated command may leave its letter out. */
function* commandsOf(path: string): Generator<[command: string, numbers: number[]]> {
  const NUMBER = /^[\s,]*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)/i;
  const FLAG = /^[\s,]*([01])/; // the two switches of an arc may be written without a space after them
  let at = 0;
  let command = '';
  while (at < path.length) {
    const letter = /^[\s,]*([a-zA-Z])/.exec(path.slice(at));
    if (letter) {
      command = letter[1]!;
      at += letter[0].length;
      if (NUMBERS[command.toUpperCase()] === 0) {
        yield [command, []];
        continue;
      }
    }
    const count = NUMBERS[command.toUpperCase()];
    if (!count) return;
    const numbers: number[] = [];
    for (let i = 0; i < count; i += 1) {
      const isFlag = command.toUpperCase() === 'A' && (i === 3 || i === 4);
      const found = (isFlag ? FLAG : NUMBER).exec(path.slice(at));
      if (!found) return;
      numbers.push(Number(found[1]));
      at += found[0].length;
    }
    yield [command, numbers];
    if (command === 'M') command = 'L';
    if (command === 'm') command = 'l';
    if (!path.slice(at).trim()) return;
  }
}

/** A path as polygons, close enough to measure how large it is. */
function polygonsOf(path: string): Point[][] {
  const pen = newPen();
  for (const [command, n] of commandsOf(path)) {
    const { at, handle } = pen.now();
    const [fromX, fromY] = command === command.toLowerCase() ? at : [0, 0];
    const point = (i: number): Point => [fromX + n[i]!, fromY + n[i + 1]!];
    switch (command.toUpperCase()) {
      case 'M':
        pen.moveTo(point(0));
        break;
      case 'Z':
        pen.close();
        break;
      case 'H':
        pen.lineTo([fromX + n[0]!, at[1]]);
        break;
      case 'V':
        pen.lineTo([at[0], fromY + n[0]!]);
        break;
      case 'C':
        pen.curveTo(point(0), point(2), point(4));
        break;
      case 'S':
        pen.curveTo([2 * at[0] - handle[0], 2 * at[1] - handle[1]], point(0), point(2));
        break;
      case 'Q': {
        const [bend, end] = [point(0), point(2)];
        pen.curveTo(toward(at, bend), toward(end, bend), end);
        break;
      }
      default: // L, and T and A as straight lines
        pen.lineTo(point(n.length - 2));
    }
  }
  return pen.polygons();
}

/** Two thirds of the way: where a curve with one handle has the two of a curve with two. */
const toward = ([x, y]: Point, [bendX, bendY]: Point): Point => [x + (2 / 3) * (bendX - x), y + (2 / 3) * (bendY - y)];

/** Draws polygons point by point. A curve becomes eight short lines. */
function newPen() {
  const finished: Point[][] = [];
  let polygon: Point[] = [];
  let start: Point = [0, 0];
  let at: Point = [0, 0];
  let handle: Point = [0, 0]; // the last curve's second handle, which S mirrors

  const moveTo = (to: Point) => {
    if (polygon.length > 2) finished.push(polygon);
    [start, at, handle, polygon] = [to, to, to, [to]];
  };
  const lineTo = (to: Point) => {
    [at, handle] = [to, to];
    polygon.push(to);
  };
  const curveTo = (handle1: Point, handle2: Point, to: Point) => {
    const from = at;
    const along = (t: number, axis: 0 | 1) =>
      (1 - t) ** 3 * from[axis] + 3 * (1 - t) * (1 - t) * t * handle1[axis] + 3 * (1 - t) * t * t * handle2[axis] + t ** 3 * to[axis];
    for (let i = 1; i <= 8; i += 1) polygon.push([along(i / 8, 0), along(i / 8, 1)]);
    [at, handle] = [to, handle2];
  };
  return {
    now: () => ({ at, handle }),
    moveTo,
    lineTo,
    curveTo,
    close: () => moveTo(start),
    polygons: () => (polygon.length > 2 ? [...finished, polygon] : finished),
  };
}
