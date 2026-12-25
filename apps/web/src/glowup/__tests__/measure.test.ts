/**
 * Where a sheet shows the parts of a figure, a table or a heading, for the PowerPoint
 * file. jsdom has no layout, so each element here says where it is on the
 * screen; scripts/glow-up-pptx-words.mjs measures real ones in a browser.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { measureSheet } from '../measure';

beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const [left, top, width, height] = (this.getAttribute('data-at') ?? '0 0 0 0').split(' ').map(Number) as [number, number, number, number];
    return { left, top, width, height, right: left + width, bottom: top + height } as DOMRect;
  });
});
afterEach(() => vi.restoreAllMocks());

/** A sheet of 48 x 36 inches at half size, its corner at 100, 50 on the screen, with one block at 20, 170 that is 150 wide and 80 tall. */
function blockOf(type: string, inside: string, turn = '') {
  document.body.innerHTML = `<div id="poster-canvas" data-at="100 50 240 180" style="width: 480px; height: 360px">
    <div data-block-id="b" data-block-type="${type}" data-at="110 135 75 40" style="left: 20px; top: 170px; width: 150px; height: 80px; ${turn}">${inside}</div></div>`;
  return measureSheet(document.querySelector<HTMLElement>('#poster-canvas')!)!.blocks[0]!;
}
const figureOf = (...block: Parameters<typeof blockOf>) => blockOf(...block).figure;

const CAPTION = '<div data-postr-caption data-at="110 135 75 6"></div>';
const NOTE = '<div data-postr-note data-at="110 167 75 8"></div>';
const TABLE = '<table data-at="111 141 73 26"><tbody><tr data-at="111 141 73 11"></tr><tr data-at="111 152 73 15"></tr></tbody></table>';

it('a table is measured with its rows, its caption and its note, in units of the poster', () => {
  expect(figureOf('table', CAPTION + TABLE + NOTE)).toEqual({
    body: [22, 182, 168, 234], rows: [22, 30], caption: [20, 170, 170, 182], note: [20, 234, 170, 250],
  });
});

it('a table alone has no caption and no note', () => {
  expect(figureOf('table', TABLE)).toEqual({ body: [22, 182, 168, 234], rows: [22, 30], caption: null, note: null });
});

it('a picture with a caption is measured by the area it is drawn in', () => {
  expect(figureOf('image', `<div data-postr-figure-area data-at="110 141 75 34"></div>${CAPTION}`)).toEqual({
    body: [20, 182, 170, 250], rows: [], caption: [20, 170, 170, 182], note: null,
  });
});

it.each([
  ['wider than its area: free room above and below', 'contain', [300, 100], [20, 191, 170, 241]],
  ['taller than its area: free room at both sides', 'contain', [100, 100], [61, 182, 129, 250]],
  ['stretched by the person: all of the area', 'fill', [100, 100], [20, 182, 170, 250]],
  ['not loaded: all of the area', 'contain', [0, 0], [20, 182, 170, 250]],
] as const)('a picture is measured as people see it. This one is %s', (_what, fit, [width, height], body) => {
  vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(width);
  vi.spyOn(HTMLImageElement.prototype, 'naturalHeight', 'get').mockReturnValue(height);
  const picture = `<div data-postr-figure-area data-at="110 141 75 34"><img style="object-fit: ${fit}"></div>`;
  expect(figureOf('image', picture + CAPTION)!.body).toEqual(body);
});

it.each([
  ['stands in the middle, with its own proportions', 'contain', [55, 170, 135, 250]],
  ['fills the block where the person stretched it', 'fill', [20, 170, 170, 250]],
] as const)('a logo in a block that was dragged wider %s', (_what, fit, body) => {
  vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(100);
  vi.spyOn(HTMLImageElement.prototype, 'naturalHeight', 'get').mockReturnValue(100);
  expect(figureOf('logo', `<div><img data-at="110 135 75 40" style="object-fit: ${fit}"></div>`)).toEqual({ body, rows: [], caption: null, note: null });
});

it.each([
  ['upright', ''],
  ['turned', 'transform: rotate(90deg)'],
])('the words of a numbered heading begin as far in as its number is wide, and the gap after it (%s)', (_which, turn) => {
  const words = '<div contenteditable style="width: 46.71px"></div>'; // jsdom cannot tell where a line of words is
  const heading = (inside: string) => blockOf('heading', `<div style="column-gap: 4px">${inside}</div>`, turn);
  expect(heading(`<span style="width: 6.69px"></span>${words}`)).toMatchObject({ wordsBesideNumber: 10.69, wordsWidth: 46.71 });
  expect(heading(words)).toMatchObject({ wordsWidth: 46.71 });
  expect(heading(words)).not.toHaveProperty('wordsBesideNumber');
});

it.each([
  ['a turned table: a page tells only the upright boxes around its parts', 'table', CAPTION + TABLE, 'transform: rotate(15deg)'],
  ['a table that is drawn nowhere', 'table', '<table></table>', ''],
  ['a block of text', 'text', '<div></div>', ''],
])('there is nothing to tell for %s', (_what, type, inside, turn) => {
  expect(figureOf(type, inside, turn)).toBeUndefined();
});
