/** Dragging the drawing over the sheet and changing its size at the handle, with the real drawings and undo history. */
import { act, cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePosterStore } from '@/stores/posterStore';
import {
  canUndo, cancelPress, closeEditor, frames, givePointerEvents, glow, handle, key, look, middleOf, middleOnScreen, moveTo, moveWithoutButton,
  nameRow, openPoster, paper, placesOf, press, redo, release, shape, underTitle, undo,
} from './smallEditor';

// Every test draws a whole look: slow on a busy computer.
vi.setConfig({ testTimeout: 60_000 });

beforeEach(givePointerEvents);
afterEach(closeEditor);

/** Quick changes of one kind are one undo step anyway, so a slow hand is the one that shows whether a drag is. */
const rest = () => vi.setSystemTime(Date.now() + 5000);

const drawingMiddle = () => middleOf(placesOf('drawing')[0]!);

describe('dragging the drawing', () => {
  it('a hand that shakes by less than 4 units still clicks', () => {
    openPoster({}, { zoom: 2 });
    press(shape('drawing'), 900);
    moveTo(907);
    expect(glow().dragged).toBe(0);
    release();
    expect(glow().selected).toBe('drawing');
    expect(canUndo()).toBe(false);
  });

  it.each([0.3, 2])('it stays under the pointer and changes sides at the middle, in one undo step (zoom %s)', (zoom) => {
    openPoster({}, { zoom });
    const grabbed = drawingMiddle();
    press(shape('drawing'), grabbed * zoom);
    for (const [x, side] of [[260, 'right'], [200, 'left'], [300, 'right'], [100, 'left']] as const) {
      moveTo(x * zoom);
      expect(look()!.drawingSide).toBe(side);
      expect(middleOnScreen(frames()[0]!)).toBeCloseTo(x * zoom, 1);
      rest();
    }
    release();
    expect(middleOnScreen(frames()[0]!)).toBeCloseTo((480 - grabbed) * zoom);
    undo();
    expect(look()!.drawingSide).toBe('right');
    expect(canUndo()).toBe(false);
  });

  it('its name goes along and stays inside the sheet', () => {
    openPoster({}, { zoom: 2 });
    press(shape('drawing'), 2 * drawingMiddle());
    moveTo(600);
    expect(middleOnScreen(nameRow())).toBeCloseTo(600, 1);
    moveTo(940);
    expect(middleOnScreen(nameRow())).toBeCloseTo(830);
  });

  it('back on its own side, it returns to its place and leaves nothing to undo', () => {
    openPoster();
    press(shape('drawing'), 450);
    moveTo(300);
    expect(glow().dragged).toBe(-150);
    release();
    expect(glow().dragged).toBe(0);
    expect(canUndo()).toBe(false);
  });

  it.each([
    ['a shaking hand', 'left', 5],
    ['a way to the other side', 'right', -300],
  ] as const)('with room on the right alone, %s moves it along and leaves the look (%s) as it is', (_, drawingSide, way) => {
    openPoster({ drawingSide }, { boxes: underTitle(14, 250) });
    const grabbed = drawingMiddle();
    expect(grabbed, 'where it stands').toBeGreaterThan(240);
    press(shape('drawing'), grabbed);
    moveTo(grabbed + way);
    expect(glow().dragged).toBe(way);
    release();
    expect(glow().dragged).toBe(0);
    expect(look()!.drawingSide).toBe(drawingSide);
    expect(canUndo()).toBe(false);
  });

  it.each([
    ['a cancelled press', cancelPress],
    ['a release that went to another window', () => moveWithoutButton(390)],
    ['another window in front', () => fireEvent.blur(window)],
    ['the menu of the browser', () => fireEvent.contextMenu(shape('drawing'))],
    ['Escape', () => key('Escape')],
  ])('%s ends the drag, and the drawing stays picked', (_, end) => {
    openPoster();
    press(shape('drawing'), 450);
    moveTo(400);
    expect(glow().dragged).toBe(-50);
    end();
    moveTo(380);
    expect(glow()).toMatchObject({ dragged: 0, selected: 'drawing' });
  });
});

describe('after a drag', () => {
  it('the next change is an undo step of its own', () => {
    openPoster();
    press(shape('drawing'), 450);
    moveTo(100);
    release();
    key('Delete');
    undo();
    expect(look()).toMatchObject({ drawingSide: 'left', off: [] });
    undo();
    expect(look()!.drawingSide).toBe('right');
  });

  it('the size handle changes the size alone', () => {
    openPoster();
    press(shape('drawing'), 450);
    moveTo(400);
    release();
    const [left, , right] = placesOf('drawing')[0]!;
    press(handle()!, left);
    moveTo(left + 0.2 * (right - left));
    expect(look()!.drawingSize).toBe(0.8);
    expect(glow().dragged).toBe(0);
  });

  it('that the editor closed under, nothing is held any more', () => {
    openPoster();
    press(shape('drawing'), 450);
    moveTo(100);
    cleanup();
    expect(glow().dragged).toBe(0);
    const { patchDoc } = usePosterStore.getState();
    for (const widthIn of [40, 42]) {
      patchDoc({ widthIn });
      rest();
    }
    undo();
    expect(usePosterStore.getState().doc!.widthIn).toBe(40);
  });
});

describe('undo while the drawing is held', () => {
  it('leaves it under the pointer, on whatever side the look puts it now', () => {
    openPoster();
    press(shape('drawing'), drawingMiddle());
    moveTo(100);
    undo();
    expect(look()!.drawingSide).toBe('right');
    expect(middleOnScreen(frames()[0]!)).toBeCloseTo(100, 1);
  });

  it('can take it away, and redo brings it back in its place', () => {
    openPoster({ off: ['drawing'] });
    act(() => usePosterStore.getState().patchDoc({ look: { ...look()!, off: [] } }));
    press(shape('drawing'), 450);
    moveTo(400);
    undo();
    expect(frames()).toHaveLength(0);
    redo();
    expect(glow().dragged).toBe(0);
  });
});

describe('a second finger', () => {
  it('cannot take the drawing from under the first', () => {
    openPoster();
    press(shape('drawing'), 450);
    moveTo(300);
    press(shape('drawing'), 310, 2);
    moveTo(350, 2);
    expect(glow().dragged, 'the second one moved').toBe(-150);
    release(2);
    moveTo(290);
    expect(glow().dragged, 'the first one moved on').toBe(-160);
  });

  it('can tap beside the drawing, and the drag stays one undo step', () => {
    openPoster();
    press(shape('drawing'), 450);
    for (const x of [100, 400, 100]) {
      moveTo(x);
      press(paper(), 10, 2);
      release(2);
      rest();
    }
    release();
    expect(look()!.drawingSide).toBe('left');
    undo();
    expect(look()!.drawingSide).toBe('right');
    expect(canUndo()).toBe(false);
  });
});

describe('the size handle', () => {
  it.each([[0.3, 'right'], [2, 'right'], [0.3, 'left'], [2, 'left']] as const)(
    'picks the nearest of three sizes in one undo step (zoom %s, %s side)',
    (zoom, drawingSide) => {
      openPoster({ drawingSide }, { zoom });
      fireEvent.click(shape('drawing'));
      const [left, , right] = placesOf('drawing')[0]!;
      const [corner, inward] = drawingSide === 'right' ? [left, 1] : [right, -1];
      expect(middleOnScreen(handle()!)).toBeCloseTo(corner * zoom - 2 * inward);
      const grabbedAt = corner * zoom + 9; // beside the corner, inside the handle
      press(handle()!, grabbedAt);
      for (const [share, size] of [[0.97, 1], [0.78, 0.8], [0.5, 0.62], [0.83, 0.8], [0.65, 0.62]] as const) {
        moveTo(grabbedAt + inward * (1 - share) * (right - left) * zoom);
        expect(look()!.drawingSize, `at ${share} of the full width`).toBe(size);
        rest();
      }
      release();
      undo();
      expect(look()!.drawingSize).toBe(1);
      expect(canUndo()).toBe(false);
    },
  );

  it('beside a logo the outer edge moves with the size, and the size still goes one way and rests with the hand', () => {
    openPoster({ topic: 'space' }, { zoom: 2, boxes: underTitle(150, 330, [420, 10, 470, 50]) });
    fireEvent.click(shape('drawing'));
    const [left, , right] = placesOf('drawing')[0]!;
    press(handle()!, left * 2);
    const sizes: number[] = [];
    for (let pixels = 0; pixels < (right - left) * 2; pixels += 1) {
      for (const movedOrResting of [pixels, pixels]) {
        moveTo(left * 2 + movedOrResting);
        sizes.push(look()!.drawingSize);
      }
    }
    expect(sizes.filter((size, index) => size !== sizes[index - 1])).toEqual([1, 0.8, 0.62]);
  });

  it('a handle that goes while it is held never turns the drag into a move', () => {
    openPoster();
    fireEvent.click(shape('drawing'));
    const [left, , right] = placesOf('drawing')[0]!;
    press(handle()!, left);
    press(paper(), 10, 2);
    expect(handle(), 'the other finger let the piece go').toBeNull();
    // The browser sends the pointer to what lies under it now.
    fireEvent.pointerMove(shape('drawing'), { clientX: left + 0.2 * (right - left), buttons: 1, pointerId: 1 });
    expect(glow()).toMatchObject({ selected: null, dragged: 0 });
    expect(look()!.drawingSize).toBe(0.8);
  });
});
