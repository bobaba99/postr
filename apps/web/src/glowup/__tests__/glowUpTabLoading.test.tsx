/**
 * The Glow up tab while its drawings are on their way, and after a lost connection. The drawings are not part of the
 * editor's first download.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { configure, fireEvent, render, screen, waitFor } from '@testing-library/react';

vi.setConfig({ testTimeout: 60_000, hookTimeout: 60_000 });
configure({ asyncUtilTimeout: 20_000 });

const arrives = async () => ({ GlowUpPanel: () => <p>the panel</p> });
const getsLost = () => Promise.reject(new Error('made-up lost connection'));

let errors: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  // Each test starts as a page does that was just opened: nothing is loaded.
  vi.resetModules();
  errors = vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.doUnmock('../parts');
  vi.restoreAllMocks();
});

async function openTab(load: () => Promise<object>) {
  vi.doMock('../parts', load);
  const { GlowUpSection } = await import('../GlowUpSection');
  render(<GlowUpSection />);
}

describe('the Glow up tab', () => {
  it('says that it loads, then shows its panel', async () => {
    let arrive = () => {};
    const onTheWay = new Promise<void>((resolve) => (arrive = resolve));
    await openTab(() => onTheWay.then(arrives));
    expect(screen.getByRole('status').textContent).toBe('Loading Glow up…');
    arrive();
    expect(await screen.findByText('the panel')).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('says so when they did not load, and Try again loads them', async () => {
    await openTab(getsLost);
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Glow up did not load. Check your connection.'));
    expect(errors).toHaveBeenCalled();
    vi.doMock('../parts', arrives);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('the panel')).toBeTruthy();
  });
});
