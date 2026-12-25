/** The looks a person keeps for their next posters, in this browser's storage. */
import { nanoid } from 'nanoid';
import { create } from 'zustand';
import type { PosterLook } from '@postr/shared';
import { readLook } from './look';

const STORAGE_KEY = 'postr.glow-up-looks';

/** The panel draws a picture of each; two dozen are still quick to draw and to look through. */
export const MOST_LOOKS = 24;

/** An id becomes part of the markup of the look's small picture, so only letters, digits, `-` and `_` pass. */
const PLAIN_ID = /^[\w-]+$/;

export interface SavedLook {
  id: string;
  name: string;
  look: PosterLook;
}

export const useSavedLooks = create<{ looks: readonly SavedLook[] }>(() => ({ looks: readLooks() }));

/** Another tab may have changed the list since this one read it. */
export const refreshSavedLooks = (): void => useSavedLooks.setState({ looks: readLooks() });

/** Null when the list is full, or when the browser did not keep it. */
export function saveLook(look: PosterLook): SavedLook | null {
  const looks = readLooks();
  if (looks.length >= MOST_LOOKS) return null;
  const saved = { id: nanoid(), name: firstFreeName(looks), look };
  return write([...looks, saved]) ? saved : null;
}

/** False when the browser did not keep the change; the same for the two below. */
export const renameLook = (id: string, name: string): boolean =>
  write(readLooks().map((saved) => (saved.id === id ? { ...saved, name } : saved)));

export const deleteLook = (id: string): boolean => write(readLooks().filter((saved) => saved.id !== id));

/** Puts a deleted look back where it was in the list. */
export function putLookBack(deleted: SavedLook, place: number): boolean {
  const looks = readLooks();
  if (looks.length >= MOST_LOOKS) return false;
  return write([...looks.slice(0, place), deleted, ...looks.slice(place)]);
}

function firstFreeName(looks: readonly SavedLook[]): string {
  const taken = new Set(looks.map(({ name }) => name));
  let number = 1;
  while (taken.has(`My look ${number}`)) number += 1;
  return `My look ${number}`;
}

function readLooks(): readonly SavedLook[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(saved) ? saved.flatMap(readSavedLook).slice(0, MOST_LOOKS) : [];
  } catch {
    return []; // a browser that keeps nothing in private mode, or a text that is no list
  }
}

/** A list of one, or of none for a broken item. */
function readSavedLook(item: unknown): readonly SavedLook[] {
  const { id, name, look: saved } = (item ?? {}) as Record<string, unknown>;
  const look = readLook(saved);
  if (!look || typeof id !== 'string' || !PLAIN_ID.test(id) || typeof name !== 'string' || !name.trim()) return [];
  return [{ id, name, look }];
}

/** The list on screen changes only when the browser kept it: a look that is gone tomorrow must not look saved today. */
function write(looks: readonly SavedLook[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(looks));
  } catch (error) {
    console.error('[glow up] the browser did not keep the saved looks', error);
    return false;
  }
  useSavedLooks.setState({ looks });
  return true;
}
