/** The looks a person saves from the panel: wearing, naming and deleting them, and what the panel says about it. */
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { usePosterStore } from '@/stores/posterStore';
import { useGlowUpStore } from '../../glowUpStore';
import { newLook } from '../../look';
import { TOPICS } from '../../topics';
import { DAY, button, click, findButton, freshEachTime, isPressed, openPanel, posterLook } from './openPanel';

freshEachTime();

const message = () => screen.getByRole('status').textContent;

describe('a saved look', () => {
  const nameField = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Name of this look' });

  it('comes from a dressed poster, says so, and is the one that is worn', async () => {
    await openPanel();
    expect(findButton('Save as mine')).toBeNull();
    await click('Day');
    await click('Save as mine');
    expect(message()).toBe('Saved as My look 1. The drawing follows each poster’s topic.');
    expect(isPressed('My look 1')).toBe(true);
    expect(isPressed('Day')).toBe(false);
    expect(nameField().value).toBe('My look 1');
  });

  it('is saved once: the tile does nothing while a saved look is worn', async () => {
    await openPanel({ look: DAY });
    await click('Save as mine');
    await click('Save as mine');
    expect(screen.queryAllByRole('button', { name: /^My look/ })).toHaveLength(1);
  });

  it('says that pieces from other topics came along', async () => {
    await openPanel({ look: { ...DAY, swaps: { drawing: 'space' } } });
    await click('Save as mine');
    expect(message()).toBe('Saved as My look 1, with the pieces you picked.');
  });

  it('speaks of the drawing only when the look has one', async () => {
    await openPanel({ look: DAY });
    await click('Quiet');
    await click('Save as mine');
    expect(message()).toBe('Saved as My look 1.');
  });

  it('brings its colors to a poster with another topic', async () => {
    await openPanel({ look: { ...DAY, off: ['scenery'] } });
    await click('Save as mine');
    await click('Original');
    act(() => useGlowUpStore.setState({ titleTopic: 'ocean', remembered: null }));
    act(() => usePosterStore.getState().updateBlock('title', { content: 'Fish and waves' }));
    await click('My look 1');
    expect(posterLook()).toMatchObject({ topic: 'ocean', topicFromTitle: true, colorSet: 'own', colors: TOPICS.cats.colors, off: ['scenery'] });
    expect(isPressed('My look 1')).toBe(true);
  });

  it('keeps its places in the lists of drawings, on a poster with another topic too', async () => {
    const versions = { drawing: 3, scenery: 471, headingLines: 2 };
    await openPanel({ look: { ...DAY, versions } });
    await click('Save as mine');
    await click('Original');
    act(() => useGlowUpStore.setState({ titleTopic: 'ocean', remembered: null }));
    act(() => usePosterStore.getState().updateBlock('title', { content: 'Fish and waves' }));
    await click('My look 1');
    expect(posterLook()).toMatchObject({ topic: 'ocean', versions });
  });

  it('keeps its last name while the field is empty', async () => {
    await openPanel({ look: DAY });
    await click('Save as mine');
    fireEvent.change(nameField(), { target: { value: 'Lab ' } });
    expect(isPressed('Lab')).toBe(true);
    fireEvent.change(nameField(), { target: { value: '' } });
    expect(nameField().value).toBe('');
    expect(nameField().placeholder).toBe('Lab');
    fireEvent.blur(nameField());
    expect(nameField().value).toBe('Lab');
    expect(nameField().closest('[data-own-undo]'), 'Undo in this field is about its letters').not.toBeNull();
  });

  it('is deleted without a change to the poster, and Undo puts it back where it was', async () => {
    await openPanel({ look: DAY });
    await click('Save as mine');
    await click('Night');
    await click('Save as mine');
    await click('My look 1');
    const worn = posterLook();
    await click('Delete');
    expect(message()).toBe('My look 1 deleted. The poster keeps its colors.Undo');
    expect(posterLook()).toBe(worn);
    expect(findButton('My look 1')).toBeNull();
    expect(document.activeElement).toBe(button('Save as mine'));
    await click('Undo');
    expect(screen.getAllByRole('button', { name: /^My look/ }).map((tile) => tile.lastElementChild?.textContent)).toEqual(['My look 1', 'My look 2']);
    expect(message()).toBe('');
    expect(document.activeElement).toBe(button('My look 1'));
  });

  it('says so when this browser keeps nothing', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('no room', 'QuotaExceededError');
    });
    await openPanel({ look: DAY });
    await click('Save as mine');
    expect(message()).toBe('This look could not be saved in this browser.');
    expect(findButton('My look 1')).toBeNull();
    expect(posterLook()).toEqual(DAY);
  });

  it('is not added to a full list, and the person hears why', async () => {
    localStorage.setItem('postr.glow-up-looks', JSON.stringify(Array.from({ length: 24 }, (_, at) => ({ id: `look-${at}`, name: `Look no. ${at}`, look: newLook('night', 'ocean') }))));
    await openPanel({ look: DAY });
    await click('Save as mine');
    expect(message()).toBe('You have 24 saved looks. Delete one to save another.');
    expect(screen.getAllByRole('button', { name: /^Look no\./ })).toHaveLength(24);
  });
});

describe('a message', () => {
  it.each([
    ['is read for 4.2 seconds', 'Save as mine', 4200],
    ['with Undo stays for 9 seconds', 'Delete', 9000],
  ])('%s', async (_what, name, time) => {
    await openPanel({ look: DAY });
    if (name === 'Delete') await click('Save as mine');
    vi.useFakeTimers();
    fireEvent.click(button(name));
    act(() => void vi.advanceTimersByTime(time - 1));
    expect(message()).not.toBe('');
    act(() => void vi.advanceTimersByTime(1));
    expect(message()).toBe('');
  });
});
