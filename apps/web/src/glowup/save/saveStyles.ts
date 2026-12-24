/** How the save window looks at rest. What changes under the pointer, the keyboard or a tick is in save.css. */
import type { CSSProperties } from 'react';

export const DIM = '#a3a7b3';

/** Over Preview (50000), from which Save PDF opens this window too. */
const OVER_PREVIEW = 60000;

export const backdrop: CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: OVER_PREVIEW,
  boxSizing: 'border-box',
  padding: 16,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'rgba(5, 5, 10, 0.72)',
  // Where the entrance in index.css ends: with another value, the editor behind would jump at its last frame.
  backdropFilter: 'blur(2px)',
};

/** It sets no text color and no text size: the pictures in it are copies of the sheet, which would take them over. */
export const saveWindow: CSSProperties = {
  boxSizing: 'border-box',
  width: '100%',
  maxWidth: 780,
  maxHeight: '90vh',
  display: 'flex',
  flexDirection: 'column',
  borderRadius: 14,
  border: '1px solid #313144',
  background: '#17171f',
  boxShadow: '0 40px 90px rgba(0, 0, 0, 0.6)',
  fontFamily: "'DM Sans', system-ui, sans-serif",
  outline: 'none',
};

export const header: CSSProperties = {
  flex: 'none',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '24px 28px 16px',
};

/** Written out, because `all: unset` in a style takes the press of index.css off as well. */
const bareButton: CSSProperties = { border: 0, padding: 0, background: 'transparent', cursor: 'pointer' };

export const windowTitle: CSSProperties = {
  margin: 0,
  fontSize: 22,
  fontWeight: 700,
  letterSpacing: '-0.01em',
  color: '#fff',
};

export const closeButton: CSSProperties = {
  ...bareButton,
  width: 36,
  height: 36,
  borderRadius: 8,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: DIM,
};

/** What scrolls when the window is taller than the screen allows. */
export const scrolling: CSSProperties = {
  minHeight: 0,
  overflowY: 'auto',
  overscrollBehavior: 'contain',
  padding: '0 28px 26px',
};

export const side: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 11 };

export const sideTitle: CSSProperties = { margin: 0, fontSize: 17, fontWeight: 700, color: '#fff' };

export const smallText: CSSProperties = { margin: 0, fontSize: 13, lineHeight: 1.45, color: DIM };

export const wideButton: CSSProperties = {
  boxSizing: 'border-box',
  width: '100%',
  padding: '10px 15px 11px',
  borderRadius: 9,
  font: "500 13px/1.4 'DM Sans', system-ui, sans-serif",
  textAlign: 'left',
};

export const wideButtonTitle: CSSProperties = { display: 'block', fontSize: 15, fontWeight: 700, color: '#fff' };

export const textButton: CSSProperties = { ...bareButton, font: 'inherit', fontWeight: 600, color: '#b8acff' };

export const picture: CSSProperties = { borderRadius: 6, overflow: 'hidden', pointerEvents: 'none' };
