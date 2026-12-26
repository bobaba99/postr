/**
 * The pieces of a look as objects on the slide, a group for each. The line and
 * the icon of a heading are objects of their own, to move along with it, and a
 * single shape where one shape is all they need.
 */
import type { PieceId } from '@postr/shared';
import { EMU_PER_UNIT } from '../../units';
import { LOOK_OBJECT } from './names';
import { outlineOfRectangle, type Bounds } from './paths';
import { readLayer, type LayerPart } from './readLayer';
import { freeformXml, freeformsOf, labelXml, placeOf, type Freeform } from './shapeXml';

export interface LookObjectsRequest {
  /** The inside of the look's SVG layer. */
  markup: string;
  /** What a piece is called for people. */
  nameOf: (piece: PieceId) => string;
  /** The sheet, in units. */
  width: number;
  height: number;
  /** 1, or 0.5 for a poster that PowerPoint takes at half size only. */
  scale: number;
}

/** Far above the numbers that the library gives to the words and figures. */
const FIRST_ID = 10_000;

/** One object on the slide. */
interface LookObject {
  name: string;
  shapes: Freeform[];
}

/** Bottom one first, as on the poster. */
export function lookObjects({ markup, nameOf, width, height, scale }: LookObjectsRequest): string {
  const sheet = outlineOfRectangle(0, 0, width, height);
  const emu = EMU_PER_UNIT * scale;
  let id = FIRST_ID;
  const nextId = () => (id += 1);
  const objects = together(readLayer(markup)).map(({ piece, shapes }): LookObject => ({
    name: `${LOOK_OBJECT}${nameOf(piece as PieceId)}`,
    shapes: shapes.flatMap((shape) => freeformsOf(shape, sheet)),
  }));
  return objects
    .filter(({ shapes }) => shapes.length)
    .map(({ name, shapes }) =>
      shapes.length === 1
        ? freeformXml(shapes[0]!, { id: nextId(), name, emu })
        : groupXml(name, shapes, nextId, emu))
    .join('');
}

/** A heading's line and its icon stay by themselves, to move along with the heading. */
const BY_THEMSELVES = ['headingLines', 'headingIcons'];

/** The parts of one piece lie right after each other: the light behind the scenery, then its land. */
function together(parts: readonly LayerPart[]): LayerPart[] {
  return parts.reduce<LayerPart[]>((joined, part) => {
    const before = joined.at(-1);
    if (before?.piece !== part.piece || BY_THEMSELVES.includes(part.piece)) return [...joined, part];
    return [...joined.slice(0, -1), { piece: part.piece, shapes: [...before.shapes, ...part.shapes] }];
  }, []);
}

function groupXml(name: string, shapes: readonly Freeform[], nextId: () => number, emu: number): string {
  const { x, y, cx, cy } = placeOf(around(shapes.map(({ bounds }) => bounds)), emu);
  const place = `<a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/><a:chOff x="${x}" y="${y}"/><a:chExt cx="${cx}" cy="${cy}"/>`;
  const label = labelXml({ id: nextId(), name });
  const inside = shapes.map((shape, i) => freeformXml(shape, { id: nextId(), name: `Part ${i + 1}`, emu }));
  return `<p:grpSp><p:nvGrpSpPr>${label}<p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm>${place}</a:xfrm></p:grpSpPr>${inside.join('')}</p:grpSp>`;
}

const around = (boxes: readonly Bounds[]): Bounds => [
  Math.min(...boxes.map((box) => box[0])),
  Math.min(...boxes.map((box) => box[1])),
  Math.max(...boxes.map((box) => box[2])),
  Math.max(...boxes.map((box) => box[3])),
];
