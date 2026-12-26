/**
 * The Glow up panel as a person uses it: the looks, Reset, Undo, what saving
 * takes, and its place in the editor. Its topics, colors, pieces and saved
 * looks have their own files in panel/__tests__.
 */
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { PALETTES } from '@/poster/constants';
import { usePosterStore } from '@/stores/posterStore';
import { useGlowUpStore } from '../glowUpStore';
import { newLook } from '../look';
import { DAY, MEASURED, button, click, findButton, flip, freshEachTime, isPressed, openPanel, plan, posterLook, redo, undo } from '../panel/__tests__/openPanel';
import { LANDSCAPE, box, posterBoxes } from './posterBoxes';

freshEachTime();

const pictureIn = (name: string) => button(name).querySelector('svg');

describe('the looks', () => {
  it('one click dresses a plain poster in the topic of its title', async () => {
    await openPanel();
    expect(isPressed('Original')).toBe(true);
    await click('Night');
    expect(posterLook()).toEqual(newLook('night', 'cats'));
    expect(isPressed('Night')).toBe(true);
    expect(isPressed('Original')).toBe(false);
  });

  it('Original takes the look off, and the next look comes with the colors and pieces it had', async () => {
    await openPanel({ look: { ...DAY, off: ['scenery'], pieceColors: { drawing: '#ff8800' } } });
    await click('Original');
    expect(posterLook()).toBeUndefined();
    await click('Night');
    expect(posterLook()).toMatchObject({ id: 'night', off: ['scenery'], pieceColors: { drawing: '#ff8800' } });
  });

  it('each click is one step of Undo, however quick, and a click on the look that is worn is none', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(Date.now());
    await openPanel({ look: DAY });
    await click('Day');
    expect(usePosterStore.getState().canUndo).toBe(false);
    await click('Night');
    await click('Quiet');
    await undo();
    expect(posterLook()?.id).toBe('night');
    await undo();
    expect(posterLook()).toEqual(DAY);
  });

  it('shows this poster in every look: its layer, and the same words on top', async () => {
    await openPanel({ look: DAY, measured: MEASURED });
    const words = (name: string) => [...pictureIn(name)!.querySelectorAll('path[stroke-linecap="round"][stroke-width]')].filter((path) => !path.closest('[data-piece]')).map((path) => path.getAttribute('d'));
    const layerOf = (name: string) => [...pictureIn(name)!.querySelectorAll('[data-piece]')].map((group) => group.getAttribute('data-piece'));
    expect(pictureIn('Day')!.getAttribute('viewBox')).toBe('0 0 480 360');
    expect(layerOf('Original')).toEqual([]);
    expect(new Set(layerOf('Quiet'))).toEqual(new Set(['banner', 'headingLines']));
    expect(layerOf('Day')).toContain('drawing');
    expect(words('Original').length).toBeGreaterThan(5);
    for (const name of ['Day', 'Night', 'Close-up', 'Quiet']) expect(words(name)).toEqual(words('Original'));
  });

  it('no two pictures share the id of a clip', async () => {
    await openPanel({ look: DAY, measured: MEASURED });
    await click('Save as mine');
    const ids = [...document.querySelectorAll('clipPath')].map(({ id }) => id);
    expect(ids).toHaveLength(5);
    expect(new Set(ids).size).toBe(5);
  });

  it('waits with the pictures until the poster was measured', async () => {
    await openPanel({ look: DAY });
    expect(pictureIn('Day')).toBeNull();
    act(() => useGlowUpStore.setState({ measured: MEASURED }));
    expect(pictureIn('Day')).not.toBeNull();
  });

  it.each([
    ['without any block', { sheet: LANDSCAPE, blocks: [] }],
    ['without a title', { sheet: LANDSCAPE, blocks: posterBoxes(LANDSCAPE).filter(({ type }) => type !== 'title') }],
    ['with a chart, a picture and a table alone', { sheet: LANDSCAPE, blocks: [box('c', 'chart', [10, 90, 200, 300]), box('i', 'image', [220, 90, 400, 300]), box('t', 'table', [10, 310, 400, 350], [[12, 312, 90, 320]])] }],
    ['that is upright', { sheet: { width: 360, height: 480 }, blocks: posterBoxes({ width: 360, height: 480 }) }],
  ])('draws its pictures for a poster %s', async (_what, measured) => {
    await openPanel({ title: '', measured });
    for (const name of ['Original', 'Day', 'Night', 'Close-up', 'Quiet']) expect(pictureIn(name)).not.toBeNull();
    await click('Close-up');
    expect(posterLook()).toMatchObject({ id: 'closeup', topic: 'any' });
  });
});

describe('Reset my changes', () => {
  it('is there after a change and brings the look back as it came, with its topic', async () => {
    await openPanel({ look: newLook('night', 'ocean', false) });
    expect(findButton('Reset my changes')).toBeNull();
    await click('Main');
    await click('Gold');
    await click('Reset my changes');
    expect(posterLook()).toEqual(newLook('night', 'ocean', false));
    expect(findButton('Reset my changes')).toBeNull();
    expect(findButton('Gold'), 'the swatches are closed').toBeNull();
    expect(document.activeElement).toBe(button('Look'));
  });

  it('takes a single piece off a poster that was plain, and its color does not come back with the next look', async () => {
    await openPanel();
    await click('Pieces');
    await flip('Heading lines');
    await click('Bright color');
    await click('Reset my changes');
    expect(posterLook()).toBeUndefined();
    await click('Look');
    await click('Night');
    expect(posterLook()).toEqual(newLook('night', 'cats'));
  });
});

describe('Undo and Redo', () => {
  it('show the looks again when they leave the poster plain', async () => {
    await openPanel();
    await click('Pieces');
    await flip('Drawing');
    await undo();
    expect(posterLook()).toBeUndefined();
    expect(useGlowUpStore.getState()).toMatchObject({ tab: 'look', selected: null });
    await redo();
    expect(posterLook()).toMatchObject({ onePiece: true });
    expect(isPressed('Original')).toBe(false);
  });

  it('leave a plain poster that goes on in the look it had last, without the changes that were undone', async () => {
    await openPanel();
    await click('Night');
    await click('Main');
    await click('Gold');
    await undo();
    await undo();
    await click('Pieces');
    await flip('Heading lines');
    expect(posterLook()).toEqual({ ...newLook('night', 'cats'), onePiece: true, off: expect.any(Array), offInQuiet: expect.any(Array) });
  });

  it('let go of a picked piece that they take away', async () => {
    await openPanel({ look: { ...DAY, off: ['drawing'] } });
    await click('Pieces');
    await flip('Drawing');
    await undo();
    expect(useGlowUpStore.getState()).toMatchObject({ tab: 'pieces', selected: null });
  });

  it('show the choices of the scenery again when they bring back its banner', async () => {
    const isOpen = () => button(/^Scenery( needs the banner)?$/).getAttribute('aria-expanded') === 'true';
    await openPanel({ look: DAY });
    await click('Pieces');
    await click('Scenery');
    expect(isOpen()).toBe(true);
    await flip('Banner');
    expect(isOpen()).toBe(false);
    await undo();
    expect(isOpen()).toBe(true);
  });
});

describe('what saving takes', () => {
  const PRICES = 'Try everything free. Saving with Glow up takes the term (CA$18.99 every 4 months + applicable taxes) or 1 of the 3 credits in a pack (CA$9.99 + applicable taxes).';

  it.each([
    ['a term', { hasActiveTerm: true }, false, 'Included in your term.'],
    ['an unlocked poster', { credits: 2 }, true, 'This poster’s PDF is unlocked. 2 credits left.'],
    ['an unlocked poster and one credit', { credits: 1 }, true, 'This poster’s PDF is unlocked. 1 credit left.'],
    ['an unlocked poster and no credit', {}, true, 'This poster’s PDF is unlocked. No credits left.'],
    ['two credits', { credits: 2 }, false, 'Try everything free. Saving with Glow up uses 1 of your 2 credits.'],
    ['one credit', { credits: 1 }, false, 'Try everything free. Saving with Glow up uses your 1 credit.'],
    ['nothing yet', {}, false, PRICES],
    ['a purchase that is on its way', { purchaseOnItsWay: true }, false, 'Try everything free. Your purchase is on its way.'],
    ['a plan that is still read', { loading: true, credits: 2 }, true, 'Try everything free.'],
    ['a plan that could not be read, so that nobody hears a price for what they may have', { hasFailed: true }, false, 'Try everything free.'],
  ])('is said for %s', async (_what, known, isUnlocked, line) => {
    plan.value = { ...plan.value, ...known };
    plan.isUnlocked = async () => isUnlocked;
    await openPanel();
    expect(screen.getByText(line)).not.toBeNull();
  });

  it('stays open when the read fails, and the reason goes to the console', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failure = new Error('no connection');
    plan.isUnlocked = () => Promise.reject(failure);
    await openPanel();
    expect(screen.getByText('Try everything free.')).not.toBeNull();
    expect(log).toHaveBeenCalledWith(expect.any(String), failure);
  });

  it('is read again when the person comes back from the print window or the checkout', async () => {
    await openPanel();
    plan.isUnlocked = async () => true;
    const refresh = vi.fn(async () => {});
    plan.value = { ...plan.value, refresh };
    act(() => useGlowUpStore.setState({ tab: 'pieces' })); // draws the panel again with the new plan
    fireEvent.focus(window);
    await click('Look');
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(screen.getByText('This poster’s PDF is unlocked. No credits left.')).not.toBeNull();
  });
});

describe('the panel in the editor', () => {
  it('is a region with a heading, and no dialog', async () => {
    await openPanel({ look: DAY });
    const panel = screen.getByRole('region', { name: 'Glow up' });
    expect(panel.id).toBe('postr-glow-up-panel');
    expect(panel.hasAttribute('data-postr-glow-up')).toBe(true);
    expect(screen.getByRole('heading', { name: 'Glow up' })).not.toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('offers the one click while the poster is plain; from the keyboard the focus goes on to the tabs under it', async () => {
    await openPanel();
    button('Glow up my poster').focus();
    await click('Glow up my poster');
    expect(posterLook()).toMatchObject({ id: 'day', topic: 'cats' });
    expect(findButton('Glow up my poster')).toBeNull();
    expect(document.activeElement).toBe(button('Look'));
  });

  it('after Original, the one click brings the look back as it was', async () => {
    await openPanel({ look: { ...DAY, off: ['scenery'] } });
    const worn = posterLook();
    await click('Original');
    expect(posterLook()).toBeUndefined();
    await click('Glow up my poster');
    expect(posterLook()).toEqual(worn);
  });

  it('writes none of the words that the Style tab uses for its own controls', async () => {
    await openPanel({ look: DAY });
    const written = () => [...document.querySelectorAll('[data-postr-glow-up] *')].map((element) => element.textContent?.trim());
    const taken = ['Heading', 'Headings', 'Border', 'Left border', 'Box', 'Thick', 'None', ...PALETTES.map(({ name }) => name)];
    await click('Nature / Biology');
    expect(written().filter((words) => taken.includes(words ?? ''))).toEqual([]);
    await click('Pieces');
    await click('Drawing');
    expect(written().filter((words) => taken.includes(words ?? ''))).toEqual([]);
  });

  it('never changes anything of the poster but its look', async () => {
    await openPanel();
    const { look: _none, ...before } = usePosterStore.getState().doc!;
    await click('Night');
    await click('Main');
    await click('Gold');
    await click('Pieces');
    await flip('Scenery');
    const { look: _worn, ...after } = usePosterStore.getState().doc!;
    expect(after).toEqual(before);
  });
});
