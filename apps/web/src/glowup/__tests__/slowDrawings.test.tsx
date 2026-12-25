/** Glow up clicked while the file with the drawings is still on its way over a slow connection. */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

/** The file arrives when the test says so. */
const network = vi.hoisted(() => {
  let arrive = () => {};
  const file = new Promise<void>((resolve) => (arrive = resolve));
  return { file, arrive: () => arrive() };
});
vi.mock('../parts', async (original) => {
  await network.file;
  return original();
});

import { doc, makeDoc } from '@/poster/__tests__/editorKit';
import { usePosterStore } from '@/stores/posterStore';
import { GlowUpButton } from '../GlowUpButton';
import { loadParts } from '../loadParts';

vi.setConfig({ testTimeout: 60_000 }); // the drawings are a large file: slow on a busy computer

describe('Glow up clicked on a slow connection', () => {
  it('dresses the poster it was clicked on, and no other that is open by then', async () => {
    const openPoster = (id: string) => act(() => usePosterStore.getState().setPoster(id, makeDoc(), id));
    openPoster('clicked');
    render(<GlowUpButton left={0} onShowPanel={() => {}} />);
    const button = screen.getByRole('button', { name: 'Glow up' });
    fireEvent.click(button);
    openPoster('another');
    await act(async () => {
      network.arrive();
      await loadParts();
    });
    await waitFor(() => expect(button.getAttribute('aria-busy')).toBeNull());
    expect(doc().look).toBeUndefined();

    openPoster('clicked');
    fireEvent.click(button);
    await waitFor(() => expect(doc().look).toMatchObject({ id: 'day' }));
  });
});
