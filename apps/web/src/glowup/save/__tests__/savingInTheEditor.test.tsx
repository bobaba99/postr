/**
 * Saving with Glow up in the whole editor: every way to print asks the same
 * question, and each answer puts the right poster into the print window.
 * jsdom has no layout, so playedLayout.ts plays one.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router';
import { act, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

vi.hoisted(() => vi.stubEnv('VITE_API_BASE_URL', 'https://api.postr.test'));
vi.mock('@/lib/supabase', () => import('./fakeSupabase'));
vi.mock('@/data/posters', async (original) => ({ ...(await original<typeof import('@/data/posters')>()), upsertPoster: vi.fn(async () => ({})) }));
vi.mock('@/data/thumbnails', () => ({ captureThumbnail: vi.fn(async () => null) }));
// A PowerPoint export is here for the credit it takes. What it writes has tests of its own.
vi.mock('@/export/pptx/writer', () => ({ exportPosterPptx: async () => ({ bytes: new Uint8Array([1]), note: null, warnings: [] }) }));
// A save uses the drawings; the panel and the frames around the pieces are not part of it.
vi.mock('../../panel/GlowUpPanel', () => ({ GlowUpPanel: () => null }));
vi.mock('../../editing/LookEditing', () => ({ LookEditing: () => null }));

import { PosterEditor } from '@/poster/PosterEditor';
import { NoopResizeObserver, doc, load, makeDoc, nextTask, openTab, renderEditor } from '@/poster/__tests__/editorKit';
import { usePosterStore } from '@/stores/posterStore';
import { playLayout } from '../../__tests__/playedLayout';
import { loadParts } from '../../loadParts';
import { newLook } from '../../look';
import { startServers } from './fakeServers';
import type { Account } from './fakeServers';

// Each test draws the whole editor, and the drawings are a large file: slow on a busy computer.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });
configure({ asyncUtilTimeout: 30_000 });

interface PrintWindow {
  html: string;
  isClosed: boolean;
}

/** Plays `window.open`: what each print window was written last, and whether it was closed. */
function playPrintWindows(): PrintWindow[] {
  const windows: PrintWindow[] = [];
  vi.stubGlobal('open', () => {
    const opened: PrintWindow = { html: '', isClosed: false };
    windows.push(opened);
    let written = '';
    const document = { open: () => (written = ''), write: (html: string) => (opened.html = written += html), close: () => (written = '') };
    const close = () => (opened.isClosed = true);
    return { document, close, get closed() { return opened.isClosed; }, focus: vi.fn(), print: vi.fn(), addEventListener: vi.fn() };
  });
  return windows;
}

const sheet = () => document.querySelector<HTMLElement>('#poster-canvas')!;
const look = (page: ParentNode) => page.querySelector('[data-postr-look] [data-piece="drawing"]');
const written = ({ html }: PrintWindow) => new DOMParser().parseFromString(html, 'text/html');
const saveWindow = () => screen.queryByRole('dialog', { name: 'Save this poster' });
const click = (name: string | RegExp) => fireEvent.click(within(saveWindow()!).getByRole('button', { name }));

const topBar = async () => void fireEvent.click(document.querySelector('[data-postr-topbar-print]')!);
const exportTab = async () => {
  openTab(/^export$/i);
  fireEvent.click(await screen.findByRole('button', { name: '⎙ Save PDF' }));
};
const shortcut = async () => void fireEvent.keyDown(document.body, { key: 'p', code: 'KeyP', ctrlKey: true });
const preview = async () => {
  openTab(/^export$/i);
  fireEvent.click(await screen.findByRole('button', { name: /Preview poster/ }));
  fireEvent.click(await screen.findByRole('button', { name: 'Print / Save PDF' }));
};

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

/** The editor with a poster about cats, dressed or plain, of somebody who has this. */
async function openPoster(has: Partial<Account>, isDressed = true) {
  const servers = startServers(has);
  const windows = playPrintWindows();
  load({ ...makeDoc(), ...(isDressed ? { look: newLook('day', 'cats') } : {}) });
  renderEditor();
  if (isDressed) await waitFor(() => expect(look(sheet())).not.toBeNull());
  await waitFor(() => expect(servers.waiting()).toBe(0));
  await nextTask();
  return { servers, windows };
}

describe('File > Print in the menu of the browser', () => {
  /** What the sheet shows while the browser prints the page. */
  const lookOnPaper = () => {
    fireEvent(window, new Event('beforeprint'));
    const printed = look(sheet());
    fireEvent(window, new Event('afterprint'));
    return printed;
  };

  it('prints the plain poster while nobody has paid, and the look is back afterwards', async () => {
    await openPoster({ credits: 3 });
    expect(lookOnPaper()).toBeNull();
    expect(look(sheet())).not.toBeNull();
  });

  it.each([
    ['a running term', { hasTerm: true }],
    ['an unlocked poster', { isUnlocked: true }],
  ])('prints the look with %s', async (_paid, has) => {
    await openPoster(has);
    expect(lookOnPaper()).not.toBeNull();
  });

  it('the look comes back also when the answer that a term runs arrives while the browser prints', async () => {
    const { servers } = await openPoster({});
    servers.account.hasTerm = true;
    const arrive = servers.hold('users');
    await topBar();
    fireEvent(window, new Event('beforeprint'));
    expect(look(sheet())).toBeNull();
    arrive();
    await waitFor(() => expect(look(sheet())).not.toBeNull());
  });
});

describe('a dressed poster that is not paid for', () => {
  it.each([
    ['the top bar', topBar],
    ['the Export tab', exportTab],
    ['Ctrl+P', shortcut],
    ['Preview', preview],
  ])('opens the save window from %s, and no print window', async (_place, print) => {
    const { windows } = await openPoster({});
    await print();
    await waitFor(() => expect(saveWindow()).not.toBeNull());
    expect(windows).toEqual([]);
  });

  it('saves the plain poster from Preview: the print has no look, and the poster keeps its own', async () => {
    const { windows } = await openPoster({});
    const { look: worn } = doc();
    await preview();
    await waitFor(() => expect(saveWindow()).not.toBeNull());
    click(/Save the plain PDF/);
    await waitFor(() => expect(saveWindow()).toBeNull());
    expect(windows).toHaveLength(1);
    const print = written(windows[0]!);
    expect(print.querySelector('[data-block-id="t1"]')).not.toBeNull();
    expect(print.querySelector('[data-postr-look]')).toBeNull();
    expect(document.querySelector('[data-postr-preview]'), 'printing leaves Preview').toBeNull();
    expect(look(sheet())).not.toBeNull();
    expect(doc().look).toBe(worn);
  });
});

describe('a dressed poster that is paid for', () => {
  it('prints from the top bar with its look', async () => {
    const { windows } = await openPoster({ hasTerm: true });
    await topBar();
    expect(windows).toHaveLength(1);
    expect(look(written(windows[0]!))).not.toBeNull();
    expect(saveWindow()).toBeNull();
  });

  it('is written once the credit is taken, and the print window says so until then', async () => {
    const { servers, windows } = await openPoster({ credits: 3 });
    const answer = servers.hold('glow-up/unlock');
    await topBar();
    fireEvent.click(await screen.findByRole('button', { name: /Use 1 credit and save/ }));
    expect(windows).toHaveLength(1);
    expect(written(windows[0]!).body.textContent).toContain('Preparing your poster…');
    answer();
    await waitFor(() => expect(look(written(windows[0]!))).not.toBeNull());
    expect(windows[0]!.isClosed).toBe(false);
    await waitFor(() => expect(saveWindow()).toBeNull());
  });

  it('is not written when the credit was not taken: the print window closes by itself', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { servers, windows } = await openPoster({ credits: 3 });
    servers.breakDown('glow-up/unlock');
    await topBar();
    fireEvent.click(await screen.findByRole('button', { name: /Use 1 credit and save/ }));
    await waitFor(() => expect(windows[0]!.isClosed).toBe(true));
    expect(look(written(windows[0]!))).toBeNull();
    expect(servers.account.credits).toBe(3);
  });
});

describe('the credits, which PowerPoint and Glow up share', () => {
  const powerPoint = () => document.querySelector<HTMLButtonElement>('[data-postr-export-pptx]')!;
  // jsdom knows no file addresses, and a click on a link to one is a page change it cannot make.
  const files = vi.fn(() => 'blob:made-up');
  beforeEach(() => {
    files.mockClear();
    vi.stubGlobal('URL', class extends URL { static override createObjectURL = files; static override revokeObjectURL = () => {}; });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  it.each([
    [3, /2 export credits left in your pack/, 'You have 2 credits. This poster’s PDF uses 1 and stays unlocked for good.'],
    [1, 'Keep editing in PowerPoint', 'Get the term'],
  ])('of %i, a PowerPoint export takes one from the save window too', async (credits, inExportTab, inSaveWindow) => {
    await openPoster({ credits });
    openTab(/^export$/i);
    await waitFor(() => expect(powerPoint().disabled).toBe(false));
    fireEvent.click(powerPoint());
    await screen.findByText(inExportTab);
    expect(files).toHaveBeenCalledTimes(1);
    await topBar();
    await waitFor(() => expect(saveWindow()).not.toBeNull());
    expect(await within(saveWindow()!).findByText(inSaveWindow)).toBeTruthy();
    expect(within(saveWindow()!).queryByText(new RegExp(`You have ${credits} credit`))).toBeNull();
  });

  it('a save with the last one takes it from the Export tab too: no PowerPoint file leaves without a credit', async () => {
    const { servers } = await openPoster({ credits: 1 });
    await exportTab();
    fireEvent.click(await screen.findByRole('button', { name: /Use 1 credit and save/ }));
    await waitFor(() => expect(saveWindow()).toBeNull());
    expect(servers.account.credits).toBe(0);
    expect(screen.queryByText(/left in your pack/)).toBeNull();
    expect(powerPoint().disabled).toBe(true);
    fireEvent.click(powerPoint());
    await nextTask();
    expect(files).not.toHaveBeenCalled();
  });
});

describe('a dressed poster that somebody only looks at', () => {
  it('prints plain, and offers nothing to buy', async () => {
    startServers({});
    const windows = playPrintWindows();
    load({ ...makeDoc(), look: newLook('day', 'cats') });
    render(
      <MemoryRouter>
        <PosterEditor readOnly />
      </MemoryRouter>,
    );
    await waitFor(() => expect(look(sheet())).not.toBeNull());
    await shortcut();
    expect(windows).toHaveLength(1);
    expect(written(windows[0]!).querySelector('[data-block-id="t1"]')).not.toBeNull();
    expect(look(written(windows[0]!))).toBeNull();
    expect(saveWindow()).toBeNull();
  });
});

describe('a plain poster', () => {
  it('prints in the click, and asks nobody what the person has', async () => {
    const { servers, windows } = await openPoster({}, false);
    await topBar();
    expect(windows).toHaveLength(1);
    expect(written(windows[0]!).querySelector('[data-block-id="t1"]')).not.toBeNull();
    await nextTask();
    expect(saveWindow()).toBeNull();
    expect([servers.countOf('users'), servers.countOf('glow_up_unlocks')]).toEqual([0, 0]);
  });
});

describe('"Glow up preview" beside the save status', () => {
  const label = () => screen.queryByText('Glow up preview');

  it('stays until the poster is paid for', async () => {
    await openPoster({ credits: 1 });
    expect(label()).not.toBeNull();
    await topBar();
    expect(label(), 'while the window reads again').not.toBeNull();
    fireEvent.click(await screen.findByRole('button', { name: /Use 1 credit and save/ }));
    await waitFor(() => expect(label()).toBeNull());
  });

  it.each([
    ['a plain poster', {}, false],
    ['a running term', { hasTerm: true }, true],
    ['an unlocked poster', { isUnlocked: true }, true],
  ])('is not there with %s', async (_what, has, isDressed) => {
    await openPoster(has, isDressed);
    expect(label()).toBeNull();
  });

  it('goes with the look', async () => {
    await openPoster({});
    await act(async () => usePosterStore.getState().patchDoc({ look: undefined }));
    expect(label()).toBeNull();
  });

  it('leaves its place to the warning about a block outside the sheet', async () => {
    await openPoster({});
    const [first] = doc().blocks;
    await act(async () => usePosterStore.getState().updateBlock(first!.id, { x: -300 }));
    expect(document.querySelector('[data-postr-oob-banner]')).not.toBeNull();
    expect(label()).toBeNull();
  });

  it('waits for the answers, so somebody who has paid never sees it', async () => {
    const servers = startServers({ hasTerm: true });
    const answer = servers.hold('users');
    load({ ...makeDoc(), look: newLook('day', 'cats') });
    renderEditor();
    await waitFor(() => expect(look(sheet())).not.toBeNull());
    await nextTask();
    expect(label()).toBeNull();
    answer();
    await waitFor(() => expect(servers.waiting()).toBe(0));
    await nextTask();
    expect(label()).toBeNull();
  });
});
