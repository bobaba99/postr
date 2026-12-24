/** The Pieces tab: switches, colors, the place and size of the drawing, and pieces from other topics. */
import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { DEFAULT_PALETTE } from '@/poster/constants';
import { useGlowUpStore } from '../../glowUpStore';
import { TOPICS } from '../../topics';
import {
  DAY, MEASURED, button, click, closeColorField, dragTo, findButton, flip, freshEachTime, isOn, isPressed, nextTask, openPanel, posterLook, press, undo,
} from './openPanel';

freshEachTime();

describe('the pieces', () => {
  const openPieces: typeof openPanel = async (opened) => {
    await openPanel(opened);
    await click('Pieces');
  };

  it('a switch takes a piece off, and back on with its choices open', async () => {
    await openPieces({ look: DAY });
    await flip('Drawing');
    expect(posterLook()?.off).toEqual(['drawing']);
    expect(isOn('Drawing')).toBe(false);
    await flip('Drawing');
    expect(posterLook()).toEqual(DAY);
    expect(button('On the left')).not.toBeNull();
  });

  it('the name of a piece opens its choices and closes them, and switches on a piece that is off', async () => {
    await openPieces({ look: { ...DAY, off: ['bottomBorder'] } });
    await click('Heading lines');
    expect(button('Heading lines').getAttribute('aria-expanded')).toBe('true');
    await click('Heading lines');
    expect(button('Heading lines').getAttribute('aria-expanded')).toBe('false');
    await click('Bottom border');
    expect(isOn('Bottom border')).toBe(true);
    expect(button('Bottom border').getAttribute('aria-expanded')).toBe('true');
  });

  it('scenery waits for a banner to stand on', async () => {
    await openPieces({ look: DAY });
    await flip('Banner');
    expect(isOn('Scenery')).toBe(false);
    expect(button(/^Scenery needs the banner$/)).not.toBeNull();
    const before = posterLook();
    await flip('Scenery');
    expect(posterLook()).toBe(before);
    await flip('Banner');
    expect(isOn('Scenery')).toBe(true);
  });

  it('Close-up has a title line and no scenery, and its drawing has one size', async () => {
    await openPieces({ look: { ...DAY, id: 'closeup' } });
    expect(isOn('Title line')).toBe(true);
    expect(screen.queryByRole('switch', { name: 'Banner' })).toBeNull();
    expect(screen.queryByRole('switch', { name: 'Scenery' })).toBeNull();
    await click('Drawing');
    expect(button('On the left')).not.toBeNull();
    expect(findButton('M')).toBeNull();
  });

  it('a single piece on a plain poster stands by itself, and the next look brings the others', async () => {
    await openPieces();
    expect(screen.getByText('Your poster is plain now. Switch on a single piece, or pick a look.')).not.toBeNull();
    await flip('Heading icons');
    expect(posterLook()).toMatchObject({ id: 'day', onePiece: true });
    expect(['Banner', 'Drawing', 'Heading lines', 'Heading icons', 'Bottom border', 'Chart colors'].filter(isOn)).toEqual(['Heading icons']);
    await click('Look');
    expect(isPressed('Day'), 'Day has all its pieces').toBe(false);
    await click('Day');
    expect(posterLook()).toEqual(DAY);
  });

  it('scenery cannot be the single piece of a plain poster', async () => {
    await openPieces();
    await flip('Scenery');
    await press(screen.getByRole('button', { name: 'Scenery: change color' }));
    expect(posterLook()).toBeUndefined();
  });

  it('without its last piece the poster is plain, the pieces stay in front, and the next look has them all', async () => {
    const pieceColors = { drawing: '#ff8800' };
    await openPieces({ look: { ...DAY, off: ['banner', 'scenery', 'drawing', 'headingIcons', 'bottomBorder', 'chartColors'], pieceColors } });
    await flip('Heading lines');
    expect(posterLook()).toBeUndefined();
    expect(isPressed('Pieces')).toBe(true);
    expect(screen.getByText(/^Your poster is plain now/)).not.toBeNull();
    await click('Look');
    await click('Day');
    expect(posterLook()).toEqual({ ...DAY, pieceColors });
  });

  it('a color of the look follows the palette, and its swatch says that it is in use', async () => {
    await openPieces({ look: DAY });
    await click('Bottom border: change color');
    await click('Bright color');
    expect(posterLook()?.pieceColors).toEqual({ bottomBorder: 'bright' });
    expect(isPressed('Bright color')).toBe(true);
    await click('Poster accent color');
    expect(posterLook()?.pieceColors).toEqual({ bottomBorder: DEFAULT_PALETTE.accent });
    expect(isPressed('Bright color')).toBe(false);
  });

  it('a swatch shows what a click on it gives, also when the charts have a color of their own', async () => {
    await openPieces({ look: { ...DAY, pieceColors: { chartColors: '#998247' } } });
    await click('Chart colors');
    expect(isPressed('Chart color')).toBe(false);
    const { backgroundColor } = button('Chart color').style;
    await click('Chart color');
    expect(isPressed('Chart color')).toBe(true);
    expect(button('Chart colors: change color').querySelector('span')!.style.backgroundColor).toBe(backgroundColor);
  });

  it('the other pieces can take the color that the charts have now', async () => {
    await openPieces({ look: { ...DAY, pieceColors: { chartColors: '#5b45c9' } } });
    await click('Bottom border');
    await click('Chart color');
    expect(button('Chart color').style.backgroundColor).toBe('rgb(91, 69, 201)');
    expect(button('Bottom border: change color').querySelector('span')!.style.backgroundColor).toBe('rgb(91, 69, 201)');
  });

  it('the banner has a color for each look', async () => {
    await openPieces({ look: DAY });
    await click('Banner');
    await click('Bright color');
    expect(posterLook()?.bannerColors).toEqual({ day: 'bright' });
    expect(posterLook()?.pieceColors).toEqual({});
  });

  it('offers no color twice, and none that the poster’s own palette has in another notation', async () => {
    await openPieces({ look: DAY, palette: { ...DEFAULT_PALETTE, primary: TOPICS.cats.colors.main, accent: 'rebeccapurple' } });
    await click('Heading lines');
    const swatches = within(screen.getByRole('group', { name: 'Heading lines: color' })).getAllByRole('button').map((swatch) => swatch.getAttribute('aria-label'));
    expect(swatches).toEqual(['Main color', 'Dark color', 'Bright color', 'Chart color', 'Poster second color']);
  });

  it('a color from the browser’s own field paints one piece, in one step', async () => {
    await openPieces({ look: DAY });
    await click('Drawing');
    dragTo('#445566');
    await nextTask();
    dragTo('#446688');
    closeColorField();
    await nextTask();
    expect(posterLook()?.pieceColors).toEqual({ drawing: '#446688' });
    await undo();
    expect(posterLook()).toEqual(DAY);
  });

  it('the drawing moves to the other side and takes another size', async () => {
    await openPieces({ look: DAY });
    await click('Drawing');
    expect(isPressed('On the right')).toBe(true);
    expect(isPressed('L')).toBe(true);
    await click('On the left');
    await click('S');
    expect(posterLook()).toMatchObject({ drawingSide: 'left', drawingSize: 0.62 });
    await click('M');
    expect(posterLook()?.drawingSize).toBe(0.8);
    expect(isPressed('M')).toBe(true);
  });

  it('a side where the words leave no room is switched off, and the one the drawing stands on is in use', async () => {
    const wordsOnTheRight = MEASURED.blocks.map((block) =>
      block.type === 'title' || block.type === 'authors' ? { ...block, lines: [[200, block.y, 472, block.y + 14] as const] } : block,
    );
    await openPieces({ look: DAY, measured: { ...MEASURED, blocks: wordsOnTheRight } });
    await click('Drawing');
    expect(isPressed('On the left')).toBe(true);
    expect(isPressed('On the right')).toBe(false);
    expect(button('On the right').getAttribute('aria-disabled')).toBe('true');
    expect(button('On the right').title).toBe('No room on this side');
    await click('On the right');
    await click('On the left');
    expect(posterLook()).toBe(DAY);
  });

  it('a piece comes from another topic, and back from the poster’s own', async () => {
    await openPieces({ look: DAY });
    await click('Scenery');
    const from = (name: string) => within(screen.getByRole('group', { name: 'Scenery: topic' })).getByRole('button', { name });
    await press(from('Space'));
    expect(posterLook()?.swaps).toEqual({ scenery: 'space' });
    expect(from('Space').getAttribute('aria-pressed')).toBe('true');
    await press(from('Cats'));
    expect(posterLook()?.swaps).toEqual({});
  });

  it('going back to the looks lets the picked piece go', async () => {
    await openPieces({ look: DAY });
    await click('Drawing');
    expect(useGlowUpStore.getState().selected).toBe('drawing');
    await click('Look');
    expect(useGlowUpStore.getState()).toMatchObject({ tab: 'look', selected: null });
  });
});
