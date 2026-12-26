/**
 * Glow up in the editor, from its tab in the sidebar: what the first click
 * puts on a poster, what stays as it was, and how a look follows the title.
 * jsdom has no layout, so playedLayout.ts plays one.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, configure, fireEvent, screen, waitFor } from '@testing-library/react';
import type { PosterDoc, PosterLook } from '@postr/shared';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: vi.fn(async () => ({ data: { user: { id: 'u1' } } })),
      getSession: vi.fn(async () => ({ data: { session: null } })),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
    },
    from: () => ({
      select: () => ({
        eq: () => ({ order: () => Promise.resolve({ data: [], error: null }), maybeSingle: () => Promise.resolve({ data: null, error: null }) }),
      }),
    }),
    storage: { from: () => ({ createSignedUrl: async () => ({ data: null }) }) },
  },
}));
vi.mock('@/data/posters', async (orig) => ({ ...(await orig<typeof import('@/data/posters')>()), upsertPoster: vi.fn(async () => ({})) }));
vi.mock('@/data/thumbnails', () => ({ captureThumbnail: vi.fn(async () => null) }));

import { upsertPoster } from '@/data/posters';
import { usePosterStore } from '@/stores/posterStore';
import { NoopResizeObserver, doc, findButton, load, makeDoc, nextTask, openTab, renderEditor } from '@/poster/__tests__/editorKit';
import { useGlowUpStore } from '../glowUpStore';
import { loadParts } from '../loadParts';
import { newLook } from '../look';
import { playLayout } from './playedLayout';

function poster(title: string, look?: PosterLook): PosterDoc {
  const made = makeDoc();
  return { ...made, blocks: made.blocks.map((block) => (block.type === 'title' ? { ...block, content: title } : block)), ...(look ? { look } : {}) };
}

/** Without the number of issues beside one of them. */
const tabNames = () => [...document.querySelectorAll('[data-postr-tab]')].map((each) => each.firstChild?.textContent);
const sheet = () => document.querySelector<HTMLElement>('#poster-canvas')!;
const layer = () => sheet().querySelector('[data-postr-look]');
const pieces = () => [...new Set([...(layer()?.querySelectorAll('[data-piece]') ?? [])].map((group) => group.getAttribute('data-piece')))];
const panel = () => document.querySelector('#postr-glow-up-panel');
/** The strongest layer of the light behind these words: how far it reaches, times how much of its color it has. 0 without light. */
const lightOf = ({ style }: HTMLElement) =>
  Math.max(0, ...[...style.textShadow.matchAll(/([\d.]+)px rgba\([^)]*,\s*([\d.]+)\)/g)].map(([, reach, share]) => Number(reach) * Number(share)));
const drawingOnSheet = () => layer()?.querySelector('[data-piece="drawing"]')?.innerHTML;

async function open(opened: PosterDoc) {
  load(opened);
  renderEditor();
  await nextTask();
}

/** Found by its words and not by its role: while a test holds the clock, the editor's entrance has not shown the sidebar yet. */
async function openGlowUp() {
  openTab(/^glow up$/);
  await waitFor(() => expect(panel()).not.toBeNull());
}

async function glowUp() {
  await openGlowUp();
  fireEvent.click(findButton('Glow up my poster')!);
  await waitFor(() => expect(layer()).not.toBeNull());
}

/** As the title's editor stores typed words. */
const retitle = (title: string) => act(() => usePosterStore.getState().updateBlock('t1', { content: title }));

// Each test draws the whole editor, and the drawings are a large file: slow on a busy computer.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });
configure({ asyncUtilTimeout: 10_000 });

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

describe('the Glow up tab', () => {
  it('stands right above Export, and its words alone glow, in front or not', async () => {
    await open(poster('Cats and keyboards'));
    expect(tabNames()).toEqual(['layout', 'style', 'authors', 'insert', 'edit block', 'references', 'figure', 'issues', 'versions', 'glow up', 'export']);
    const glowing = () => [...document.querySelectorAll<HTMLElement>('[data-postr-tab]')].filter((each) => lightOf(each) > 0).map((each) => each.textContent);
    expect(glowing()).toEqual(['glow up']);
    await openGlowUp();
    expect(glowing()).toEqual(['glow up']);
  });

  it('has the same light over its panel, which stands still and is not cut off', async () => {
    await open(poster('Cats and keyboards'));
    await openGlowUp();
    const name = [...document.querySelectorAll<HTMLElement>('[data-postr-tab]')].find((each) => each.textContent === 'glow up')!;
    const title = [...panel()!.querySelectorAll<HTMLElement>('h2')].find((each) => each.textContent === 'Glow up')!;
    expect(lightOf(name)).toBeGreaterThan(5);
    expect(title.style.textShadow).toBe(name.style.textShadow);
    for (const { className, style } of [name, title]) expect([className, style.animation, style.animationName]).toEqual(['', '', '']);
    expect(name.style.overflow, 'the other tabs cut off what reaches over their edge').toBe('visible');
  });

  it('opens its panel and changes nothing on the poster', async () => {
    await open(poster('Cats and keyboards'));
    const before = doc();
    await openGlowUp();
    expect(doc()).toBe(before);
    expect(layer()).toBeNull();
  });

  it('gives way to another tab and comes back with the look the poster wears', async () => {
    await open(poster('Cats and keyboards'));
    await glowUp();
    const worn = doc().look;
    openTab(/^style$/);
    expect(panel()).toBeNull();
    expect(useGlowUpStore.getState().shown).toBe(false);
    await openGlowUp();
    expect(doc().look).toBe(worn);
    expect(findButton('Glow up my poster')).toBeUndefined();
  });
});

describe('the first click on Glow up', () => {
  it('dresses a poster about cats in Day with a cat', async () => {
    await open(poster('Cats and keyboards'));
    await glowUp();
    expect(doc().look).toMatchObject({ id: 'day', topic: 'cats', topicFromTitle: true });
    expect(pieces()).toEqual(['banner', 'scenery', 'drawing', 'headingLines', 'headingIcons', 'bottomBorder']);
  });

  it('is one step to undo, and leaves nothing behind', async () => {
    await open(poster('Cats and keyboards'));
    const before = doc();
    await glowUp();
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(layer()).toBeNull());
    expect(doc()).toEqual(before);
    expect(doc()).not.toHaveProperty('look');
  });

  it('without a title takes "Any topic" and leaves the header alone', async () => {
    const empty = poster('');
    await open({ ...empty, blocks: empty.blocks.filter((block) => block.type !== 'authors') });
    await glowUp();
    expect(doc().look).toMatchObject({ id: 'day', topic: 'any' });
    expect(pieces()).toEqual(['headingLines', 'headingIcons', 'bottomBorder']);
  });

  it('takes Quiet for a grave title', async () => {
    await open(poster('Living with cancer'));
    await glowUp();
    expect(doc().look).toMatchObject({ id: 'quiet' });
    expect(pieces()).toEqual(['banner', 'headingLines']);
  });

  it.each([
    ['two spaces, as the title stores them', 'Living with heart&nbsp; failure'],
    ['a new line', 'Living with heart<br>failure'],
    ['a new line, as another browser stores it', '<div>Living with heart</div><div>failure</div>'],
    ['a word in bold', 'Living with <b>heart</b> failure'],
  ])('reads a phrase across %s', async (_how, title) => {
    await open(poster(title));
    await glowUp();
    expect(doc().look).toMatchObject({ id: 'quiet', topic: 'health' });
  });

  it('moves and rewrites nothing on the sheet', async () => {
    await open(poster('Cats and keyboards'));
    const frames = () =>
      [...sheet().querySelectorAll<HTMLElement>(':scope > [data-block-id]')].map(({ dataset, style, textContent }) => [
        dataset.blockId, style.left, style.top, style.width, style.height, textContent,
      ]);
    const before = frames();
    const { look: _none, ...content } = doc();
    await glowUp();
    expect(frames()).toEqual(before);
    expect(doc()).toMatchObject(content);
    expect(sheet().firstElementChild, 'the look lies under every block').toBe(layer());
  });
});

describe('a picked piece', () => {
  const shapeOf = (piece: string) => document.querySelector(`.postr-glow-shape[data-piece="${piece}"]`);
  const words = { types: ['text/plain'], files: [], items: [], getData: (type: string) => (type === 'text/plain' ? 'Cats sit on warm keyboards.' : '') };

  it.each([
    // ⌘A on a Mac, Ctrl+A elsewhere: the other of the two does nothing.
    ['Select all', () => [{ metaKey: true }, { ctrlKey: true }].forEach((command) => fireEvent.keyDown(document.body, { key: 'a', code: 'KeyA', ...command }))],
    ['a paste', () => fireEvent.paste(document.body, { clipboardData: words })],
  ])('is let go when %s picks blocks, and Delete is about the blocks', async (_how, pickBlocks) => {
    await open(poster('Cats and keyboards', newLook('day', 'cats', true)));
    await waitFor(() => expect(layer()).not.toBeNull());
    await openGlowUp();
    await waitFor(() => expect(shapeOf('drawing')).not.toBeNull());
    fireEvent.click(shapeOf('drawing')!);
    expect(useGlowUpStore.getState().selected).toBe('drawing');

    pickBlocks();
    await waitFor(() => expect(sheet().querySelector('[data-postr-selected]')).not.toBeNull());
    expect(useGlowUpStore.getState().selected).toBeNull();
    const blocksBefore = doc().blocks.length;
    fireEvent.keyDown(document.body, { key: 'Delete' });
    expect(doc().blocks.length).toBeLessThan(blocksBefore);
    expect(doc().look!.off, 'the drawing is still on').toEqual([]);
  });
});

describe('a poster from before Glow up', () => {
  it('has no layer, keeps its colors and loads no drawings', async () => {
    await open(poster('Cats and keyboards'));
    await nextTask();
    expect(layer()).toBeNull();
    expect(useGlowUpStore.getState()).toMatchObject({ drawn: null, colors: undefined, measured: null });
  });
});

describe('a poster that was saved with a look', () => {
  it('wears it when it opens, and changes nothing in the document', async () => {
    const saved = poster('Cats and keyboards', newLook('night', 'ocean', false));
    await open(saved);
    await waitFor(() => expect(pieces()).toContain('drawing'));
    expect(doc().look).toBe(saved.look);
    expect(panel()).toBeNull();
  });

  it('with a broken look is still drawn, with the defaults', async () => {
    const markup = '"/><script></script><path d="';
    const broken = { id: 'sparkly', topic: 'unicorns', topicFromTitle: false, off: 'banner', bannerColors: { day: markup }, pieceColors: { drawing: markup } };
    await open(poster('Cats and keyboards', broken as unknown as PosterLook));
    await waitFor(() => expect(pieces()).toEqual(['banner', 'scenery', 'drawing', 'headingLines', 'headingIcons', 'bottomBorder']));
    expect(layer()!.outerHTML).not.toContain('<script');
  });
});

describe('when the title changes', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  it('the topic follows once the person rests, and undo takes back the words', async () => {
    await open(poster('Cats and keyboards'));
    await glowUp();
    const [cat, look] = [drawingOnSheet(), doc().look];
    retitle('A comet seen twice');
    act(() => void vi.advanceTimersByTime(500));
    expect(drawingOnSheet(), 'still typing').toBe(cat);
    act(() => void vi.advanceTimersByTime(500));
    expect(drawingOnSheet()).not.toBe(cat);
    expect(useGlowUpStore.getState().titleTopic).toBe('space');
    expect(doc().look, 'the topic is worked out, so the document gets no step of its own').toBe(look);
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(doc().blocks.find((block) => block.type === 'title')!.content).toBe('Cats and keyboards');
    expect(doc().look).toBe(look);
  });

  it('the drawings of the new topic come from the places in the lists that somebody chose', async () => {
    const fourth = { versions: { drawing: 3 } };
    await open(poster('A comet seen twice', { ...newLook('day', 'space'), ...fourth }));
    await waitFor(() => expect(drawingOnSheet()).toBeTruthy());
    const rover = drawingOnSheet();
    cleanup();
    await open(poster('Cats and keyboards', { ...newLook('day', 'cats'), ...fourth }));
    await waitFor(() => expect(drawingOnSheet()).toBeTruthy());
    expect(drawingOnSheet()).not.toBe(rover);
    retitle('A comet seen twice');
    act(() => void vi.advanceTimersByTime(1000));
    expect(drawingOnSheet()).toBe(rover);
  });

  it('has its new drawing when it is saved, because the dashboard’s small picture is taken right after', async () => {
    await open(poster('Cats and keyboards'));
    await glowUp();
    await act(async () => void (await vi.advanceTimersByTimeAsync(3000)));
    const cat = drawingOnSheet();
    const whenSaved: (string | undefined)[] = [];
    vi.mocked(upsertPoster).mockImplementation(async () => {
      whenSaved.push(drawingOnSheet());
      return {} as never;
    });
    retitle('A comet seen twice');
    await act(async () => void (await vi.advanceTimersByTimeAsync(3000)));
    expect(whenSaved).toEqual([drawingOnSheet()]);
    expect(drawingOnSheet()).not.toBe(cat);
  });

  it('a topic that a person chose stays', async () => {
    await open(poster('Cats and keyboards', newLook('day', 'ocean', false)));
    await waitFor(() => expect(drawingOnSheet()).toBeTruthy());
    const fish = drawingOnSheet();
    retitle('A comet seen twice');
    act(() => void vi.advanceTimersByTime(1000));
    expect(drawingOnSheet()).toBe(fish);
  });
});
