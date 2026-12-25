/** The Glow up tab opened while the file with the drawings is still on its way over a slow connection. */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

/** The file is asked for once, and arrives when the test says so. */
const network = vi.hoisted(() => {
  let arrive = () => {};
  const file = new Promise<void>((resolve) => (arrive = resolve));
  return { file, arrive: () => arrive(), isAsked: false };
});
vi.mock('../parts', async (original) => {
  network.isAsked = true;
  await network.file;
  return original();
});

import { NoopResizeObserver, doc, load, makeDoc, nextTask, renderEditor } from '@/poster/__tests__/editorKit';
import { usePosterStore } from '@/stores/posterStore';
import { GlowUpSection } from '../GlowUpSection';
import { loadParts } from '../loadParts';

vi.setConfig({ testTimeout: 60_000 }); // the drawings are a large file: slow on a busy computer

describe('the Glow up tab on a slow connection', () => {
  it('asks for the drawings as soon as somebody points at it, and a plain poster alone never does', async () => {
    vi.stubGlobal('ResizeObserver', NoopResizeObserver);
    load(makeDoc());
    renderEditor();
    await nextTask();
    expect(network.isAsked).toBe(false);
    const tab = [...document.querySelectorAll('[data-postr-tab]')].find(({ textContent }) => textContent === 'glow up')!;
    fireEvent.pointerEnter(tab);
    await waitFor(() => expect(network.isAsked).toBe(true));
    cleanup();
    vi.unstubAllGlobals();
  });

  it('says that it loads, and dresses nothing by itself: the click is for the poster that is open then', async () => {
    const openPoster = (id: string) => act(() => usePosterStore.getState().setPoster(id, makeDoc(), id));
    openPoster('first');
    render(<GlowUpSection />);
    expect(screen.getByRole('status').textContent).toBe('Loading Glow up…');
    expect(screen.queryByRole('button')).toBeNull();
    openPoster('another');
    await act(async () => {
      network.arrive();
      await loadParts();
    });
    expect(doc().look).toBeUndefined();
    fireEvent.click(await screen.findByRole('button', { name: 'Glow up my poster' }));
    expect(doc().look).toMatchObject({ id: 'day' });
    expect(usePosterStore.getState().posterId).toBe('another');
  });
});
