/**
 * Plays the browser's layout for the editor's sheet in jsdom, which has none:
 * the sheet at full size, each block where its style puts it, and one line for
 * each piece of text in it. What a real layout gives is measured in a browser
 * by scripts/glow-up-check.mjs.
 */
import { vi } from 'vitest';

const LINE = 12;
const LETTER = 5;

const rect = (left: number, top: number, width: number, height: number): DOMRect =>
  ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) }) as DOMRect;
const NOWHERE = rect(0, 0, 0, 0);

const isHidden = (element: Element): boolean => element.closest('[style*="display: none"]') !== null;
const frameOf = (element: Element) => element.closest<HTMLElement>('#poster-canvas > [data-block-id]');

function boxOf(element: Element): DOMRect {
  if (isHidden(element)) return NOWHERE;
  const box = element.id === 'poster-canvas' ? (element as HTMLElement) : frameOf(element);
  if (!box) return NOWHERE;
  const { left, top, width, height } = box.style;
  return rect(parseFloat(left) || 0, parseFloat(top) || 0, parseFloat(width) || 0, parseFloat(height) || LINE);
}

function linesOf(range: Range): DOMRect[] {
  const text = range.startContainer;
  const frame = text.parentElement && frameOf(text.parentElement);
  if (!frame || isHidden(frame)) return [];
  const walker = document.createTreeWalker(frame, NodeFilter.SHOW_TEXT);
  let row = 0;
  while (walker.nextNode() && walker.currentNode !== text) row += 1;
  const { left, top } = boxOf(frame);
  return [rect(left, top + row * LINE, (text.textContent ?? '').length * LETTER, LINE)];
}

/** Until `vi.restoreAllMocks()` and the returned function. */
export function playLayout(): () => void {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return boxOf(this);
  });
  Range.prototype.getClientRects = function (this: Range) {
    return linesOf(this) as unknown as DOMRectList;
  };
  return () => {
    delete (Range.prototype as Partial<Range>).getClientRects;
  };
}
