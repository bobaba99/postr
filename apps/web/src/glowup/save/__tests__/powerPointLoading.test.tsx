/**
 * PowerPoint clicked on a poster that wears a Glow up before the drawings are
 * here. They are not part of the editor's first download: a click can come
 * before them, a lost connection can keep them away, and Glow up can be
 * switched off. The whole editor and the real writer run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, configure, fireEvent, screen, waitFor } from '@testing-library/react';
import type { Block, Palette, PosterDoc } from '@postr/shared';

vi.hoisted(() => vi.stubEnv('VITE_API_BASE_URL', 'https://api.postr.test'));
vi.mock('@/lib/supabase', () => import('./fakeSupabase'));
vi.mock('@/data/posters', async (original) => ({ ...(await original<typeof import('@/data/posters')>()), upsertPoster: vi.fn(async () => ({})) }));
vi.mock('@/data/thumbnails', () => ({ captureThumbnail: vi.fn(async () => null) }));
vi.mock('../../panel/GlowUpPanel', () => ({ GlowUpPanel: () => null }));
vi.mock('../../editing/LookEditing', () => ({ LookEditing: () => null }));
/** A chart that shows the color it was drawn with, and takes a moment to draw, as a real one does. */
vi.mock('@/charts/renderChart', async (original) => ({
  ...(await original<typeof import('@/charts/renderChart')>()),
  renderChartLaidOut: async (_spec: unknown, { palette }: { palette: Palette }) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 200 100');
    svg.setAttribute('fill', palette.accent);
    await new Promise((resolve) => setTimeout(resolve, 40));
    return { svg, minHeightPx: 0 };
  },
}));
/** jsdom draws no pictures: this keeps what was to be drawn, and gives a picture of one pixel. */
const drawn = vi.hoisted((): string[] => []);
vi.mock('@/export/pptx/rasterizeSvg', () => ({
  browserRasterizeSvg: async (svg: Uint8Array) => {
    drawn.push(new TextDecoder().decode(svg));
    return TINY_PNG_BYTES;
  },
}));

import { TINY_PNG_BYTES } from '@/export/__tests__/fixtures';
import { inches, letterColor, piecesOf, saying, settings } from '@/export/__tests__/slideObjects';
import { playLayout } from '../../__tests__/playedLayout';
import type { Account } from './fakeServers';

// Each test loads the whole editor anew, with a large file of drawings: slow on a busy computer.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });
configure({ asyncUtilTimeout: 30_000 });

type Load = (original: <Parts>() => Promise<Parts>) => Promise<object>;
const arrive: Load = (original) => original<object>();
const getLost: Load = () => Promise.reject(new Error('made-up lost connection'));
/** The drawings arrive, or get lost, when the test says so. */
function slow(ends: Load = arrive) {
  let letArrive = () => {};
  const arrival = new Promise<void>((resolve) => (letArrive = resolve));
  return { load: ((original) => arrival.then(() => ends(original))) satisfies Load, letArrive };
}

let stopLayout = () => {};
beforeEach(() => {
  // Each test starts as a page does that was just opened: nothing is loaded.
  vi.resetModules();
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  stopLayout = playLayout();
  drawn.length = 0;
});
afterEach(() => {
  vi.doUnmock('@/config/features');
  vi.doUnmock('@/export/pptx/writer');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  stopLayout();
});

/** The Export tab of a poster in the look Day, while a request for its drawings ends like this. */
async function openExportTab(load: Load, has: Partial<Account>, changes: Partial<PosterDoc> = {}) {
  vi.doMock('../../parts', load);
  const editor = await import('./powerPointEditor');
  return { ...editor, ...(await editor.openExportTab(has, changes, false)) };
}

const WHAT_GLOW_UP_BECOMES = /Glow up becomes shapes you can move, recolor or delete/;

describe('the drawings of a Glow up', () => {
  it('are still on their way: the export waits for them, and the file has the look', async () => {
    const { load, letArrive } = slow();
    const { servers, files, powerPoint, pressPowerPoint, slideIn, pieceNames, PIECES } = await openExportTab(load, { credits: 3 });
    expect(screen.getByText(WHAT_GLOW_UP_BECOMES)).toBeTruthy();
    await pressPowerPoint();
    await waitFor(() => expect(powerPoint().textContent).toContain('Building slides…'));
    expect(servers.countOf('consume-credit')).toBe(0);
    letArrive();
    expect(pieceNames(await slideIn(files))).toEqual(PIECES);
    expect(servers.countOf('consume-credit')).toBe(1);
  });

  it('do not arrive: the person reads that something went wrong, gets no file and keeps the credit', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { servers, files, pressPowerPoint, slideIn, pieceNames, PIECES } = await openExportTab(getLost, { credits: 3 });
    await pressPowerPoint();
    expect((await screen.findByRole('alert')).textContent).toMatch(/^Something went wrong/);
    expect(errors).toHaveBeenCalledWith('[export:pptx]', expect.anything());
    expect(files).toEqual([]);
    expect([servers.countOf('consume-credit'), servers.account.credits]).toEqual([0, 3]);

    vi.doMock('../../parts', arrive);
    await pressPowerPoint();
    expect(pieceNames(await slideIn(files)), 'the next click asks for them again').toEqual(PIECES);
  });

  it('come after the editor was closed: no file, and the credit stays', async () => {
    const { load, letArrive } = slow();
    const { servers, files, editor, pressPowerPoint } = await openExportTab(load, { credits: 3 });
    await pressPowerPoint();
    editor.unmount();
    letArrive();
    await new Promise((resolve) => setTimeout(resolve, 1000)); // longer than a file takes to build
    expect(files).toEqual([]);
    expect([servers.countOf('consume-credit'), servers.account.credits]).toEqual([0, 3]);
  });

  it('are never asked for while Glow up is switched off, and the file is the one of the plain poster', async () => {
    vi.doMock('@/config/features', async (original) => ({ ...(await original<typeof import('@/config/features')>()), GLOW_UP_ENABLED: false }));
    const load = vi.fn(arrive);
    const { files, pressPowerPoint, slideIn } = await openExportTab(load, { hasTerm: true });
    expect(screen.queryByText(WHAT_GLOW_UP_BECOMES), 'the tab does not speak of it').toBeNull();
    await pressPowerPoint();
    const slide = await slideIn(files);
    expect(piecesOf(slide)).toEqual([]);
    expect(letterColor(saying(slide, 'Effects of'), 'Effects of Sample Treatment'), 'the poster’s own color').toBe('1A1A26');
    expect(settings(saying(slide, 'Our own words'), 'a:spcPct', 'val'), 'lines 1.4 times the letters apart, as on the sheet').toEqual(['116700']);
    expect(load).not.toHaveBeenCalled();
  });
});

describe('while the export waits for them', () => {
  it('a look at another tab changes nothing: one file, one credit, and its notes are there on the way back', async () => {
    const { load, letArrive } = slow();
    const { servers, files, powerPoint, pressPowerPoint, slideIn } = await openExportTab(load, { credits: 3 });
    const { openTab } = await import('@/poster/__tests__/editorKit');
    await pressPowerPoint();
    openTab(/^layout$/i);
    expect(powerPoint()).toBeNull();
    openTab(/^export$/i);
    expect(powerPoint().disabled).toBe(true);
    fireEvent.click(powerPoint());
    openTab(/^layout$/i);
    letArrive();
    await slideIn(files);
    openTab(/^export$/i);
    expect(await screen.findByText(/^Fonts are referenced by name/)).toBeTruthy();
    openTab(/^layout$/i);
    openTab(/^export$/i);
    expect(screen.queryByText(/^Fonts are referenced by name/), 'read once, and gone the next time').toBeNull();
    expect(files).toHaveLength(1);
    expect([servers.countOf('consume-credit'), servers.account.credits]).toEqual([1, 2]);
  });

  it('a heading that moves and gets other words is in the file as it is on the sheet then, with its line', async () => {
    const { load, letArrive } = slow();
    const { files, pressPowerPoint, slideIn } = await openExportTab(load, { hasTerm: true });
    const { usePosterStore } = await import('@/stores/posterStore');
    await pressPowerPoint();
    act(() => usePosterStore.getState().updateBlock('h1', { y: 130, content: 'Methods we liked' }));
    letArrive();
    const slide = await slideIn(files);
    expect(slide.some(({ words }) => words.includes('Methods we used'))).toBe(false);
    const [, top, , height] = saying(slide, 'Methods we liked').place;
    expect(top).toBe(inches(13));
    const line = piecesOf(slide).find(({ name }) => name === 'Glow up: Heading lines')!;
    expect(line.place[1]).toBeGreaterThan(top);
    expect(line.place[1]).toBeLessThan(top + height + inches(0.5));
  });
});

describe('another poster that is opened while the export waits', () => {
  const chart = { id: 'c1', type: 'chart', x: 250, y: 230, w: 210, h: 90, content: '', chartSpec: { form: 'bar' } } as unknown as Block;
  const NOTHING_EXPORTED = /^The poster was closed before its file was ready, so nothing was exported\.$/;
  /** The notes about a file, a failure, and a button that is busy. */
  const wordsAboutAnExport = () => [
    ...screen.queryAllByText(/^Fonts are referenced by name|nothing was exported|^Something went wrong|Building slides/),
  ].map(({ textContent }) => textContent);

  /**
   * PowerPoint is clicked on one poster, and by the time the file can be written (`letArrive`) another one is open. It
   * is a copy of the first with another title. `comeBack` closes it and opens the Export tab of the first one again.
   */
  async function openAnotherOne(changes: Partial<PosterDoc>, writer: Load = arrive) {
    const { load, letArrive } = slow(writer);
    vi.doMock('@/export/pptx/writer', load);
    const { makeDoc, nextTask, openTab, renderEditor } = await import('@/poster/__tests__/editorKit');
    const blocks = changes.blocks ?? makeDoc().blocks;
    const tab = await openExportTab(arrive, { credits: 3 }, { ...changes, blocks });
    const isDrawn = () => waitFor(() => expect(document.querySelectorAll('[data-block-type="chart"] svg[viewBox]')).toHaveLength(blocks.length - 4));
    await isDrawn();
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { names.push(this.download); });
    await tab.pressPowerPoint();
    tab.editor.unmount();
    const { usePosterStore } = await import('@/stores/posterStore');
    const second = { ...makeDoc(), ...changes, blocks: blocks.map((block) => (block.id === 't1' ? { ...block, content: 'Quite another poster' } : block)) };
    const { posterId, doc: first, posterTitle } = usePosterStore.getState();
    act(() => usePosterStore.getState().setPoster('fixture-2', second, 'Second poster'));
    const otherEditor = renderEditor();
    await isDrawn();
    await waitFor(() => expect(tab.servers.waiting()).toBe(0));
    await nextTask();
    openTab(/^export$/i);
    const comeBack = () => {
      otherEditor.unmount();
      act(() => usePosterStore.getState().setPoster(posterId!, first!, posterTitle));
      renderEditor();
      openTab(/^export$/i);
    };
    expect([tab.powerPoint().disabled, wordsAboutAnExport()], 'the Export tab of the other poster').toEqual([false, []]);
    return { ...tab, names, comeBack, letArrive };
  }

  it.each<[string, Partial<PosterDoc>]>([
    ['a dressed poster', {}],
    ['a plain poster with a chart', { look: undefined, blocks: [] }],
  ])('has nothing to do with it: %s has to be copied from its sheet, so there is no file, and the credit stays', async (_which, changes) => {
    const { makeDoc } = await import('@/poster/__tests__/editorKit');
    const { servers, files, comeBack, letArrive } = await openAnotherOne('blocks' in changes ? { ...changes, blocks: [...makeDoc().blocks, chart] } : changes);
    letArrive();
    await new Promise((resolve) => setTimeout(resolve, 1000)); // longer than a file takes to build
    expect(wordsAboutAnExport(), 'on the other poster').toEqual([]);
    comeBack();
    expect(await screen.findByText(NOTHING_EXPORTED)).toBeTruthy();
    expect(files).toEqual([]);
    expect([servers.countOf('consume-credit'), servers.account.credits]).toEqual([0, 3]);
  });

  it('does not get into the file of a plain poster, which comes as it was clicked, and the notes about it wait on its own Export tab', async () => {
    const { servers, files, names, slideIn, comeBack, letArrive } = await openAnotherOne({ look: undefined });
    letArrive();
    const slide = await slideIn(files);
    expect(saying(slide, 'Effects of Sample Treatment')).toBeTruthy();
    expect(saying(slide, 'Methods we used').place[3], 'as tall as its own sheet drew it, on a block of 3 inches').toBe(inches(1.2));
    expect(slide.some(({ element }) => element.textContent?.includes('Quite another poster'))).toBe(false);
    expect(names).toEqual(['Lab_meeting_draft_v3.pptx']);
    expect(servers.countOf('consume-credit')).toBe(1);
    expect(wordsAboutAnExport(), 'on the other poster').toEqual([]);
    comeBack();
    expect(await screen.findByText(/^Fonts are referenced by name/)).toBeTruthy();
  });

  it('can be saved itself meanwhile: a file and a credit for each', async () => {
    const { servers, files, names, powerPoint, pressPowerPoint, letArrive } = await openAnotherOne({ look: undefined });
    await pressPowerPoint();
    expect(powerPoint().disabled).toBe(true);
    letArrive();
    await waitFor(() => expect(files).toHaveLength(2));
    expect([...names].sort()).toEqual(['Lab_meeting_draft_v3.pptx', 'Second_poster.pptx']);
    expect([servers.countOf('consume-credit'), servers.account.credits]).toEqual([2, 1]);
  });

  it('hears nothing of a failure either', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { files, comeBack, letArrive } = await openAnotherOne({ look: undefined }, getLost);
    letArrive();
    await waitFor(() => expect(errors).toHaveBeenCalledWith('[export:pptx]', expect.anything()));
    expect(wordsAboutAnExport(), 'on the other poster').toEqual([]);
    comeBack();
    expect((await screen.findByRole('alert')).textContent).toMatch(/^Something went wrong/);
    expect(files).toEqual([]);
  });
});

describe('the picture of a chart in the file has the look’s color', () => {
  const chart = { id: 'c1', type: 'chart', x: 250, y: 230, w: 210, h: 90, content: '', chartSpec: { form: 'bar' } } as unknown as Block;
  const PLAIN = '#7c6aed';

  /** The Export tab of a poster with a chart that the sheet has drawn. */
  async function openWithChart(load: Load) {
    const { makeDoc } = await import('@/poster/__tests__/editorKit');
    const tab = await openExportTab(load, { hasTerm: true }, { blocks: [...makeDoc().blocks, chart] });
    const colorOnSheet = () => tab.sheet().querySelector('[data-block-type="chart"] svg[viewBox]')?.getAttribute('fill');
    await waitFor(() => expect(colorOnSheet()).toBeTruthy());
    return { ...tab, colorOnSheet };
  }
  const colorInFile = async ({ files, slideIn }: Awaited<ReturnType<typeof openWithChart>>) => {
    expect((await slideIn(files)).filter(({ element }) => element.nodeName === 'p:pic')).toHaveLength(1);
    expect(drawn).toHaveLength(1);
    return /<svg[^>]* fill="([^"]*)"/.exec(drawn[0]!)![1];
  };

  it('when the sheet shows it in that color', async () => {
    const tab = await openWithChart(arrive);
    await waitFor(() => expect(tab.colorOnSheet()).not.toBe(PLAIN));
    await tab.pressPowerPoint();
    expect(await colorInFile(tab)).toBe(tab.colorOnSheet());
  });

  // The picture is a copy of the sheet's chart, which has to wear the look first.
  it('when the drawings arrive after the click', async () => {
    const { load, letArrive } = slow();
    const tab = await openWithChart(load);
    // Everything else that the file needs is here, so that nothing gives the chart time to draw again.
    await Promise.all([import('@/export/pptx/writer'), import('@/export/posterContent')]);
    await tab.pressPowerPoint();
    letArrive();
    expect(await colorInFile(tab)).not.toBe(PLAIN);
  });

  it('when the drawings were lost at first and the click gets them, for the sheet too', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const tab = await openWithChart(getLost);
    vi.doMock('../../parts', arrive);
    await tab.pressPowerPoint();
    expect(await colorInFile(tab)).not.toBe(PLAIN);

    const { usePosterStore } = await import('@/stores/posterStore');
    const place = () => tab.sheet().querySelector('[data-piece="headingIcons"]')?.closest('[data-postr-look]')?.innerHTML;
    const before = place();
    act(() => usePosterStore.getState().updateBlock('h1', { y: 105 }));
    await waitFor(() => expect(place(), 'the look follows a heading that moves').not.toBe(before));
  });
});
