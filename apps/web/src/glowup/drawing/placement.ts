/**
 * Where a look's pieces go on a poster. Everything here reads where the
 * poster's words and figures are and finds the free room between them; a
 * block is never moved. Lengths are poster units (1/10 inch), y grows downward.
 */
import type { BlockType } from '@postr/shared';
import { round1, round2 } from './svg';
import type { BorderZone, Box, Drawing } from './types';

/** Where the browser drew a block. */
export interface BlockBox {
  id: string;
  type: BlockType;
  x: number;
  y: number;
  w: number;
  h: number;
  /** How tall a turned block is itself; its x, y, w and h are the upright box around it. */
  turnedHeight?: number;
  /** One box per line of words. */
  lines: readonly Box[];
  /** The line under a heading; null where the heading style draws none. */
  underline: Box | null;
  /** The parts of an upright picture, chart or table. */
  figure?: FigureBox;
  /** How far from the left edge of its number the words of a heading begin, on every line. */
  wordsBesideNumber?: number;
  /** How wide the room for the words of a heading is. A word that needs more than the block has widens it. */
  wordsWidth?: number;
}

export interface FigureBox {
  /** The picture, the chart or the table alone. */
  body: Box;
  caption: Box | null;
  note: Box | null;
  /** How tall each row of a table is. */
  rows: readonly number[];
}

export interface Sheet {
  width: number;
  height: number;
}

/** 1 = the drawing stands on the right, -1 = on the left. */
export type Side = 1 | -1;

/** Units kept free around every word, figure and logo. */
export const CLEAR = 3;

/** Something in the header the pieces keep clear of: a line of words with its letter size, or a logo (letter size 0). */
export interface Obstacle {
  box: Box;
  letterSize: number;
}

/** Free room beside a word, by its letter size: a drawing keeps half a letter away, loose small things one and a half. */
export const roomBeside = (obstacle: Obstacle, letters: number): number => Math.max(CLEAR, letters * obstacle.letterSize);

const isHeader = (block: BlockBox) => block.type === 'title' || block.type === 'authors';
const isFigure = (block: BlockBox) => block.type === 'chart' || block.type === 'image' || block.type === 'table';
const boxOf = (block: BlockBox): Box => [block.x, block.y, block.x + block.w, block.y + block.h];

function around(boxes: readonly Box[]): Box {
  return [
    Math.min(...boxes.map((box) => box[0])),
    Math.min(...boxes.map((box) => box[1])),
    Math.max(...boxes.map((box) => box[2])),
    Math.max(...boxes.map((box) => box[3])),
  ];
}

/** What a block really covers: its words, or its whole box for figures and empty blocks. */
const coveredBy = (block: BlockBox): Box => (block.lines.length && !isFigure(block) ? around(block.lines) : boxOf(block));

/** Do two boxes come closer than `beside` sideways and `above` up and down? */
const tooClose = (a: Box, b: Box, beside = 0, above = beside): boolean =>
  a[0] - beside < b[2] && a[2] + beside > b[0] && a[1] - above < b[3] && a[3] + above > b[1];

// ── The banner ──

/** The line the subject stands on: just under the header's words, above everything else. */
export function ledgeOf(blocks: readonly BlockBox[]): number {
  const words = Math.max(...blocks.filter(isHeader).map((block) => (block.lines.length ? around(block.lines)[3] : block.y + block.h)));
  const body = Math.min(...blocks.filter((block) => !isHeader(block) && block.type !== 'logo').map((block) => block.y));
  return round1(Math.min(words + 6, (words + body) / 2 + 1));
}

/** A band across the top, a panel behind a title in a side column, or nowhere because other words are in the way. */
export type BannerPlace = { kind: 'band' | 'panel'; box: Box } | { kind: 'none' };

export interface FittedBanner {
  place: BannerPlace;
  /** The blocks, with the author line counted as body text where the banner leaves it out. */
  blocks: readonly BlockBox[];
  /** The banner carries the author names too, so they take its colors. */
  carriesNames: boolean;
}

/** Fits the banner to title and names. Where the names stand among other words, it carries the title alone. */
export function fitBanner(blocks: readonly BlockBox[], sheet: Sheet): FittedBanner {
  const together = bannerPlace(blocks, sheet.width);
  if (together.kind !== 'none') return { place: together, blocks, carriesNames: true };
  const titleOnly = blocks.map((block) => (block.type === 'authors' ? { ...block, type: 'text' as const } : block));
  const alone = bannerPlace(titleOnly, sheet.width);
  if (alone.kind !== 'none') return { place: alone, blocks: titleOnly, carriesNames: false };
  return { place: alone, blocks, carriesNames: false };
}

function bannerPlace(blocks: readonly BlockBox[], sheetWidth: number): BannerPlace {
  const headerLines = blocks.filter(isHeader).flatMap((block) => block.lines);
  if (!headerLines.length) return { kind: 'none' };
  const words = around(headerLines);
  const others = blocks.filter((block) => !isHeader(block) && block.type !== 'logo').map(coveredBy);
  const OVERLAP = 1.2; // a line's box is taller than its letters: this much may lie over a neighbor
  const isFree = (box: Box) => !others.some((other) => tooClose(box, other, -OVERLAP));

  const ledge = ledgeOf(blocks);
  const band: Box = [0, 0, sheetWidth, ledge];
  if (words[3] <= ledge && isFree(band)) return { kind: 'band', box: band };

  const panel = sidePanel(words, others, sheetWidth);
  const isNarrow = words[2] - words[0] < sheetWidth * 0.6;
  if (!isNarrow || !isFree(panel)) return { kind: 'none' };
  return { kind: 'panel', box: [round1(panel[0]), round1(panel[1]), round1(panel[2]), round1(panel[3])] };
}

/** From the sheet's corner to just past the title's words, half-way to whatever stands beside and below them. */
function sidePanel(words: Box, others: readonly Box[], sheetWidth: number): Box {
  const [left, , right, bottom] = words;
  const below = others.filter((other) => other[1] > bottom && other[0] < right && other[2] > left).map((other) => other[1]);
  const lowerEdge = Math.min(bottom + 6, (bottom + Math.min(...below, bottom + 12)) / 2);
  const alongside = others.filter((other) => other[1] < bottom);
  if ((left + right) / 2 < sheetWidth / 2) {
    const next = Math.min(sheetWidth, ...alongside.filter((other) => other[0] > right).map((other) => other[0]));
    return [0, 0, Math.min(right + 8, (right + next) / 2), lowerEdge];
  }
  const next = Math.max(0, ...alongside.filter((other) => other[2] < left).map((other) => other[2]));
  return [Math.max(left - 8, (left + next) / 2), 0, sheetWidth, lowerEdge];
}

/** Everything in the header that must stay clear: each line of words, and logos. */
export function headerObstacles(blocks: readonly BlockBox[], ledge: number): Obstacle[] {
  const LETTER_SHARE = 0.72; // letters fill about 72% of a line's height
  return blocks.flatMap((block) => {
    if (isHeader(block)) return block.lines.map((box) => ({ box, letterSize: round1((box[3] - box[1]) * LETTER_SHARE) }));
    return block.type === 'logo' && block.y < ledge ? [{ box: boxOf(block), letterSize: 0 }] : [];
  });
}

/** The distance from a point to the nearest obstacle. */
export function distanceTo(obstacles: readonly Obstacle[], x: number, y: number): number {
  const nearest = (value: number, from: number, to: number) => Math.max(from, Math.min(value, to));
  return Math.min(...obstacles.map(({ box }) => Math.hypot(x - nearest(x, box[0], box[2]), y - nearest(y, box[1], box[3]))));
}

// ── The subject ──

export interface Spot {
  /** The subject's middle on the ledge. */
  x: number;
  scale: number;
  side: Side;
}

/** The largest place on the ledge where the subject stays clear of all words; null where there is none. The other side is tried too. */
export function placeSubject(drawing: Drawing, obstacles: readonly Obstacle[], sheet: Sheet, ledge: number, side: Side): Spot | null {
  const other = side === 1 ? -1 : 1;
  return largestSpot(drawing, obstacles, sheet, ledge, side) ?? largestSpot(drawing, obstacles, sheet, ledge, other);
}

const EDGE = 4; // units between the subject and the sheet's edge
const TOP_EDGE = 2;

function largestSpot(drawing: Drawing, obstacles: readonly Obstacle[], sheet: Sheet, ledge: number, side: Side): Spot | null {
  const { outline, largest = 1.12, smallest = 0.4 } = drawing;
  const outer = Math.max(...outline.map((box) => box[2]));
  for (let scale = largest; scale >= smallest; scale -= 0.02) {
    const outermost = side > 0 ? sheet.width - EDGE - outer * scale : EDGE + outer * scale;
    for (let inward = 0; inward < sheet.width * 0.3; inward += 1) {
      const x = outermost - side * inward;
      if (staysClear(drawing, { x, scale, side }, obstacles, ledge)) return { x: round1(x), scale: round2(scale), side };
    }
  }
  return null;
}

/** Would the subject, standing there, keep clear of every word and logo? */
function staysClear({ outline }: Drawing, { x, scale, side }: Spot, obstacles: readonly Obstacle[], ledge: number): boolean {
  return outline.every(([left, top, right, bottom]) => {
    const [from, to] = side > 0 ? [left, right] : [-right, -left];
    const drawn: Box = [x + from * scale, ledge + top * scale, x + to * scale, ledge + bottom * scale];
    return drawn[1] > TOP_EDGE && !obstacles.some((obstacle) => tooClose(drawn, obstacle.box, roomBeside(obstacle, 0.5), CLEAR));
  });
}

/** Where the subject stands once it is smaller: at `outermost`, or as far in as a logo in the corner asks for. */
export function smallerSpot(
  drawing: Drawing, fitted: Spot, smaller: { scale: number; outermost: number }, obstacles: readonly Obstacle[], ledge: number,
): Spot {
  const { side } = fitted;
  const { scale, outermost } = smaller;
  for (let x = outermost; side * (x - fitted.x) > 0; x -= side) {
    if (staysClear(drawing, { x, scale, side }, obstacles, ledge)) return { x: round1(x), scale, side };
  }
  return { ...fitted, scale };
}

/** The middle of the sheet's outer margin, where a tail or a cord hangs down. */
export const marginMiddle = (sheet: Sheet, side: Side): number => (side > 0 ? sheet.width - 5.4 : 5.4);

export interface Disc {
  x: number;
  y: number;
  r: number;
}

/** The biggest round shape behind the subject that keeps clear of the words. */
export function discBehind(drawing: Drawing, spot: Spot, obstacles: readonly Obstacle[], ledge: number): Disc | null {
  const SMALLEST = 8;
  const height = -Math.min(...drawing.outline.map((box) => box[1])) * spot.scale;
  let best: (Disc & { score: number }) | null = null;
  for (let outward = -6; outward <= 16; outward += 2) {
    for (let up = 0.3; up <= 0.72; up += 0.06) {
      const [x, y] = [spot.x + spot.side * outward, ledge - height * up];
      const r = Math.min(0.62 * height, distanceTo(obstacles, x, y) - CLEAR);
      const score = r - Math.abs(outward) * 0.25 - Math.abs(up - 0.52) * 8; // large, and close behind the subject's middle
      if (r > SMALLEST && (!best || score > best.score)) best = { x, y, r: round1(r), score };
    }
  }
  return best;
}

// ── Headings and the bottom margin ──

export interface HeadingPlace {
  block: BlockBox;
  /** The line under the heading's words, or where one would be. */
  line: Box;
  hasLine: boolean;
}

export interface HeadingLines {
  headings: readonly HeadingPlace[];
  /** How thick the look draws them, growing downward: 2.2 units, less where that would leave under 1.2 above the next words, and never thinner than the poster's own line. */
  thickness: number;
}

export function headingLines(blocks: readonly BlockBox[]): HeadingLines {
  const headings = blocks
    .filter((block) => block.type === 'heading')
    .map((block) => ({ block, line: block.underline ?? lowerEdge(block), hasLine: block.underline !== null }));
  const content = blocks.flatMap((block) => (isFigure(block) ? [boxOf(block)] : block.lines));
  const roomBelow = ({ line }: HeadingPlace) =>
    Math.min(99, ...content.filter((box) => box[2] > line[0] && box[0] < line[2] && box[1] >= line[1]).map((box) => box[1] - line[1]));
  const own = Math.max(0, ...headings.map(({ line }) => line[3] - line[1]));
  return { headings, thickness: Math.max(own, Math.min(2.2, Math.min(99, ...headings.map(roomBelow)) - 1.2)) };
}

const lowerEdge = (block: BlockBox): Box => [block.x, block.y + block.h - 1.5, block.x + block.w, block.y + block.h];

/** How far down the outer margin a tail may hang: to the first heading line beside it, never into the text. */
export function hangingRoom({ headings, thickness }: HeadingLines, side: Side, ledge: number, sheet: Sheet): number {
  const OUTER_COLUMN = 60;
  const depths = headings
    .filter(({ block }) => (side > 0 ? block.x + block.w > sheet.width - OUTER_COLUMN : block.x < OUTER_COLUMN))
    .map(({ line }) => line[1] + thickness - ledge)
    .filter((depth) => depth > 0);
  return Math.max(12, Math.min(26, ...depths));
}

/** The widest object at the end of a border, a crab, takes 27 units. */
const ROOM_FOR_OBJECT = 30;

/** The free strip in the bottom margin, on the longer side of Postr's logo. A taller object fits at its right end where the last column leaves room. */
export function bottomStrip(blocks: readonly BlockBox[], sheet: Sheet, logoId: string): BorderZone {
  const bottom = sheet.height - 3.2;
  const logo = blocks.find((block) => block.id === logoId);
  const logoInMargin = logo && logo.y + logo.h > bottom - 5;
  const logoAtTheEnd = logoInMargin && logo.x + logo.w / 2 > sheet.width / 2;
  const left = logoInMargin && !logoAtTheEnd ? Math.max(10, logo.x + logo.w + 4) : 10;
  const beforeCredit = sheet.width - 29; // Postr's small credit line begins 21 to 26 units from the right edge
  const right = logoAtTheEnd ? Math.min(beforeCredit, logo.x - 4) : beforeCredit;
  const lowestBetween = (from: number, to: number) =>
    Math.max(0, ...blocks.filter((block) => block !== logo && block.x < to && block.x + block.w > from).map((block) => coveredBy(block)[3]));

  const besideLogo = logo && logo.x < right && logo.x + logo.w > right - 60;
  const objectLeft = besideLogo ? logo.x + logo.w + 4 : right - 60;
  const roomForObject = Math.min(18, bottom - lowestBetween(objectLeft, right) - 2);
  return {
    left,
    right,
    bottom,
    thin: Math.min(6, bottom - lowestBetween(left, right) - 2),
    tall: roomForObject >= 9 && right - objectLeft >= ROOM_FOR_OBJECT ? roomForObject : 0,
    objectLeft,
  };
}
