/** Reads a look's shapes back out of their XML for the tests, and puts them where PowerPoint puts them, in units of the sheet. */
import type { Point } from '../paths';

export interface ReadShape {
  name: string;
  id: number;
  /** Six digits, as the file has them. */
  color: string;
  polygons: Point[][];
  /** Some of its edges are curves, which PowerPoint draws itself. */
  hasCurves: boolean;
}

/** One thing on the slide that a person can pick: a group with its shapes, or a shape by itself. */
export interface ReadObject {
  name: string;
  id: number;
  isGroup: boolean;
  /** Left, top, right and bottom of its frame. */
  frame: number[];
  shapes: ReadShape[];
}

/** 914,400 of the file's own unit make an inch, and a unit of the sheet is a tenth of one. */
const EMU = 91_440;
const SPACES = 'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"';

/** Throws when the XML has a mistake. `scale` is that of the slide: 0.5 for a large poster. */
export function readObjects(xml: string, scale = 1): ReadObject[] {
  const slide = new DOMParser().parseFromString(`<p:spTree ${SPACES}>${xml}</p:spTree>`, 'application/xml');
  const [mistake] = slide.getElementsByTagName('parsererror');
  if (mistake) throw new Error(`not XML: ${mistake.textContent}`);
  const onSheet = ([x, y]: Point): Point => [x / (EMU * scale), y / (EMU * scale)];
  return [...slide.documentElement.children].map((element) => {
    const isGroup = element.tagName === 'p:grpSp';
    const frame = first(element, 'a:xfrm');
    const [place, size] = [first(frame, 'a:off'), first(frame, 'a:ext')];
    const [left, top, width, height] = [number(place, 'x'), number(place, 'y'), number(size, 'cx'), number(size, 'cy')];
    const inGroup = isGroup ? placedBy(frame, first(frame, 'a:chOff'), first(frame, 'a:chExt')) : (point: Point) => point;
    const shapes = isGroup ? [...element.children].filter(({ tagName }) => tagName === 'p:sp') : [element];
    return {
      ...labelOf(element),
      isGroup,
      frame: [...onSheet([left, top]), ...onSheet([left + width, top + height])],
      shapes: shapes.map((shape) => shapeFrom(shape, (point) => onSheet(inGroup(point)))),
    };
  });
}

const first = (element: Element, tag: string): Element => element.getElementsByTagName(tag)[0]!;
const number = (element: Element, name: string): number => Number(element.getAttribute(name));

function labelOf(element: Element): { name: string; id: number } {
  const label = first(element, 'p:cNvPr');
  return { name: label.getAttribute('name')!, id: number(label, 'id') };
}

/** A frame stretches what is inside it from the inner size to its own. */
function placedBy(frame: Element, innerPlace: Element | null, innerSize: Element): (point: Point) => Point {
  const [place, size] = [first(frame, 'a:off'), first(frame, 'a:ext')];
  const [left, top] = innerPlace ? [number(innerPlace, 'x'), number(innerPlace, 'y')] : [0, 0];
  const width = number(innerSize, innerPlace ? 'cx' : 'w');
  const height = number(innerSize, innerPlace ? 'cy' : 'h');
  return ([x, y]) => [
    number(place, 'x') + ((x - left) * number(size, 'cx')) / width,
    number(place, 'y') + ((y - top) * number(size, 'cy')) / height,
  ];
}

function shapeFrom(element: Element, onSheet: (point: Point) => Point): ReadShape {
  const path = first(element, 'a:path');
  const inShape = placedBy(first(element, 'a:xfrm'), null, path);
  const polygons: Point[][] = [];
  for (const command of path.children) {
    const points = [...command.children].map((point) => onSheet(inShape([number(point, 'x'), number(point, 'y')])));
    if (command.tagName === 'a:moveTo') polygons.push(points);
    else if (command.tagName === 'a:cubicBezTo') polygons.at(-1)!.push(...curve(polygons.at(-1)!.at(-1)!, points));
    else polygons.at(-1)!.push(...points);
  }
  const color = first(first(element, 'a:solidFill'), 'a:srgbClr').getAttribute('val')!;
  return { ...labelOf(element), color, polygons, hasCurves: first(element, 'a:cubicBezTo') !== undefined };
}

/** Thirty points along a curve with two handles. */
function curve(from: Point, [handle, second, to]: Point[]): Point[] {
  return Array.from({ length: 30 }, (_, i): Point => {
    const t = (i + 1) / 30;
    const along = (axis: 0 | 1) =>
      (1 - t) ** 3 * from[axis] + 3 * (1 - t) ** 2 * t * handle![axis] + 3 * (1 - t) * t ** 2 * second![axis] + t ** 3 * to![axis];
    return [along(0), along(1)];
  });
}
