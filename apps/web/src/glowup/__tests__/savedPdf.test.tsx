/**
 * Save PDF on a dressed poster, from the button in the top bar to the document
 * the print window is written: with the look and without Postr's marks once it
 * is paid for, and otherwise the very PDF the plain poster gives. The servers
 * are played by save/__tests__/fakeServers.ts, the layout by playedLayout.ts.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, configure, fireEvent, screen, waitFor } from '@testing-library/react';
import type { Block, Palette, PosterDoc } from '@postr/shared';

vi.mock('@/lib/supabase', () => import('../save/__tests__/fakeSupabase'));
vi.mock('@/data/posters', async (orig) => ({ ...(await orig<typeof import('@/data/posters')>()), upsertPoster: vi.fn(async () => ({})) }));
vi.mock('@/data/thumbnails', () => ({ captureThumbnail: vi.fn(async () => null) }));
/** A chart that shows the color it was drawn with. */
vi.mock('@/charts/renderChart', async (orig) => ({
  ...(await orig<typeof import('@/charts/renderChart')>()),
  renderChartLaidOut: async (_spec: unknown, { palette }: { palette: Palette }) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 200 100');
    svg.setAttribute('fill', palette.accent);
    return { svg, minHeightPx: 0 };
  },
}));

import { NoopResizeObserver, load, makeDoc, nextTask, renderEditor } from '@/poster/__tests__/editorKit';
import { usePosterStore } from '@/stores/posterStore';
import { loadParts } from '../loadParts';
import { newLook } from '../look';
import { startServers } from '../save/__tests__/fakeServers';
import type { FakeServers } from '../save/__tests__/fakeServers';
import { playLayout } from './playedLayout';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });
configure({ asyncUtilTimeout: 10_000 });

const chart = { id: 'c1', type: 'chart', x: 250, y: 230, w: 210, h: 90, content: '', chartSpec: { form: 'bar' } } as unknown as Block;

function poster(isDressed: boolean): PosterDoc {
  const made = makeDoc();
  const blocks = made.blocks.map((block) => (block.type === 'title' ? { ...block, content: 'Cats and keyboards' } : block));
  const references = { ...made.blocks[2]!, id: 'refs', type: 'references', x: 20, y: 240 } as Block;
  return {
    ...made,
    blocks: [...blocks, references, chart],
    references: [{ id: 'r1', authors: ['Smith, J.'], year: '2024', title: 'Naps', journal: 'Rest' }] as PosterDoc['references'],
    ...(isDressed ? { look: newLook('day', 'cats') } : {}),
  };
}

const sheet = () => document.querySelector<HTMLElement>('#poster-canvas')!;
const chartColor = (root: ParentNode) => root.querySelector('[data-block-type="chart"] svg[viewBox]')?.getAttribute('fill');

/** The window that Save PDF opens. A new document starts with `open()`; what counts is the last one. */
function catchPrint() {
  let written = '';
  const popup = { closed: false, focus: () => {}, close: () => void (popup.closed = true), document: { open: () => void (written = ''), write: (html: string) => void (written += html), close: () => {} } };
  const opened = vi.fn(() => popup);
  vi.stubGlobal('open', opened);
  const page = () => new DOMParser().parseFromString(written, 'text/html');
  return { opened, page, root: () => page().querySelector('#poster-print-root') };
}

async function openPoster(isDressed: boolean, has: Parameters<typeof startServers>[0] = {}): Promise<FakeServers> {
  const servers = startServers(has);
  load(poster(isDressed), { seedAcknowledgement: true });
  renderEditor();
  await nextTask();
  await waitFor(() => expect(chartColor(sheet())).toBeTruthy());
  if (isDressed) {
    await waitFor(() => expect(sheet().querySelector('[data-postr-look] [data-piece]')).not.toBeNull());
    await waitFor(() => expect(chartColor(sheet())).not.toBe(usePosterStore.getState().doc!.palette.accent));
  }
  return servers;
}

/** The HTML with each element's styles in the order of their names: a color that was changed and changed back moves to the end. */
function markupOf(root: Element): string {
  for (const element of root.querySelectorAll('[style]')) {
    element.setAttribute('style', element.getAttribute('style')!.split(/;\s*/).filter(Boolean).sort().join('; '));
  }
  return root.innerHTML;
}

const pressSavePdf = () => fireEvent.click(document.querySelector('[data-postr-topbar-print]')!);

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
});

/** The Save PDF of a plain poster, which everything else is compared with. */
async function plainPdf(): Promise<Element> {
  await openPoster(false);
  const print = catchPrint();
  pressSavePdf();
  return print.root()!;
}

describe('Save PDF of a dressed poster', () => {
  it('with a term: the look is on it, and none of Postr’s marks', async () => {
    const servers = await openPoster(true, { hasTerm: true });
    await waitFor(() => expect(servers.countOf('glow_up_unlocks')).toBe(1));
    await nextTask();
    const print = catchPrint();
    pressSavePdf();
    expect(print.opened, 'in the click itself, or the browser refuses the window').toHaveBeenCalledTimes(1);
    const root = print.root()!;
    expect([...root.querySelectorAll('[data-postr-look] [data-piece]')].map((group) => group.getAttribute('data-piece'))).toContain('drawing');
    expect(chartColor(root)).toBe(chartColor(sheet()));
    expect(root.querySelector('[data-block-id="__postr_ack_mark__"]')).toBeNull();
    expect(root.querySelector('[data-postr-ack-reference]')).toBeNull();
    expect(root.querySelector('[class^="postr-attribution"]')).toBeNull();
    expect(root.textContent).toContain('Naps');
  });

  it('with a term: the poster in the editor keeps Postr’s logo and its look', async () => {
    const servers = await openPoster(true, { hasTerm: true });
    await waitFor(() => expect(servers.countOf('glow_up_unlocks')).toBe(1));
    await nextTask();
    catchPrint();
    const before = sheet().innerHTML;
    pressSavePdf();
    expect(sheet().innerHTML).toBe(before);
    expect(before).toContain('data-block-id="__postr_ack_mark__"');
  });

  it('with a term: right after the last letter of a title, the drawing beside it is already its own', async () => {
    const servers = await openPoster(true, { hasTerm: true });
    await waitFor(() => expect(servers.countOf('glow_up_unlocks')).toBe(1));
    await nextTask();
    const drawing = (page: ParentNode) => page.querySelector('[data-piece="drawing"]')!.innerHTML;
    const cat = drawing(sheet());
    const print = catchPrint();
    act(() => usePosterStore.getState().updateBlock('t1', { content: 'A comet seen twice' }));
    pressSavePdf();
    const printed = drawing(print.root()!);
    expect(printed).not.toBe(cat);
    await waitFor(() => expect(drawing(sheet()), 'what the editor shows once the title rests').toBe(printed));
  });

  it('for free: the same PDF as the plain poster gives, and the look stays in the editor', async () => {
    const plain = markupOf(await plainPdf());
    document.body.innerHTML = '';
    await openPoster(true);
    const print = catchPrint();
    pressSavePdf();
    fireEvent.click(await screen.findByRole('button', { name: /^Save the plain PDF/ }));
    expect(print.opened).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(print.root()).not.toBeNull());
    expect(markupOf(print.root()!)).toBe(plain);
    expect(sheet().querySelector('[data-postr-look] [data-piece]')).not.toBeNull();
    expect(chartColor(sheet())).not.toBe(chartColor(print.root()!));
  });
});
