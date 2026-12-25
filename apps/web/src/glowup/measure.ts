/** Reads where the browser drew every block of a sheet and every line of its words, in poster units. It changes nothing. */
import type { BlockType } from '@postr/shared';
import type { BlockBox, FigureBox, Sheet } from './drawing/placement';
import type { Box } from './drawing/types';

/** What the editor adds for the person at work and never prints, and words inside a chart, which count as its picture. */
const NOT_THE_POSTERS_WORDS =
  '[data-postr-editor-ui], [data-postr-selection-ui], [data-postr-resize-handle], [data-postr-overlay], svg';

/** Only the sheet's own: Auto-Arrange keeps copies of blocks deeper in the sheet for a moment, to measure them. */
const BLOCKS = ':scope > [data-block-id]';

type ToSheet = (rect: DOMRect) => Box;

export interface MeasuredSheet {
  sheet: Sheet;
  blocks: readonly BlockBox[];
}

/** Null while the sheet is hidden, as it is behind Preview: a hidden element has no size. */
export function measureSheet(element: HTMLElement): MeasuredSheet | null {
  const shown = element.getBoundingClientRect();
  if (!shown.width) return null;
  const style = getComputedStyle(element);
  const sheet = { width: parseFloat(style.width), height: parseFloat(style.height) };
  const units = sheet.width / shown.width; // the sheet is drawn at the editor's zoom
  const toSheet: ToSheet = (rect) => [
    round((rect.left - shown.left) * units),
    round((rect.top - shown.top) * units),
    round((rect.right - shown.left) * units),
    round((rect.bottom - shown.top) * units),
  ];
  const blocks = [...element.querySelectorAll<HTMLElement>(BLOCKS)].map((block) => measureBlock(block, toSheet));
  return { sheet, blocks };
}

function measureBlock(element: HTMLElement, onSheet: ToSheet): BlockBox {
  const type = element.dataset.blockType as BlockType;
  const shown = element.getBoundingClientRect();
  const resting = restingFrame(element);
  const [x, y, right, bottom] = resting ?? onSheet(shown);
  const toSheet = resting ? insideBlock(shown, resting) : onSheet;
  const figure = isTurned(element) ? null : figureIn(element, toSheet);
  return {
    id: element.dataset.blockId ?? '',
    type,
    x,
    y,
    w: round(right - x),
    h: round(bottom - y),
    ...(isTurned(element) && { turnedHeight: round(parseFloat(getComputedStyle(element).height)) }),
    lines: lineRects(element).map(toSheet),
    underline: type === 'heading' && !isTurned(element) ? underlineOf(element, toSheet) : null,
    ...(figure && { figure }),
    ...(type === 'heading' && headingWordsIn(element)),
  };
}

/** Read from the styles, which do not turn with the block. */
function headingWordsIn(heading: HTMLElement): Pick<BlockBox, 'wordsBesideNumber' | 'wordsWidth'> {
  const words = heading.querySelector('[contenteditable]');
  if (!words) return {};
  const widthOf = (element: Element) => parseFloat(getComputedStyle(element).width);
  const number = words.previousElementSibling;
  const wordsWidth = round(widthOf(words));
  return {
    ...(number && { wordsBesideNumber: round(widthOf(number) + parseFloat(getComputedStyle(words.parentElement!).columnGap)) }),
    ...(wordsWidth > 0 && { wordsWidth }),
  };
}

/** Null for a block without one. A logo has no area of its own: it is measured by its picture. */
function figureIn(block: HTMLElement, toSheet: ToSheet): FigureBox | null {
  const boxOf = (selector: string): Box | null => {
    const part = block.querySelector(selector);
    return part && toSheet(part.getBoundingClientRect());
  };
  const area = boxOf('table') ?? boxOf('[data-postr-figure-area]') ?? boxOf('img');
  if (!area || area[2] <= area[0]) return null;
  const body = pictureIn(area, block.querySelector('img'));
  const rows = [...block.querySelectorAll('tr')].map((row) => {
    const [, top, , bottom] = toSheet(row.getBoundingClientRect());
    return round(bottom - top);
  });
  return { body, caption: boxOf('[data-postr-caption]'), note: boxOf('[data-postr-note]'), rows };
}

/** The picture itself, which stands in the middle of its area where the two have different proportions. */
function pictureIn(area: Box, image: HTMLImageElement | null): Box {
  if (!image?.naturalWidth || getComputedStyle(image).objectFit !== 'contain') return area;
  const [left, top, right, bottom] = area;
  const scale = Math.min((right - left) / image.naturalWidth, (bottom - top) / image.naturalHeight);
  const [beside, above] = [(right - left - image.naturalWidth * scale) / 2, (bottom - top - image.naturalHeight * scale) / 2];
  return [round(left + beside), round(top + above), round(right - beside), round(bottom - above)];
}

/** A hundredth of a unit is a fortieth of a millimeter on paper. */
const round = (value: number) => Math.round(value * 100) / 100;

/**
 * A block's own box, from its style. A block that was just added or selected
 * pops for a moment, and its box on screen pops with it; the style says where
 * it comes to rest. A turned block has no upright box of its own: null.
 */
function restingFrame(element: HTMLElement): Box | null {
  if (isTurned(element)) return null;
  const style = getComputedStyle(element);
  const [left = NaN, top = NaN, width = NaN, height = NaN] = [style.left, style.top, style.width, style.height].map(parseFloat);
  const isKnown = [left, top, width, height].every((value) => Number.isFinite(value));
  return isKnown ? [round(left), round(top), round(left + width), round(top + height)] : null;
}

const isTurned = (block: HTMLElement): boolean => block.style.transform.includes('rotate');

/** Places something by where it is inside its block, whatever scale the block is shown at. */
const insideBlock = (shown: DOMRect, [left, top, right, bottom]: Box): ToSheet => {
  const across = (right - left) / (shown.width || 1);
  const down = (bottom - top) / (shown.height || 1);
  return (rect) => [
    round(left + (rect.left - shown.left) * across),
    round(top + (rect.top - shown.top) * down),
    round(left + (rect.right - shown.left) * across),
    round(top + (rect.bottom - shown.top) * down),
  ];
};

function lineRects(element: HTMLElement): DOMRect[] {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const rects: DOMRect[] = [];
  while (walker.nextNode()) {
    const text = walker.currentNode;
    if (!text.textContent?.trim() || text.parentElement?.closest(NOT_THE_POSTERS_WORDS)) continue;
    const range = document.createRange();
    range.selectNodeContents(text);
    rects.push(...range.getClientRects());
  }
  return rects;
}

/** The line a heading style draws under the words. A box around them has a top edge too, and is no line. A turned heading keeps its own. */
function underlineOf(heading: HTMLElement, toSheet: ToSheet): Box | null {
  for (const element of heading.querySelectorAll<HTMLElement>('div')) {
    if (element.closest(NOT_THE_POSTERS_WORDS)) continue;
    const style = getComputedStyle(element);
    const thickness = parseFloat(style.borderBottomWidth);
    if (!(thickness > 0) || parseFloat(style.borderTopWidth) > 0) continue;
    const [left, , right, bottom] = toSheet(element.getBoundingClientRect());
    return [left, round(bottom - thickness), right, bottom];
  }
  return null;
}
