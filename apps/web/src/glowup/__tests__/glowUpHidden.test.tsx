/**
 * The switch that hides Glow up (GLOW_UP_ENABLED, config/features.ts): turned
 * off, the editor has no tab for it, a poster that was saved with a look is shown
 * and printed plain, its look waits in the document, and the first-visit tour
 * names no Glow up.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, configure, fireEvent, render, screen } from '@testing-library/react';

vi.mock('@/config/features', async (orig) => ({ ...(await orig<typeof import('@/config/features')>()), GLOW_UP_ENABLED: false }));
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

import { OnboardingTour } from '@/components/OnboardingTour';
import { NoopResizeObserver, doc, load, makeDoc, nextTask, renderEditor } from '@/poster/__tests__/editorKit';
import { newLook } from '../look';

vi.setConfig({ testTimeout: 60_000 });
configure({ asyncUtilTimeout: 10_000 });

const look = newLook('day', 'cats');

/** The document that Save PDF writes into the new window. */
function catchPrint() {
  const written: string[] = [];
  const popup = { document: { write: (html: string) => written.push(html), close: () => {}, open: () => {} }, focus: () => {}, close: () => {}, closed: false };
  vi.stubGlobal('open', vi.fn(() => popup));
  return written;
}

describe('with Glow up switched off', () => {
  beforeEach(async () => {
    vi.stubGlobal('ResizeObserver', NoopResizeObserver);
    load({ ...makeDoc(), look }, { seedAcknowledgement: true });
    renderEditor();
    await nextTask();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('the sidebar has no tab for it', () => {
    const tabs = [...document.querySelectorAll('[data-postr-tab]')].map((tab) => tab.textContent);
    expect(tabs.slice(-2)).toEqual(['versions', 'export']);
  });

  it('a poster that was saved with a look is shown plain, and keeps the look for later', () => {
    expect(document.querySelector('[data-postr-look]')).toBeNull();
    expect(doc().look).toEqual(look);
  });

  it('Save PDF prints it plain, with Postr’s marks, and asks nothing', async () => {
    const written = catchPrint();
    fireEvent.click(document.querySelector('[data-postr-topbar-print]')!);
    await act(async () => {});
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(written.join('')).toContain('data-block-id="__postr_ack_mark__"');
    expect(written.join('')).not.toContain('data-postr-look');
  });
});

it('the first-visit tour names what the Export tab offers, and no Glow up', async () => {
  localStorage.clear();
  vi.useFakeTimers();
  render(<OnboardingTour />);
  await act(async () => void vi.advanceTimersByTime(900));
  let words = '';
  for (let next = screen.queryByRole('button', { name: /^(Next →|Done)$/ }); next; next = screen.queryByRole('button', { name: 'Next →' })) {
    fireEvent.click(next);
    await act(async () => void vi.advanceTimersByTime(50));
    words += document.body.textContent;
  }
  vi.useRealTimers();
  expect(words).toContain('Save as PDF or export an editable PowerPoint file (paid).');
  expect(words).not.toContain('Glow up');
});
