/** Keeps words, figures and logos clickable under the look: what takes the clicks on the pieces has holes there. */
import type { BlockType } from '@postr/shared';
import type { BlockBox } from '../drawing/placement';
import { round2 } from '../drawing/svg';
import type { Box } from '../drawing/types';

/** Units left free around a word, so that a press right beside a letter still reaches the text. */
const MARGIN = 2;

/** Clicked anywhere, and not only on the words in them. */
const WHOLE_BLOCKS: readonly BlockType[] = ['chart', 'image', 'table', 'logo'];

/** The sheet without its words, figures and logos, as an even-odd SVG path. */
export function pathAroundWords(blocks: readonly BlockBox[], width: number, height: number): string {
  const sheet: Box = [0, 0, width, height];
  return [sheet, ...apart(blocks.flatMap(clickedBoxes).map(withMargin))].map(outlineOf).join('');
}

/** A block without words is clicked by its whole box too: it still shows a prompt. */
const clickedBoxes = ({ type, x, y, w, h, lines }: BlockBox): readonly Box[] =>
  WHOLE_BLOCKS.includes(type) || !lines.length ? [[x, y, x + w, y + h]] : lines;

const withMargin = ([left, top, right, bottom]: Box): Box =>
  [round2(left - MARGIN), round2(top - MARGIN), round2(right + MARGIN), round2(bottom + MARGIN)];

const outlineOf = ([left, top, right, bottom]: Box) => `M${left} ${top}H${right}V${bottom}H${left}Z`;

/**
 * The same area as strips that never overlap. The boxes of two lines of a title
 * do, and so do a colored word and its neighbor; where two holes of an even-odd
 * path overlap, the path is solid again and would take the click from the text.
 */
function apart(boxes: readonly Box[]): Box[] {
  const edges = [...new Set(boxes.flatMap(([, top, , bottom]) => [top, bottom]))].sort((a, b) => a - b);
  return edges.slice(1).flatMap((bottom, index) => {
    const top = edges[index]!;
    const here = boxes.filter((box) => box[1] < bottom && box[3] > top);
    return stretchesOf(here).map(([left, right]): Box => [left, top, right, bottom]);
  });
}

type Stretch = readonly [left: number, right: number];

/** What the boxes cover from left to right, with overlapping ones as one stretch. */
const stretchesOf = (boxes: readonly Box[]): readonly Stretch[] =>
  [...boxes].sort((a, b) => a[0] - b[0]).reduce<readonly Stretch[]>((done, [left, , right]) => {
    const last = done.at(-1);
    if (!last || left > last[1]) return [...done, [left, right]];
    return [...done.slice(0, -1), [last[0], Math.max(last[1], right)]];
  }, []);
