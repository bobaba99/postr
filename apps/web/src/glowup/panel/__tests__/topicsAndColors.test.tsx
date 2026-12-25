/** The topic menu and the colors of the panel, from a click to a drag in the browser's own color field. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { DEFAULT_PALETTE, PALETTES } from '@/poster/constants';
import { colorDistance } from '../../__tests__/colorDistance';
import { LANDSCAPE, posterBoxes } from '../../__tests__/posterBoxes';
import { MIXED_COLORS } from '../../colorSets';
import { drawLook } from '../../drawing/lookLayer';
import { newLook } from '../../look';
import { TOPICS } from '../../topics';
import {
  DAY, anyColor, button, click, closeColorField, dragTo, findButton, freshEachTime, isPressed, nextTask, openPanel, posterLook, press, pressKey, undo,
} from './openPanel';

freshEachTime();

describe('the topic', () => {
  const opener = () => screen.getByRole('button', { name: /from your title|your choice/ });
  const menu = () => screen.queryByRole('group', { name: 'Topics' });
  const topic = (name: string) => within(menu()!).getByRole('button', { name });

  it('is the person’s choice once they pick another, and comes without pieces of other topics', async () => {
    await openPanel({ look: { ...DAY, swaps: { drawing: 'space' } } });
    await press(opener());
    await press(topic('Ocean'));
    expect(posterLook()).toEqual(newLook('day', 'ocean', false));
    expect(opener().textContent).toBe('Ocean your choice');
    expect(menu()).toBeNull();
  });

  it('follows the title again when the title’s own topic is picked', async () => {
    await openPanel({ look: newLook('day', 'ocean', false) });
    await press(opener());
    await press(topic('Cats'));
    expect(posterLook()).toMatchObject({ topic: 'cats', topicFromTitle: true });
    expect(opener().textContent).toBe('Cats from your title');
  });

  it('says nothing of the title when it names no topic', async () => {
    await openPanel({ title: '', look: newLook('day', 'any') });
    expect(button('Any topic')).not.toBeNull();
  });

  it('dresses a plain poster', async () => {
    await openPanel();
    await press(opener());
    await press(topic('Space'));
    expect(posterLook()).toEqual(newLook('day', 'space', false));
  });

  it('is picked with the keyboard alone', async () => {
    await openPanel({ look: DAY });
    opener().focus();
    await press(opener());
    expect(document.activeElement).toBe(topic('Cats'));
    await pressKey('ArrowDown');
    expect(document.activeElement, 'two columns').toBe(topic('Learning'));
    await pressKey('ArrowRight');
    expect(document.activeElement).toBe(topic('Space'));
    await pressKey('ArrowUp');
    await pressKey('ArrowUp');
    expect(document.activeElement, 'the first row is the end').toBe(topic('Ocean'));
    await pressKey('End');
    expect(document.activeElement).toBe(topic('Any topic'));
    await pressKey('Home');
    await pressKey('ArrowRight');
    await press(document.activeElement as HTMLElement);
    expect(posterLook()).toMatchObject({ topic: 'ocean' });
    expect(document.activeElement).toBe(opener());
  });

  it('Escape closes the menu and nothing else', async () => {
    await openPanel({ look: DAY });
    const others = vi.fn();
    window.addEventListener('keydown', others);
    await press(opener());
    expect(menu()?.closest('[data-postr-takes-escape]'), 'the editor leaves this key to the menu').not.toBeNull();
    await pressKey('Escape');
    window.removeEventListener('keydown', others);
    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(opener());
    expect(others).not.toHaveBeenCalled();
    expect(posterLook()).toEqual(DAY);
  });

  it('a press beside the menu closes it, even one that a block keeps to itself', async () => {
    const block = document.body.appendChild(document.createElement('div'));
    block.addEventListener('pointerdown', (event) => event.stopPropagation());
    await openPanel({ look: DAY });
    await press(opener());
    fireEvent.pointerDown(topic('Dogs'));
    expect(menu()).not.toBeNull();
    fireEvent.pointerDown(block);
    expect(menu()).toBeNull();
    block.remove();
  });

  it('Undo closes the menu, because the look under it is another one now', async () => {
    await openPanel({ look: DAY });
    await click('Night');
    await press(opener());
    await undo();
    expect(menu()).toBeNull();
    expect(document.activeElement).toBe(opener());
  });

  it('the menu closes when Tab goes on to the looks', async () => {
    await openPanel({ look: DAY });
    await press(opener());
    act(() => button('Original').focus());
    expect(menu()).toBeNull();
  });
});

describe('the colors', () => {
  it('are offered on a dressed poster only', async () => {
    await openPanel();
    expect(findButton('Cats colors')).toBeNull();
    await click('Day');
    expect(isPressed('Cats colors')).toBe(true);
  });

  it('one of Postr’s palettes dresses the look, and the topic’s own colors take it back', async () => {
    await openPanel({ look: { ...DAY, pieceColors: { bottomBorder: '#ff8800' } } });
    await click('Nature / Biology');
    expect(posterLook()?.colorSet).toBe('Nature / Biology');
    expect(posterLook()?.colors?.main).toMatch(/^#[0-9a-f]{6}$/);
    expect(posterLook()?.pieceColors).toEqual({});
    expect(isPressed('Nature / Biology')).toBe(true);
    await click('Cats colors');
    expect(posterLook()).toMatchObject({ colorSet: 'topic', colors: null });
  });

  it('name the palette that the poster has now', async () => {
    await openPanel({ look: DAY, palette: PALETTES[3] });
    expect(button('Engineering (your poster now)')).not.toBeNull();
    expect(screen.getAllByRole('button', { name: /your poster now/ })).toHaveLength(1);
  });

  it('name none of them for a palette of the person’s own', async () => {
    await openPanel({ look: DAY, palette: { ...DEFAULT_PALETTE, accent: 'rebeccapurple' } });
    expect(findButton(/your poster now/)).toBeNull();
    expect(button('Classic Academic')).not.toBeNull();
  });

  it('a color for Main makes the person’s own mix, on the pieces that had one of their own too', async () => {
    await openPanel({ look: { ...DAY, pieceColors: { headingLines: '#112233' } } });
    expect(findButton('Gold')).toBeNull();
    await click('Main');
    await click('Gold');
    expect(posterLook()).toMatchObject({ colorSet: 'own', colors: { main: '#f2c14e' } });
    expect(posterLook()?.pieceColors).toEqual({});
    expect(isPressed('Gold')).toBe(true);
    expect(screen.getByText('Your own mix')).not.toBeNull();
    await undo();
    expect(posterLook()).toMatchObject({ colorSet: 'topic', pieceColors: { headingLines: '#112233' } });
  });

  it.each([['learning', 'Green'], ['brain', 'Rose'], ['cats', 'Amber']] as const)('a color for Charts leaves two groups two colors, also on a poster about %s with %s', async (topic, swatch) => {
    /** As the sheet hands them to a chart. */
    const inChart = () => {
      const { colors } = drawLook({ look: posterLook()!, topics: TOPICS, blocks: posterBoxes(LANDSCAPE), sheet: LANDSCAPE, paper: '#ffffff', logoId: 'logo', clipId: 'clip' });
      return [colors.chart!, colors.chart2!] as const;
    };
    await openPanel({ look: newLook('day', topic, false), hasChart: true });
    await click('Charts');
    await click(swatch);
    const picked = inChart();
    expect(picked[0]).toBe(MIXED_COLORS.chart.swatches.find(({ name }) => name === swatch)!.color);
    expect(colorDistance(...picked)).toBeGreaterThanOrEqual(0.15);
    await click('New colors');
    expect(inChart(), 'and its lock holds both').toEqual(picked);
  });

  it('a click on the color that is marked changes nothing, also where Night has a dark color of its own', async () => {
    const night = newLook('night', 'cats');
    await openPanel({ look: night });
    await click('Dark');
    expect(isPressed('Midnight')).toBe(true);
    await click('Midnight');
    expect(posterLook()).toEqual(night);
  });

  it('the swatches of one color make place for those of another, and mark the color in use', async () => {
    await openPanel({ look: DAY });
    await click('Main');
    expect(isPressed('Orange'), 'the cats’ own main color').toBe(true);
    await click('Charts');
    expect(findButton('Gold')).toBeNull();
    expect(button('Teal')).not.toBeNull();
    await click('Charts');
    expect(findButton('Teal')).toBeNull();
  });
});

describe('a drag in the browser’s own color field', () => {
  let time = 0;
  beforeEach(() => {
    time = Date.now();
    vi.spyOn(Date, 'now').mockImplementation(() => time);
  });

  const drag = async (colors: string[]) => {
    for (const color of colors) {
      dragTo(color);
      await nextTask();
    }
  };

  it('is one step of Undo from the first value to the last, with a long look in between', async () => {
    await openPanel({ look: DAY });
    await click('Main');
    await drag(['#aa5500', '#bb6600']);
    time += 8000;
    await drag(['#cc7700']);
    expect(posterLook()?.colors?.main).toBe('#cc7700');
    closeColorField();
    await undo();
    expect(posterLook()).toEqual(DAY);
  });

  it('is a step of its own beside the next one', async () => {
    await openPanel({ look: DAY });
    await click('Main');
    await drag(['#aa5500', '#bb6600']);
    closeColorField();
    time += 2000;
    await drag(['#cc7700', '#dd8800']);
    closeColorField();
    await undo();
    expect(posterLook()?.colors?.main).toBe('#bb6600');
  });

  it('is done when the field loses the focus, so that the next click is a step of its own', async () => {
    await openPanel({ look: DAY });
    await click('Main');
    await drag(['#aa5500']);
    fireEvent.blur(anyColor());
    await click('Night');
    await undo();
    expect(posterLook()).toMatchObject({ id: 'day', colors: { main: '#aa5500' } });
  });

  it('is done when the field goes away', async () => {
    await openPanel({ look: DAY });
    await click('Main');
    await drag(['#aa5500']);
    await click('Main');
    await click('Night');
    await undo();
    expect(posterLook()).toMatchObject({ id: 'day', colors: { main: '#aa5500' } });
  });

  it('stays a few steps in a browser that sends "change" after every value', async () => {
    await openPanel({ look: DAY });
    await click('Main');
    for (let red = 100; red < 112; red += 1) {
      time += 100;
      await drag([`#${red.toString(16)}5500`]);
      closeColorField();
    }
    await undo();
    await undo();
    expect(posterLook()).toEqual(DAY);
  });

  it('leaves the picked color in the field while the poster takes a darker one', async () => {
    await openPanel({ look: DAY });
    await click('Dark');
    await drag(['#ffee88']);
    expect(anyColor().value).toBe('#ffee88');
    closeColorField();
    await nextTask();
    expect(anyColor().value, 'the color the words really have').not.toBe('#ffee88');
  });
});
