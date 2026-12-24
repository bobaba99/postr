/** Pieces taken off on the poster, with the real panel beside it: what the poster wears next, and where the keyboard goes on. */
import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PieceId, PosterLook } from '@postr/shared';

vi.mock('@/hooks/usePlan', () => ({
  usePlan: () => ({ loading: false, hasFailed: false, hasActiveTerm: false, credits: 0, refresh: async () => {} }),
}));
vi.mock('@/data/glowUp', () => ({ isGlowUpUnlocked: async () => false }));

import { newLook } from '../../look';
import { GlowUpPanel } from '../../panel/GlowUpPanel';
import { closeEditor, givePointerEvents, glow, key, look, openPoster, removeButton, shape } from './smallEditor';

// Every test draws a whole look, and the panel a small one for each tile: slow on a busy computer.
vi.setConfig({ testTimeout: 60_000 });

beforeEach(givePointerEvents);
afterEach(closeEditor);

const button = (name: string) => screen.getByRole('button', { name });
const row = (piece: PieceId) => document.querySelector<HTMLElement>(`[data-postr-glow-piece="${piece}"]`)!;
const focused = (element: HTMLElement) => {
  act(() => element.focus());
  return element;
};

async function openBesidePanel(changes: Partial<PosterLook> = {}) {
  openPoster(changes, { panel: <GlowUpPanel /> });
  // The panel asks what the person has paid for.
  await act(async () => {});
}

describe('a poster without its last piece', () => {
  const quiet = newLook('quiet', 'cats', false);

  it.each([
    ['its switch', () => fireEvent.click(screen.getByRole('switch', { name: 'Banner' }))],
    ['Delete', () => key('Delete')],
    ['the red button', () => fireEvent.click(removeButton()!)],
  ])('gets a whole look with the next one, after %s took the piece off', async (_, takeOff) => {
    await openBesidePanel({ ...quiet, offInQuiet: [...quiet.offInQuiet, 'headingLines'] });
    fireEvent.click(shape('banner'));
    takeOff();
    expect(look(), 'the poster is plain').toBeUndefined();
    fireEvent.click(button('Look'));
    fireEvent.click(button('Quiet'));
    expect(look()!.offInQuiet).toEqual(quiet.offInQuiet);
    expect(Object.keys(glow().drawn!.pieces)).toEqual(['banner', 'headingLines']);
  });
});

describe('when what had the focus goes with the piece', () => {
  const onRedButton = () => focused(removeButton()!);
  const onChoice = () => focused(button('On the left'));

  it.each([
    ['Delete', 'the red button', onRedButton],
    ['Escape', 'the red button', onRedButton],
    ['Delete', 'a choice in the panel', onChoice],
    ['Escape', 'a choice in the panel', onChoice],
  ])('%s on %s hands on to the row of the piece', async (keyName, _, goThere) => {
    await openBesidePanel();
    fireEvent.click(shape('drawing'));
    const focus = goThere();
    key(keyName, focus);
    expect(focus).not.toBeInTheDocument();
    expect(row('drawing')).toHaveFocus();
    expect(look()!.off).toEqual(keyName === 'Delete' ? ['drawing'] : []);
  });

  it('a button that stays keeps the focus', async () => {
    await openBesidePanel();
    fireEvent.click(shape('drawing'));
    key('Delete', focused(button('Pieces')));
    expect(look()!.off).toEqual(['drawing']);
    expect(button('Pieces')).toHaveFocus();
  });
});
