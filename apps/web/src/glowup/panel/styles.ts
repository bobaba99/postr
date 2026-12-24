/** Colors, type and shapes that the parts of the Glow up panel share. What answers to hover, press and focus is in panel.css. */
import type { CSSProperties } from 'react';

export const TEXT = '#e2e2e8';
export const DIM = '#a3a7b3';
export const WHITE = '#fff';
export const CHIP = '#1a1a26';
export const EDGE = '1px solid #2a2a3a';
/** The part of a switch-like pair that is on. */
const CHOSEN = '#3a3358';

export const column = (gap: number): CSSProperties => ({ display: 'flex', flexDirection: 'column', gap });
export const line = (gap: number): CSSProperties => ({ display: 'flex', alignItems: 'center', gap });
/** Equal columns that never grow wider than the panel, whatever is written in them. */
export const grid = (columns: number, gap: number | string): CSSProperties => ({
  display: 'grid',
  gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
  gap,
});
export const type = (fontSize: number, fontWeight: number, color: string): CSSProperties => ({ fontSize, fontWeight, color });

/** Small capitals over a part of the panel. */
export const caption: CSSProperties = { ...type(12, 600, DIM), letterSpacing: '0.08em' };
export const hint: CSSProperties = { fontSize: 13, lineHeight: 1.45, color: DIM };

/** One of a few choices side by side: a tab, Left or Right, a size. */
export const segment = (isOn: boolean): CSSProperties => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 600,
  color: isOn ? WHITE : DIM,
  background: isOn ? CHOSEN : 'transparent',
});

/** The frame around a look or a set of colors: two rings when it is the one in use. */
export const frame = (isOn: boolean): string => (isOn ? '0 0 0 2px #111118, 0 0 0 4px #7c6aed' : '0 0 0 1px #34344a');

/** The outline of a color dot, which keeps a dark color visible on the dark panel. */
export const DOT_OUTLINE = '0 0 0 1px #6b6b80';

export const dot = (size: number, color: string): CSSProperties => ({
  display: 'block',
  flex: 'none',
  width: size,
  height: size,
  borderRadius: '50%',
  background: color,
  boxShadow: DOT_OUTLINE,
});
