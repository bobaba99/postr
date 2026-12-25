/**
 * Picking the pieces of a look on the poster and taking them off, with the real drawings and undo history. Next to it, in
 * editing/__tests__: drawingDrag.test.tsx for the drawing's drags, and besidePanel.test.tsx for what the panel shows then.
 */
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  block, canRedo, closeEditor, editorMovesOrSelects, frames, givePointerEvents, glow, group, handle, key, letBlockGo, look, middleOf,
  middleOnScreen, nameRow, onScreen, openPoster, paper, pickInPanel, placesOf, press, removeButton, shape, textField, undo,
} from '../editing/__tests__/smallEditor';
import { CLIP_ID } from '../glowUpStore';
import { PIECE_IDS } from '../look';

// Every test draws a whole look: slow on a busy computer.
vi.setConfig({ testTimeout: 60_000 });

beforeEach(givePointerEvents);
afterEach(closeEditor);

describe('picking a piece', () => {
  it('a click on the banner picks it, turns the panel to it and lets go of a picked block', () => {
    openPoster();
    fireEvent.click(shape('banner'));
    expect(glow()).toMatchObject({ selected: 'banner', tab: 'pieces' });
    expect(nameRow()).toHaveTextContent('BANNER');
    expect(letBlockGo).toHaveBeenCalledTimes(1);
  });

  it('a click beside the pieces picks nothing', () => {
    openPoster();
    fireEvent.click(document.querySelector('[data-postr-look-editing] svg')!);
    expect(glow().selected).toBeNull();
  });

  it.each(PIECE_IDS.filter((piece) => piece !== 'chartColors'))('a press on a piece (%s) starts no selection of blocks', (piece) => {
    openPoster();
    press(shape(piece));
    expect(editorMovesOrSelects).not.toHaveBeenCalled();
  });

  it('words, figures, logos and empty blocks stay clickable through the look', () => {
    openPoster();
    const clip = document.querySelector('[data-postr-look-editing] clipPath')!;
    expect(group('banner').closest('[clip-path]')).toHaveAttribute('clip-path', `url(#${clip.id})`);
    const path = clip.querySelector('path[clip-rule="evenodd"]')!.getAttribute('d')!;
    const outlines = [...path.matchAll(/M([-\d.]+) ([-\d.]+)H([-\d.]+)V([-\d.]+)/g)].map((match) => match.slice(1).map(Number));
    const lookTakes = (x: number, y: number) =>
      outlines.filter(([left, top, right, bottom]) => x > left! && x < right! && y > top! && y < bottom!).length % 2 === 1;

    expect(lookTakes(60, 20), 'the free banner').toBe(true);
    expect(lookTakes(240, 18), 'a word').toBe(false);
    expect(lookTakes(240, 25.5), 'where two lines of the title overlap').toBe(false);
    expect(lookTakes(371.5, 20), 'right beside a word').toBe(false);
    expect(lookTakes(373, 20), 'further from the word').toBe(true);
    expect(lookTakes(350, 130), 'a chart').toBe(false);
    expect(lookTakes(415, 330), 'a logo').toBe(false);
    expect(lookTakes(100, 130), 'an empty block').toBe(false);
  });

  it.each([0.3, 2])('lines and small icons take the pointer up to 5 pixels beside them (zoom %s)', (zoom) => {
    openPoster({ id: 'closeup' }, { zoom });
    const thin = [...document.querySelectorAll<SVGElement>('.postr-glow-shape[data-thin]')];
    expect(thin.map((shape) => shape.dataset.piece)).toEqual(['banner', 'headingLines', 'headingIcons', 'bottomBorder']);
    const edge = parseFloat(thin[0]!.ownerSVGElement!.style.getPropertyValue('--postr-glow-beside'));
    expect((edge / 2) * zoom, 'half of a line’s edge lies outside of it').toBeCloseTo(5);
  });

  it('a banner needs no such edge', () => {
    openPoster();
    expect(document.querySelector('.postr-glow-shape[data-piece="banner"]')!.hasAttribute('data-thin')).toBe(false);
  });

  it('the shapes that take clicks leave the look its own clip, and bring no style for words', () => {
    openPoster();
    expect(document.querySelectorAll('[data-postr-look] style')).toHaveLength(1);
    expect(document.querySelectorAll('[data-postr-look-editing] style')).toHaveLength(0);
    expect(document.querySelectorAll(`[id="${CLIP_ID}"]`)).toHaveLength(1);
    expect(document.querySelectorAll(`[id="${CLIP_ID}-editing"]`)).toHaveLength(1);
    expect(group('scenery').querySelector('[clip-path]')).toHaveAttribute('clip-path', `url(#${CLIP_ID}-editing)`);
  });

  it('the shapes that take clicks are cut like the drawing, by elements: Safari misses the pointer where a style cuts', () => {
    openPoster({ id: 'closeup', topic: 'plants' });
    const outlines = [...document.querySelectorAll('[data-postr-look] [data-piece="drawing"] [style]')]
      .map((cut) => /^clip-path:path\('(.*)'\) view-box$/.exec(cut.getAttribute('style')!)?.[1]);
    expect(outlines.length).toBeGreaterThan(1);
    expect(document.querySelectorAll('.postr-glow-shape [style]')).toHaveLength(0);
    const cuts = [...group('drawing').querySelectorAll('[clip-path]')].map((cut) => cut.getAttribute('clip-path')!.slice(5, -1));
    const elements = cuts.filter((id) => id !== `${CLIP_ID}-editing`).map((id) => [...document.querySelectorAll(`[id="${id}"] path`)]);
    expect(elements.map((found) => found.map((path) => path.getAttribute('d')))).toEqual(outlines.map((outline) => [outline]));
  });

  it('a redraw keeps the shapes, or a press would never become a click', () => {
    openPoster();
    const pressed = shape('banner');
    pickInPanel('scenery');
    expect(shape('banner')).toBe(pressed);
  });

  it('a piece picked in the panel lets go of a picked block too', () => {
    openPoster();
    pickInPanel('scenery');
    expect(letBlockGo).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a block', block],
    ['empty paper', paper],
  ])('a press on %s lets the piece go', (_, beside) => {
    openPoster();
    fireEvent.click(shape('banner'));
    press(beside());
    expect(glow().selected).toBeNull();
    expect(editorMovesOrSelects).toHaveBeenCalledTimes(1);
  });

  it('a press in the panel keeps the piece', () => {
    openPoster();
    fireEvent.click(shape('banner'));
    press(textField());
    expect(glow().selected).toBe('banner');
  });
});

describe('around the picked piece', () => {
  it.each([0.3, 2])('frame, name and buttons have one size on screen at zoom %s', (zoom) => {
    openPoster({}, { zoom });
    fireEvent.click(shape('drawing'));
    const [left, top, right, bottom] = placesOf('drawing')[0]!;
    const frame = onScreen(frames()[0]!);
    expect(frame.left).toBeCloseTo(left * zoom - 3);
    expect(frame.top).toBeCloseTo(top * zoom - 3);
    expect(frame.width).toBeCloseTo((right - left) * zoom + 6);
    expect(frame.height).toBeCloseTo((bottom - top) * zoom + 6);
    const target = { width: expect.closeTo(24), height: expect.closeTo(24) };
    expect(onScreen(handle()!)).toMatchObject(target);
    expect(onScreen(removeButton()!)).toMatchObject(target);
    expect(onScreen(nameRow()).top).toBeCloseTo(-32);
  });

  it('the name stays inside the width of the sheet', () => {
    openPoster({}, { zoom: 2 });
    fireEvent.click(shape('drawing'));
    expect(onScreen(nameRow()).left + onScreen(nameRow()).width).toBeCloseTo(960);
  });

  it('on a sheet that is narrower than the name, the name stands over the middle', () => {
    openPoster({}, { zoom: 0.3 });
    fireEvent.click(shape('drawing'));
    expect(middleOnScreen(nameRow())).toBeCloseTo(72);
  });

  it.each(['headingLines', 'headingIcons'] as const)('every heading gets a frame, and one name stands over the middle (%s)', (piece) => {
    openPoster({}, { zoom: 2 });
    fireEvent.click(shape(piece));
    expect(frames()).toHaveLength(2);
    expect(frames().map(middleOnScreen)).toEqual(placesOf(piece).map((each) => expect.closeTo(middleOf(each) * 2)));
    expect(middleOnScreen(nameRow())).toBeCloseTo(480);
  });

  it('the name of the bottom border stands under the sheet', () => {
    openPoster({}, { zoom: 2 });
    fireEvent.click(shape('bottomBorder'));
    expect(onScreen(nameRow()).top).toBeCloseTo(728);
  });

  it('in Close-up the banner is a thin title line, in a frame that is taller than the line', () => {
    openPoster({ id: 'closeup' });
    fireEvent.click(shape('banner'));
    expect(nameRow()).toHaveTextContent('TITLE LINE');
    expect(onScreen(frames()[0]!).height).toBeCloseTo(16);
  });

  it('in Close-up the drawing has one size', () => {
    openPoster({ id: 'closeup' });
    fireEvent.click(shape('drawing'));
    expect(frames()).toHaveLength(1);
    expect(handle()).toBeNull();
  });

  it('a picked piece that is not on the poster gets nothing around it', () => {
    openPoster({ off: ['drawing'] });
    pickInPanel('drawing');
    expect(frames()).toHaveLength(0);
    expect(removeButton()).toBeNull();
  });
});

describe('taking a piece off', () => {
  it.each(['Delete', 'Backspace'])('%s takes the picked piece off and reaches no block; undo brings the piece back', (name) => {
    openPoster();
    const editorKeys = vi.fn();
    window.addEventListener('keydown', editorKeys);
    fireEvent.click(shape('headingIcons'));
    expect(key(name)).toBe(false);
    window.removeEventListener('keydown', editorKeys);
    expect(editorKeys).not.toHaveBeenCalled();
    expect(look()!.off).toEqual(['headingIcons']);
    expect(glow().selected).toBeNull();
    undo();
    expect(look()!.off).toEqual([]);
  });

  it('the red button takes it off, and without its last piece the poster is plain', () => {
    openPoster({ off: PIECE_IDS.filter((piece) => piece !== 'drawing') });
    fireEvent.click(shape('drawing'));
    press(removeButton()!);
    fireEvent.click(removeButton()!);
    expect(editorMovesOrSelects).not.toHaveBeenCalled();
    expect(look()).toBeUndefined();
    expect(document.querySelector('[data-postr-look-editing]')).toBeNull();
  });

  it('for people at the keyboard, the red button hands on to the row of the piece in the panel', () => {
    openPoster();
    fireEvent.click(shape('banner'));
    fireEvent.click(removeButton()!, { detail: 0 });
    expect(screen.getByRole('button', { name: 'Banner' })).toHaveFocus();
  });

  it('Delete takes off chart colors, which have no place on the sheet', () => {
    openPoster();
    pickInPanel('chartColors');
    key('Delete');
    expect(look()!.off).toEqual(['chartColors']);
  });

  it('Delete never brings back a piece that is off', () => {
    openPoster({ off: ['scenery'] });
    pickInPanel('scenery');
    key('Delete');
    expect(look()!.off).toEqual(['scenery']);
  });

  it('Escape lets the piece go and leaves it on the poster', () => {
    openPoster();
    fireEvent.click(shape('banner'));
    expect(key('Escape')).toBe(false);
    expect(glow().selected).toBeNull();
    expect(look()!.off).toEqual([]);
  });
});

describe('a picked piece leaves the keys to others', () => {
  const addedToPage = (mark: string, value: string) => {
    const element = document.body.appendChild(document.createElement('div'));
    element.setAttribute('aria-modal', 'true');
    element.setAttribute(mark, value);
    return element;
  };
  const focused = (element: HTMLElement) => {
    element.focus();
    return element;
  };

  it.each([
    ['a text field', ['Delete', 'Escape'], () => focused(textField())],
    ['words on the poster', ['Delete', 'Escape'], () => focused(block())],
    ['an open dialog', ['Delete', 'Escape'], () => addedToPage('role', 'dialog')],
    ['an open menu', ['Escape'], () => addedToPage('data-postr-takes-escape', '')],
  ])('%s', (_, names, other) => {
    openPoster();
    fireEvent.click(shape('banner'));
    const target = other();
    for (const name of names) expect(key(name, target)).toBe(true);
    expect(glow().selected).toBe('banner');
    expect(look()!.off).toEqual([]);
  });

  it.each([
    ['Undo', 'Delete'],
    ['Undo', 'Backspace'],
    ['Increase text size', 'Delete'],
    ['Increase text size', 'Backspace'],
  ])('%s, which keeps the focus after a press from the keyboard: %s there costs no Redo', (name, keyName) => {
    openPoster();
    for (const piece of ['scenery', 'headingIcons'] as const) {
      fireEvent.click(shape(piece));
      fireEvent.click(removeButton()!);
    }
    undo();
    fireEvent.click(shape('banner'));
    expect(key(keyName, focused(screen.getByRole('button', { name })))).toBe(true);
    expect(look()!.off).toEqual(['scenery']);
    expect(canRedo()).toBe(true);
    expect(key('Escape', document.activeElement!), 'Escape is about the piece everywhere').toBe(false);
    expect(glow().selected).toBeNull();
  });

  it('whoever answered first', () => {
    window.addEventListener('keydown', (event) => event.preventDefault(), { capture: true, once: true });
    openPoster();
    fireEvent.click(shape('banner'));
    key('Delete');
    expect(glow().selected).toBe('banner');
  });
});
