/** A made-up poster as the browser would have drawn it: the boxes of its blocks and of every line of words. */
import type { BlockBox, Sheet } from '../drawing/placement';
import type { Box } from '../drawing/types';

/** 48 × 36 inches in units. */
export const LANDSCAPE: Sheet = { width: 480, height: 360 };

export function box(id: string, type: BlockBox['type'], [left, top, right, bottom]: Box, lines: readonly Box[] = [], underline: Box | null = null): BlockBox {
  return { id, type, x: left, y: top, w: right - left, h: bottom - top, lines, underline };
}

interface Words {
  /** How wide the words of the title run, around the middle of the sheet. */
  titleWidth?: number;
  /** The same for the names under it. */
  namesWidth?: number;
  /** Where the last line of the last column ends. */
  textEndsAt?: number;
  headingHasLine?: boolean;
}

/** A title over a line of names, and three columns with a heading and text each. */
export function posterBoxes(sheet: Sheet, { titleWidth = 240, namesWidth = 120, textEndsAt = 300, headingHasLine = true }: Words = {}): BlockBox[] {
  const middle = sheet.width / 2;
  const across = (width: number, top: number, bottom: number): Box => [middle - width / 2, top, middle + width / 2, bottom];
  const columnWidth = (sheet.width - 40) / 3;
  const columns = [0, 1, 2].flatMap((column) => {
    const left = 11 + column * (columnWidth + 9);
    const right = left + columnWidth;
    const end = column === 2 ? textEndsAt : 300;
    return [
      box(`heading-${column}`, 'heading', [left, 86, right, 102], [[left, 86, left + 50, 97]], headingHasLine ? [left, 100, right, 101] : null),
      box(`text-${column}`, 'text', [left, 106, right, end], [[left, 106, right - 6, 114], [left, end - 8, right - 30, end]]),
    ];
  });
  return [
    box('title', 'title', [11, 12, sheet.width - 11, 34], [across(titleWidth, 12, 30)]),
    box('authors', 'authors', [11, 56, sheet.width - 11, 71], [across(namesWidth, 56, 64), across(100, 64, 71)]),
    ...columns,
  ];
}
