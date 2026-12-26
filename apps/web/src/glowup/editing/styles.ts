/** The styles of everything drawn on the poster while its look is edited. What moves or reacts is in editing.css. */
import type { CSSProperties } from 'react';

const AT_SHEET_CORNER: CSSProperties = { position: 'absolute', top: 0, left: 0 };

/** Over the blocks, which are at 0, and under a selected one, which is at 2. */
export const shapesLayer: CSSProperties = { ...AT_SHEET_CORNER, zIndex: 1, userSelect: 'none', WebkitUserSelect: 'none' };

/** A finger on it moves it, and scrolls nothing. */
export const movedByTouch: CSSProperties = { touchAction: 'none' };

/** Over a selected block too. Scaled back, so that everything inside is laid out in pixels of the screen. */
export const unzoomed = (zoom: number): CSSProperties => ({
  ...AT_SHEET_CORNER,
  zIndex: 3,
  transform: `scale(${1 / zoom})`,
  transformOrigin: '0 0',
  pointerEvents: 'none',
});

/** Moves what belongs to the drawing along with it, in pixels. At rest there is no shift at all: see editing.css. */
export const shiftedBy = (pixels: number): CSSProperties => ({
  ...AT_SHEET_CORNER,
  translate: pixels ? `${pixels}px 0` : undefined,
});

export const frame: CSSProperties = {
  position: 'absolute',
  boxSizing: 'border-box',
  border: '2px solid #1a80bb',
  boxShadow: '0 0 0 1px rgba(255, 255, 255, 0.7)',
};

export const nameRow: CSSProperties = { position: 'absolute', display: 'flex', justifyContent: 'center', gap: 6 };

const SHADOW = '0 2px 6px rgba(0, 0, 0, 0.35)';

export const nameTag: CSSProperties = {
  boxSizing: 'border-box',
  height: 24,
  padding: '0 11px',
  display: 'flex',
  alignItems: 'center',
  borderRadius: 12,
  background: '#1a6fa3',
  color: '#fff',
  font: "700 12px 'DM Sans', system-ui, sans-serif",
  letterSpacing: '0.06em',
  whiteSpace: 'nowrap',
  boxShadow: SHADOW,
};

const button: CSSProperties = {
  boxSizing: 'border-box',
  width: 24,
  height: 24,
  padding: 0,
  border: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  pointerEvents: 'auto',
};

export const removeButton: CSSProperties = {
  ...button,
  borderRadius: 12,
  background: '#c92a2a',
  color: '#fff',
  boxShadow: SHADOW,
  cursor: 'pointer',
};

/** The part that takes the pointer; the square people see inside it is smaller. */
export const sizeHandle: CSSProperties = {
  ...button,
  position: 'absolute',
  margin: '-12px 0 0 -12px',
  background: 'none',
  ...movedByTouch,
};

export const sizeSquare: CSSProperties = {
  boxSizing: 'border-box',
  width: 11,
  height: 11,
  background: '#fff',
  border: '2px solid #1a80bb',
};
