/**
 * What somebody gets who clicks PowerPoint in the Export tab, for a plain
 * poster and for one that wears a Glow up. The whole editor and the real
 * writer run; only the download is caught. jsdom has no layout, so
 * playedLayout.ts plays one: every line of words is 12 units tall and every
 * letter 5 wide.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, configure, fireEvent, screen } from '@testing-library/react';
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import type { Block, PosterDoc } from '@postr/shared';

vi.hoisted(() => vi.stubEnv('VITE_API_BASE_URL', 'https://api.postr.test'));
vi.mock('@/lib/supabase', () => import('./fakeSupabase'));
vi.mock('@/data/posters', async (original) => ({ ...(await original<typeof import('@/data/posters')>()), upsertPoster: vi.fn(async () => ({})) }));
vi.mock('@/data/thumbnails', () => ({ captureThumbnail: vi.fn(async () => null) }));
vi.mock('../../panel/GlowUpPanel', () => ({ GlowUpPanel: () => null }));
vi.mock('../../editing/LookEditing', () => ({ LookEditing: () => null }));
/** The library that writes the file. While `isUpdated`, it plays an update after which a slide begins in another way. */
const library = vi.hoisted(() => ({ isUpdated: false }));
vi.mock('pptxgenjs', async (original) => {
  const { default: Library } = await original<typeof import('pptxgenjs')>();
  return {
    default: class extends Library {
      override async write(): Promise<ArrayBuffer> {
        const file = (await super.write({ outputType: 'arraybuffer' })) as ArrayBuffer;
        if (!library.isUpdated) return file;
        const parts = unzipSync(new Uint8Array(file));
        const slide = strFromU8(parts['ppt/slides/slide1.xml']!).replace(/<p:grpSpPr>.*?<\/p:grpSpPr>/, '<p:grpSpPr/>');
        return zipSync({ ...parts, 'ppt/slides/slide1.xml': strToU8(slide) }).buffer as ArrayBuffer;
      }
    },
  };
});

import { TINY_PNG_DATA_URL } from '@/export/__tests__/fixtures';
import { inches, piecesOf, saying, settings } from '@/export/__tests__/slideObjects';
import { ACK_BLOCK_ID } from '@/export/ackBlock';
import { ackMarkDataUri } from '@/export/ackMark';
import { NoopResizeObserver, makeDoc, nextTask } from '@/poster/__tests__/editorKit';
import { usePosterStore } from '@/stores/posterStore';
import { playLayout } from '../../__tests__/playedLayout';
import { useGlowUpStore } from '../../glowUpStore';
import { loadParts } from '../../loadParts';
import { newLook } from '../../look';
import { TOPICS } from '../../topics';
import { wear } from '../../wear';
import { PIECES, openExportTab, pieceNames, powerPoint, pressPowerPoint, sheet, slideIn } from './powerPointEditor';

// Each test draws the whole editor, and the drawings are a large file: slow on a busy computer.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });
configure({ asyncUtilTimeout: 30_000 });

let stopLayout = () => {};
beforeAll(async () => void (await loadParts()));
beforeEach(() => {
  vi.stubGlobal('ResizeObserver', NoopResizeObserver);
  stopLayout = playLayout();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  stopLayout();
  library.isUpdated = false;
});

const base = { imageSrc: null, imageFit: 'contain' as const, tableData: null, content: '' };
const BOTH = [['a plain poster', undefined], ['a poster with a Glow up', newLook('day', 'cats')]] as const;
const withBlocks = (...more: Block[]): Partial<PosterDoc> => ({ blocks: [...makeDoc().blocks, ...more] });

describe('what a file costs', () => {
  it.each([
    ['with a Glow up', newLook('day', 'cats'), PIECES],
    ['without one, which has no piece of it', undefined, []],
  ])('one credit for a poster %s', async (_which, look, pieces) => {
    const { servers, files } = await openExportTab({ credits: 3 }, { look });
    await pressPowerPoint();
    await screen.findByText(/^2 export credits left in your pack/);
    const slide = await slideIn(files);
    expect(pieceNames(slide)).toEqual(pieces);
    expect(slide.slice(0, pieces.length), 'the look lies behind the words').toEqual(piecesOf(slide));
    for (const words of ['Effects of Sample Treatment', 'Methods we used', 'Our own words, not a placeholder.']) expect(saying(slide, words)).toBeTruthy();
    expect(servers.countOf('consume-credit')).toBe(1);
  });

  it('nothing with a term: the credits stay', async () => {
    const { servers, files } = await openExportTab({ hasTerm: true, credits: 3 });
    await pressPowerPoint();
    expect(pieceNames(await slideIn(files))).toEqual(PIECES);
    expect([servers.countOf('consume-credit'), servers.account.credits]).toEqual([0, 3]);
  });

  it('without a credit the prices show, and a click saves nothing', async () => {
    const { servers, files } = await openExportTab({ credits: 0 });
    expect(await screen.findByText('Keep editing in PowerPoint')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Get the (term|pack)$/ })).toHaveLength(2);
    expect(powerPoint().disabled).toBe(true);
    fireEvent.click(powerPoint());
    await nextTask();
    expect(files).toEqual([]);
    expect(servers.countOf('consume-credit')).toBe(0);
  });
});

it('after "New graphics" and "New colors", the file shows the drawings and colors that the sheet shows', async () => {
  const { files } = await openExportTab({ hasTerm: true });
  await pressPowerPoint();
  const before = piecesOf(await slideIn(files));

  const versions = { scenery: 471, drawing: 3, headingLines: 1, headingIcons: 1, bottomBorder: 1 };
  const colors = { ...TOPICS.cats.colors, main: '#2b5f8a', dark: '#1d2f4d' };
  act(() => wear({ ...newLook('day', 'cats'), versions, colorSet: 'own', colors }));
  await pressPowerPoint();
  const after = piecesOf(await slideIn(files, 2));

  expect(pieceNames(after)).toEqual(PIECES);
  after.forEach((piece, i) => expect(piece.element.innerHTML, piece.name).not.toBe(before[i]!.element.innerHTML));
  const onSheet = [...sheet().querySelector('[data-postr-look]')!.innerHTML.matchAll(/#[0-9a-f]{6}\b/gi)].map(([color]) => color.slice(1).toUpperCase());
  const inFile = after.flatMap((piece) => settings(piece, 'a:srgbClr', 'val'));
  expect(inFile.filter((color) => !onSheet.includes(color!))).toEqual([]);
  expect(inFile).toContain('2B5F8A');
});

/** The document that Save PDF writes into its print window. */
function savePdf(): Document {
  let written = '';
  const print = { open: () => (written = ''), write: (html: string) => (written += html), close: () => {} };
  vi.stubGlobal('open', () => ({ document: print, closed: false, close: () => {}, focus: () => {}, print: () => {}, addEventListener: () => {} }));
  fireEvent.click(document.querySelector('[data-postr-topbar-print]')!);
  return new DOMParser().parseFromString(written, 'text/html');
}

describe('the icon after a heading', () => {
  const headingOf = (w: number): Partial<PosterDoc> => ({ blocks: makeDoc().blocks.map((block) => (block.id === 'h1' ? { ...block, w } : block)) });
  const middleOnPage = (page: ParentNode) => Number(/translate\(([\d.]+) /.exec(page.querySelector('[data-piece="headingIcons"] g')!.getAttribute('transform')!)![1]);

  /** "Methods we used" runs from 20 to 95. The icon is 4.49 from its middle to its edge, and on the sheet its middle is at 103.81. */
  it.each([
    ['stands a tenth of the words’ length after them in the file, for a computer without the poster’s font', 210, 107.86],
    ['ends with the line of the heading, where that is nearer', 90, 105.51],
  ])('%s', async (_what, w, middle) => {
    const { files } = await openExportTab({ hasTerm: true }, headingOf(w));
    await pressPowerPoint();
    const { place } = piecesOf(await slideIn(files)).find(({ name }) => name === 'Glow up: Heading icons')!;
    expect((place[0] + place[2] / 2) / inches(0.1)).toBeCloseTo(middle, 1);
    expect(middleOnPage(sheet()), 'on the sheet').toBeCloseTo(103.81, 1);
    expect(middleOnPage(savePdf()), 'in a PDF').toBeCloseTo(103.81, 1);
  });

  it('is missing in the file too where the sheet has no room for it', async () => {
    const { files } = await openExportTab({ hasTerm: true }, headingOf(85));
    expect(sheet().querySelector('[data-piece="headingIcons"]')).toBeNull();
    await pressPowerPoint();
    expect(pieceNames(await slideIn(files))).toEqual(PIECES.filter((name) => name !== 'Heading icons'));
  });

  // At the end of the line, end - r + r can come out a hair past the end, and lookLayer.ts then takes the icon for too long.
  // Counted in two ways, its place differs by a rounding: 0.00000000001 of a unit too far is still beside the heading.
  it('is in the file wherever the sheet has room for it, also for words 12.5 units tall', async () => {
    const played = Range.prototype.getClientRects;
    Range.prototype.getClientRects = function (this: Range) {
      return [...played.call(this)].map((line) => ({ ...line, height: 12.5, bottom: line.top + 12.5 })) as unknown as DOMRectList;
    };
    const { files } = await openExportTab({ hasTerm: true }, headingOf(89.3));
    expect(sheet().querySelector('[data-piece="headingIcons"]'), 'on the sheet').not.toBeNull();
    await pressPowerPoint();
    expect(pieceNames(await slideIn(files))).toEqual(PIECES);
  });
});

describe.each(BOTH)('the words in the file of %s', (_which, look) => {
  const allTexts: Partial<PosterDoc> = {
    look,
    ...withBlocks(
      { ...base, id: 'names', type: 'authors', x: 20, y: 80, w: 440, h: 15 },
      { ...base, id: 'photo', type: 'image', x: 20, y: 230, w: 100, h: 60, imageSrc: TINY_PNG_DATA_URL, caption: 'A cat on a keyboard', captionPosition: 'bottom' },
      { ...base, id: 'refs', type: 'references', x: 250, y: 230, w: 210, h: 60 },
    ),
    references: [{ id: 'r1', authors: ['DeMeow, F.'], year: '2024', title: 'Naps', journal: 'Rest' }] as PosterDoc['references'],
  };
  /** From one line to the next, as a share of the size of the letters. */
  const linesOnSheet = (block: string, words: string) => {
    const text = [...sheet().querySelectorAll<HTMLElement>(`[data-block-id="${block}"] *`)].filter((each) => each.textContent!.includes(words)).at(-1)!;
    return Number(text.closest<HTMLElement>('[style*="line-height"]')!.style.lineHeight);
  };
  /** The same in the file. PowerPoint counts in single lines, and one is 1.2 times the letters. */
  const linesInFile = async (files: Blob[], words: string) =>
    (Number(settings(saying(await slideIn(files), words), 'a:spcPct', 'val')[0] ?? 100_000) / 100_000) * 1.2;

  it('stand in lines as far apart as on the sheet: title, names, headings and body text', async () => {
    const { files } = await openExportTab({ hasTerm: true }, allTexts);
    await pressPowerPoint();
    for (const [block, words] of [['t1', 'Effects of'], ['names', 'Jane Doe'], ['h1', 'Methods we used'], ['b1', 'Our own words']] as const) {
      expect(await linesInFile(files, words), words).toBeCloseTo(linesOnSheet(block, words), 2);
    }
  });

  it.each([
    ['a caption', 'photo', 'A cat on a keyboard'],
    ['the references', 'refs', 'DeMeow'],
  ])('stand in lines as far apart as on the sheet: %s', async (_which, block, words) => {
    const { files } = await openExportTab({ hasTerm: true }, allTexts);
    await pressPowerPoint();
    expect(await linesInFile(files, words)).toBeCloseTo(linesOnSheet(block, words), 2);
  });
});

describe.each(BOTH)('what the file of %s takes from the sheet', (_which, look) => {
  it('a bar beside a heading is as tall as the sheet drew the words, however tall their block is', async () => {
    const { files } = await openExportTab({ hasTerm: true }, { look, headingStyle: { border: 'left', fill: false, align: 'left' } });
    await pressPowerPoint();
    const slide = await slideIn(files);
    const words = saying(slide, 'Methods we used');
    expect(words.place[3]).toBe(inches(1.2));
    expect(slide[slide.indexOf(words) + 1]!.place[3], 'inside the frame of a tenth of an inch that every block has').toBe(inches(1));
  });

  it('below a title with more lines than its block, every word stands where the sheet pushed it, and so does a look', async () => {
    const isTitle = (element: Element) => element.matches('[data-block-type="title"]');
    const played = vi.mocked(Element.prototype.getBoundingClientRect).getMockImplementation()!;
    vi.mocked(Element.prototype.getBoundingClientRect).mockImplementation(function (this: Element) {
      const box = played.call(this);
      return isTitle(this) ? ({ ...box, top: box.top, left: box.left, right: box.right, width: box.width, height: 85, bottom: box.top + 85 } as DOMRect) : box;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return isTitle(this) ? 85 : 0;
    });
    const { files } = await openExportTab({ hasTerm: true }, { look });
    const topOnSheet = (id: string) => parseFloat(sheet().querySelector<HTMLElement>(`[data-block-id="${id}"]`)!.style.top);
    expect(topOnSheet('h1'), 'the title is 25 units taller than its block').toBe(125);
    await pressPowerPoint();
    const slide = await slideIn(files);
    for (const [id, words] of [['t1', 'Effects of Sample'], ['h1', 'Methods we used'], ['b1', 'Our own words'], ['b2', 'A second column']] as const) {
      expect(saying(slide, words).place[1], words).toBe(inches(topOnSheet(id) / 10));
    }
    const lines = piecesOf(slide).filter(({ name }) => name === 'Glow up: Heading lines');
    expect(lines).toHaveLength(look ? 1 : 0);
    for (const line of lines) expect(line.place[1]).toBeGreaterThan(saying(slide, 'Methods we used').place[1]);
  });

  it('the note of a table is where the sheet has it, however tall the block of the table was saved', async () => {
    const tableData = { rows: 2, cols: 2, cells: ['Group', 'Naps', 'Cats', '42'], colWidths: null, borderPreset: 'apa' } as Block['tableData'];
    const { files } = await openExportTab({ hasTerm: true }, { look, ...withBlocks({ ...base, id: 'tb', type: 'table', x: 250, y: 230, w: 210, h: 90, tableData, note: 'Counted by hand.' }) });
    await pressPowerPoint();
    // The played layout puts every part of a block where the block is.
    expect(saying(await slideIn(files), 'Counted by hand.').place).toEqual([25, 23, 21, 1.2].map(inches));
  });

  // What the page tells first is the height of the upright box around it: 21 inches for words of 1.2. (New blocks cannot be turned.)
  it('a heading and a text that were turned upright are as tall as their words, as on the sheet, and turn around the same point', async () => {
    const played = vi.mocked(Element.prototype.getBoundingClientRect).getMockImplementation()!;
    // As browsers do: what a page tells of a turned block is the upright box around it.
    vi.mocked(Element.prototype.getBoundingClientRect).mockImplementation(function (this: Element) {
      const box = played.call(this);
      if (!this.closest('[style*="rotate(90deg)"]')) return box;
      const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
      return { left: x - box.height / 2, right: x + box.height / 2, top: y - box.width / 2, bottom: y + box.width / 2, width: box.height, height: box.width } as DOMRect;
    });
    const styleOf = window.getComputedStyle;
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      const style = styleOf(element, pseudo);
      return (element as HTMLElement).style.transform === 'rotate(90deg)' ? new Proxy(style, { get: (all, name) => (name === 'height' ? '12px' : Reflect.get(all, name)) }) : style;
    });
    const blocks = makeDoc().blocks.map((block) => (['h1', 'b1'].includes(block.id) ? { ...block, rotation: 90 } : block));
    const { files } = await openExportTab({ hasTerm: true }, { look, blocks, headingStyle: { border: 'box', fill: false, align: 'left' } });
    await pressPowerPoint();
    const slide = await slideIn(files);
    expect(saying(slide, 'Methods we used').place).toEqual([21.5, 101.5, 207, 9].map((units) => inches(units / 10)));
    expect(saying(slide, 'Our own words').place).toEqual([20, 140, 210, 12].map((units) => inches(units / 10)));
  });

  it('a heading with a word that is wider than its column has a frame that the word fits in', async () => {
    const styleOf = window.getComputedStyle;
    // As browsers do: the longest word widens the room for the words of a heading, here to 250 units in a column of 210.
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
      const style = styleOf(element, pseudo);
      return element.matches('[data-block-type="heading"] [contenteditable]') ? new Proxy(style, { get: (all, name) => (name === 'width' ? '250px' : Reflect.get(all, name)) }) : style;
    });
    const { files } = await openExportTab({ hasTerm: true }, { look });
    await pressPowerPoint();
    expect(saying(await slideIn(files), 'Methods we used').place).toEqual([20, 100, 253, 12].map((units) => inches(units / 10)));
  });

  it.each([
    ['a heading that moves while the file is built is where the sheet has it then', false, 13],
    ['with Preview opened while the file is built, the sheet is hidden, and the file is as the poster was at the click', true, 10],
  ])('%s', async (_what, opensPreview, top) => {
    const { files } = await openExportTab({ hasTerm: true }, { look, headingStyle: { border: 'left', fill: false, align: 'left' } });
    await pressPowerPoint();
    act(() => usePosterStore.getState().updateBlock('h1', { y: 130 }));
    if (opensPreview) fireEvent.click(screen.getByRole('button', { name: /Preview poster/ }));
    expect(sheet().getBoundingClientRect().width).toBe(opensPreview ? 0 : 480);
    expect(saying(await slideIn(files), 'Methods we used').place).toEqual([2, top, 21, 1.2].map(inches));
  });
});

describe('what the file takes from the look', () => {
  it('with Preview opened right after the click, the sheet is hidden, and the file has the look as it was last drawn', async () => {
    const { files } = await openExportTab({ hasTerm: true });
    await pressPowerPoint();
    const before = await slideIn(files);
    await pressPowerPoint();
    fireEvent.click(screen.getByRole('button', { name: /Preview poster/ }));
    expect(sheet().getBoundingClientRect().width).toBe(0);
    const during = await slideIn(files, 2);
    const drawings = (slide: typeof before) => piecesOf(slide).map(({ element }) => element.outerHTML);
    expect(pieceNames(during)).toEqual(PIECES);
    expect(drawings(during)).toEqual(drawings(before));
  });

  it('Postr’s own logo stays out, and the bottom border goes on where the sheet leaves room for it', async () => {
    const logo: Block = { ...base, id: ACK_BLOCK_ID, type: 'logo', x: 10, y: 345, w: 12, h: 12, imageSrc: ackMarkDataUri(), locked: true };
    const { files } = await openExportTab({ hasTerm: true }, withBlocks(logo));
    const [border] = useGlowUpStore.getState().drawn!.pieces.bottomBorder!;
    expect(border![0], 'on the sheet it begins after the logo, which ends at 22').toBeGreaterThan(22);
    await pressPowerPoint();
    const slide = await slideIn(files);
    expect(slide.filter(({ element }) => element.nodeName === 'p:pic')).toEqual([]);
    const { place } = piecesOf(slide).find(({ name }) => name === 'Glow up: Bottom border')!;
    expect(place[0], 'in the file it begins at the margin of one inch').toBeLessThan(inches(1.1));
    expect(sheet().querySelector(`[data-block-id="${ACK_BLOCK_ID}"]`), 'the poster keeps its logo').not.toBeNull();
  });
});

describe('no file leaves, and no credit is spent,', () => {
  it('when a slide has another form than expected, for example after an update', async () => {
    library.isUpdated = true;
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { servers, files } = await openExportTab({ credits: 3 });
    await pressPowerPoint();
    expect((await screen.findByRole('alert')).textContent).toMatch(/^Something went wrong/);
    expect(errors).toHaveBeenCalledWith('[export:pptx]', expect.objectContaining({ message: '[pptx] the slide has no place for the look' }));
    expect(files).toEqual([]);
    expect([servers.countOf('consume-credit'), servers.account.credits]).toEqual([0, 3]);
  });

  it('when the sheet was never on screen, and the person reads that nothing was exported', async () => {
    vi.mocked(Element.prototype.getBoundingClientRect).mockRestore(); // nothing has a size in jsdom
    const { servers, files } = await openExportTab({ credits: 3 }, {}, false);
    await pressPowerPoint();
    expect(await screen.findByText(/nothing was exported\. Try again\.$/)).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(files).toEqual([]);
    expect([servers.countOf('consume-credit'), servers.account.credits]).toEqual([0, 3]);
  });
});
