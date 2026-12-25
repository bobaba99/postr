/** "Glow up preview" beside the save status: the look on this poster is free to try, and nobody has paid for saving it yet. */
import type { CSSProperties } from 'react';
import { useGlowUpStore } from './glowUpStore';

export function PreviewLabel() {
  const isPreview = useGlowUpStore((state) => state.isPreview);
  if (!isPreview) return null;
  return (
    <div data-postr-glow-preview="" style={label}>
      <span aria-hidden="true" style={dot} />
      Glow up preview
    </div>
  );
}

const label: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 7,
  height: 27,
  boxSizing: 'border-box',
  padding: '0 12px',
  borderRadius: 14,
  border: '1px solid #443a78',
  background: '#1c1930',
  color: '#cfc7ff',
  font: "600 13px 'DM Sans', system-ui, sans-serif",
  whiteSpace: 'nowrap',
  userSelect: 'none',
  animation: 'postr-rise-in var(--dur-base) var(--ease-out)',
};

const dot: CSSProperties = { width: 6, height: 6, borderRadius: '50%', background: '#b8acff' };
