/** The looks a person keeps for their next posters: what the browser stores, and what comes back from it. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SavedLook } from '../savedLooks';
import { newLook } from '../look';
import { MOST_LOOKS, deleteLook, putLookBack, refreshSavedLooks, renameLook, saveLook, useSavedLooks } from '../savedLooks';

const KEY = 'postr.glow-up-looks';
const CATS = newLook('day', 'cats');
const OCEAN = newLook('night', 'ocean');

const list = () => useSavedLooks.getState().looks;
const names = () => list().map(({ name }) => name);
const storedNames = () => (JSON.parse(localStorage.getItem(KEY) ?? '[]') as SavedLook[]).map(({ name }) => name);

/** The list as an earlier visit or another tab left it. */
const leave = (saved: unknown) => localStorage.setItem(KEY, typeof saved === 'string' ? saved : JSON.stringify(saved));

/** A browser in private mode, or one whose storage is full. */
function keepNothing() {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('no room', 'QuotaExceededError');
  });
}

beforeEach(() => {
  localStorage.clear();
  refreshSavedLooks();
});
afterEach(() => vi.restoreAllMocks());

describe('saving a look', () => {
  it('is there again on the next visit', async () => {
    const saved = saveLook(OCEAN);
    vi.resetModules();
    const nextVisit = await import('../savedLooks');
    expect(nextVisit.useSavedLooks.getState().looks).toEqual([{ id: saved?.id, name: 'My look 1', look: OCEAN }]);
  });

  it('takes the first number that no other look has', () => {
    const [first] = [saveLook(CATS), saveLook(CATS), saveLook(CATS)];
    renameLook(first!.id, 'Lab meeting');
    saveLook(CATS);
    expect(names()).toEqual(['Lab meeting', 'My look 2', 'My look 3', 'My look 1']);
  });

  it('keeps a look that another tab saved in the meantime', () => {
    leave([{ id: 'other-tab', name: 'From the other tab', look: OCEAN }]);
    saveLook(CATS);
    expect(names()).toEqual(['From the other tab', 'My look 1']);
    expect(storedNames()).toEqual(names());
  });

  it('stops at two dozen, and loses none of them', () => {
    for (let count = 0; count < MOST_LOOKS; count += 1) saveLook(CATS);
    const full = names();
    expect(saveLook(OCEAN)).toBeNull();
    expect(full).toHaveLength(24);
    expect(names()).toEqual(full);
  });

  it('says so when the browser keeps nothing, and does not list the look', () => {
    keepNothing();
    expect(saveLook(CATS)).toBeNull();
    expect(list()).toEqual([]);
  });
});

describe('changing the list', () => {
  let saved: SavedLook[];
  beforeEach(() => {
    saved = [saveLook(CATS)!, saveLook(OCEAN)!, saveLook(CATS)!];
  });

  it('renames one look and leaves the others', () => {
    expect(renameLook(saved[1]!.id, 'Conference')).toBe(true);
    expect(names()).toEqual(['My look 1', 'Conference', 'My look 3']);
    expect(storedNames()).toEqual(names());
  });

  it('deletes one look, and puts it back where it was', () => {
    expect(deleteLook(saved[1]!.id)).toBe(true);
    expect(storedNames()).toEqual(['My look 1', 'My look 3']);
    expect(putLookBack(saved[1]!, 1)).toBe(true);
    expect(list()).toEqual(saved);
    expect(storedNames()).toEqual(names());
  });

  it('refuses to put a look back into a full list', () => {
    deleteLook(saved[1]!.id);
    for (let count = 2; count < MOST_LOOKS; count += 1) saveLook(CATS);
    expect(putLookBack(saved[1]!, 1)).toBe(false);
    expect(list()).toHaveLength(MOST_LOOKS);
  });

  it('changes nothing on screen when the browser does not keep the change', () => {
    keepNothing();
    expect(renameLook(saved[0]!.id, 'Conference')).toBe(false);
    expect(deleteLook(saved[0]!.id)).toBe(false);
    expect(list()).toEqual(saved);
  });
});

describe('reading the list', () => {
  const GOOD = { id: 'good', name: 'Good', look: CATS };

  it.each<[string, unknown]>([
    ['nothing', null],
    ['a word', 'cats'],
    ['a look that is no look', { ...GOOD, look: 'day' }],
    ['a look without a name', { ...GOOD, name: '  ' }],
    ['a name that is a number', { ...GOOD, name: 7 }],
    ['a look without an id', { ...GOOD, id: undefined }],
    ['markup in the id', { ...GOOD, id: '"/><script>alert(1)</script>' }],
  ])('drops a broken item and keeps the rest: %s', (_what, broken) => {
    leave([broken, GOOD]);
    refreshSavedLooks();
    expect(list()).toEqual([GOOD]);
  });

  it.each([
    ['a text that is no list', '{"id":"good"}'],
    ['a text cut off in the middle', '[{"id":"go'],
  ])('starts with none: %s', (_what, text) => {
    leave(text);
    refreshSavedLooks();
    expect(list()).toEqual([]);
  });

  it('reads every look the way a poster does, so markup in a color never gets in', () => {
    leave([{ ...GOOD, look: { ...CATS, pieceColors: { drawing: '"/><script>', headingLines: '#FF8800' } } }]);
    refreshSavedLooks();
    expect(list()[0]?.look.pieceColors).toEqual({ headingLines: '#ff8800' });
  });

  it('starts with none in a browser that forbids reading', () => {
    saveLook(CATS);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    refreshSavedLooks();
    expect(list()).toEqual([]);
  });
});
