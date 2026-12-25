/**
 * Reads the layer that a look draws (glowup/drawing/lookLayer.ts) into plain
 * shapes on the sheet, bottom one first: every outline moved to its place, with
 * its own paint and with the outlines that cut it off.
 */
import {
  IDENTITY,
  growthOf,
  matrixOf,
  movedBy,
  multiply,
  outlineOfEllipse,
  outlineOfPath,
  outlineOfRectangle,
  type Matrix,
  type Outline,
} from './paths';

export interface Line {
  color: string;
  width: number;
  cap: 'butt' | 'round' | 'square';
  join: 'miter' | 'round' | 'bevel';
  /** Lengths drawn and left out, in turn; empty for an unbroken line. */
  dashes: readonly number[];
}

export interface PaintedShape {
  outline: Outline;
  fill: string | null;
  rule: 'nonzero' | 'evenodd';
  line: Line | null;
  clips: readonly Outline[];
}

/** One group of the layer: a whole drawing, or the line or the icon of a single heading. */
export interface LayerPart {
  piece: string;
  shapes: PaintedShape[];
}

/** What a group hands down to everything inside it. */
interface Inherited {
  matrix: Matrix;
  clips: readonly Outline[];
  paint: Readonly<Record<string, string>>;
}

const PAINT = ['fill', 'fill-rule', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray'] as const;
const PLAIN: Inherited = { matrix: IDENTITY, clips: [], paint: {} };
/** `clip-path:path('…') view-box`: the outline that light and shade stay inside. */
const CLIP_OUTLINE = /clip-path:\s*path\('([^']*)'\)/;
const CLIP_BY_NAME = /^url\(#(.+)\)$/;

export function readLayer(markup: string): LayerPart[] {
  const parts: LayerPart[] = [];
  const groups: Inherited[] = [PLAIN];
  const named = new Map<string, Outline>();
  let naming: string | null = null;
  for (const [, closing, tag = '', list = '', selfClosing] of markup.matchAll(/<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g)) {
    if (tag === 'clipPath') {
      naming = closing ? null : (valuesOf(list).get('id') ?? null);
    } else if (tag === 'g') {
      if (closing) {
        groups.pop();
        continue;
      }
      const values = valuesOf(list);
      const piece = values.get('data-piece');
      if (piece) parts.push({ piece, shapes: [] });
      if (!selfClosing) groups.push(inside(groups.at(-1)!, values, named));
    } else if (!closing) {
      const values = valuesOf(list);
      const outline = outlineOf(tag, values);
      if (!outline) continue;
      if (naming !== null) named.set(naming, outline);
      else parts.at(-1)?.shapes.push(painted(outline, inside(groups.at(-1)!, values, named)));
    }
  }
  return parts.filter(({ shapes }) => shapes.length);
}

const valuesOf = (list: string): Map<string, string> =>
  new Map([...list.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)].map(([, name = '', value = '']) => [name, value]));

function inside(parent: Inherited, values: Map<string, string>, named: ReadonlyMap<string, Outline>): Inherited {
  const matrix = multiply(parent.matrix, matrixOf(values.get('transform') ?? null));
  const drawnClip = CLIP_OUTLINE.exec(values.get('style') ?? '')?.[1];
  const namedClip = CLIP_BY_NAME.exec(values.get('clip-path') ?? '')?.[1];
  const clip = drawnClip ? outlineOfPath(drawnClip) : namedClip ? named.get(namedClip) : undefined;
  const own = PAINT.flatMap((name) => (values.has(name) ? [[name, values.get(name)!] as const] : []));
  return {
    matrix,
    clips: clip ? [...parent.clips, movedBy(matrix, clip)] : parent.clips,
    paint: { ...parent.paint, ...Object.fromEntries(own) },
  };
}

function outlineOf(tag: string, values: Map<string, string>): Outline | null {
  const number = (name: string) => Number(values.get(name) ?? 0);
  if (tag === 'path') return outlineOfPath(values.get('d') ?? '');
  if (tag === 'circle') return outlineOfEllipse(number('cx'), number('cy'), number('r'), number('r'));
  if (tag === 'ellipse') return outlineOfEllipse(number('cx'), number('cy'), number('rx'), number('ry'));
  if (tag === 'rect') return outlineOfRectangle(number('x'), number('y'), number('width'), number('height'), number('rx'));
  return null;
}

const colorOf = (value: string | undefined, usual: string | null): string | null => (value === 'none' ? null : (value ?? usual));

function painted(outline: Outline, { matrix, clips, paint }: Inherited): PaintedShape {
  const growth = growthOf(matrix);
  const width = Number(paint['stroke-width'] ?? 1) * growth;
  const color = colorOf(paint.stroke, null);
  return {
    outline: movedBy(matrix, outline),
    fill: colorOf(paint.fill, '#000000'),
    rule: paint['fill-rule'] === 'evenodd' ? 'evenodd' : 'nonzero',
    line: color && width > 0
      ? {
          color,
          width,
          cap: (paint['stroke-linecap'] ?? 'butt') as Line['cap'],
          join: (paint['stroke-linejoin'] ?? 'miter') as Line['join'],
          dashes: dashesOf(paint['stroke-dasharray'], growth),
        }
      : null,
    clips,
  };
}

function dashesOf(list: string | undefined, growth: number): number[] {
  const lengths = (list ?? '').split(/[\s,]+/).filter(Boolean).map((length) => Number(length) * growth);
  return lengths.some((length) => length > 0) && lengths.every(Number.isFinite) ? lengths : [];
}
