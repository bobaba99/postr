/**
 * Writes the shapes of a look as PowerPoint freeforms, each one an area in one
 * color. A line becomes the area it covers: PowerPoint keeps the width of a
 * line when somebody makes the drawing smaller. A shape that something cuts
 * off, or that overlaps itself, becomes the polygon of what is left to see:
 * PowerPoint has no clips, and it fills a place that is wrapped twice in its
 * own way. Every other shape keeps its curves.
 */
import { commonArea, rulesAgree, type Area } from './area';
import { areaOfLine, dashed } from './lines';
import { boundsOf, pointsOf, type Bounds, type Outline, type Point, type SubPath } from './paths';
import type { Line, PaintedShape } from './readLayer';

/** A shape on the slide, before it has a name and a number. */
export interface Freeform {
  /** What it covers, in units of the sheet. */
  bounds: Bounds;
  outline: Outline;
  color: string;
}

/** What a painted shape shows of itself inside the sheet, bottom one first: its filled area and its line. */
export function freeformsOf({ outline, fill, rule, line, clips }: PaintedShape, sheet: Outline): Freeform[] {
  const polygons = pointsOf(outline);
  const cuts = [...clips, sheet]
    .filter((clip) => !holds(clip, polygons, line))
    .map((clip): Area => ({ polygons: pointsOf(clip), rule: 'nonzero' }));
  const filled = fill ? polygonsOf(commonArea([{ polygons, rule }, ...cuts])) : [];
  const keepsCurves = filled.length > 0 && !cuts.length && rulesAgree(polygons);
  return [
    ...(fill ? freeform(keepsCurves ? outline : filled, fill) : []),
    ...(line ? freeform(polygonsOf(commonArea([{ polygons: areaOf(outline, polygons, line), rule: 'nonzero' }, ...cuts])), line.color) : []),
  ];
}

const freeform = (outline: Outline, color: string): Freeform[] =>
  outline.length ? [{ bounds: boundsOf(pointsOf(outline).flat()), outline, color }] : [];

const polygonsOf = (loops: readonly (readonly Point[])[]): Outline =>
  loops.map(([start, ...rest]): SubPath => ({ start: start!, segments: rest.map((to) => ({ to })), closed: true }));

const areaOf = (outline: Outline, tracks: readonly Point[][], line: Line): Point[][] =>
  tracks
    .flatMap((points, i) => dashed({ points, closed: outline[i]!.closed }, line.dashes))
    .flatMap((stroke) => areaOfLine(stroke, line));

/** True when a clip hides nothing: it is an upright rectangle around the whole shape and its line. */
function holds(clip: Outline, polygons: readonly (readonly Point[])[], line: Line | null): boolean {
  const rectangle = rectangleOf(clip);
  if (!rectangle) return false;
  const reach = line ? (line.width / 2) * (line.join === 'miter' ? 4 : 1.5) : 0;
  const [left, top, right, bottom] = boundsOf(polygons.flat());
  return left - reach >= rectangle[0] && top - reach >= rectangle[1] && right + reach <= rectangle[2] && bottom + reach <= rectangle[3];
}

function rectangleOf(outline: Outline): Bounds | null {
  const [only, ...others] = outline;
  if (!only || others.length || !only.closed || only.segments.some(({ handles }) => handles)) return null;
  const corners = [only.start, ...only.segments.map(({ to }) => to)];
  const bounds = boundsOf(corners);
  const isCorner = ([x, y]: Point) => (x === bounds[0] || x === bounds[2]) && (y === bounds[1] || y === bounds[3]);
  const isUpright = corners.every((corner, i) => {
    const next = corners[(i + 1) % corners.length]!;
    return corner[0] === next[0] || corner[1] === next[1];
  });
  return corners.length >= 4 && corners.every(isCorner) && isUpright ? bounds : null;
}

export interface Named {
  id: number;
  name: string;
  /** EMU in one unit of the sheet: 91,440, or half of it on a slide at half size. */
  emu: number;
}

/** Marks an object as decoration, so that a screen reader passes over it. */
const DECORATION =
  '<a:extLst><a:ext uri="{C183D7F6-B498-43B3-948B-1728B52AA6E4}">' +
  '<adec:decorative xmlns:adec="http://schemas.microsoft.com/office/drawing/2017/decorative" val="1"/></a:ext></a:extLst>';

export const labelXml = ({ id, name }: Pick<Named, 'id' | 'name'>): string => `<p:cNvPr id="${id}" name="${name}">${DECORATION}</p:cNvPr>`;

/** One point: PowerPoint scales a shape by its size, so none may be without one. */
const LEAST = 12700;

export interface Place {
  x: number;
  y: number;
  cx: number;
  cy: number;
}

/** Bounds in EMU, on whole numbers. */
export function placeOf([left, top, right, bottom]: Bounds, emu: number): Place {
  const [x, y] = [Math.round(left * emu), Math.round(top * emu)];
  return { x, y, cx: Math.max(LEAST, Math.round(right * emu) - x), cy: Math.max(LEAST, Math.round(bottom * emu) - y) };
}

export function freeformXml({ bounds, outline, color }: Freeform, { id, name, emu }: Named): string {
  const { x, y, cx, cy } = placeOf(bounds, emu);
  const point = ([px, py]: Point) => `<a:pt x="${Math.round(px * emu) - x}" y="${Math.round(py * emu) - y}"/>`;
  const path = outline.map(({ start, segments, closed }) => {
    const strokes = segments.map(({ handles, to }) =>
      handles ? `<a:cubicBezTo>${point(handles[0])}${point(handles[1])}${point(to)}</a:cubicBezTo>` : `<a:lnTo>${point(to)}</a:lnTo>`);
    return `<a:moveTo>${point(start)}</a:moveTo>${strokes.join('')}${closed ? '<a:close/>' : ''}`;
  });
  return (
    `<p:sp><p:nvSpPr>${labelXml({ id, name })}<p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr>` +
    `<a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>` +
    '<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="0" t="0" r="r" b="b"/>' +
    `<a:pathLst><a:path w="${cx}" h="${cy}">${path.join('')}</a:path></a:pathLst></a:custGeom>` +
    `<a:solidFill><a:srgbClr val="${color.slice(1).toUpperCase()}"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr></p:sp>`
  );
}
