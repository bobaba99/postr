/** The save window as a window: its keys and focus, how it closes, and its two pictures of the poster. */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { configure, fireEvent, waitFor, within } from '@testing-library/react';

vi.hoisted(() => vi.stubEnv('VITE_API_BASE_URL', 'https://api.postr.test'));
vi.mock('@/lib/supabase', () => import('./fakeSupabase'));
vi.mock('../../parts', () => import('./fakeParts'));
vi.mock('@/charts/renderChart', () => ({ renderChartLaidOut: vi.fn() }));

import { renderChartLaidOut } from '@/charts/renderChart';
import { ACK_BLOCK_ID } from '@/export/ackBlock';
import { usePosterStore } from '@/stores/posterStore';
import { CLIP_ID } from '../../glowUpStore';
import { loadParts } from '../../loadParts';
import { startServers } from './fakeServers';
import { withChart } from './samplePoster';
import { answersArrive, button, openEditor, openSaveWindow, savePdf, saveWindow, side, windowCloses } from './smallEditor';

// Slow on a busy computer.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });
configure({ asyncUtilTimeout: 5_000 });

beforeAll(async () => void (await Promise.all([loadParts(), import('../SaveWindow')])));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const closeButton = () => within(saveWindow()!).getByRole('button', { name: 'Close' });
const press = (key: string, options: KeyboardEventInit = {}) => fireEvent.keyDown(document.activeElement ?? document.body, { key, ...options });

/** The window that asks somebody with nothing yet, opened by a click on Save PDF. */
async function openWindow(options: Parameters<typeof openEditor>[0] = {}) {
  const servers = startServers();
  const printed = openEditor(options);
  await answersArrive(servers);
  savePdf().focus();
  const opened = await openSaveWindow('Get the term');
  return { opened, dark: opened.parentElement!, printed };
}

describe('the keyboard in the save window', () => {
  it('starts on Close, and goes back to Save PDF when the window closes', async () => {
    await openWindow();
    expect(document.activeElement).toBe(closeButton());
    fireEvent.click(closeButton());
    await windowCloses();
    expect(document.activeElement).toBe(savePdf());
  });

  it('stays inside with Tab, from the last control to the first and back', async () => {
    await openWindow();
    press('Tab', { shiftKey: true });
    expect(document.activeElement).toBe(button('Save the plain PDF'));
    press('Tab');
    expect(document.activeElement).toBe(closeButton());
  });

  it('moves on from the link with the browser’s own Tab', async () => {
    await openWindow();
    within(saveWindow()!).getByRole('link', { name: 'Refund terms' }).focus();
    expect(press('Tab'), 'the key keeps its default').toBe(true);
  });

  it('closes with Escape, and nobody behind the window hears a key', async () => {
    await openWindow();
    const behind = vi.fn();
    window.addEventListener('keydown', behind);
    document.addEventListener('keydown', behind, true);
    press('Delete');
    press('Escape');
    window.removeEventListener('keydown', behind);
    document.removeEventListener('keydown', behind, true);
    expect(behind).not.toHaveBeenCalled();
    await windowCloses();
  });

  it('keeps the browser’s own save window away', async () => {
    await openWindow();
    expect(press('s', { ctrlKey: true }), 'the default is prevented').toBe(false);
  });

  it('is not closed by the key that opened it, still held down', async () => {
    await openWindow();
    expect(press('Enter', { repeat: true })).toBe(false);
    expect(press('Enter')).toBe(true);
  });

  it('brings a focus that fell out back into the window', async () => {
    await openWindow();
    savePdf().focus();
    press('a');
    expect(document.activeElement).toBe(closeButton());
  });
});

describe('a click on the dark area', () => {
  it('closes the window', async () => {
    const { dark } = await openWindow();
    fireEvent.click(dark, { detail: 1 });
    await windowCloses();
  });

  it('leaves it open when it is the second half of a double click on Save PDF, or a click on the window', async () => {
    const { dark, opened } = await openWindow();
    fireEvent.click(dark, { detail: 2 });
    fireEvent.click(opened, { detail: 1 });
    expect(opened.dataset.state).toBe('open');
  });
});

describe('the pictures', () => {
  const pictureIn = (name: Parameters<typeof side>[0]) => side(name).querySelector<HTMLElement>('[aria-hidden="true"]')!;
  const copyIn = (name: Parameters<typeof side>[0]) => pictureIn(name).querySelector<HTMLElement>('.postr-glow-save-picture')?.firstElementChild ?? null;
  const layer = (sheet: Element | null) => sheet?.querySelector('[data-postr-look]') ?? null;
  /** They come a moment after the window. */
  const openPictures = async (options?: Parameters<typeof openEditor>[0]) => {
    await openWindow(options);
    await waitFor(() => expect(copyIn('With Glow up')).not.toBeNull());
  };

  it('show this poster with its look and without it', async () => {
    await openPictures();
    const [dressed, plain] = [copyIn('With Glow up')!, copyIn('Plain')!];
    expect(layer(dressed)!.querySelector('[data-piece="scenery"]')).not.toBeNull();
    expect(layer(plain)).toBeNull();
    for (const copy of [dressed, plain]) expect(copy.textContent).toBe('Cats and keyboardsCats sat on every keyboard we tried.');
  });

  it('show Postr’s logo on the plain one alone, as the two PDFs do', async () => {
    await openPictures({ change: (doc) => ({ ...doc, blocks: [...doc.blocks, { ...doc.blocks[1]!, id: ACK_BLOCK_ID, type: 'logo', content: '' }] }) });
    const logoIn = (name: Parameters<typeof side>[0]) => copyIn(name)!.querySelector(`[data-block-id="${ACK_BLOCK_ID}"]`);
    expect(logoIn('Plain')).not.toBeNull();
    expect(logoIn('With Glow up')).toBeNull();
  });

  it('leave the poster as it is, with its look and its only id', async () => {
    startServers();
    openEditor();
    const { doc } = usePosterStore.getState();
    const before = document.getElementById('poster-canvas')!.outerHTML;
    await openSaveWindow();
    await waitFor(() => expect(copyIn('Plain')).not.toBeNull());
    expect(usePosterStore.getState().doc).toBe(doc);
    expect(document.querySelectorAll('#poster-canvas')).toHaveLength(1);
    expect(document.getElementById('poster-canvas')!.outerHTML).toBe(before);
  });

  it('cut the scenery with a clip of their own', async () => {
    await openPictures();
    const copy = layer(copyIn('With Glow up'))!;
    expect(copy.querySelector('clipPath')!.id).toBe(`${CLIP_ID}-save`);
    expect(copy.querySelector('[data-piece="scenery"]')!.getAttribute('clip-path')).toBe(`url(#${CLIP_ID}-save)`);
  });

  it('come without handles, at the size of their column', async () => {
    await openPictures();
    for (const [name, width, height] of [['With Glow up', 420, 315], ['Plain', 270, 202.5]] as const) {
      const copy = copyIn(name) as HTMLElement;
      expect(copy.querySelector('[data-postr-resize-handle]')).toBeNull();
      expect(copy.style.transform, 'the zoom of the editor is off').toBe('');
      expect(pictureIn(name).style).toMatchObject({ width: `${width}px`, height: `${height}px` });
      // 48 inches are 480 units on the sheet.
      expect(copy.parentElement!.style.transform).toBe(`scale(${width / 480})`);
    }
  });

  it('take no focus and no click, and screen readers pass them by', async () => {
    await openPictures();
    for (const name of ['With Glow up', 'Plain'] as const) {
      expect(pictureIn(name).hasAttribute('inert')).toBe(true);
      expect(pictureIn(name).style.pointerEvents).toBe('none');
    }
  });

  it('get narrower with their column', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(210);
    await openPictures();
    expect(pictureIn('With Glow up').style).toMatchObject({ width: '210px', height: '157.5px' });
  });

  it('of a tall poster keep its shape and the height of their place', async () => {
    await openPictures({ change: (doc) => ({ ...doc, widthIn: 36, heightIn: 48 }) });
    expect(pictureIn('With Glow up').style).toMatchObject({ width: '236.25px', height: '315px' });
  });

  describe('of a poster with a chart', () => {
    let finishChart: (svg: SVGSVGElement) => void;
    beforeEach(() => {
      vi.mocked(renderChartLaidOut).mockImplementation(() => new Promise((resolve) => (finishChart = (svg) => resolve({ svg } as never))));
    });
    it('show the plain one when its chart is drawn in the poster’s own colors', async () => {
      await openPictures({ change: withChart });
      expect(copyIn('With Glow up')).not.toBeNull();
      expect(copyIn('Plain'), 'its chart still has the colors of the look').toBeNull();
      const plainChart = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      plainChart.dataset.colors = 'own';
      finishChart(plainChart);
      await waitFor(() => expect(copyIn('Plain')).not.toBeNull());
      const colorsIn = (copy: Element | null) => copy!.querySelector<SVGElement>('[data-block-type="chart"] svg')!.dataset.colors;
      expect([colorsIn(copyIn('With Glow up')), colorsIn(copyIn('Plain'))]).toEqual(['look', 'own']);
    });
  });
});
