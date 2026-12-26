/** Gives the keyboard a new place in the panel when the button it stood on is about to go. */

export const PANEL_ID = 'postr-glow-up-panel';

/** The places it can go to, as selectors. */
export const OPEN_TAB = '[data-postr-glow-tab][aria-pressed="true"]';
export const SAVE_TILE = '[data-postr-glow-save]';
/** Only letters, digits, `-` and `_` are in the id of a saved look. */
export const savedTile = (id: string): string => `[data-postr-glow-saved="${id}"]`;

/** The first of the places that is on screen. */
export function focusInPanel(...places: readonly string[]): void {
  const panel = document.getElementById(PANEL_ID);
  const found = places.map((place) => panel?.querySelector<HTMLElement>(place)).find(Boolean);
  found?.focus({ preventScroll: true });
}

/** A click from the keyboard counts no presses of a mouse button. */
export const isFromKeyboard = (click: { detail: number }): boolean => click.detail === 0;
